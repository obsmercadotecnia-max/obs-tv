import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
const sql=fs.readFileSync(new URL('../supabase/migrations/202612160001_fase1.sql',import.meta.url),'utf8')
import {estimateTextWidth,fitFontSize,fitWrappedFontSize,liveRowLayout,livePremium as awaitImportFit,fitDateSize,wrappedLines,LONGEST_DATE,welcomePremium,WELCOME_LONGEST} from '../src/fit.ts'
test('RLS y sin service_role',()=>{assert.match(sql,/enable row level security/);assert.doesNotMatch(sql,/service_role/)})
test('11 sucursales',()=>{for(const s of ['lazaro-cardenas','zihuatanejo','san-miguel'])assert.match(sql,new RegExp(s))})
test('TV solo RPC',()=>{assert.match(sql,/tv_get_program/);assert.match(sql,/tv_heartbeat/)})

const sql11=fs.readFileSync(new URL('../supabase/migrations/202612160002_fase1_1.sql',import.meta.url),'utf8')
test('Fase1.1 pgcrypto y diseño',()=>{assert.match(sql11,/extensions\.digest/);assert.match(sql11,/add column if not exists design/)} )
const app=fs.readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8')
test('editor y codigo digitos',()=>{assert.match(app,/editorSheet3/);assert.match(app,/codeDigits/);assert.doesNotMatch(app,/pair\?\.code\|\|'······'/)})

const main=fs.readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8')
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')
const sw=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8')
test('Etapa4 SW versionado solo en /tv, nunca respuestas vacías',()=>{assert.match(main,/serviceWorker\.register\(import\.meta\.env\.BASE_URL\+'sw\.js'/);assert.match(main,/#\/tv/);assert.match(sw,/obs-carteleria-shell-/);assert.match(sw,/obs-carteleria-media-/);assert.match(sw,/offlineResponse/);assert.match(sw,/Content-Range/);assert.match(sw,/CACHE_MEDIA/);assert.doesNotMatch(index,/manifest/)})
test('Etapa4 TV pantalla completa, sin reload, wake lock y audio',()=>{assert.match(app,/Iniciar pantalla completa/);assert.match(app,/autoFocus/);assert.doesNotMatch(app,/location\.reload/);assert.match(app,/fullscreenchange/);assert.match(app,/visibilitychange/);assert.match(app,/wakeLock/);assert.match(app,/obs_tv_program/);assert.match(app,/downloadProgramComplete/);assert.match(app,/tvLayer/);assert.match(app,/Reproducir con audio en la TV/);assert.match(app,/zone\.audio/);assert.match(app,/audioUnlocked/)})

test('Fase1.3 zona viva editable sin Open-Meteo',()=>{assert.match(app,/Zona viva · elige qué se ve/);assert.match(app,/Cuenta regresiva/);assert.match(app,/Clima por configurar/);assert.doesNotMatch(app,/api\.open-meteo/i);assert.match(app,/LiveView/)})

const sql3=fs.readFileSync(new URL('../supabase/migrations/202612160003_etapa1_errores_graves.sql',import.meta.url),'utf8')
const lib=fs.readFileSync(new URL('../src/lib.ts',import.meta.url),'utf8')
const css=fs.readFileSync(new URL('../src/styles.css',import.meta.url),'utf8')
const media=fs.readFileSync(new URL('../src/media.ts',import.meta.url),'utf8')
test('Etapa1 publish where',()=>assert.match(sql3,/delete from published_items where id is not null/))
test('Etapa1 TV solo invalid borra credencial',()=>{assert.match(app,/data\.status==='invalid'\)\{credentialRef\.current='';setCredential\(''\);safeStorageRemove\(browserStorage\(\),TV_CREDENTIAL_KEY\)/);assert.match(app,/if\(error\|\|!data\?\.status\)\{setSyncStatus/);assert.doesNotMatch(app,/if\(error\|\|!data\?\.status\)\{[^}]*safeStorageRemove/)})
test('Etapa1 video duracion y vacios',()=>{assert.match(app,/prepareVideoForTv/);assert.match(app,/duration_seconds:prepared\.duration/);assert.match(lib,/longestVideoDuration/);assert.match(app,/empty\.length>0/);assert.doesNotMatch(app,/zoneEmpty/)})
test('Etapa1 giro y preview publicada',()=>{assert.match(css,/\.stage\.rotated\{width:min\(100vh,56\.25vw\)/);assert.match(app,/Contenido publicado de/);assert.doesNotMatch(app,/window\.open\('\/tv'/)})
test('Etapa1 publicar tras recargar y errores',()=>{assert.match(app,/draftSignature\(ads\)!==publishedSignature\(published\)/);assert.match(app,/published_items/);assert.match(app,/No se pudo ordenar/);assert.match(app,/No se pudo subir la foto/)})
test('Etapa2 Stage unico px sin vw cqw media dentro',()=>{const stage=css.slice(css.indexOf('Etapa 2 · Stage'),css.indexOf('.previewStage{position:relative;width:min(100%,380px)'));assert.match(app,/function Stage/);assert.match(stage,/width:1080px;height:1920px/);assert.match(stage,/transform.*scale/);assert.doesNotMatch(stage,/\dvw|\dvh|cqw|@media|clamp\(/);assert.match(lib,/allowedKinds/);assert.match(app,/textLimits\(zone\)/);assert.match(app,/stage-test/)})

test('Etapa3 editor OptiSigns',()=>{assert.match(app,/editorSheet3/);assert.match(app,/Deshacer/);assert.match(app,/Rehacer/);assert.match(app,/Ver en pantalla completa/);assert.match(app,/useState\(false\).*showMeasures|showMeasures.*useState\(false\)/s);assert.match(app,/Reproducir ciclo/);assert.match(app,/Previsualizar sucursal/);assert.match(app,/>Ajustar</);assert.match(app,/>Rellenar</);assert.match(app,/onDrop/);assert.match(app,/Guardar y publicar cambios/);assert.match(css,/editorBody\{flex:1;min-height:0;display:grid/);assert.match(css,/@media\(max-width:900px\)/)})
test('Etapa2 correccion zonas angostas y modulo QR caben',()=>{assert.match(lib,/z\.w<=600\|\|z\.h<700\?'cuarto'/);assert.match(css,/zoneQr\.size-cuarto\.narrow \.zoneQrImg\{width:240px/);assert.match(css,/zoneQr\.size-media \.zoneQrImg\{width:380px/);assert.match(css,/zoneText\.size-franja\{flex-direction:column/);assert.match(app,/zone\.w<=600\?' narrow'/)})
test('Etapa3 ciclo media corporativa y franja max3 sin truncar',()=>{assert.match(app,/zoneMediaBackdrop/);assert.match(css,/zoneMediaWrap\{[^}]*#0A1E4A/);assert.match(css,/liveLuxury \.liveStatus i\{[^}]*background:#0066ff/);assert.doesNotMatch(app,/cfg\.date&&dato/);assert.match(app,/cfg\.date\?\{label:'Hoy',value:fecha\.replace/);assert.match(css,/liveDato\{[^}]*white-space:normal;overflow:visible/)})
test('Etapa3 franja 3 columnas sin encimar WhatsApp con Abierto',()=>{assert.match(css,/\.obsStage \.strip\{display:grid;grid-template-columns:200px minmax\(0,1fr\) 248px/);assert.match(css,/\.liveCenter\{grid-column:2;min-width:0;max-width:100%;overflow:hidden\}/);assert.match(css,/\.strip>strong\{grid-column:3;width:248px/);assert.match(css,/\.strip>strong\{width:272px;max-width:272px/);assert.match(css,/liveDato\{max-width:100%;font-size:42px[^}]*overflow-wrap:anywhere/)})

test('Etapa3 estado Abierto completo dentro del lienzo, px fijos sin cqw',()=>{assert.match(css,/\.strip>strong\{width:272px;max-width:272px;min-width:0;font-size:34px!important/);assert.match(css,/\.strip\.compact>strong\{width:232px;max-width:232px;font-size:30px!important/);assert.match(css,/\.strip \.liveDato\{font-size:42px!important/)})
test('Capa viva premium lv2: libre por zona, hora corta, nada cortado en 40 zonas',()=>{
 assert.match(app,/lv2Stack/);assert.match(app,/lv2Fila/);assert.match(app,/livePremium\(zone\.w,zone\.h\)/)
 assert.doesNotMatch(app,/liveLuxury|liveEditorial|liveStack liveLuxury/)
 const lv2=css.slice(css.indexOf('Capa viva premium por zona (lv2)'),css.indexOf('1.7.2 · dos capas'))
 assert.match(lv2,/background:#fff;color:#0A1E4A/);assert.match(lv2,/font-family:Montserrat/)
 assert.doesNotMatch(lv2,/cqw|vw|vh|clamp\(|linear-gradient|radial-gradient|liveGlow/)
 const livePremium=awaitImportFit
 const tplBlock=lib.slice(lib.indexOf('export const TEMPLATES'),lib.indexOf('export function designFromTemplate'))
 const zones=[...tplBlock.matchAll(/\['([^']+)',\d+,\d+,(\d+),(\d+)\]/g)].map(m=>({name:m[1],w:+m[2],h:+m[3]}))
 assert.equal(zones.length,40,'8 verticales (21 zonas) + 8 horizontales (19 zonas)')
 for(const z of zones){
  const L=livePremium(z.w,z.h)
  // hora corta + sufijo pequeño cabe con margen de seguridad del 8%
  const horaW=estimateTextWidth('12:59',L.timeSize)*1.08+L.suffixSize*2.6+16
  assert.ok(horaW<=(L.mode==='fila'?L.centerW:L.availW),`${z.name} ${z.w}x${z.h} hora cabe: ${Math.round(horaW)}`)
  assert.ok(L.logoW<=L.availW,`${z.name} logo contenido`)
  assert.ok(estimateTextWidth('Abierto',L.statusSize)*1.08+44<=(L.mode==='fila'?L.statusW:L.availW),`${z.name} estado cabe`)
  assert.ok(estimateTextWidth('hasta 18:00',L.detailSize,600)*1.08+44<=(L.mode==='fila'?L.statusW:L.availW),`${z.name} detalle cabe`)
  assert.ok(L.timeSize>=64,`${z.name} hora protagonista ${L.timeSize}`)
  assert.ok(L.statusSize>=38,`${z.name} estado legible ${L.statusSize}`)
  if(L.mode==='stack')assert.ok(L.totalH<=z.h,`${z.name} alto total ${L.totalH}<=${z.h}`)
  else assert.ok(L.pad*2+L.logoW+L.centerW+L.statusW+L.gap*2<=z.w+1,`${z.name} columnas contenidas`)
 }
})

test('Matriz capa viva: todas las plantillas y zonas, hora visible sin truncar ni encimar',()=>{
 const lib=fs.readFileSync(new URL('../src/lib.ts',import.meta.url),'utf8')
 const tplBlock=lib.slice(lib.indexOf('export const TEMPLATES'),lib.indexOf('export function designFromTemplate'))
 const zones=[...tplBlock.matchAll(/\['([^']+)',\d+,\d+,(\d+),(\d+)\]/g)].map(m=>({name:m[1],w:+m[2],h:+m[3]}))
 assert.equal(zones.length,40,'16 plantillas, 40 zonas')
 const statuses=[['Abierto','hasta 18:00'],['Cerrado','hoy'],['Abre','16:00']]
 for(const z of zones){
  if(z.h<240)continue // Marca horizontal 1920x180: texto, no capa viva
  const layout=z.h<=420?'fila':z.w>=900?'panel':z.h<760?'cuadro':'columna'
  let horaSize,statusSize,secAvail
  if(layout==='fila'){
   const L=liveRowLayout(z.w,z.h,true,true)
   assert.ok(L.padX*2+L.logoW+L.statusW+L.gap*2+L.centerW<=z.w+1,`${z.name} columnas contenidas`)
   horaSize=fitFontSize('12:59',Math.max(120,L.centerTextW-96),z.h<=280?76:118,34)
   assert.ok(estimateTextWidth('12:59',horaSize)+96<=L.centerTextW+96)
   statusSize=Math.min(...statuses.map(([m])=>fitFontSize(m,L.statusTextW,z.h<=280?42:48,28)))
   secAvail=L.centerTextW
  }else{
   const wide=z.w>=900,compact=layout==='cuadro',big=wide&&z.h>=1400
   const pad=compact?44:wide?72:56,avail=z.w-pad*2
   horaSize=fitFontSize('12:59 p.m.',avail,big?176:wide?150:compact?76:104,30)
   assert.ok(estimateTextWidth('12:59 p.m.',horaSize)<=avail,`${z.name} hora cabe`)
   statusSize=Math.min(...statuses.map(([m])=>fitFontSize(m,avail-30,wide?46:compact?38:42,28)))
   secAvail=avail
  }
  assert.ok(horaSize>=60,`${z.name} ${z.w}x${z.h} hora protagonista: ${horaSize}px`)
  assert.ok(statusSize>=36,`${z.name} ${z.w}x${z.h} estado legible: ${statusSize}px`)
  for(const dato of ['Miércoles 16 de diciembre','San Miguel de Allende','443 471 9644','Pregunta por envío a domicilio'])
   assert.ok(fitWrappedFontSize(dato,secAvail,32,2,22,600)>=22,`${z.name} dato secundario cabe: ${dato}`)
 }
})

test('Video TV: autoplay silencioso, sin icono, ended/error/atasco avanza',()=>{
 assert.match(app,/function VideoZone/)
 assert.match(app,/videoPool/);assert.match(app,/bufferedAhead/);assert.match(app,/prerolled/)
 assert.match(app,/webkit-playsinline/)
 assert.match(app,/addEventListener\('ended',onEndedEv\)/);assert.match(app,/requestVideoFrameCallback/)
 assert.match(app,/addEventListener\('error',onErrorEv\)/)
 assert.match(app,/buffering\?15000:6000/)
 assert.match(app,/onError=\{isActive\?handlePlaybackError/);assert.match(app,/onEnded=\{isActive\?advance:undefined\}/)
 assert.doesNotMatch(app,/v\.load\(\)|retrySrc|obs_retry/)
 assert.match(app,/playSignal/)
 assert.match(css,/\.videoPlayer\{[^}]*opacity:0/)
 assert.match(css,/::-webkit-media-controls-start-playback-button\{display:none!important/)
 assert.doesNotMatch(app,/tvPreload/)
 assert.match(app,/Video no compatible con esta pantalla/)
 assert.match(media,/getCodecParameterString/);assert.match(media,/profile!==0x64/);assert.doesNotMatch(media,/hev1\|hvc1/)
 assert.doesNotMatch(app,/await cacheProgramMedia/)
})
test('SW video: caché v7, rangos, URL firmada caducada no bloquea',()=>{
 assert.match(sw,/v16-editor-centrado-clima/);assert.match(sw,/GET_VERSION/)
 assert.match(sw,/mediaCacheKey/)
 assert.match(sw,/validCached/)
 assert.match(sw,/hit\.status !== 200/)
 assert.doesNotMatch(sw,/status: 416/)
 assert.match(sw,/cache: 'reload'/)
})

test('Video estable: watchdog 5 reintentos, precarga secuencial, estado en Pantallas',()=>{
 assert.match(app,/reintentando \$\{state\.current\.retries\}\/5/)
 assert.doesNotMatch(app,/obs_retry=|v\.load\(\)/)
 assert.match(app,/downloadProgramComplete/);assert.match(app,/tvLayer/)
 assert.match(app,/cacheOneMedia/)
 assert.match(app,/branchChanged/);assert.match(app,/isCompatTv/);assert.match(app,/Cambiar sucursal \/ nuevo código/);assert.doesNotMatch(app,/program\?\.branch\|\|demoBranches\[0\]/)
 assert.doesNotMatch(app,/cacheProgramMedia/)
 assert.doesNotMatch(app,/tvPreload/)
 assert.match(app,/onPlaybackStatus/)
 assert.match(app,/Video: \$\{status\}/)
 assert.match(app,/playbackStatus/)
 assert.match(app,/obs_tv_playback_log/)
 assert.match(app,/welcomeUntil/)
 assert.match(app,/Solo se permite un video por anuncio/)
 assert.match(sw,/inFlightMedia/)
 assert.match(sw,/blob\.slice/)
 assert.doesNotMatch(sw,/cached\.clone\(\)\.blob\(\)/)
})

const templates=[...lib.matchAll(/\{id:'([^']+)',name:'([^']+)',orientation:'(vertical|horizontal)',width:(\d+),height:(\d+),zones:\[(.*?)\]\}/g)]
 .map(m=>({id:m[1],name:m[2],orientation:m[3],width:+m[4],height:+m[5],
  zones:[...m[6].matchAll(/\['([^']+)',(\d+),(\d+),(\d+),(\d+)\]/g)].map(z=>({name:z[1],x:+z[2],y:+z[3],w:+z[4],h:+z[5]}))}))
test('Horizontal 1920x1080: plantillas cubren el lienzo exacto, sin desborde ni traslape',()=>{
 assert.equal(templates.length,16)
 assert.equal(templates.filter(t=>t.orientation==='vertical').length,8)
 assert.equal(templates.filter(t=>t.orientation==='horizontal').length,8)
 for(const t of templates){
  const [W,H]=t.orientation==='horizontal'?[1920,1080]:[1080,1920]
  assert.deepEqual([t.width,t.height],[W,H],t.id)
  assert.equal(t.zones.reduce((a,z)=>a+z.w*z.h,0),W*H,`${t.id} cubre todo el lienzo`)
  for(const z of t.zones)assert.ok(z.x>=0&&z.y>=0&&z.x+z.w<=W&&z.y+z.h<=H,`${t.id}/${z.name} dentro del lienzo`)
  for(let i=0;i<t.zones.length;i++)for(let j=i+1;j<t.zones.length;j++){
   const a=t.zones[i],b=t.zones[j]
   assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,`${t.id}: ${a.name} no se traslapa con ${b.name}`)
  }
 }
 // Sin SQL nuevo: la orientación viaja en el JSON design; layout sigue completa/franja.
 assert.match(lib,/orientation:t\.orientation,width:t\.width,height:t\.height/)
 assert.match(app,/id==='h-completa'\?'completa':'franja'/)
 assert.match(app,/Horizontal 1920×1080/);assert.match(app,/TEMPLATES\.filter\(t=>t\.orientation===orientation\)/)
 assert.match(app,/function Stage\(\{children,width=1080,height=1920\}/)
 assert.match(app,/effectiveRotation=horizontal\?0:\(rotation===270\?270:90\)/)
 assert.match(app,/tvStageBox \$\{horizontal\?'horizontal'/)
 assert.match(css,/\.tvStageBox\.horizontal\{width:min\(100vw,177\.78vh\);aspect-ratio:16\/9\}/)
 assert.match(css,/\.previewStage3\.horizontal/)
 assert.match(app,/Automático · vertical 90° \/ horizontal 0°/);assert.match(app,/270° fijo · vertical/)
})
test('Fecha completa sin puntos suspensivos en TODAS las zonas (vertical y horizontal)',()=>{
 assert.equal(LONGEST_DATE,'Miércoles 30 de septiembre')
 for(const t of templates)for(const z of t.zones){
  const L=awaitImportFit(z.w,z.h)
  const avail=L.mode==='fila'?Math.max(120,L.centerW-36-104):L.availW
  for(const fecha of ['Miércoles 16 de diciembre',LONGEST_DATE]){
   assert.ok(wrappedLines(fecha,avail,L.dateSize,600)<=2,`${t.id}/${z.name} ${z.w}x${z.h}: "${fecha}" completa en <=2 líneas a ${L.dateSize}px`)
   for(const palabra of fecha.split(' '))
    assert.ok(estimateTextWidth(palabra,L.dateSize,600)<=avail,`${t.id}/${z.name}: "${palabra}" no se parte ni se corta`)
  }
  if(L.mode==='stack')assert.ok(L.totalH<=z.h,`${t.id}/${z.name} alto capa viva ${L.totalH}<=${z.h}`)
  else assert.ok(L.pad*2+L.logoW+L.centerW+L.statusW+L.gap*2<=z.w+1,`${t.id}/${z.name} columnas contenidas`)
 }
 const lv2=css.slice(css.indexOf('Capa viva premium por zona (lv2)'),css.indexOf('1.7.2 · dos capas'))
 assert.doesNotMatch(lv2,/text-overflow:\s*ellipsis/)
 assert.match(lv2,/\.lv2Secondary span\{[^}]*white-space:normal;overflow:visible/)
 assert.match(app,/dato\.label==='Hoy'\?L\.dateSize:L\.datoSize,2,20,600/)
 assert.ok(fitDateSize(302,34,2).lines<=2,'franja vertical angosta: fecha en 2 líneas')
 assert.equal(fitDateSize(1016,40,2).lines,1,'franja horizontal: fecha en 1 línea')
})

test('Bienvenida y capa viva caben en cualquier formato y espacio (40 zonas)',()=>{
 assert.match(lib,/'image','video','text','welcome','live'/)
 assert.match(app,/welcomePremium\(width,height\)/)
 assert.ok(app.includes('<Welcome branch={branch} width={zone.w} height={zone.h}/>'))
 const wc2=css.slice(css.indexOf('Bienvenida premium por zona (wc2)'),css.indexOf('1.7.2 · dos capas'))
 assert.match(wc2,/background:#fff;color:#0A1E4A/)
 assert.doesNotMatch(wc2,/cqw|vw|vh|clamp\(|linear-gradient|radial-gradient|text-overflow|line-clamp/)
 for(const t of templates)for(const z of t.zones){
  const W=welcomePremium(z.w,z.h),L=awaitImportFit(z.w,z.h)
  assert.ok(W.totalH<=z.h,`${t.id}/${z.name} ${z.w}x${z.h} bienvenida alto ${W.totalH}<=${z.h} (${W.mode})`)
  assert.ok(L.totalH<=z.h,`${t.id}/${z.name} capa viva alto ${L.totalH}<=${z.h}`)
  assert.ok(W.logoW<=W.contentW||W.mode==='fila',`${t.id}/${z.name} logo contenido`)
  assert.ok(W.photoW<=z.w&&W.photoH<=z.h,`${t.id}/${z.name} foto contenida`)
  assert.ok(wrappedLines(WELCOME_LONGEST.title,W.contentW,W.titleSize,800)<=3,`${t.id}/${z.name} título completo`)
  for(const palabra of WELCOME_LONGEST.title.split(' '))
   assert.ok(estimateTextWidth(palabra,W.titleSize)<=W.contentW,`${t.id}/${z.name} "${palabra}" no se parte`)
  assert.ok(estimateTextWidth(WELCOME_LONGEST.brands,W.brandSize,600)<=W.contentW+1,`${t.id}/${z.name} marcas completas`)
  const pillAvail=W.mode==='fila'?W.metaW-32:W.contentW
  assert.ok(estimateTextWidth(WELCOME_LONGEST.status,W.pillSize)+76<=pillAvail+1,`${t.id}/${z.name} estado completo`)
  assert.ok(estimateTextWidth(WELCOME_LONGEST.whatsapp,W.pillSize)+76<=pillAvail+1,`${t.id}/${z.name} WhatsApp completo`)
  if(W.showDate)assert.ok(wrappedLines(WELCOME_LONGEST.date,pillAvail,W.dateSize,600)<=2,`${t.id}/${z.name} fecha completa`)
  if(W.showAddress)assert.ok(wrappedLines(WELCOME_LONGEST.address,W.contentW,W.addressSize,600)<=3,`${t.id}/${z.name} dirección completa`)
  if(W.mode==='fila')assert.ok(W.pad*2+W.logoW+W.contentW+W.metaW+W.gap*2<=z.w+1,`${t.id}/${z.name} columnas contenidas`)
 }
 // Caso de la captura: bienvenida en contenido horizontal 1920x780
 const cap=welcomePremium(1920,780);assert.equal(cap.mode,'split');assert.ok(cap.totalH<=780)
 assert.equal(welcomePremium(1920,180).mode,'fila')
 assert.equal(welcomePremium(540,600).mode,'stack')
})
test('Rotación por defecto: vertical 90 en TV horizontal, horizontal 0, editable por pantalla',()=>{
 assert.match(app,/effectiveRotation=horizontal\?0:\(rotation===270\?270:90\)/)
 assert.match(app,/Automático · vertical 90° \/ horizontal 0°/)
 assert.match(app,/<option value="90">90° fijo · vertical<\/option>/)
 assert.match(app,/<option value="270">270° fijo · vertical<\/option>/)
 assert.match(app,/from\('screens'\)\.update\(\{rotation\}\)/)
})


test('1.8.2 editor portal pantalla completa, canvas centrado y ciudad clima sucursal',()=>{
 assert.match(app,/createPortal\(<AdWizard/)
 assert.match(css,/\.modal\.editorModal\{position:fixed!important;inset:0!important;width:100dvw!important;height:100dvh!important/)
 assert.match(css,/\.canvasBox\{container-type:size/)
 assert.match(css,/\.previewStage3\{flex:none;margin:auto;width:min\(100cqw,56\.25cqh\)/)
 assert.match(lib,/altozano:'Morelia, Michoacán'/)
 assert.match(app,/city:cityLabel/)
 assert.doesNotMatch(app,/city:j\.city/)
 const fn=fs.readFileSync(new URL('../supabase/functions/clima/index.ts',import.meta.url),'utf8')
 assert.match(fn,/city: q\.split\(','\)\[0\]\.trim\(\)/)
 assert.doesNotMatch(fn,/j\.location\?\.name/)
})
