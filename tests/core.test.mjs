import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs'
const sql=fs.readFileSync(new URL('../supabase/migrations/202612160001_fase1.sql',import.meta.url),'utf8')
import {estimateTextWidth,fitFontSize,fitWrappedFontSize,liveRowLayout,livePremium as awaitImportFit} from '../src/fit.ts'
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
test('Etapa4 TV pantalla completa, sin reload, wake lock y audio',()=>{assert.match(app,/Iniciar pantalla completa/);assert.match(app,/autoFocus/);assert.doesNotMatch(app,/location\.reload/);assert.match(app,/fullscreenchange/);assert.match(app,/visibilitychange/);assert.match(app,/wakeLock/);assert.match(app,/obs_tv_program/);assert.match(app,/tvPreload/);assert.match(app,/Reproducir con audio en la TV/);assert.match(app,/zone\.audio/);assert.match(app,/audioUnlocked/)})

test('Fase1.3 zona viva editable sin Open-Meteo',()=>{assert.match(app,/Zona viva · elige qué se ve/);assert.match(app,/Cuenta regresiva/);assert.match(app,/Clima por configurar/);assert.doesNotMatch(app,/api\.open-meteo/i);assert.match(app,/LiveView/)})

const sql3=fs.readFileSync(new URL('../supabase/migrations/202612160003_etapa1_errores_graves.sql',import.meta.url),'utf8')
const lib=fs.readFileSync(new URL('../src/lib.ts',import.meta.url),'utf8')
const css=fs.readFileSync(new URL('../src/styles.css',import.meta.url),'utf8')
test('Etapa1 publish where',()=>assert.match(sql3,/delete from published_items where id is not null/))
test('Etapa1 TV solo invalid borra credencial',()=>{assert.equal((app.match(/removeItem\('obs_tv_credential'\)/g)||[]).length,1);assert.match(app,/data\.status==='invalid'\)\{localStorage\.removeItem/);assert.match(app,/if\(error\|\|!data\?\.status\)return/)})
test('Etapa1 video duracion y vacios',()=>{assert.match(app,/duration_seconds=f\.type==='video\/mp4'\?await videoDuration/);assert.match(lib,/longestVideoDuration/);assert.match(app,/empty\.length>0/);assert.doesNotMatch(app,/zoneEmpty/)})
test('Etapa1 giro y preview publicada',()=>{assert.match(css,/\.stage\.rotated\{width:min\(100vh,56\.25vw\)/);assert.match(app,/Contenido publicado de/);assert.doesNotMatch(app,/window\.open\('\/tv'/)})
test('Etapa1 publicar tras recargar y errores',()=>{assert.match(app,/draftSignature\(ads\)!==publishedSignature\(published\)/);assert.match(app,/published_items/);assert.match(app,/No se pudo ordenar/);assert.match(app,/No se pudo subir la foto/)})
test('Etapa2 Stage unico px sin vw cqw media dentro',()=>{const stage=css.slice(css.indexOf('Etapa 2 · Stage'),css.indexOf('.previewStage{position:relative;width:min(100%,380px)'));assert.match(app,/function Stage/);assert.match(stage,/width:1080px;height:1920px/);assert.match(stage,/transform.*scale/);assert.doesNotMatch(stage,/\dvw|\dvh|cqw|@media|clamp\(/);assert.match(lib,/allowedKinds/);assert.match(app,/textLimits\(zone\)/);assert.match(app,/stage-test/)})

test('Etapa3 editor OptiSigns',()=>{assert.match(app,/editorSheet3/);assert.match(app,/Deshacer/);assert.match(app,/Rehacer/);assert.match(app,/Ver en pantalla completa/);assert.match(app,/useState\(false\).*showMeasures|showMeasures.*useState\(false\)/s);assert.match(app,/Reproducir ciclo/);assert.match(app,/Previsualizar sucursal/);assert.match(app,/>Ajustar</);assert.match(app,/>Rellenar</);assert.match(app,/onDrop/);assert.match(app,/Guardar y publicar cambios/);assert.match(css,/editorBody\{flex:1;min-height:0;display:grid/);assert.match(css,/@media\(max-width:900px\)/)})
test('Etapa2 correccion zonas angostas y modulo QR caben',()=>{assert.match(lib,/z\.w<=600\|\|z\.h<700\?'cuarto'/);assert.match(css,/zoneQr\.size-cuarto\.narrow \.zoneQrImg\{width:240px/);assert.match(css,/zoneQr\.size-media \.zoneQrImg\{width:380px/);assert.match(css,/zoneText\.size-franja\{flex-direction:column/);assert.match(app,/zone\.w<=600\?' narrow'/)})
test('Etapa3 ciclo media corporativa y franja max3 sin truncar',()=>{assert.match(app,/zoneMediaBackdrop/);assert.match(css,/zoneMediaWrap\{[^}]*#0A1E4A/);assert.match(css,/liveLuxury \.liveStatus i\{[^}]*background:#0066ff/);assert.doesNotMatch(app,/cfg\.date&&dato/);assert.match(app,/cfg\.date\?\{label:'Hoy',value:fecha\.replace/);assert.match(css,/liveDato\{[^}]*white-space:normal;overflow:visible/)})
test('Etapa3 franja 3 columnas sin encimar WhatsApp con Abierto',()=>{assert.match(css,/\.obsStage \.strip\{display:grid;grid-template-columns:200px minmax\(0,1fr\) 248px/);assert.match(css,/\.liveCenter\{grid-column:2;min-width:0;max-width:100%;overflow:hidden\}/);assert.match(css,/\.strip>strong\{grid-column:3;width:248px/);assert.match(css,/\.strip>strong\{width:272px;max-width:272px/);assert.match(css,/liveDato\{max-width:100%;font-size:42px[^}]*overflow-wrap:anywhere/)})

test('Etapa3 estado Abierto completo dentro del lienzo, px fijos sin cqw',()=>{assert.match(css,/\.strip>strong\{width:272px;max-width:272px;min-width:0;font-size:34px!important/);assert.match(css,/\.strip\.compact>strong\{width:232px;max-width:232px;font-size:30px!important/);assert.match(css,/\.strip \.liveDato\{font-size:42px!important/)})
test('Capa viva premium lv2: libre por zona, hora corta, nada cortado en 21 zonas',()=>{
 assert.match(app,/lv2Stack/);assert.match(app,/lv2Fila/);assert.match(app,/livePremium\(zone\.w,zone\.h\)/)
 assert.doesNotMatch(app,/liveLuxury|liveEditorial|liveStack liveLuxury/)
 const lv2=css.slice(css.indexOf('Capa viva premium por zona (lv2)'))
 assert.match(lv2,/background:#fff;color:#0A1E4A/);assert.match(lv2,/font-family:Montserrat/)
 assert.doesNotMatch(lv2,/cqw|vw|vh|clamp\(|linear-gradient|radial-gradient|liveGlow/)
 const livePremium=awaitImportFit
 const tplBlock=lib.slice(lib.indexOf('export const TEMPLATES'),lib.indexOf('export function designFromTemplate'))
 const zones=[...tplBlock.matchAll(/\['([^']+)',\d+,\d+,(\d+),(\d+)\]/g)].map(m=>({name:m[1],w:+m[2],h:+m[3]}))
 assert.equal(zones.length,21)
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
 assert.equal(zones.length,21,'8 plantillas, 21 zonas')
 const statuses=[['Abierto','hasta 18:00'],['Cerrado','hoy'],['Abre','16:00']]
 for(const z of zones){
  assert.ok(z.w>=360&&z.h>=240,`${z.name} admite capa viva`)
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
