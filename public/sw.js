// Etapa 4 · Cartelería OBS offline.
// Cachés versionadas: al subir VERSION se borran las anteriores en activate.
// Regla de oro: el handler fetch SIEMPRE devuelve una Response válida,
// nunca undefined ni respuestas vacías (ese fue el error del sw.js viejo).
const VERSION = 'v8-logo-importado';
const SCOPE = new URL(self.registration.scope).pathname;
const SHELL = `obs-carteleria-shell-${VERSION}`;
const MEDIA = `obs-carteleria-media-${VERSION}`;
const RUNTIME = `obs-carteleria-runtime-${VERSION}`;
const KEEP = [SHELL, MEDIA, RUNTIME];
const PRECACHE = [SCOPE, SCOPE+'tv'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // Uno por uno: si una ruta falla no se cae toda la instalación.
    await Promise.all(PRECACHE.map(async (url) => {
      try { const res = await fetch(url, { cache: 'reload' }); if (res.ok) await cache.put(url, res); } catch { /* sin red al instalar: se llena en la primera visita con red */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('obs-carteleria-') && !KEEP.includes(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// La TV pide guardar los archivos de la programación publicada.
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'CACHE_MEDIA' && Array.isArray(data.urls)) {
    event.waitUntil(cacheMedia(data.urls).then((result) => {
      if (event.ports && event.ports[0]) event.ports[0].postMessage(result);
    }));
  }
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({ type: 'SW_VERSION', version: VERSION, scope: SCOPE });
});

const inFlightMedia = new Map();
async function cacheMedia(urls) {
  const cache = await caches.open(MEDIA);
  let ok = 0; const failed = [];
  for (const url of [...new Set(urls.filter(Boolean))]) {
    try {
      const hit = await validCached(cache, url);
      if (hit) { ok++; continue; }
      const key = mediaCacheKey(url);
      // Una sola descarga por archivo: si la precarga y el reproductor piden
      // lo mismo, comparten la misma promesa en vez de competir por red.
      if (!inFlightMedia.has(key)) {
        inFlightMedia.set(key, (async () => {
          const res = await fetch(url, { mode: 'cors', credentials: 'omit', cache: 'reload' });
          if (!res.ok || res.status === 206 || res.headers.get('content-length') === '0') throw new Error(`HTTP ${res.status}`);
          const c = await caches.open(MEDIA);
          await c.put(key, res.clone());
        })().finally(() => inFlightMedia.delete(key)));
      }
      await inFlightMedia.get(key);
      ok++;
    } catch { failed.push(url); }
  }
  return { type: 'CACHE_MEDIA_DONE', ok, failed };
}

function offlineResponse() {
  return new Response('<!doctype html><html lang="es-MX"><meta charset="utf-8"><title>OBS</title><body style="margin:0;background:#0A1E4A;color:#fff;font-family:Montserrat,Arial,sans-serif;display:grid;place-items:center;height:100vh;text-align:center"><div><h1>OBS Soluciones</h1><p>Reconectando… la pantalla sigue en servicio.</p></div></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function rangeResponse(request, cached) {
  const range = request.headers.get('range');
  if (!range) return cached;
  const match = /bytes=(\d*)-(\d*)/.exec(range);
  if (!match) return cached;
  const size = Number(cached.headers.get('content-length') || 0);
  if (!size || !cached.body) return cached;
  let start = match[1] ? parseInt(match[1], 10) : (match[2] ? Math.max(0, size - parseInt(match[2], 10)) : 0);
  let end = match[2] ? parseInt(match[2], 10) : size - 1;
  if (Number.isNaN(start) || start >= size) { start = 0; end = size - 1; }
  end = Math.min(end, size - 1);
  // Corte en streaming: nunca se carga el video completo en memoria por
  // cada rango que pide el decodificador de la TV (eso trababa la imagen).
  const reader = cached.body.getReader();
  let skipped = 0; let remaining = end - start + 1;
  const stream = new ReadableStream({
    async pull(controller) {
      while (remaining > 0) {
        const { done, value } = await reader.read();
        if (done) { controller.close(); return; }
        let chunk = value;
        if (skipped + chunk.byteLength <= start) { skipped += chunk.byteLength; continue; }
        if (skipped < start) { chunk = chunk.subarray(start - skipped); skipped = start; }
        if (chunk.byteLength > remaining) chunk = chunk.subarray(0, remaining);
        remaining -= chunk.byteLength;
        controller.enqueue(chunk);
        if (remaining <= 0) { controller.close(); try { await reader.cancel(); } catch {} }
        return;
      }
      controller.close();
    },
    cancel() { return reader.cancel(); },
  });
  return new Response(stream, {
    status: 206,
    headers: {
      'Content-Type': cached.headers.get('content-type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

// URLs firmadas de Supabase caducan: la clave de caché ignora token/firma
// para seguir sirviendo el archivo ya descargado aunque el enlace expire.
function mediaCacheKey(rawUrl) {
  try {
    const u = new URL(rawUrl);
    for (const k of ['token','signature','expires','x-amz-signature','x-amz-expires','x-amz-date']) u.searchParams.delete(k);
    return u.toString();
  } catch { return rawUrl; }
}
async function validCached(cache, rawUrl) {
  const key = mediaCacheKey(rawUrl);
  const hit = await cache.match(key, { ignoreVary: true });
  if (!hit) return null;
  // Una respuesta parcial (206) o vacía en caché rompe el reproductor de la TV.
  if (hit.status !== 200 || hit.headers.get('content-length') === '0') { await cache.delete(key); return null; }
  // Solo se guarda respuesta completa 200; no se lee el archivo entero para
  // validarlo porque eso saturaba memoria/CPU de la TV en cada anuncio.
  return hit;
}
const isMedia = (url, request) =>
  request.destination === 'video' || request.destination === 'image' ||
  /\.(mp4|webm|mov|jpe?g|png|webp|gif|avif)(\?|$)/i.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // Supabase RPC/POST pasa directo, sin caché.
  const url = new URL(request.url);
  // API de Supabase (datos en vivo) nunca se cachea: la programación
  // offline vive en localStorage y los archivos en la caché MEDIA.
  if (/\.supabase\.co$/.test(url.hostname) && url.pathname.startsWith('/rest/')) return;
  if (/\.supabase\.co$/.test(url.hostname) && url.pathname.startsWith('/auth/')) return;

  event.respondWith((async () => {
    try {
      if (request.mode === 'navigate') {
        // Network-first: con red siempre la versión nueva; sin red, la guardada.
        try {
          const res = await fetch(request);
          if (res.ok) { const c = await caches.open(SHELL); await c.put(url.pathname, res.clone()); }
          return res;
        } catch {
          const c = await caches.open(SHELL);
          return (await c.match(url.pathname)) || (await c.match(SCOPE+'tv')) || (await c.match(SCOPE)) || offlineResponse();
        }
      }
      if (isMedia(url, request)) {
        const c = await caches.open(MEDIA);
        let hit = await validCached(c, request.url);
        if (hit) return rangeResponse(request, hit);
        const pending = inFlightMedia.get(mediaCacheKey(request.url));
        if (pending) {
          try { await pending; hit = await validCached(c, request.url); if (hit) return rangeResponse(request, hit); } catch { /* sigue a red */ }
        }
        try {
          const res = await fetch(request);
          // Enlace firmado vencido u otro error: si hay copia, se sirve la copia.
          if (!res.ok && hit) return rangeResponse(request, hit);
          if (res.ok && res.status === 200 && !request.headers.get('range')) await c.put(mediaCacheKey(request.url), res.clone());
          return res;
        } catch (err) {
          if (hit) return rangeResponse(request, hit);
          throw err;
        }
      }
      // Código y estáticos del mismo origen: red primero, caché de respaldo.
      if (url.origin === self.location.origin) {
        try {
          const res = await fetch(request);
          if (res.ok) { const c = await caches.open(RUNTIME); await c.put(request, res.clone()); }
          return res;
        } catch {
          const c = await caches.open(RUNTIME);
          return (await c.match(request)) || (await (await caches.open(SHELL)).match(request)) ||
            new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      }
      // Fuentes y terceros: caché primero (tipografía disponible sin red).
      const c = await caches.open(RUNTIME);
      const hit = await c.match(request);
      if (hit) return hit;
      const res = await fetch(request);
      if (res.ok || res.type === 'opaque') await c.put(request, res.clone());
      return res;
    } catch {
      return offlineResponse();
    }
  })());
});
