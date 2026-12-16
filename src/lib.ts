import { createClient } from '@supabase/supabase-js'
export type Branch={id:string;slug:string;name:string;address:string;phone:string;whatsapp:string;maps_url:string;photo_url:string;hours:Record<string,string[][]>;closures:string[]}
export type Screen={id:string;branch_id:string;name:string;rotation:number;last_seen_at:string|null;current_ad_title:string;reload_requested_at:string|null}
export type ZoneKind='empty'|'image'|'video'|'qr'|'text'|'live'|'welcome'
export type LiveConfig={logo:boolean;branch:boolean;time:boolean;date:boolean;open:boolean;countdown:boolean;countdown_label:string;countdown_date:string;notice:boolean;notice_text:string;whatsapp:boolean;redazul:boolean;redazul_text:string;weather:boolean}
export const defaultLive=():LiveConfig=>({logo:true,branch:true,time:true,date:true,open:true,countdown:false,countdown_label:'Aniversario OBS',countdown_date:'2027-03-17',notice:false,notice_text:'Pregunta por envío a domicilio',whatsapp:true,redazul:false,redazul_text:'Red Azul: pregunta por tus puntos',weather:false})
export type Zone={id:string;name:string;x:number;y:number;w:number;h:number;kind:ZoneKind;title?:string;body?:string;link_url?:string;media_url?:string;media_path?:string;live?:LiveConfig;duration_seconds?:number;fit?:'contain'|'cover';focus?:string;audio?:boolean;volume?:number}
export type Design={template:string;zones:Zone[]}
export type Ad={id:string;kind:'image'|'video'|'qr';title:string;body:string;link_url:string;media_url:string;media_path:string;layout:'completa'|'franja';design?:Design|null;duration_seconds:number;sort_order:number;paused:boolean;starts_on:string|null;ends_on:string|null;deleted_at:string|null;branch_ids?:string[]}
export const TEMPLATES:{id:string;name:string;zones:[string,number,number,number,number][]}[]=[
 {id:'completa',name:'Completa',zones:[['Pantalla completa',0,0,1080,1920]]},
 {id:'franja',name:'Con franja OBS',zones:[['Contenido',0,0,1080,1560],['Franja OBS',0,1560,1080,360]]},
 {id:'tres',name:'3 zonas tipo Farmacias',zones:[['Marca',0,0,1080,240],['Contenido',0,240,1080,1320],['Capa viva',0,1560,1080,360]]},
 {id:'principal-qr',name:'Principal + QR',zones:[['Principal',0,0,1080,1248],['Módulo QR',0,1248,1080,672]]},
 {id:'dos',name:'Dos mitades',zones:[['Arriba',0,0,1080,960],['Abajo',0,960,1080,960]]},
 {id:'principal-dos',name:'Principal + 2 módulos',zones:[['Principal',0,0,1080,960],['Módulo izquierdo',0,960,540,600],['Módulo derecho',540,960,540,600],['Capa viva',0,1560,1080,360]]},
 {id:'cuadricula',name:'Cuadrícula 2×2',zones:[['Arriba izquierda',0,0,540,960],['Arriba derecha',540,0,540,960],['Abajo izquierda',0,960,540,960],['Abajo derecha',540,960,540,960]]},
 {id:'columnas',name:'Dos columnas + capa viva',zones:[['Columna izquierda',0,0,540,1560],['Columna derecha',540,0,540,1560],['Capa viva',0,1560,1080,360]]},
]
export function designFromTemplate(id:string,old?:Design|null):Design{const t=TEMPLATES.find(x=>x.id===id)||TEMPLATES[1];return{template:t.id,zones:t.zones.map(([name,x,y,w,h],i)=>({...(old?.zones[i]||{}),id:old?.zones[i]?.id||`z${i+1}`,name,x,y,w,h,kind:old?.zones[i]?.kind||(name.includes('Capa viva')||name.includes('Franja')?'live':name==='Marca'?'text':'empty'),title:old?.zones[i]?.title||(name==='Marca'?'OBS Soluciones':''),body:old?.zones[i]?.body||(name==='Marca'?'Pinturas Osel · Sika · Panel Rey':''),link_url:old?.zones[i]?.link_url||'',media_url:old?.zones[i]?.media_url||'',media_path:old?.zones[i]?.media_path||'',live:{...defaultLive(),...(old?.zones[i]?.live||{})}}))}}
export const BRANCH_SEED:[string,string][]=[['lazaro-cardenas','Lázaro Cárdenas'],['la-mira','La Mira'],['guacamayas','Guacamayas'],['patzcuaro','Pátzcuaro'],['altozano','Altozano'],['villadiego','Villadiego'],['periferico','Periférico'],['uriangato','Uriangato'],['zamora','Zamora'],['san-miguel','San Miguel de Allende'],['zihuatanejo','Zihuatanejo']]
export const defaultHours=()=>({mon:[['08:00','14:00'],['16:00','18:00']],tue:[['08:00','14:00'],['16:00','18:00']],wed:[['08:00','14:00'],['16:00','18:00']],thu:[['08:00','14:00'],['16:00','18:00']],fri:[['08:00','14:00'],['16:00','18:00']],sat:[['08:00','14:00']],sun:[] as string[][]})
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined
const anon=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined
export const supabase=url&&anon?createClient(url,anon):null
export const configured=Boolean(supabase)
export function mxNow(){return new Date(new Date().toLocaleString('en-US',{timeZone:'America/Mexico_City'}))}
export function mxDate(){const d=mxNow();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export function openState(b:Branch){const d=mxNow();if((b.closures||[]).includes(mxDate()))return{open:false,label:'Cerrado hoy'};const keys=['sun','mon','tue','wed','thu','fri','sat'];const ranges=b.hours?.[keys[d.getDay()]]||[];const mins=d.getHours()*60+d.getMinutes();for(const [a,z] of ranges){const [ah,am]=a.split(':').map(Number),[zh,zm]=z.split(':').map(Number);if(mins>=ah*60+am&&mins<zh*60+zm)return{open:true,label:`Abierto hasta ${z}`};if(mins<ah*60+am)return{open:false,label:`Abre ${a}`}}return{open:false,label:'Cerrado'}}
export function timeLabel(){return new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}).format(new Date())}
export function adState(a:Ad){const t=mxDate();if(a.paused)return'Pausado';if(a.ends_on&&a.ends_on<t)return'Vencido';if(a.starts_on&&a.starts_on>t)return'Programado';return'Al aire'}
export function validateFile(f:File){if(f.size>50*1024*1024)return'El archivo pesa más de 50 MB. Expórtalo más ligero o recórtalo y vuelve a subirlo.';if(f.type.startsWith('video/')&&f.type!=='video/mp4')return'El video debe ser MP4 H.264. Conviértelo a MP4 y vuelve a subirlo.';if(!f.type.startsWith('image/')&&f.type!=='video/mp4')return'Sube una imagen JPG/PNG/WebP o un video MP4 H.264.';return''}

export function zoneHasContent(z:Zone){if(z.kind==='image'||z.kind==='video')return Boolean(z.media_url);if(z.kind==='qr')return Boolean(z.title?.trim()&&z.link_url?.trim());if(z.kind==='text')return Boolean(z.title?.trim()||z.body?.trim());return z.kind==='live'||z.kind==='welcome'}
export function emptyZones(a:Ad){return (a.design?.zones||[]).filter(z=>!zoneHasContent(z))}
export function longestVideoDuration(a:Ad){const ds=(a.design?.zones||[]).filter(z=>z.kind==='video').map(z=>Number(z.duration_seconds||0));return ds.length?Math.max(1,...ds):0}
const canon=(v:any):any=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):typeof v==='number'?Number(v):v
function adPayload(a:any){const {branch_ids,created_at,updated_at,deleted_at,...rest}=a;return canon(rest)}
export function draftSignature(ads:Ad[]){return JSON.stringify(ads.filter(a=>!a.deleted_at&&!a.paused).flatMap(a=>(a.branch_ids||[]).map(branch_id=>({ad_id:a.id,branch_id,payload:adPayload(a)}))).sort((x,y)=>`${x.branch_id}:${x.payload.sort_order}:${x.ad_id}`.localeCompare(`${y.branch_id}:${y.payload.sort_order}:${y.ad_id}`)))}
export function publishedSignature(rows:any[]){return JSON.stringify(rows.map(r=>({ad_id:r.ad_id,branch_id:r.branch_id,payload:adPayload(r.payload||{})})).sort((x,y)=>`${x.branch_id}:${x.payload.sort_order}:${x.ad_id}`.localeCompare(`${y.branch_id}:${y.payload.sort_order}:${y.ad_id}`)))}

export type ZoneClass='completa'|'media'|'cuarto'|'franja'
export const zoneClass=(z:Zone):ZoneClass=>z.h<=420?'franja':z.w>=900&&z.h>=1500?'completa':z.w<=600||z.h<700?'cuarto':'media'
export type LiveLayout='fila'|'columna'|'panel'|'cuadro'
export const liveLayout=(z:Zone):LiveLayout=>z.h<=420?'fila':z.w>=900?'panel':z.h<760?'cuadro':'columna'
export const liveFits=(z:Zone)=>z.w>=360&&z.h>=240
export function allowedKinds(z:Zone):ZoneKind[]{const k:ZoneKind[]=['image','video','text'];if(z.h>=600)k.push('qr');if(z.w>=900&&z.h>=1100)k.push('welcome');if(liveFits(z))k.push('live');return k}
export const textLimits=(z:Zone)=>({title:zoneClass(z)==='completa'?64:zoneClass(z)==='media'?48:32,body:zoneClass(z)==='completa'?180:zoneClass(z)==='media'?120:70})
