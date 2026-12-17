// Clima por sucursal (WeatherAPI, uso comercial). La llave vive SOLO como
// secreto de Supabase: WEATHERAPI_KEY. Nunca va al navegador ni a la TV.
// Desplegar: supabase functions deploy clima  (o panel Supabase > Edge Functions)
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("WEATHERAPI_KEY");
  if (!key) return Response.json({ error: "clima por configurar" }, { status: 503, headers: cors });
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return Response.json({ error: "falta ciudad" }, { status: 400, headers: cors });
  const r = await fetch(`https://api.weatherapi.com/v1/current.json?key=${key}&q=${encodeURIComponent(q)}&lang=es`);
  if (!r.ok) return Response.json({ error: "fuente no disponible" }, { status: 502, headers: cors });
  const j = await r.json();
  return Response.json({
    city: q.split(',')[0].trim(),
    temp_c: j.current?.temp_c,
    condition: j.current?.condition?.text || "",
    updated_at: j.current?.last_updated || new Date().toISOString(),
  }, { headers: { ...cors, "Cache-Control": "public, max-age=1800" } });
});
