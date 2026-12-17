import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import QRCode from 'qrcode'
import {fitFontSize,fitWrappedFontSize,livePremium,welcomePremium} from './fit'
import {Ad,Branch,LiveConfig,Screen,Zone,ZoneKind,defaultLive,TEMPLATES,designFromTemplate,BRANCH_SEED,adState,configured,defaultHours,draftSignature,emptyZones,longestVideoDuration,mxDate,openState,publishedSignature,supabase,timeLabel,validateFile,zoneClass,allowedKinds,textLimits,liveLayout,adSize,designSize,Orientation,weatherQueryForBranch,weatherCityLabel,APP_VERSION,SW_VERSION,LOGO_URL,DIAGNOSTIC_VIDEO_URL,TV_URL,MAX_VIDEO_SECONDS} from './lib'
import {prepareImageForZone,prepareVideoForTv} from './media'
import {browserStorage,pollPairingOnce,readStoredPairing,safeStorageRead,safeStorageRemove,storePairing,TV_CREDENTIAL_KEY,TV_PAIRING_KEY} from './pairing'
import {isCompatTv,currentTvFeatures} from './compat'

const demoBranches:Branch[]=BRANCH_SEED.map(([slug,name],i)=>({id:`demo-${i}`,slug,name,address:'',phone:'',whatsapp:'443 471 9644',maps_url:'',photo_url:'',hours:defaultHours(),closures:[],weather_city:weatherQueryForBranch({slug,name} as Branch)}))
let demoAds:Ad[]=[
{id:'demo-welcome',kind:'qr',title:'Bienvenida',body:'',link_url:'',media_url:'',media_path:'',layout:'completa',design:{...designFromTemplate('completa'),zones:designFromTemplate('completa').zones.map(z=>({...z,kind:'welcome' as ZoneKind}))},duration_seconds:3,sort_order:0,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:demoBranches.map(b=>b.id)},
{id:'demo-qr',kind:'qr',title:'Cotiza por WhatsApp',body:'Escanea y mándanos tu lista de material.',link_url:'https://wa.me/524434719644',media_url:'',media_path:'',layout:'franja',design:{...designFromTemplate('franja'),zones:designFromTemplate('franja').zones.map((z,i)=>i===0?{...z,kind:'qr' as ZoneKind,title:'Cotiza por WhatsApp',body:'Escanea y mándanos tu lista de material.',link_url:'https://wa.me/524434719644'}:z)},duration_seconds:3,sort_order:1,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:demoBranches.map(b=>b.id)},
{id:'demo-text',kind:'qr',title:'Pinturas Osel · Sika · Panel Rey',body:'Cotización exacta por WhatsApp.',link_url:'',media_url:'',media_path:'',layout:'completa',design:{...designFromTemplate('completa'),zones:designFromTemplate('completa').zones.map(z=>({...z,kind:'text' as ZoneKind,title:'Pinturas Osel · Sika · Panel Rey',body:'Cotización exacta por WhatsApp.'}))},duration_seconds:3,sort_order:2,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:demoBranches.map(b=>b.id)}]
demoAds[0].design!.zones[0]={...demoAds[0].design!.zones[0],kind:'qr',title:demoAds[0].title,body:demoAds[0].body,link_url:demoAds[0].link_url}
if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo-video')==='1'){
 const vz=(title:string)=>({id:title,kind:'video' as const,title,body:'',link_url:'',media_url:DIAGNOSTIC_VIDEO_URL,media_path:'',layout:'completa' as const,duration_seconds:4,sort_order:0,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:demoBranches.map(b=>b.id),design:{...designFromTemplate('completa'),zones:designFromTemplate('completa').zones.map(z=>({...z,kind:'video' as ZoneKind,media_url:DIAGNOSTIC_VIDEO_URL,duration_seconds:4}))}})
 demoAds=[vz('Video A'),{...demoAds[2],duration_seconds:3},vz('Video B')]
}
let demoScreens:Screen[]=[]
const uid=()=>{try{return crypto.randomUUID()}catch{return 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}}

export default function App(){const q=new URLSearchParams(location.search);if(q.has('stage-test'))return <StageTest/>;if(q.get('diagnostico')==='1')return <Diagnostic/>;return (/(^|\/)tv(\/|$)/.test(location.pathname)||location.hash.startsWith('#/tv'))?<TV/>:<Panel/>}

function Icon({name}:{name:'anuncios'|'pantallas'|'sucursales'|'plus'|'up'|'down'|'undo'|'redo'|'play'|'stop'|'close'}){const paths:any={anuncios:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15l3-3 2 2 3-4 2 5"/></>,pantallas:<><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 21h6M12 17v4"/></>,sucursales:<><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M4 21h16"/></>,plus:<path d="M12 5v14M5 12h14"/>,up:<path d="M12 19V5M5 12l7-7 7 7"/>,down:<path d="M12 5v14M19 12l-7 7-7-7"/>,undo:<><path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/></>,redo:<><path d="m15 14 5-5-5-5"/><path d="M20 9h-9a7 7 0 0 0 0 14h3"/></>,play:<path d="m8 5 11 7-11 7z"/>,stop:<rect x="6" y="6" width="12" height="12" rx="1"/>,close:<path d="M6 6l12 12M18 6 6 18"/>};return <svg className="obsIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>}

function Panel(){
 const [user,setUser]=useState<any>(configured?undefined:{email:'demo@obs.mx'})
 const [section,setSection]=useState<'anuncios'|'pantallas'|'sucursales'>('anuncios')
 const [branches,setBranches]=useState<Branch[]>(demoBranches);const [ads,setAds]=useState<Ad[]>(demoAds);const [screens,setScreens]=useState<Screen[]>(demoScreens)
 const [msg,setMsg]=useState('');const [published,setPublished]=useState<any[]>(()=>demoAds.flatMap(a=>(a.branch_ids||[]).map(branch_id=>({ad_id:a.id,branch_id,payload:a}))))
 const dirty=draftSignature(ads)!==publishedSignature(published)
 const load=useCallback(async()=>{if(!supabase)return;const [b,a,ab,s,pub]=await Promise.all([supabase.from('branches').select('*').order('name'),supabase.from('ads').select('*').is('deleted_at',null).order('sort_order'),supabase.from('ad_branches').select('*'),supabase.from('screens').select('*').order('created_at'),supabase.from('published_items').select('*').order('sort_order')]);const err=[b,a,ab,s,pub].find(r=>r.error)?.error;if(err){setMsg(`No se pudo cargar: ${err.message}`);return}setBranches(b.data as Branch[]);setScreens(s.data as Screen[]);setPublished(pub.data||[]);setAds((a.data as Ad[]).map(x=>({...x,branch_ids:(ab.data||[]).filter((r:any)=>r.ad_id===x.id).map((r:any)=>r.branch_id)})))},[])
 useEffect(()=>{if(!supabase)return;supabase.auth.getSession().then(({data,error})=>{if(error)setMsg(`No se pudo revisar la sesión: ${error.message}`);setUser(data.session?.user||null)});const {data}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user||null));return()=>data.subscription.unsubscribe()},[])
 useEffect(()=>{if(user)load()},[user,load])
 useEffect(()=>{if(!supabase||!user)return;const ch=supabase.channel('panel').on('postgres_changes',{event:'*',schema:'public',table:'screens'},load).subscribe();const t=setInterval(load,60000);return()=>{supabase!.removeChannel(ch);clearInterval(t)}},[user,load])
 if(user===undefined)return <div className="center loadingState" role="status" aria-live="polite"><img src={LOGO_URL} alt="OBS"/><div className="skeletonLine wide"/><div className="skeletonLine"/><p>Cargando tu panel…</p></div>
 if(!user)return <Login/>
 const saveAd=async(ad:Ad,file?:File,opts:{allowEmpty?:boolean}={})=>{let next={...ad};const empty=emptyZones(next);if(empty.length&&!opts.allowEmpty)throw new Error(`Falta contenido en: ${empty.map(z=>z.name).join(', ')}. Completa cada zona antes de guardar.`);const vd=longestVideoDuration(next);if(vd)next.duration_seconds=vd;if(file)throw new Error('Sube el archivo desde una zona del editor para convertirlo y optimizarlo para la TV.')
  if(supabase){const {branch_ids,...row}=next;const {data,error}=await supabase.from('ads').upsert(row).select().single();if(error)throw error;next={...data,branch_ids};const del=await supabase.from('ad_branches').delete().eq('ad_id',next.id);if(del.error)throw del.error;if(branch_ids?.length){const ins=await supabase.from('ad_branches').insert(branch_ids.map(branch_id=>({ad_id:next.id,branch_id})));if(ins.error)throw ins.error}}
  setAds(prev=>{const exists=prev.some(x=>x.id===next.id);return (exists?prev.map(x=>x.id===next.id?next:x):[...prev,next]).sort((a,b)=>a.sort_order-b.sort_order)});if(supabase)await load();return next}
 const publish=async(nextAds?:Ad[])=>{const list=nextAds||ads;const branchIds=new Set(list.filter(a=>!a.paused&&!a.deleted_at).flatMap(a=>a.branch_ids||[]));const count=screens.filter(s=>branchIds.has(s.branch_id)).length;const summary=`${list.filter(a=>!a.deleted_at).length} anuncios para ${branchIds.size} sucursales`;if(!confirm(`Publicar cambios\n\n${summary}.\nLlegará a ${count} pantalla(s) conectada(s).\n\n¿Publicar ahora?`))return;if(supabase){const {error}=await supabase.rpc('publish_changes',{p_summary:summary});if(error)return setMsg(error.message)}if(supabase)await load();else setPublished(list.filter(a=>!a.deleted_at&&!a.paused).flatMap(a=>(a.branch_ids||[]).map(branch_id=>({ad_id:a.id,branch_id,payload:a}))));setMsg(configured?'Publicado. Las TVs lo reciben en menos de 2 minutos.':'Demostración: en producción se publica a las TVs.') }
 return <div className="app">
  <header><img src={LOGO_URL} alt="OBS"/><div className="brandText"><b>Cartelería OBS</b><small>{(configured?'Panel de sucursales · v':'Demostración sin conectar · v')+APP_VERSION}</small></div>{configured&&<button className="ghost" onClick={()=>supabase?.auth.signOut()}>Salir</button>}</header>
  {msg&&<div className={`toast ${/no se pudo|error|falta|elige|escribe/i.test(msg)?'isError':'isSuccess'}`} role="status" aria-live="polite" onClick={()=>setMsg('')}>{msg}</div>}
  <main>
   {section==='anuncios'&&<Ads branches={branches} ads={ads} setAds={setAds} saveAd={saveAd} publish={publish} setMsg={setMsg}/>}
   {section==='pantallas'&&<Screens branches={branches} screens={screens} setScreens={setScreens} published={published} setMsg={setMsg} reload={load}/>}
   {section==='sucursales'&&<Branches branches={branches} setBranches={setBranches} setMsg={setMsg}/>}
  </main>
  {dirty&&<button className="publish" onClick={()=>publish()}>Publicar cambios</button>}
  <nav>{(['anuncios','pantallas','sucursales'] as const).map(s=><button key={s} className={section===s?'active':''} onClick={()=>setSection(s)}>{<><Icon name={s}/><span>{s==='anuncios'?'Anuncios':s==='pantallas'?'Pantallas':'Sucursales'}</span></>}</button>)}</nav>
 </div>
}
function Login(){const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [err,setErr]=useState('');return <main className="loginShell"><form className="login" onSubmit={async e=>{e.preventDefault();const {error}=await supabase!.auth.signInWithPassword({email,password});if(error)setErr('Correo o contraseña incorrectos.')}}><img src={LOGO_URL} alt="OBS"/><p className="eyebrow">OBS Soluciones</p><h1>Cartelería</h1><p className="loginLead">Publica en las pantallas de tus sucursales.</p><label>Correo<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{err&&<p className="error stateError" role="alert">{err}</p>}<button className="primary">Entrar</button><small>Acceso solo para personal autorizado.</small></form></main>}

function Ads({branches,ads,setAds,saveAd,publish,setMsg}:any){
 const [editing,setEditing]=useState<Ad|null>(null);const [undo,setUndo]=useState<Ad|null>(null)
 const move=async(i:number,d:number)=>{const prev=ads;const next=ads.map((a:Ad)=>({...a}));const j=i+d;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];next.forEach((a:Ad,k:number)=>a.sort_order=k);setAds(next);try{if(supabase)for(const a of next){const {error}=await supabase.from('ads').update({sort_order:a.sort_order}).eq('id',a.id);if(error)throw error}}catch(e:any){setAds(prev);setMsg(`No se pudo ordenar: ${e.message}`)}}
 const remove=async(a:Ad)=>{try{if(supabase){const {error}=await supabase.from('ads').update({deleted_at:new Date().toISOString()}).eq('id',a.id);if(error)throw error}setAds(ads.filter((x:Ad)=>x.id!==a.id));setUndo(a)}catch(e:any){setMsg(`No se pudo borrar: ${e.message}`)}}
 return <section className="sectionPage"><div className="title"><div><p className="eyebrow">Contenido</p><h1>Anuncios</h1><p>Sube, elige sucursales y publica.</p></div><button className="primary big" onClick={()=>setEditing(blankAd(branches,ads.length))}><Icon name="plus"/> Nuevo anuncio</button></div>
 {editing&&createPortal(<AdWizard ad={editing} ads={ads} branches={branches} close={()=>setEditing(null)} save={async(a:Ad)=>{try{await saveAd(a);setEditing(null);setMsg('Guardado como borrador. Da “Publicar cambios” para mandarlo a las TVs.')}catch(e:any){setMsg(e.message);throw e}}} saveAndPublish={async(a:Ad)=>{try{const next=await saveAd(a);const list=(ads.some((x:Ad)=>x.id===next.id)?ads.map((x:Ad)=>x.id===next.id?next:x):[...ads,next]).sort((x:Ad,y:Ad)=>x.sort_order-y.sort_order);setEditing(null);await publish(list)}catch(e:any){setMsg(e.message);throw e}}}/>,document.body)}
 {!ads.length&&<div className="emptyState"><b>Sin anuncios todavía</b><p>Crea el primero y publícalo en tus sucursales.</p></div>}<div className="list">{ads.map((a:Ad,i:number)=><article className="card" key={a.id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{const from=Number(e.dataTransfer.getData('text/plain'));move(from,i-from)}}>
  <Thumb ad={a} branch={branches.find((b:Branch)=>a.branch_ids?.includes(b.id))||branches[0]}/><div className="grow"><b>{a.title||'Sin título'}</b><span className={`badge ${adState(a)}`}>{adState(a)}</span><small>{a.branch_ids?.length===branches.length?'Todas las sucursales':`${a.branch_ids?.length||0} sucursal(es)`} · {adSize(a).orientation==='horizontal'?'Horizontal 1920×1080':'Vertical 1080×1920'}</small></div>
  <div className="actions"><button className="iconBtn" aria-label="Subir anuncio" title="Subir" onClick={()=>move(i,-1)}><Icon name="up"/></button><button className="iconBtn" aria-label="Bajar anuncio" title="Bajar" onClick={()=>move(i,1)}><Icon name="down"/></button><button onClick={()=>setEditing(a)}>Editar</button><button onClick={async()=>{const copy={...a,id:uid(),title:a.title+' (copia)',sort_order:ads.length};await saveAd(copy)}}>Duplicar</button><button onClick={async()=>{try{await saveAd({...a,paused:!a.paused},undefined,{allowEmpty:true})}catch(e:any){setMsg(`No se pudo cambiar el estado: ${e.message}`)}}}>{a.paused?'Reanudar':'Pausar'}</button><button className="danger" onClick={()=>remove(a)}>Borrar</button></div></article>)}</div>
 {undo&&<div className="undo" role="status" aria-live="polite">Anuncio borrado. <button onClick={async()=>{try{if(supabase){const {error}=await supabase.from('ads').update({deleted_at:null}).eq('id',undo.id);if(error)throw error}setAds([...ads,undo].sort((a:Ad,b:Ad)=>a.sort_order-b.sort_order));setUndo(null)}catch(e:any){setMsg(`No se pudo deshacer: ${e.message}`)}}}>Deshacer</button></div>}
 </section>
}
const blankAd=(branches:Branch[],order:number):Ad=>({id:uid(),kind:'image',title:'',body:'',link_url:'',media_url:'',media_path:'',layout:'franja',design:designFromTemplate('tres'),duration_seconds:10,sort_order:order,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:branches.map(b=>b.id)})
function Thumb({ad,branch}:{ad:Ad,branch:Branch}){const sz=adSize(ad);return <div className={`thumbStage ${sz.orientation}`} data-static-thumb="1"><Stage width={sz.width} height={sz.height}><AdView ad={ad} branch={branch} onError={()=>{}} staticMode/></Stage></div>}
function AdWizard({ad,ads,branches,close,save,saveAndPublish}:any){
 const initial=ad.design?.zones?.length?ad:{...ad,design:designFromTemplate(ad.layout==='completa'?'completa':'franja')}
 if(!ad.design&&ad.media_url)initial.design.zones[0]={...initial.design.zones[0],kind:ad.kind,media_url:ad.media_url,media_path:ad.media_path,title:ad.title,body:ad.body,link_url:ad.link_url}
 const [a,setA]=useState<Ad>(initial);const [selected,setSelected]=useState(0);const [showMeasures,setShowMeasures]=useState(false);const [busy,setBusy]=useState('');const [notice,setNotice]=useState('');const [progress,setProgress]=useState(0)
 const [step,setStep]=useState<'diseno'|'publicar'>('diseno')
 const [previewBranchId,setPreviewBranchId]=useState((initial.branch_ids||[])[0]||branches[0]?.id)
 const [playing,setPlaying]=useState(false);const [cycleIndex,setCycleIndex]=useState(0)
 const [past,setPast]=useState<Ad[]>([]);const [future,setFuture]=useState<Ad[]>([]);const skipHistory=useRef(false);const lastSnap=useRef(JSON.stringify(initial))
 useEffect(()=>{if(skipHistory.current){skipHistory.current=false;lastSnap.current=JSON.stringify(a);return}const t=setTimeout(()=>{const snap=JSON.stringify(a);if(snap!==lastSnap.current){setPast(p=>[...p.slice(-49),JSON.parse(lastSnap.current)]);setFuture([]);lastSnap.current=snap}},700);return()=>clearTimeout(t)},[a])
 const undo=()=>{if(!past.length)return;skipHistory.current=true;setFuture(f=>[a,...f]);setA(past[past.length-1]);setPast(past.slice(0,-1))}
 const redo=()=>{if(!future.length)return;skipHistory.current=true;setPast(p=>[...p,a]);setA(future[0]);setFuture(future.slice(1))}
 const zone=a.design!.zones[selected]||a.design!.zones[0]
 const patchZone=(patch:Partial<Zone>,index=selected)=>setA(prev=>({...prev,design:{...prev.design!,zones:prev.design!.zones.map((z,i)=>i===index?{...z,...patch}:z)}}))
 const orientation=designSize(a.design).orientation
 const setTemplate=(id:string)=>{setA(prev=>({...prev,layout:id==='completa'||id==='h-completa'?'completa':'franja',design:designFromTemplate(id,prev.design)}));setSelected(0)}
 const setOrientation=(o:Orientation)=>{if(o!==orientation)setTemplate(o==='horizontal'?'h-franja':'tres')}
 const upload=async(f:File,index=selected)=>{
  const targetZone=a.design!.zones[index]||zone
  const isVideo=f.type.startsWith('video/')
  if(isVideo&&(a.design!.zones.some((z,i)=>i!==index&&z.kind==='video'&&z.media_url)))return alert('Solo se permite un video por anuncio: muchas TVs no reproducen dos a la vez. Quita el otro video primero.')
  const err=validateFile(f);if(err)return alert(err)
  setProgress(isVideo?1:20);setBusy(isVideo?`Leyendo el video… Máximo ${MAX_VIDEO_SECONDS} s para quedar debajo de 50 MB.`:'Optimizando imagen para esta zona…')
  try{
   const uploadOne=async(file:File,prefix:string)=>{
    if(!supabase)return {path:'',url:URL.createObjectURL(file)}
    const path=`zonas/${prefix}-${uid()}-${file.name.replace(/[^\w.-]/g,'_')}`
    const up=await supabase.storage.from('carteleria').upload(path,file,{cacheControl:'31536000',contentType:file.type||undefined})
    if(up.error)throw up.error
    return {path,url:supabase.storage.from('carteleria').getPublicUrl(path).data.publicUrl}
   }
   if(isVideo){
    const prepared=await prepareVideoForTv(f,targetZone,(pct,label)=>{setProgress(pct);setBusy(label)})
    setBusy('Subiendo video convertido, original e imagen fija…')
    const [main,original,poster]=await Promise.all([uploadOne(prepared.file,'video-tv'),uploadOne(f,'video-original'),uploadOne(prepared.poster,'video-poster')])
    patchZone({kind:'video',duration_seconds:prepared.duration,media_path:main.path,media_url:main.url,original_path:original.path,original_url:original.url,poster_path:poster.path,poster_url:poster.url,backdrop_path:'',backdrop_url:''},index)
    setA(prev=>({...prev,duration_seconds:prepared.duration}))
    setBusy('');setNotice(`Listo: ${prepared.source}.`)
   }else{
    const prepared=await prepareImageForZone(f,targetZone)
    setProgress(70);setBusy('Subiendo original, versión exacta de la zona y fondo…')
    const [main,original,backdrop]=await Promise.all([uploadOne(prepared.optimized,'imagen-zona'),uploadOne(prepared.original,'imagen-original'),uploadOne(prepared.backdrop,'imagen-fondo')])
    patchZone({kind:'image',duration_seconds:undefined,media_path:main.path,media_url:main.url,original_path:original.path,original_url:original.url,backdrop_path:backdrop.path,backdrop_url:backdrop.url,poster_path:'',poster_url:''},index)
    setProgress(100);setBusy('');setNotice(prepared.warning||`Imagen lista: original ${prepared.width}×${prepared.height}, zona ${targetZone.w}×${targetZone.h} WebP.`)
    if(prepared.warning)alert(prepared.warning)
   }
  }catch(e:any){alert(e.message||String(e));setBusy('')}finally{setTimeout(()=>setProgress(0),1200)}
 }
 const branch=branches.find((b:Branch)=>b.id===previewBranchId)||branches[0]
 const empty=emptyZones(a)
 const cycleAds=useMemo(()=>{const list=(ads||[]).filter((x:Ad)=>!x.deleted_at&&!x.paused).map((x:Ad)=>x.id===a.id?a:x);if(!list.some((x:Ad)=>x.id===a.id))list.push(a);return list.sort((x:Ad,y:Ad)=>x.sort_order-y.sort_order)},[ads,a])
 const cycleAd=cycleAds[cycleIndex%Math.max(1,cycleAds.length)]
 useEffect(()=>{if(!playing||!cycleAd)return;const seconds=Math.max(1,longestVideoDuration(cycleAd)||Number(cycleAd.duration_seconds||10));const t=setTimeout(()=>setCycleIndex(i=>i+1),seconds*1000);return()=>clearTimeout(t)},[playing,cycleAd?.id,cycleIndex])
 const canvasRef=useRef<HTMLDivElement>(null)
 const prepared=()=>{const first=a.design!.zones.find(z=>['image','video','qr'].includes(z.kind));return{...a,kind:(first?.kind||'qr') as Ad['kind'],media_url:first?.media_url||'',media_path:first?.media_path||'',link_url:first?.link_url||a.link_url,duration_seconds:longestVideoDuration(a)||a.duration_seconds}}
 const doSave=async()=>{if(a.design!.zones.filter(z=>z.kind==='video'&&z.media_url).length>1)return alert('Solo se permite un video por anuncio.');if(empty.length)return alert(`Falta contenido en: ${empty.map(z=>z.name).join(', ')}.`);await save(prepared())}
 const doPublish=async()=>{if(a.design!.zones.filter(z=>z.kind==='video'&&z.media_url).length>1)return alert('Solo se permite un video por anuncio.');if(empty.length)return alert(`Falta contenido en: ${empty.map(z=>z.name).join(', ')}.`);if(!a.branch_ids?.length)return alert('Elige al menos una sucursal.');await saveAndPublish(prepared())}
 return <div className="modal editorModal"><div className="sheet editorSheet3">
  <div className="editorTop">
   <button className="ghostBtn" onClick={close} aria-label="Cerrar"><Icon name="close"/></button>
   <input className="editorName" value={a.title} onChange={e=>setA({...a,title:e.target.value})} placeholder="Nombre del anuncio"/>
   <button onClick={undo} disabled={!past.length} title="Deshacer"><Icon name="undo"/> Deshacer</button>
   <button onClick={redo} disabled={!future.length} title="Rehacer"><Icon name="redo"/> Rehacer</button>
   <button onClick={()=>canvasRef.current?.requestFullscreen?.()}>Ver en pantalla completa</button>
   <button disabled={!!busy||empty.length>0} onClick={doSave}>Guardar</button>
   <button className="primary" onClick={()=>setStep(step==='diseno'?'publicar':'diseno')}>{step==='diseno'?'Continuar a publicar':'Volver al diseño'}</button>
  </div>
  {step==='diseno'?<div className="editorBody">
   <aside className="editorLeft">
    <h3>Orientación</h3><div className="chips orientationChips"><button className={orientation==='vertical'?'primary':''} onClick={()=>setOrientation('vertical')}>Vertical 1080×1920</button><button className={orientation==='horizontal'?'primary':''} onClick={()=>setOrientation('horizontal')}>Horizontal 1920×1080</button></div><h3>Plantillas {orientation==='horizontal'?'horizontales':'verticales'}</h3><div className="templateGrid">{TEMPLATES.filter(t=>t.orientation===orientation).map(t=><button key={t.id} className={a.design!.template===t.id?'template active':'template'} onClick={()=>setTemplate(t.id)}>
      <span className={`miniStage ${t.orientation}`}>{t.zones.map(([n,x,y,w,h],i)=><i key={i} style={{left:`${x/t.width*100}%`,top:`${y/t.height*100}%`,width:`${w/t.width*100}%`,height:`${h/t.height*100}%`}}/>)}</span><b>{t.name}</b><small>{t.zones.length} zona(s)</small></button>)}</div>
    <h3>Zonas</h3><div className="zoneList vertical">{a.design!.zones.map((z,i)=><button key={z.id} className={i===selected?'active':''} onClick={()=>setSelected(i)}><b>{z.name}</b><small>{z.w}×{z.h} px · {z.kind==='empty'?'Vacía':z.kind}</small></button>)}</div>
    <label className="check compact"><input type="checkbox" checked={showMeasures} onChange={e=>setShowMeasures(e.target.checked)}/> Ver guías y medidas</label>
   </aside>
   <div className="editorCenter">
    <div className="canvasBox" ref={canvasRef}><div className={`previewStage3 ${designSize((playing&&cycleAd?cycleAd:a).design).orientation}`} style={{aspectRatio:`${designSize((playing&&cycleAd?cycleAd:a).design).width}/${designSize((playing&&cycleAd?cycleAd:a).design).height}`}}><Stage width={designSize((playing&&cycleAd?cycleAd:a).design).width} height={designSize((playing&&cycleAd?cycleAd:a).design).height}>
     <AdView ad={playing&&cycleAd?cycleAd:a} branch={branch} onError={()=>{}}/>
     {!playing&&a.design!.zones.map((z,i)=><button key={z.id} aria-label={`Zona ${z.name}`} className={`zoneHit3 ${showMeasures?'guides':''} ${i===selected?'selected':''}`} style={{left:z.x,top:z.y,width:z.w,height:z.h}} onClick={()=>setSelected(i)}
       onDragOver={e=>{e.preventDefault();setSelected(i)}} onDrop={e=>{e.preventDefault();setSelected(i);const f=e.dataTransfer.files?.[0];if(f)upload(f,i)}}>
       {showMeasures&&<span>{z.name} {z.w}×{z.h}</span>}</button>)}
    </Stage></div></div>
    <div className="canvasBar">
     <label>Previsualizar sucursal<select value={previewBranchId} onChange={e=>setPreviewBranchId(e.target.value)}>{branches.map((b:Branch)=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
     <button className={playing?'danger':''} onClick={()=>{setPlaying(!playing);setCycleIndex(0)}}>{playing?<><Icon name="stop"/> Detener ciclo</>:<><Icon name="play"/> Reproducir ciclo</>}</button>
     {playing&&cycleAd&&<small>Anuncio {cycleIndex%cycleAds.length+1} de {cycleAds.length} · {cycleAd.title||'Sin título'} · {Math.max(1,longestVideoDuration(cycleAd)||Number(cycleAd.duration_seconds||10))} s</small>}
     {!playing&&<small>Toca una zona o arrastra una imagen o video encima.</small>}
    </div>
   </div>
   <aside className="editorRight">
    <h3>{zone.name} · {zone.w}×{zone.h}</h3><p className="hint">Diseña esta zona a {zone.w}×{zone.h} px para que no se recorte.</p>
    <div className="chips">{([['image','Imagen'],['video','Video'],['qr','QR'],['text','Texto'],['welcome','Bienvenida'],['live','Capa viva']] as [ZoneKind,string][]).filter(([k])=>allowedKinds(zone).includes(k)).map(([k,l])=><button key={k} className={zone.kind===k?'primary':''} onClick={()=>{if(k==='video'&&a.design!.zones.some((z,i)=>i!==selected&&z.kind==='video'&&z.media_url))return alert('Solo se permite un video por anuncio: muchas TVs no reproducen dos a la vez.');patchZone({kind:k})}}>{l}</button>)}</div>
    {(zone.kind==='image'||zone.kind==='video')&&<label className="uploadBox">Subir {zone.kind==='video'?'video MP4':'imagen'} para esta zona<input type="file" accept={zone.kind==='video'?'video/*':'image/jpeg,image/png,image/webp'} onChange={e=>{const f=e.target.files?.[0];if(f)upload(f)}}/></label>}
    {(busy||notice)&&<div className="uploadProgress" role="status"><p>{busy||notice}</p>{busy&&progress>0&&<progress max="100" value={progress}>{progress}%</progress>}</div>}{zone.kind==='video'&&<p className="hint">Se convierte aquí a MP4 H.264 High 4.1, 30 fps, unos 5 Mbps y AAC. Máximo {MAX_VIDEO_SECONDS} s para quedar debajo de 50 MB.</p>}{zone.media_url&&<p className="hint">Archivo listo en esta zona.</p>}
    {(zone.kind==='image'||zone.kind==='video')&&zone.media_url&&<><h4>Encuadre</h4><div className="chips">
      <button className={(zone.fit||'contain')==='contain'?'primary':''} onClick={()=>patchZone({fit:'contain'})}>Ajustar</button>
      <button className={zone.fit==='cover'?'primary':''} onClick={()=>patchZone({fit:'cover'})}>Rellenar</button></div>
     <p className="hint">Ajustar muestra el archivo completo. Rellenar llena la zona y puede recortar bordes.</p>
     {zone.fit==='cover'&&<label>Parte que se conserva<select value={zone.focus||'center'} onChange={e=>patchZone({focus:e.target.value})}>
       <option value="center">Centro</option><option value="top">Arriba</option><option value="bottom">Abajo</option><option value="left">Izquierda</option><option value="right">Derecha</option></select></label>}</>}
    {zone.kind==='video'&&zone.media_url&&<><h4>Audio del video</h4>
     <label className="check"><input type="checkbox" checked={Boolean(zone.audio)} onChange={e=>patchZone({audio:e.target.checked,volume:zone.volume??0.7})}/> Reproducir con audio en la TV</label>
     {zone.audio&&<label>Volumen {Math.round((zone.volume??0.7)*100)}%<input type="range" min="0" max="100" value={Math.round((zone.volume??0.7)*100)} onChange={e=>patchZone({volume:Number(e.target.value)/100})}/></label>}
     <p className="hint">Apagado por defecto. El navegador solo deja sonar el audio después de tocar «Iniciar pantalla completa» en la TV; sin ese toque el video se ve en silencio.</p></>}
    {(zone.kind==='qr'||zone.kind==='text')&&<><label>Título ({(zone.title||'').length}/{textLimits(zone).title})<input maxLength={textLimits(zone).title} value={zone.title||''} onChange={e=>patchZone({title:e.target.value})}/></label><label>Texto ({(zone.body||'').length}/{textLimits(zone).body})<textarea maxLength={textLimits(zone).body} value={zone.body||''} onChange={e=>patchZone({body:e.target.value})}/></label></>}
    {zone.kind==='qr'&&<><div className="chips">{[['WhatsApp','Cotiza por WhatsApp','Escanea y mándanos tu lista.','https://wa.me/524434719644'],['Reseña Google','¿Te atendimos bien?','Escanea y déjanos tu reseña.',''],['Buzón','Tu opinión cuenta','Escanea y cuéntanos.',''],['Envío','Envío a domicilio','Escanea y pregunta por tu zona.','https://wa.me/524434719644'],['Red Azul','Red Azul OBS','Escanea y pregunta por tus puntos.','https://wa.me/524434719644']].map(t=><button key={t[0]} onClick={()=>patchZone({title:t[1],body:t[2],link_url:t[3]})}>{t[0]}</button>)}</div><label>Enlace del QR<input placeholder="https://…" value={zone.link_url||''} onChange={e=>patchZone({link_url:e.target.value})}/></label></>}
    {zone.kind==='live'&&<LiveEditor value={{...defaultLive(),...(zone.live||{})}} onChange={live=>patchZone({live})}/>}
    <button className="danger" onClick={()=>patchZone({kind:'empty',media_url:'',media_path:'',title:'',body:'',link_url:''})}>Limpiar zona</button>
    {empty.length>0&&<p className="error">Falta contenido en: {empty.map(z=>z.name).join(', ')}. No se puede guardar vacío.</p>}
   </aside>
  </div>:<div className="publishStep">
   <h2>Publicar</h2><p className="hint">Último paso: dónde, cuándo y cuánto tiempo se ve «{a.title||'Sin título'}».</p>
   <h3>Sucursales</h3><label className="check"><input type="checkbox" checked={a.branch_ids?.length===branches.length} onChange={e=>setA({...a,branch_ids:e.target.checked?branches.map((b:Branch)=>b.id):[]})}/> Todas las sucursales</label>
   <div className="grid">{branches.map((b:Branch)=><label className="check" key={b.id}><input type="checkbox" checked={a.branch_ids?.includes(b.id)} onChange={e=>setA({...a,branch_ids:e.target.checked?[...(a.branch_ids||[]),b.id]:(a.branch_ids||[]).filter(x=>x!==b.id)})}/>{b.name}</label>)}</div>
   <h3>Fechas</h3><div className="grid"><label>Empieza<input type="date" value={a.starts_on||''} onChange={e=>setA({...a,starts_on:e.target.value||null})}/></label><label>Termina<input type="date" value={a.ends_on||''} onChange={e=>setA({...a,ends_on:e.target.value||null})}/></label></div>
   <p className="hint">Sin fechas: desde hoy, sin fin. Al vencer se oculta solo.</p>
   <h3>Duración</h3><label>Segundos en pantalla<input type="number" min="3" max="180" value={a.duration_seconds} onChange={e=>setA({...a,duration_seconds:Number(e.target.value)})}/></label>
   {longestVideoDuration(a)>0&&<p className="hint">Hay video: se usa su duración completa ({longestVideoDuration(a)} s).</p>}
   {empty.length>0&&<p className="error">Falta contenido en: {empty.map(z=>z.name).join(', ')}. Vuelve al diseño para completarlo.</p>}
   <div className="row"><button onClick={()=>setStep('diseno')}>Volver al diseño</button><button disabled={!!busy||empty.length>0} onClick={doSave}>Guardar borrador</button><button className="primary grow" disabled={!a.branch_ids?.length||!!busy||empty.length>0} onClick={doPublish}>Guardar y publicar cambios</button></div>
  </div>}
 </div></div>
}


function Screens({branches,screens,setScreens,published,setMsg,reload}:any){const [preview,setPreview]=useState<Screen|null>(null);const [code,setCode]=useState('');const [branch,setBranch]=useState('');const [name,setName]=useState('TV mostrador')
 const connect=async()=>{if(!/^\d{6}$/.test(code))return setMsg('Escribe el código de 6 dígitos que muestra la TV.');if(!branch)return setMsg('Elige la sucursal de esta TV antes de conectarla.');if(supabase){const {error}=await supabase.rpc('claim_pairing',{p_code:code,p_branch_id:branch,p_name:name});if(error)return setMsg(error.message);await reload()}else setScreens([...screens,{id:uid(),branch_id:branch,name,rotation:0,last_seen_at:new Date().toISOString(),current_ad_title:'Bienvenida',reload_requested_at:null}]);setCode('');setMsg('Código aceptado. La TV debe cambiar sola en unos segundos; si no, no cierres esa pantalla.')}
 return <section className="sectionPage"><p className="eyebrow">Dispositivos</p><h1>Pantallas</h1><p className="sectionLead">Conecta TVs y revisa qué está mostrando cada sucursal.</p><div className="panel"><h2>+ Conectar TV</h2><p>En la TV abre esta dirección completa. Te mostrará un código de 6 dígitos.</p><div className="tvUrlBox"><code>{TV_URL()}</code><button onClick={async()=>{try{await navigator.clipboard.writeText(TV_URL());setMsg('Dirección de TV copiada.')}catch{setMsg('No se pudo copiar; escribe la dirección tal como se ve.')}}}>Copiar dirección</button></div><div className="grid"><label>Código<input inputMode="numeric" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><label>Sucursal<select value={branch} onChange={e=>setBranch(e.target.value)}><option value="">Elige sucursal…</option>{branches.map((b:Branch)=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><label>Nombre<input value={name} onChange={e=>setName(e.target.value)}/></label></div><button className="primary big" onClick={connect}>Conectar TV</button></div>
 <div className="list">{screens.map((s:Screen)=>{const online=Boolean(s.last_seen_at&&Date.now()-new Date(s.last_seen_at).getTime()<180000);const waitingConfirm=!s.last_seen_at||s.current_ad_title==='Esperando confirmación de la TV';const b=branches.find((x:Branch)=>x.id===s.branch_id);return <article className="card" key={s.id}><span className={`dot ${online?'on':'off'}`}/><div className="grow"><b>{s.name} · {b?.name}</b><small>{waitingConfirm?'Esperando confirmación de la TV':online?'Conectada':'Desconectada'} · vista {s.last_seen_at?`hace ${Math.max(0,Math.round((Date.now()-new Date(s.last_seen_at).getTime())/60000))} min`:'nunca'} · mostrando {(s.current_ad_title||'Bienvenida').split(' · Video:')[0]}{(s.current_ad_title||'').includes(' · Video:')&&<span className="playbackStatus"> · Video: {(s.current_ad_title||'').split(' · Video:')[1]}</span>}</small></div>
 <select aria-label="Sucursal de esta TV" value={s.branch_id} onChange={async e=>{const branch_id=e.target.value;const prev=screens;setScreens(screens.map((x:Screen)=>x.id===s.id?{...x,branch_id}:x));try{if(supabase){const {error}=await supabase.from('screens').update({branch_id,reload_requested_at:new Date().toISOString()}).eq('id',s.id);if(error)throw error}setMsg('Sucursal cambiada. La TV la toma en su siguiente sondeo (menos de 1 minuto).')}catch(err:any){setScreens(prev);setMsg(`No se pudo cambiar la sucursal: ${err.message}`)}}}>{branches.map((b:Branch)=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
 <select value={s.rotation} onChange={async e=>{const rotation=Number(e.target.value);const prev=screens;setScreens(screens.map((x:Screen)=>x.id===s.id?{...x,rotation}:x));try{if(supabase){const {error}=await supabase.from('screens').update({rotation}).eq('id',s.id);if(error)throw error}}catch(err:any){setScreens(prev);setMsg(`No se pudo girar: ${err.message}`)}}}><option value="0">Automático · vertical 90° / horizontal 0°</option><option value="90">90° fijo · vertical</option><option value="270">270° fijo · vertical</option></select>
 <button onClick={()=>setPreview(s)}>Vista previa</button><button onClick={async()=>{try{if(supabase){const {error}=await supabase.from('screens').update({reload_requested_at:new Date().toISOString()}).eq('id',s.id);if(error)throw error}setMsg('Recarga enviada.')}catch(e:any){setMsg(`No se pudo recargar: ${e.message}`)}}}>Recargar</button>
 <button className="danger" onClick={async()=>{if(!confirm('¿Desconectar esta TV? Tendrá que enlazarse otra vez.'))return;try{if(supabase){const {error}=await supabase.from('screens').delete().eq('id',s.id);if(error)throw error}setScreens(screens.filter((x:Screen)=>x.id!==s.id))}catch(e:any){setMsg(`No se pudo desconectar: ${e.message}`)}}}>Desconectar</button></article>})}</div>
 {!screens.length&&<div className="emptyState"><b>Todavía no hay TVs conectadas</b><p>Abre la dirección en una TV y escribe aquí su código de 6 dígitos.</p></div>}{preview&&<ScreenPreview screen={preview} branch={branches.find((b:Branch)=>b.id===preview.branch_id)} items={published.filter((r:any)=>r.branch_id===preview.branch_id).sort((x:any,y:any)=>x.sort_order-y.sort_order).map((r:any)=>r.payload)} close={()=>setPreview(null)}/>}</section>
}

function ScreenPreview({screen,branch,items,close}:any){const [index,setIndex]=useState(0);const ad=items[index%Math.max(1,items.length)];useEffect(()=>{if(!ad)return;const vd=longestVideoDuration(ad);const t=setTimeout(()=>setIndex(i=>i+1),Math.max(1,vd?Math.max(vd,Number(ad.duration_seconds||0))+3:Number(ad.duration_seconds||10))*1000);return()=>clearTimeout(t)},[ad?.id,index]);return <div className="modal"><div className="sheet"><button className="close" aria-label="Cerrar" onClick={close}><Icon name="close"/></button><h2>Vista previa · {screen.name}</h2><p className="hint">Contenido publicado de {branch?.name}. No crea códigos ni enlaza otra TV.</p><div className={`screenPreviewStage ${ad?adSize(ad).orientation:'vertical'}`} style={ad?{aspectRatio:`${adSize(ad).width}/${adSize(ad).height}`}:undefined}><Stage width={ad?adSize(ad).width:1080} height={ad?adSize(ad).height:1920}>{ad&&branch?<AdView ad={ad} branch={branch} onError={()=>setIndex(i=>i+1)} onEnded={()=>setIndex(i=>i+1)}/>:branch?<Welcome branch={branch} width={ad?adSize(ad).width:1080} height={ad?adSize(ad).height:1920}/>:null}</Stage></div><p>{ad?`${index%items.length+1} de ${items.length} · ${ad.title||'Anuncio'}`:'Sin anuncios publicados: se muestra la bienvenida.'}</p></div></div>}
function Branches({branches,setBranches,setMsg}:any){const [id,setId]=useState(branches[0]?.id);const b=branches.find((x:Branch)=>x.id===id)||branches[0];const [copyFields,setCopyFields]=useState<string[]>([]);const [copyTo,setCopyTo]=useState<string[]>([])
 if(!b)return null;const set=(patch:Partial<Branch>)=>setBranches(branches.map((x:Branch)=>x.id===b.id?{...x,...patch}:x))
 const save=async()=>{if(supabase){const {error}=await supabase.from('branches').update(b).eq('id',b.id);if(error)return setMsg(error.message)}setMsg('Datos guardados.')}
 const copy=async()=>{const fields=copyFields.filter(f=>String((b as any)[f]||'').trim());if(!fields.length||!copyTo.length)return setMsg('Elige datos con contenido y sucursales destino. Nunca se copia vacío.');if(!confirm(`Copiar ${fields.join(', ')} a ${copyTo.length} sucursal(es)?`))return;try{if(supabase)for(const id of copyTo){const {error}=await supabase.from('branches').update(Object.fromEntries(fields.map(f=>[f,(b as any)[f]]))).eq('id',id);if(error)throw error}setBranches(branches.map((x:Branch)=>copyTo.includes(x.id)?{...x,...Object.fromEntries(fields.map(f=>[f,(b as any)[f]]))}:x));setMsg('Datos copiados solo donde elegiste.')}catch(e:any){setMsg(`No se pudieron copiar los datos: ${e.message}`)}}
 const days:[string,string][]=[['mon','Lunes'],['tue','Martes'],['wed','Miércoles'],['thu','Jueves'],['fri','Viernes'],['sat','Sábado'],['sun','Domingo']]
 return <section className="sectionPage"><p className="eyebrow">Datos públicos</p><h1>Sucursales</h1><p className="sectionLead">Horario, WhatsApp y foto que ven tus clientes en pantalla.</p><label>Elige sucursal<select value={b.id} onChange={e=>setId(e.target.value)}>{branches.map((x:Branch)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <div className="panel grid"><label>Nombre<input value={b.name} onChange={e=>set({name:e.target.value})}/></label><label>Ciudad para el clima<input value={b.weather_city||''} placeholder={b.name} onChange={e=>set({weather_city:e.target.value})}/></label><label>Dirección<input value={b.address} onChange={e=>set({address:e.target.value})}/></label><label>Teléfono<input value={b.phone} onChange={e=>set({phone:e.target.value})}/></label><label>WhatsApp<input value={b.whatsapp} onChange={e=>set({whatsapp:e.target.value})}/></label><label>Enlace de Maps<input value={b.maps_url} onChange={e=>set({maps_url:e.target.value})}/></label><label>Foto de la sucursal<input type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{if(supabase){const path=`sucursales/${b.slug}-${Date.now()}`;const up=await supabase.storage.from('carteleria').upload(path,f,{upsert:true,cacheControl:'31536000',contentType:f.type||undefined});if(up.error)throw up.error;set({photo_url:supabase.storage.from('carteleria').getPublicUrl(path).data.publicUrl});setMsg('Foto subida. Da “Guardar sucursal” para conservarla.')}else set({photo_url:URL.createObjectURL(f)})}catch(err:any){setMsg(`No se pudo subir la foto: ${err.message}`)}}}/></label></div>
 <div className="panel"><h2>Horario</h2>{days.map(([k,label])=><div className="hours" key={k}><b>{label}</b>{[0,1].map(i=><span key={i}><input type="time" value={b.hours[k]?.[i]?.[0]||''} onChange={e=>{const hours=structuredClone(b.hours);hours[k]=hours[k]||[];hours[k][i]=[e.target.value,hours[k][i]?.[1]||''];set({hours})}}/>–<input type="time" value={b.hours[k]?.[i]?.[1]||''} onChange={e=>{const hours=structuredClone(b.hours);hours[k]=hours[k]||[];hours[k][i]=[hours[k][i]?.[0]||'',e.target.value];set({hours})}}/></span>)}</div>)}
 <label>Días festivos o cierres, uno por línea AAAA-MM-DD<textarea value={(b.closures||[]).join('\n')} onChange={e=>set({closures:e.target.value.split('\n').map(x=>x.trim()).filter(Boolean)})}/></label><button className="primary big" onClick={save}>Guardar sucursal</button></div>
 <div className="panel"><h2>Copiar datos a otras sucursales</h2><p>Elige qué campos y a cuáles. Lo vacío nunca sobrescribe.</p><div className="chips">{[['whatsapp','WhatsApp'],['phone','Teléfono'],['maps_url','Maps'],['photo_url','Foto']].map(([f,l])=><label className="check" key={f}><input type="checkbox" checked={copyFields.includes(f)} onChange={e=>setCopyFields(e.target.checked?[...copyFields,f]:copyFields.filter(x=>x!==f))}/>{l}</label>)}</div>
 <div className="grid">{branches.filter((x:Branch)=>x.id!==b.id).map((x:Branch)=><label className="check" key={x.id}><input type="checkbox" checked={copyTo.includes(x.id)} onChange={e=>setCopyTo(e.target.checked?[...copyTo,x.id]:copyTo.filter(y=>y!==x.id))}/>{x.name}</label>)}</div><button onClick={copy}>Revisar y copiar</button></div></section>
}

function LiveEditor({value,onChange}:{value:LiveConfig,onChange:(v:LiveConfig)=>void}){
 const set=(patch:Partial<LiveConfig>)=>onChange({...value,...patch})
 const items:[keyof LiveConfig,string][]=[['logo','Logo OBS'],['branch','Sucursal'],['time','Hora'],['date','Fecha'],['open','Abierto / cerrado'],['countdown','Cuenta regresiva'],['notice','Aviso editable'],['whatsapp','WhatsApp de la sucursal'],['redazul','Red Azul'],['weather','Clima de la sucursal']]
 return <div className="liveEditor"><h4>Zona viva · elige qué se ve</h4><p className="hint">Hora, fecha y abierto/cerrado salen solos de la sucursal. Los datos rotan sin cambiar el tamaño.</p>
 <div className="grid">{items.map(([k,l])=><label className="check" key={k}><input type="checkbox" checked={Boolean(value[k])} onChange={e=>set({[k]:e.target.checked} as Partial<LiveConfig>)}/>{l}</label>)}</div>
 {value.countdown&&<div className="grid"><label>Texto cuenta regresiva<input value={value.countdown_label} onChange={e=>set({countdown_label:e.target.value})}/></label><label>Fecha<input type="date" value={value.countdown_date} onChange={e=>set({countdown_date:e.target.value})}/></label></div>}
 {value.notice&&<label>Aviso<input value={value.notice_text} onChange={e=>set({notice_text:e.target.value})}/></label>}
 {value.redazul&&<label>Texto Red Azul<input value={value.redazul_text} onChange={e=>set({redazul_text:e.target.value})}/></label>}
 {value.weather&&<p className="hint">Clima real de la ciudad de cada sucursal (WeatherAPI vía Supabase, llave fuera del navegador). Sin conectar, se muestra “Clima por configurar”; nunca se inventa.</p>}
 </div>
}
function LiveView({zone,branch}:{zone:Zone,branch:Branch}){
 const cfg={...defaultLive(),...(zone.live||{})};const weather=useWeather(branch);const [now,setNow]=useState(new Date());const [tick,setTick]=useState(0)
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);const r=setInterval(()=>setTick(x=>x+1),6500);return()=>{clearInterval(t);clearInterval(r)}},[])
 const s=openState(branch)
 const hora=new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',hour:'numeric',minute:'2-digit'}).format(now)
 const hm=hora.match(/^(.*?)(\s*[ap]\.\s*m\.)$/i);const horaMain=(hm?hm[1]:hora).trim();const horaSuffix=hm?hm[2].trim():''
 const fechaRaw=new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',weekday:'long',day:'numeric',month:'long'}).format(now)
 const fecha=(fechaRaw.charAt(0).toUpperCase()+fechaRaw.slice(1)).replace(', ','\n')
 const days=cfg.countdown_date?Math.max(0,Math.ceil((new Date(cfg.countdown_date+'T08:00:00-06:00').getTime()-now.getTime())/86400000)):0
 type LiveDatum={label:string,value:string}
 const extras=[
  cfg.notice&&cfg.notice_text?{label:'Aviso',value:cfg.notice_text}:null,
  cfg.whatsapp&&branch.whatsapp?{label:'WhatsApp',value:branch.whatsapp}:null,
  cfg.redazul&&cfg.redazul_text?{label:'Red Azul',value:cfg.redazul_text}:null,
  cfg.countdown?{label:cfg.countdown_label||'Cuenta regresiva',value:`Faltan ${days} días`}:null,
  cfg.weather?{label:'Clima',value:weatherLabel(weather)}:null
 ].filter(Boolean) as LiveDatum[]
 const [statusMain,...statusRest]=s.label.split(' ');const statusDetail=statusRest.join(' ')
 const L=livePremium(zone.w,zone.h)
 const status=cfg.open?<div className="lv2Status"><i className={s.open?'on':'off'} style={{width:Math.round(L.statusSize*.36),height:Math.round(L.statusSize*.36),marginTop:Math.round(L.statusSize*.3)}}/><div><b style={{fontSize:L.statusSize}}>{statusMain}</b>{statusDetail&&<small style={{fontSize:L.detailSize}}>{statusDetail}</small>}</div></div>:null
 const timeBlock=cfg.time?<div className="lv2Time" style={{fontSize:L.timeSize}}>{horaMain}{horaSuffix&&<em style={{fontSize:L.suffixSize}}>{horaSuffix}</em>}</div>:null
 if(L.mode==='fila'){
  const secondary=[cfg.date?{label:'Hoy',value:fecha.replace('\n',' ')}:null,cfg.branch?{label:'Sucursal',value:branch.name}:null,...extras].filter(Boolean) as LiveDatum[]
  const dato=secondary.length?secondary[tick%secondary.length]:null
  const secSize=dato?fitWrappedFontSize(dato.value,Math.max(120,L.centerW-36-104),dato.label==='Hoy'?L.dateSize:L.datoSize,2,20,600):L.datoSize
  return <footer className="lv2 lv2Fila" style={{padding:`0 ${L.pad}px`,gridTemplateColumns:`${cfg.logo?L.logoW+'px ':''}minmax(0,1fr)${cfg.open?` ${L.statusW}px`:''}`,columnGap:L.gap}}>
   {cfg.logo&&<img className="lv2Logo" src={LOGO_URL} alt="OBS" style={{width:L.logoW}}/>}
   <div className="lv2Center">
    {cfg.time?<><small className="lv2Eyebrow" style={{fontSize:L.eyebrowSize}}>Hora local</small>{timeBlock}
     {dato&&<div className="lv2Secondary" key={`${dato.label}-${dato.value}`}><small className="lv2Eyebrow" style={{fontSize:L.eyebrowSize}}>{dato.label}</small><span style={{fontSize:secSize}}>{dato.value}</span></div>}
    </>:dato&&<><small className="lv2Eyebrow" style={{fontSize:L.eyebrowSize}}>{dato.label}</small><div className="lv2Dato" key={`${dato.label}-${dato.value}`} style={{fontSize:fitWrappedFontSize(dato.value,L.centerW-36,dato.label==='Hoy'?Math.max(L.dateSize,40):64,2,22,600)}}>{dato.value}</div></>}
   </div>
   {status}
  </footer>
 }
 const dato=extras.length?extras[tick%extras.length]:null
 const datoSize=dato?fitWrappedFontSize(dato.value,L.availW,L.datoSize,2,24,600):L.datoSize
 return <section className="lv2 lv2Stack" style={{padding:L.pad,gap:L.gap}}>
  {(cfg.logo||cfg.branch)&&<div className="lv2Top">
   {cfg.logo&&<img className="lv2Logo" src={LOGO_URL} alt="OBS" style={{width:L.logoW}}/>}
   {cfg.branch&&<div className="lv2Branch" style={{fontSize:L.branchSize}}>Sucursal {branch.name}</div>}
  </div>}
  {(cfg.time||cfg.date)&&<div className="lv2Main">
   {timeBlock}
   {cfg.date&&<div className="lv2Fecha" style={{fontSize:L.dateSize}}>{fecha}</div>}
  </div>}
  {(cfg.open||dato)&&<div className="lv2Bottom">
   {status}
   {dato&&<div className="lv2DatoStack" key={`${dato.label}-${dato.value}`}><small className="lv2Eyebrow" style={{fontSize:L.eyebrowSize}}>{dato.label}</small><span style={{fontSize:datoSize}}>{dato.value}</span></div>}
  </div>}
 </section>
}

function adMediaUrls(ad:any):string[]{const urls:string[]=[];if(ad?.media_url)urls.push(ad.media_url);for(const z of ad?.design?.zones||[]){if(z.media_url)urls.push(z.media_url);if(z.poster_url)urls.push(z.poster_url);if(z.backdrop_url)urls.push(z.backdrop_url)}return [...new Set(urls)]}
function orderedPreloadUrls(program:any,index:number):string[]{
 const items=program?.items||[];if(!items.length)return [LOGO_URL]
 const current=new Set(adMediaUrls(items[index%items.length]));const urls:string[]=[]
 // Primero el siguiente anuncio y luego el resto del ciclo. El actual va al
 // final: descargarlo completo mientras se reproduce compite por red/CPU.
 for(let k=1;k<=items.length;k++)urls.push(...adMediaUrls(items[(index+k)%items.length]))
 if(program?.branch?.photo_url)urls.push(program.branch.photo_url)
 urls.push(LOGO_URL,...current)
 return [...new Set(urls.filter(Boolean))]
}
async function cacheOneMedia(url:string):Promise<boolean>{
 try{
  const reg=await navigator.serviceWorker?.ready;const sw=reg?.active||navigator.serviceWorker?.controller
  if(sw)return await Promise.race([
   new Promise<boolean>(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(Boolean(e.data?.ok)&&!e.data?.failed?.length);sw.postMessage({type:'CACHE_MEDIA',urls:[url]},[ch.port2])}),
   new Promise<boolean>(r=>setTimeout(()=>r(false),30000))])
  return false // sin SW no se descarga el archivo entero a memoria: se reproduce en línea
 }catch{return false}
}
async function downloadProgramComplete(data:any):Promise<boolean>{
 // Siguiente anuncio primero y sin detenerse en el primer fallo: un archivo
 // lento no debe dejar sin precargar los demás del ciclo.
 let all=true
 for(const url of orderedPreloadUrls(data,0)){if(!await cacheOneMedia(url))all=false}
 return all
}
function Diagnostic(){
 const [info,setInfo]=useState<any>({});const [stats,setStats]=useState<any>({})
 const refs=useRef<(HTMLVideoElement|null)[]>([])
 useEffect(()=>{
  const v=document.createElement('video')
  const formats=[
   ['MP4 H.264 High 4.1 + AAC','video/mp4; codecs="avc1.640029, mp4a.40.2"'],
   ['MP4 H.264 Baseline','video/mp4; codecs="avc1.42E01E, mp4a.40.2"'],
   ['MP4 H.265','video/mp4; codecs="hvc1.1.6.L123.B0"'],
   ['WebM VP9','video/webm; codecs="vp9"'],['WebM AV1','video/webm; codecs="av01.0.05M.08"'],
  ].map(([name,type])=>({name,canPlay:v.canPlayType(type)||'no',mse:typeof MediaSource!=='undefined'&&MediaSource.isTypeSupported(type)}))
  ;(async()=>{
   let storage:any={},sw='sin Service Worker',cachesList:string[]=[]
   try{storage=await navigator.storage?.estimate?.()||{}}catch{/* no disponible */}
   try{
    const reg=await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL)
    if(reg?.active){sw=await new Promise<string>(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data?.version||'activo');reg.active!.postMessage({type:'GET_VERSION'},[ch.port2]);setTimeout(()=>resolve('activo, sin respuesta de versión'),1500)})}
    cachesList=await caches.keys()
   }catch{/* no disponible */}
   setInfo({formats,storage,sw,caches:cachesList})
  })()
  const t=setInterval(()=>{
   const next:any={}
   refs.current.forEach((el,i)=>{if(!el)return;const q=(el as any).getVideoPlaybackQuality?.();next[i]={time:el.currentTime.toFixed(1),readyState:el.readyState,error:el.error?`${el.error.code}: ${el.error.message||''}`:'sin error',dropped:q?.droppedVideoFrames??'no reporta',total:q?.totalVideoFrames??'no reporta',size:`${el.videoWidth}×${el.videoHeight}`}})
   setStats(next)
  },500)
  return()=>clearInterval(t)
 },[])
 const mb=(n?:number)=>n?`${(n/1024/1024).toFixed(1)} MB`:'no reporta'
 return <main className="diagnostic" data-diagnostic="1">
  <header><img src={LOGO_URL} alt="OBS"/><div><h1>Diagnóstico TV OBS</h1><p>v{APP_VERSION} · SW esperado {SW_VERSION} · SW activo {info.sw||'revisando…'}</p></div></header>
  <section className="diagGrid">
   <article><h2>Pantalla y navegador</h2><p><b>Ventana:</b> {innerWidth}×{innerHeight}</p><p><b>Pantalla:</b> {screen.width}×{screen.height}</p><p><b>devicePixelRatio:</b> {devicePixelRatio}</p><p><b>Orientación:</b> {screen.orientation?.type||'no reporta'}</p><p className="diagUa">{navigator.userAgent}</p></article>
   <article><h2>Formatos de video</h2>{(info.formats||[]).map((f:any)=><p key={f.name}><b>{f.name}:</b> canPlayType {f.canPlay} · MSE {f.mse?'sí':'no'}</p>)}</article>
   <article><h2>Compatibilidad</h2><p><b>Modo:</b> {isCompatTv()?'Ligero (TV débil/Roku)':'Completo'}</p><p><b>Service Worker:</b> {currentTvFeatures().serviceWorker?'sí':'no'} · <b>Pantalla completa:</b> {currentTvFeatures().fullscreen?'sí':'no'}</p><p><b>Enlace guardado:</b> {safeStorageRead(browserStorage(),TV_CREDENTIAL_KEY)?'sí':'no'} · <b>Programa guardado:</b> {(()=>{try{return JSON.parse(localStorage.getItem('obs_tv_program')||'null')?.branch?.name||'ninguno'}catch{return 'ninguno'}})()}</p><p>Si muestra otra sucursal, abre <b>/tv?reset=1</b> y enlaza de nuevo eligiendo la sucursal correcta.</p></article>
   <article><h2>Caché</h2><p><b>Uso:</b> {mb(info.storage?.usage)}</p><p><b>Cuota:</b> {mb(info.storage?.quota)}</p><p><b>Cachés:</b> {(info.caches||[]).join(', ')||'ninguna'}</p><p><b>En línea:</b> {navigator.onLine?'sí':'no'}</p></article>
   <article className="sharpness"><h2>Patrón de nitidez</h2><div className="sharpLines"/><p className="sharpTiny">OBS 1234567890 · texto pequeño 12px</p><p className="sharpMid">OBS Soluciones · Pinturas Osel · Sika · Panel Rey</p><p className="sharpBig">NÍTIDO 1080×1920</p></article>
  </section>
  <section className="diagVideos">
   {[0,1].map(i=><article key={i}><h2>Video de prueba {i?'con giro CSS 90°':'sin giro'}</h2>
    <div className={`diagVideoBox ${i?'rotated':''}`}><video ref={el=>{refs.current[i]=el}} src={DIAGNOSTIC_VIDEO_URL} autoPlay muted loop playsInline preload="auto" controls={false}/></div>
    <p><b>Estado:</b> {stats[i]?`${stats[i].size} · ${stats[i].time}s · readyState ${stats[i].readyState}`:'cargando'}</p>
    <p><b>Error:</b> {stats[i]?.error||'sin error'}</p><p><b>Cuadros perdidos:</b> {stats[i]?.dropped??'—'} de {stats[i]?.total??'—'}</p>
   </article>)}
  </section>
  <p className="diagFoot">Fotografía esta pantalla completa y mándala para decidir si el giro CSS es seguro en esta TV.</p>
 </main>
}
function TV(){
 const compat=isCompatTv()
 const resetRequested=new URLSearchParams(location.search).get('reset')==='1'
 const [pair,setPair]=useState<any>(()=>resetRequested?null:readStoredPairing(browserStorage()));const [pairErr,setPairErr]=useState('');const [pairStatus,setPairStatus]=useState('');const [credential,setCredential]=useState(()=>resetRequested?'':safeStorageRead(browserStorage(),TV_CREDENTIAL_KEY));const [credentialPersisted,setCredentialPersisted]=useState(true)
 const [syncStatus,setSyncStatus]=useState('Conectando con el panel…');const [lastSync,setLastSync]=useState('')
 const [program,setProgram]=useState<any>(()=>{if(resetRequested)return null;try{return JSON.parse(localStorage.getItem('obs_tv_program')||'null')}catch{return null}})
 const [isFs,setIsFs]=useState(Boolean(document.fullscreenElement));const [audioUnlocked,setAudioUnlocked]=useState(false);const [playSignal,setPlaySignal]=useState(0);const [playbackStatus,setPlaybackStatus]=useState('');const [welcomeUntil,setWelcomeUntil]=useState(0)
 type Slot={key:number,index:number,ready:boolean}
 const [slots,setSlots]=useState<Slot[]>([{key:0,index:0,ready:false},{key:1,index:1,ready:false}])
 const [activeSlot,setActiveSlot]=useState(0);const [fading,setFading]=useState(false)
 const timer=useRef<any>(null);const fsBtn=useRef<HTMLButtonElement>(null);const seenReload=useRef<string|null>(null);const programRef=useRef<any>(program);const lastHeartbeat=useRef(0);const statusRef=useRef('');const pendingAdvance=useRef(false);const applyingRef=useRef('');const credentialRef=useRef(credential);const creatingPairRef=useRef(false);const pollingPairRef=useRef(false)
 const token=()=>credentialRef.current||safeStorageRead(browserStorage(),TV_CREDENTIAL_KEY)
 const createPair=useCallback(async(force=false)=>{if(!supabase||creatingPairRef.current)return;const stored=readStoredPairing(browserStorage());if(!force&&stored){setPair(stored);return}creatingPairRef.current=true;setPairErr('');setPairStatus('');try{const {data,error}=await supabase.rpc('tv_create_pairing');if(error||!/^\d{6}$/.test(data?.code||'')){setPair(null);setPairErr(error?.message||'No se recibió un código válido. Revisa internet y la migración Etapa 1 en Supabase.');return}storePairing(browserStorage(),data);setPair(data)}catch{setPair(null);setPairErr('Sin internet. Revisa la conexión y toca Reintentar.')}finally{creatingPairRef.current=false}},[])
 const programSignature=(data:any)=>JSON.stringify({items:data?.items||[],branch:data?.branch?.id,photo:data?.branch?.photo_url,rotation:data?.screen?.rotation})
 const applyProgram=useCallback(async(data:any)=>{
   const sig=programSignature(data)
   if(programRef.current&&programSignature(programRef.current)===sig){programRef.current=data;setProgram(data);return}
   if(applyingRef.current===sig)return
   applyingRef.current=sig
   // En TVs capaces el contenido nuevo entra cuando sus archivos bajaron
   // completos. PERO si cambió la sucursal, no hay programa previo o es una
   // TV débil (Roku y similares), se aplica al instante: esperar descargas
   // dejaba la pantalla atorada en la sucursal anterior (Lázaro Cárdenas).
   const branchChanged=!programRef.current||programRef.current.branch?.id!==data.branch?.id
   const previousHasAds=Boolean(programRef.current?.items?.length)
   if(supabase&&!compat&&!branchChanged&&previousHasAds){
     // Espera breve a descargar, pero NUNCA bloquea el programa nuevo:
     // si un archivo tarda o falla, se aplica igual y sigue bajando en
     // segundo plano. Antes esperaba 60 s, no aplicaba y reintentaba en
     // cada sondeo: la TV se quedaba en bienvenida con anuncios al aire.
     const complete=await Promise.race([downloadProgramComplete(data),new Promise<boolean>(r=>setTimeout(()=>r(false),8000))])
     if(applyingRef.current!==sig)return
     if(!complete)setSyncStatus('Conectada · descargando contenido en segundo plano')
   }else if(supabase){void downloadProgramComplete(data).catch(()=>false)}
   if(applyingRef.current!==sig)return
   applyingRef.current=''
   programRef.current=data;setProgram(data)
   try{localStorage.setItem('obs_tv_program',JSON.stringify(data));localStorage.setItem('obs_tv_program_at',new Date().toISOString())}catch{/* sigue en memoria */}
 },[])
 const load=useCallback(async(overrideToken='')=>{if(!supabase){applyProgram({branch:demoBranches[0],items:demoAds,screen:{rotation:0}});return}const t=overrideToken||token();if(!t){setSyncStatus('Sin enlace: esperando código');return}try{const rpc=supabase.rpc('tv_get_program',{p_token:t});const {data,error}=await Promise.race([rpc,new Promise<any>(r=>setTimeout(()=>r({data:null,error:{message:'El panel tardó demasiado en responder'}}),15000))]);if(error||!data?.status){setSyncStatus(`Sin conexión con el panel${error?.message?': '+error.message:''}. Reintentando solo…`);return}if(data.status==='invalid'){credentialRef.current='';setCredential('');safeStorageRemove(browserStorage(),TV_CREDENTIAL_KEY);safeStorageRemove(browserStorage(),TV_PAIRING_KEY);try{localStorage.removeItem('obs_tv_program')}catch{}programRef.current=null;setProgram(null);createPair(true);return}if(data.status!=='ok')return
   if(data.screen?.reload_requested_at&&seenReload.current!==data.screen.reload_requested_at){seenReload.current=data.screen.reload_requested_at;setSlots([{key:Date.now(),index:0,ready:false},{key:Date.now()+1,index:1,ready:false}]);setActiveSlot(0)}
   setSyncStatus('Conectada');setLastSync(new Date().toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit'}));await applyProgram(data)}catch{setSyncStatus('Sin internet. Reintentando solo…');return}},[createPair,applyProgram])
 const requestWake=useCallback(()=>{(navigator as any).wakeLock?.request('screen').then((lock:any)=>{lock?.addEventListener?.('release',()=>{if(document.visibilityState==='visible')requestWake()})}).catch(()=>{})},[])
 useEffect(()=>{requestWake()
  const onVis=()=>{if(document.visibilityState==='visible'){requestWake();load()}}
  const onFs=()=>{setIsFs(Boolean(document.fullscreenElement));setPlaySignal(x=>x+1);if(document.fullscreenElement)requestWake()}
  document.addEventListener('visibilitychange',onVis);document.addEventListener('fullscreenchange',onFs)
  if(resetRequested){safeStorageRemove(browserStorage(),TV_CREDENTIAL_KEY);safeStorageRemove(browserStorage(),TV_PAIRING_KEY);try{localStorage.removeItem('obs_tv_program');localStorage.removeItem('obs_tv_program_at')}catch{}credentialRef.current='';programRef.current=null;createPair(true)}
  else if(supabase&&!token())createPair()
  load();const poll=setInterval(load,compat?15000:30000);const onOnline=()=>load();window.addEventListener('online',onOnline);let ch:any;if(supabase&&!compat)ch=supabase.channel('tv').on('postgres_changes',{event:'*',schema:'public',table:'published_items'},()=>{void load()}).on('postgres_changes',{event:'*',schema:'public',table:'publications'},()=>{void load()}).subscribe()
  return()=>{clearInterval(poll);window.removeEventListener('online',onOnline);document.removeEventListener('visibilitychange',onVis);document.removeEventListener('fullscreenchange',onFs);if(ch)supabase?.removeChannel(ch)}},[load,createPair,requestWake])
 useEffect(()=>{if(!isFs)fsBtn.current?.focus()},[isFs,pair,program])
 useEffect(()=>{if(!supabase||!pair?.secret||credential)return;let alive=true;const poll=async()=>{if(!alive||pollingPairRef.current)return;pollingPairRef.current=true;try{const result=await pollPairingOnce({rpc:async(secret)=>await supabase!.rpc('tv_poll_pairing',{p_secret:secret}),pair,storage:browserStorage(),onClaimed:()=>setPairStatus('Código aceptado. Enlazando esta TV…'),onCredential:(nextToken,persisted)=>{credentialRef.current=nextToken;setCredential(nextToken);setCredentialPersisted(persisted);setPair(null);setPairStatus('');void load(nextToken)}});if(!alive)return;if(result.status==='expired'||result.status==='invalid'){setPair(null);void createPair(true)}else if(result.status==='error')setPairStatus('Código listo. Reintentando conexión con el panel…')}catch{if(alive)setPairStatus('Código listo. Reintentando conexión con el panel…')}finally{pollingPairRef.current=false}};void poll();const t=setInterval(poll,2000);const onOnline=()=>void poll();window.addEventListener('online',onOnline);return()=>{alive=false;clearInterval(t);window.removeEventListener('online',onOnline)}},[pair,credential,load,createPair])
 const items:Ad[]=program?.items||[];const branch:Branch|null=program?.branch||(supabase?null:demoBranches[0])
 const slotAd=(slot:Slot)=>items.length?items[((slot.index%items.length)+items.length)%items.length]:undefined
 const ad=slotAd(slots[activeSlot]);const nextSlot=slots[1-activeSlot]
 const sendHeartbeat=useCallback((title:string,status=statusRef.current,force=false)=>{
   if(!supabase||!token())return;const now=Date.now();if(!force&&now-lastHeartbeat.current<3000)return;lastHeartbeat.current=now
   const label=status&&status!=='reproduciendo'?`${title||'Anuncio'} · Video: ${status}`:(title||'Bienvenida')
   void supabase.rpc('tv_heartbeat',{p_token:token(),p_current_title:label.slice(0,160)})
 },[])
 const reportPlayback=useCallback((status:string)=>{
   if(statusRef.current===status)return;statusRef.current=status;setPlaybackStatus(status)
   try{const log=JSON.parse(localStorage.getItem('obs_tv_playback_log')||'[]');log.push({at:new Date().toISOString(),ad:ad?.title||'',status});localStorage.setItem('obs_tv_playback_log',JSON.stringify(log.slice(-20)))}catch{/* opcional */}
   sendHeartbeat(ad?.title||'Bienvenida',status,true)
 },[ad?.id,ad?.title,sendHeartbeat])
 // Al cambiar el programa ya descargado, las dos capas se reinician limpias.
 const itemsKey=JSON.stringify(items.map(x=>x.id+JSON.stringify(x.design||x.media_url)))
 useEffect(()=>{setSlots([{key:Date.now(),index:0,ready:false},{key:Date.now()+1,index:1,ready:false}]);setActiveSlot(0);setFading(false);pendingAdvance.current=false},[itemsKey])
 const markReady=useCallback((slotIndex:number)=>setSlots(prev=>prev[slotIndex].ready?prev:prev.map((s,i)=>i===slotIndex?{...s,ready:true}:s)),[])
 const advance=useCallback(()=>{
   if(items.length<=1||fading)return
   if(!compat&&!nextSlot.ready){pendingAdvance.current=true;reportPlayback('cargando siguiente');return}
   pendingAdvance.current=false;setFading(true)
   const incoming=1-activeSlot,outgoing=activeSlot,incomingIndex=slots[incoming].index
   setActiveSlot(incoming)
   setTimeout(()=>{
     setSlots(prev=>prev.map((s,i)=>i===outgoing?{key:Date.now()+outgoing,index:incomingIndex+1,ready:false}:s))
     setFading(false)
   },650)
 },[items.length,fading,nextSlot.ready,activeSlot,slots,reportPlayback])
 useEffect(()=>{if(pendingAdvance.current&&nextSlot.ready)advance()},[nextSlot.ready,advance])
 const pendingSince=useRef(0)
 useEffect(()=>{if(!pendingAdvance.current){pendingSince.current=0;return}if(!pendingSince.current)pendingSince.current=Date.now();const t=setTimeout(()=>{if(pendingAdvance.current){pendingAdvance.current=false;pendingSince.current=0;setSlots(prev=>prev.map((s,i)=>i===1-activeSlot?{...s,ready:true}:s))}},8000);return()=>clearTimeout(t)},[nextSlot.ready,activeSlot,items.length])
 useEffect(()=>{
   if(!ad||items.length<=1)return
   const vd=longestVideoDuration(ad);const configured=Number(ad.duration_seconds||10);const seconds=Math.min(180,Math.max(3,vd?Math.max(vd,configured)+3:(isFinite(configured)&&configured>0?configured:10)))
   statusRef.current='';setPlaybackStatus('');sendHeartbeat(ad.title||'Anuncio','',true)
   timer.current=setTimeout(advance,seconds*1000);return()=>clearTimeout(timer.current)
 },[ad?.id,activeSlot,items.length,advance,sendHeartbeat])
 useEffect(()=>{const t=setInterval(()=>sendHeartbeat(ad?.title||'Bienvenida',statusRef.current,true),30000);return()=>clearInterval(t)},[ad?.title,sendHeartbeat])
 const activeIndex=slots[activeSlot].index
 useEffect(()=>{if(compat||!items.length)return;let alive=true
  ;(async()=>{for(const url of orderedPreloadUrls(program,activeIndex)){if(!alive)return;await cacheOneMedia(url)}})()
  return()=>{alive=false}
 },[compat,itemsKey,activeIndex])
 const handlePlaybackError=useCallback(()=>{
   reportPlayback('no compatible, saltando')
   if(items.length<=1){setWelcomeUntil(Date.now()+15000);setTimeout(()=>{setWelcomeUntil(0);setSlots(prev=>prev.map((s,i)=>i===activeSlot?{...s,key:Date.now(),ready:false}:s))},15000);return}
   advance()
 },[items.length,advance,reportPlayback,activeSlot])
 const startFs=async()=>{setAudioUnlocked(true);setPlaySignal(x=>x+1);requestWake();try{await document.documentElement.requestFullscreen()}catch{/* sigue reproduciendo */}}
 const versionBadge=!isFs&&<div className="tvVersion" data-tv-version>v{APP_VERSION} · {compat?'modo ligero':'SW '+SW_VERSION}</div>
 const resetTv=()=>{safeStorageRemove(browserStorage(),TV_CREDENTIAL_KEY);safeStorageRemove(browserStorage(),TV_PAIRING_KEY);try{localStorage.removeItem('obs_tv_program');localStorage.removeItem('obs_tv_program_at')}catch{}credentialRef.current='';setCredential('');programRef.current=null;setProgram(null);setPair(null);void createPair(true)}
 const statusPill=(compat||syncStatus!=='Conectada'||!isFs)&&<div className="tvStatusPill" data-tv-status>{branch?`${branch.name} · `:''}{program?.screen?.name?program.screen.name+' · ':''}{syncStatus} · {items.length} anuncio(s){lastSync?' · '+lastSync:''} · v{APP_VERSION}{compat?' · ligero':''}</div>
 const fsOverlay=!isFs&&<div className="fsOverlay"><img src={LOGO_URL} alt="OBS"/><button ref={fsBtn} autoFocus className="fsStart" onClick={startFs}>{compat?'Iniciar reproducción':'Iniciar pantalla completa'}</button><p>Presiona OK en el control remoto{compat?' · Esta TV usa modo ligero: deja esta página abierta':''}</p>{credential&&!credentialPersisted&&<p>Esta TV no guardó el enlace: funcionará ahora, pero al apagarla puede pedir código otra vez.</p>}{credential&&<button className="tvResetBtn" onClick={resetTv}>Cambiar sucursal / nuevo código</button>}{versionBadge}</div>
 if(supabase&&credential&&!branch)return <main className="pairing"><img src={LOGO_URL}/><h1>Conectando esta pantalla…</h1><p>{syncStatus}</p><p>Si muestra otra sucursal o no avanza, usa el botón de abajo y enlaza de nuevo eligiendo la sucursal correcta en el panel.</p>{fsOverlay}{statusPill}</main>
 if(supabase&&!credential)return <main className="pairing"><img src={LOGO_URL}/><h1>Conectar esta pantalla</h1><p>En el panel entra a <b>Pantallas → Conectar TV</b> y escribe este código:</p>{pair?.code?<div className="codeDigits">{String(pair.code).split('').map((d:string,i:number)=><span key={i}>{d}</span>)}</div>:<div className="codeWait">{pairErr?'No se pudo generar el código':'Generando código…'}</div>}{pairStatus&&<p className="pairStatus" role="status">{pairStatus}</p>}{pairErr&&<><p className="pairError">{pairErr}</p><button className="primary big" onClick={()=>createPair(true)}>Reintentar</button></>}<p>Caduca en 15 minutos. Al enlazarla arrancará sola cada vez que se encienda.</p>{fsOverlay}</main>
 const rotation=program?.screen?.rotation||0
 const renderSlot=(slot:Slot,slotIndex:number)=>{
   const slotItem=slotAd(slot);const sz=slotItem?adSize(slotItem):{orientation:'vertical' as Orientation,width:1080,height:1920}
   const horizontal=sz.orientation==='horizontal';const effectiveRotation=horizontal?0:(rotation===270?270:90)
   const isActive=slotIndex===activeSlot
   return <div key={slotIndex} className={`tvLayer ${isActive?'active':'inactive'}`} data-tv-layer={slotIndex} aria-hidden={!isActive}>
    <div className="stageWrap"><div className={`tvStageBox ${horizontal?'horizontal':effectiveRotation===90||effectiveRotation===270?'rotated':''}`} style={{transform:`rotate(${effectiveRotation}deg)`}}><Stage width={sz.width} height={sz.height}>
     {!slotItem||(isActive&&welcomeUntil>Date.now())?<Welcome branch={branch!} width={sz.width} height={sz.height}/>
      :<div key={slot.key} className="tvFade"><AdView ad={slotItem} branch={branch!} audioUnlocked={audioUnlocked} playSignal={playSignal} active={isActive} loopSingle={items.length<=1} onReady={()=>markReady(slotIndex)} onError={isActive?handlePlaybackError:()=>markReady(slotIndex)} onEnded={isActive?advance:undefined} onPlaybackStatus={isActive?reportPlayback:undefined}/></div>}
    </Stage></div></div>
   </div>
 }
 return <main className={`tv${isFs?' isFs':''}${compat?' compat':''}`}>
  {slots.map(renderSlot)}
  {statusPill}
  {fsOverlay}
 </main>
}

// Clima por sucursal: la llave vive SOLO en Supabase (Edge Function "clima",
// secreto WEATHERAPI_KEY). El navegador/TV nunca ve la llave. Sin configurar
// o sin dato fresco, no se inventa nada.
export type WeatherData={city:string;temp_c:number;condition:string;updated_at:string}
const weatherCache=new Map<string,{at:number,data:WeatherData|null}>()
function useWeather(branch:Branch){
 const city=weatherQueryForBranch(branch);const cityLabel=weatherCityLabel(branch)
 const [data,setData]=useState<WeatherData|null>(()=>weatherCache.get(branch.slug)?.data||null)
 useEffect(()=>{let alive=true;if(!city)return
  const load=async()=>{const hit=weatherCache.get(branch.slug);if(hit&&Date.now()-hit.at<30*60000){if(alive)setData(hit.data);return}
   try{const base=(import.meta as any).env?.VITE_SUPABASE_URL;const anon=(import.meta as any).env?.VITE_SUPABASE_ANON_KEY
    if(!base)throw new Error('sin configurar')
    const r=await fetch(`${base}/functions/v1/clima?q=${encodeURIComponent(city)}`,{headers:anon?{apikey:anon,Authorization:`Bearer ${anon}`}:{}})
    if(!r.ok)throw new Error(String(r.status));const j=await r.json()
    const d:WeatherData={city:cityLabel,temp_c:Math.round(j.temp_c),condition:j.condition||'',updated_at:j.updated_at||new Date().toISOString()}
    weatherCache.set(branch.slug,{at:Date.now(),data:d});if(alive)setData(d)
   }catch{weatherCache.set(branch.slug,{at:Date.now(),data:null});if(alive)setData(null)}}
  load();const t=setInterval(load,30*60000);return()=>{alive=false;clearInterval(t)}},[branch.slug,city,cityLabel])
 return data
}
const weatherLabel=(w:WeatherData|null)=>w?`${w.temp_c}°C · ${w.condition} · ${w.city}`:'Clima por configurar'

function Welcome({branch,width=1080,height=1920}:{branch:Branch,width?:number,height?:number}){
 const s=openState(branch);const W=welcomePremium(width,height)
 const title=`Bienvenido a OBS ${branch.name}`
 const weather=useWeather(branch);const pills=<div className="wc2Pills" style={{gap:14}}><span style={{fontSize:W.pillSize}}>{weatherLabel(weather)}</span><span style={{fontSize:W.pillSize}}><i className={s.open?'on':'off'}/>{s.label}</span>{branch.whatsapp&&<span style={{fontSize:W.pillSize}}>WhatsApp {branch.whatsapp}</span>}</div>
 const date=W.showDate?<small className="wc2Date" style={{fontSize:W.dateSize}}>{timeLabel()}</small>:null
 if(W.mode==='fila')return <section className="wc2 wc2Fila" style={{padding:`0 ${W.pad}px`,gridTemplateColumns:`${W.logoW}px minmax(0,1fr) ${W.metaW}px`,columnGap:W.gap}}>
  <img className="wc2Logo" src={LOGO_URL} alt="OBS" style={{width:W.logoW}}/>
  <div className="wc2Main"><h1 style={{fontSize:W.titleSize}}>{title}</h1><p className="wc2Brands" style={{fontSize:W.brandSize}}>Pinturas Osel · Sika · Panel Rey</p></div>
  <div className="wc2Meta">{pills}{date}</div>
 </section>
 if(W.mode==='split')return <section className="wc2 wc2Split" style={{padding:W.pad,gridTemplateColumns:`minmax(0,1fr) ${branch.photo_url?W.photoW+'px':0}`,columnGap:branch.photo_url?64:0}}>
  <div className="wc2Main" style={{gap:W.gap}}>
   <img className="wc2Logo" src={LOGO_URL} alt="OBS" style={{width:W.logoW}}/>
   <h1 style={{fontSize:W.titleSize}}>{title}</h1>
   <p className="wc2Brands" style={{fontSize:W.brandSize}}>Pinturas Osel · Sika · Panel Rey</p>
   {branch.address&&<p className="wc2Address" style={{fontSize:W.addressSize}}>{branch.address}</p>}
   {pills}{date}
  </div>
  {branch.photo_url&&<img className="wc2Photo" src={branch.photo_url} alt="" style={{width:W.photoW,height:W.photoH}}/>}
 </section>
 return <section className="wc2 wc2Stack" style={{padding:W.pad,gap:W.gap}}>
  {W.showPhoto&&branch.photo_url&&<img className="wc2Photo" src={branch.photo_url} alt="" style={{width:W.photoW,height:W.photoH}}/>}
  <img className="wc2Logo" src={LOGO_URL} alt="OBS" style={{width:W.logoW}}/>
  <h1 style={{fontSize:W.titleSize}}>{title}</h1>
  <p className="wc2Brands" style={{fontSize:W.brandSize}}>Pinturas Osel · Sika · Panel Rey</p>
  {W.showAddress&&branch.address&&<p className="wc2Address" style={{fontSize:W.addressSize}}>{branch.address}</p>}
  {pills}{date}
 </section>
}
// Pool de elementos <video> por URL: el mismo elemento (con su buffer y su
// decodificador ya calientes) se reusa en cada vuelta del ciclo. Antes cada
// ciclo recreaba el elemento y la TV volvía a descargar/decodificar desde
// cero: por eso se trababa al iniciar SIEMPRE, no solo la primera vez.
const videoPool=new Map<string,HTMLVideoElement>()
function pooledVideo(url:string):HTMLVideoElement{
 let v=videoPool.get(url)
 if(v&&!v.parentNode){videoPool.delete(url);videoPool.set(url,v);return v}
 if(v){const extra=document.createElement('video');extra.src=url;extra.preload='auto';extra.muted=true;extra.defaultMuted=true;extra.playsInline=true;extra.controls=false;extra.disablePictureInPicture=true;return extra}
 v=document.createElement('video')
 v.src=url;v.preload='auto';v.muted=true;v.defaultMuted=true;v.playsInline=true
 v.controls=false;v.disablePictureInPicture=true
 v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('x5-playsinline','')
 videoPool.set(url,v)
 while(videoPool.size>4){const k=videoPool.keys().next().value as string;if(k===url)break;const old=videoPool.get(k)!;videoPool.delete(k);try{old.pause();old.removeAttribute('src');old.load()}catch{/* ya liberado */}}
 return v
}
function bufferedAhead(v:HTMLVideoElement):number{
 try{for(let i=0;i<v.buffered.length;i++)if(v.buffered.start(i)<=v.currentTime+.1&&v.buffered.end(i)>v.currentTime)return v.buffered.end(i)-v.currentTime}catch{/* sin buffer reportado */}
 return 0
}
function VideoZone({zone,onError,onEnded,audioUnlocked=false,active=true,loopSingle=false,playSignal=0,onPlaybackStatus,onReady}:{zone:Zone,onError:()=>void,onEnded?:()=>void,audioUnlocked?:boolean,active?:boolean,loopSingle?:boolean,playSignal?:number,onPlaybackStatus?:(status:string)=>void,onReady?:()=>void}){
 const hostRef=useRef<HTMLDivElement>(null)
 const videoRef=useRef<HTMLVideoElement|null>(null)
 const [ready,setReady]=useState(false);const [failed,setFailed]=useState(false)
 const state=useRef({retries:0,lastTime:0,lastProgress:Date.now(),failed:false,ended:false,started:false,ready:false,prerolled:false})
 const activeRef=useRef(active);activeRef.current=active
 const report=useCallback((status:string)=>onPlaybackStatus?.(status),[onPlaybackStatus])
 const markReady=useCallback(()=>{if(state.current.ready)return;state.current.ready=true;setReady(true);onReady?.()},[onReady])
 const fail=useCallback(()=>{if(state.current.failed||!activeRef.current)return;state.current.failed=true;setFailed(true);report('no compatible, saltando');setTimeout(()=>onError(),1200)},[onError,report])
 const attempt=useCallback(()=>{
  const v=videoRef.current;if(!v||state.current.failed)return
  if(!activeRef.current){
   // Pre-roll en la capa oculta: reproduce en silencio hasta el primer
   // cuadro y pausa ahí. Al entrar en pantalla ya está decodificado y
   // con buffer, no arranca de cero frente al cliente.
   v.muted=true
   if(!state.current.prerolled){const p=v.play();if(p&&p.catch)p.catch(()=>{/* precarga sigue con preload=auto */})}
   return
  }
  v.volume=Math.min(1,Math.max(0,zone.volume??0.7))
  const wantAudio=Boolean(zone.audio&&audioUnlocked)
  v.defaultMuted=!wantAudio;v.muted=!wantAudio
  if(v.ended||(isFinite(v.duration)&&v.duration>0&&v.currentTime>=v.duration-.05))v.currentTime=0
  const p=v.play();if(p&&p.catch)p.catch(()=>{v.muted=true;const q=v.play();if(q&&q.catch)q.catch(()=>report('esperando reproducción'))})
 },[zone.audio,zone.volume,audioUnlocked,report])
 const retry=useCallback(()=>{
  if(state.current.failed)return
  state.current.retries++;state.current.lastProgress=Date.now();report(`reintentando ${state.current.retries}/5`);attempt()
 },[attempt,report])
 // Montar el elemento del pool (nunca se recrea entre ciclos).
 useEffect(()=>{
  const host=hostRef.current;if(!host||!zone.media_url)return
  const v=pooledVideo(zone.media_url);videoRef.current=v
  v.className='zoneMedia videoPlayer';v.dataset.videoZone='1'
  v.style.objectFit=zone.fit||'contain';v.style.objectPosition=zone.focus||'center'
  if(zone.poster_url)v.poster=zone.poster_url
  v.loop=loopSingle
  state.current={retries:0,lastTime:0,lastProgress:Date.now(),failed:false,ended:false,started:false,ready:false,prerolled:false}
  setReady(false);setFailed(false)
  const checkReady=()=>{
   // Listo de verdad: primer cuadro decodificado Y buffer por delante
   // (o todo el video si es corto). loadeddata solo no basta: entraba en
   // pantalla y se trababa a los pocos cuadros en cada ciclo.
   const need=isFinite(v.duration)&&v.duration>0?Math.min(4,Math.max(1,v.duration-.2)):4
   if(v.readyState>=3&&bufferedAhead(v)>=need){markReady();return true}
   if(v.readyState>=4){markReady();return true}
   return false
  }
  const onPlaying=()=>{
   state.current.started=true;state.current.lastProgress=Date.now();checkReady()
   if(!activeRef.current&&!state.current.prerolled){
    state.current.prerolled=true
    const rvfc=(v as any).requestVideoFrameCallback
    const pauseAtStart=()=>{if(!activeRef.current){v.pause();if(v.currentTime>.4)v.currentTime=0}}
    if(rvfc)rvfc.call(v,pauseAtStart);else setTimeout(pauseAtStart,120)
   }
   if(activeRef.current)report('reproduciendo')
  }
  const onEndedEv=()=>{if(loopSingle)return;if(state.current.ended)return;state.current.ended=true;report('reproduciendo');onEnded?.()}
  const onErrorEv=()=>{if(activeRef.current&&state.current.retries<5)retry();else if(activeRef.current)fail();else markReady()}
  const onWait=()=>{if(activeRef.current)report('cargando')}
  const onProgress=()=>checkReady()
  v.addEventListener('playing',onPlaying);v.addEventListener('canplaythrough',onProgress)
  v.addEventListener('progress',onProgress);v.addEventListener('loadeddata',onProgress)
  v.addEventListener('ended',onEndedEv);v.addEventListener('error',onErrorEv)
  v.addEventListener('waiting',onWait);v.addEventListener('stalled',onWait)
  host.appendChild(v)
  if(v.readyState>=2)checkReady()
  attempt()
  return()=>{
   v.removeEventListener('playing',onPlaying);v.removeEventListener('canplaythrough',onProgress)
   v.removeEventListener('progress',onProgress);v.removeEventListener('loadeddata',onProgress)
   v.removeEventListener('ended',onEndedEv);v.removeEventListener('error',onErrorEv)
   v.removeEventListener('waiting',onWait);v.removeEventListener('stalled',onWait)
   // Se pausa y se regresa al inicio, pero NO se quita el src ni se llama
   // load(): el buffer queda vivo en el pool para la siguiente vuelta.
   try{v.pause();if(v.currentTime>0)v.currentTime=0}catch{/* sigue en pool */}
   if(v.parentNode===host)host.removeChild(v)
   if(videoRef.current===v)videoRef.current=null
  }
 },[zone.media_url])
 useEffect(()=>{const v=videoRef.current;if(v){v.loop=loopSingle;v.style.objectFit=zone.fit||'contain';v.style.objectPosition=zone.focus||'center'}},[loopSingle,zone.fit,zone.focus])
 useEffect(()=>{if(ready&&videoRef.current)videoRef.current.classList.add('ready')},[ready])
 useEffect(()=>{attempt()},[attempt,active,playSignal])
 useEffect(()=>{
  if(!active)return
  const t=setInterval(()=>{
   const v=videoRef.current;if(!v||state.current.failed||state.current.ended||v.ended)return
   if(!v.paused&&v.currentTime>state.current.lastTime+0.05){
     state.current.lastTime=v.currentTime;state.current.lastProgress=Date.now()
     if(state.current.retries>0){state.current.retries=0;report('reproduciendo')}
     return
   }
   const stuck=Date.now()-state.current.lastProgress
   const buffering=v.readyState<3||v.networkState===2
   const limit=v.paused?3000:buffering?15000:6000
   if(stuck>limit){if(state.current.retries<5)retry();else fail()}
  },1000)
  return()=>clearInterval(t)
 },[retry,fail,active,zone.media_url,report])
 const fallback=<div className="videoFallback">{zone.poster_url?<img src={zone.poster_url} alt=""/>:<img src={LOGO_URL} alt="OBS"/>}{failed&&<p>Video no compatible con esta pantalla.<br/>Usa MP4 H.264 (AVC) con audio AAC.</p>}</div>
 return <div className="zoneMediaWrap">{fallback}<div ref={hostRef} className="videoHost"/></div>
}
function ImageZone({zone,onError,onReady,active=true}:{zone:Zone,onError:()=>void,onReady?:()=>void,active?:boolean}){
 const imgRef=useRef<HTMLImageElement>(null);const [ready,setReady]=useState(false)
 useEffect(()=>{
  let cancelled=false;setReady(false)
  const img=imgRef.current;if(!img)return
  const done=()=>{if(!cancelled){setReady(true);onReady?.()}}
  const dec=()=>{if(img.decode)img.decode().then(done).catch(done);else done()};if(img.complete&&img.naturalWidth)dec()
  else{img.onload=dec;img.onerror=()=>{if(active)onError();else done()}}
  return()=>{cancelled=true}
 },[zone.media_url,active])
 return <div className="zoneMediaWrap">
  {zone.backdrop_url&&<img className="zoneMediaBackdrop" aria-hidden="true" src={zone.backdrop_url}/>}
  <img ref={imgRef} className={`zoneMedia imagePlayer${ready?' ready':''}`} style={{objectFit:zone.fit||'contain',objectPosition:zone.focus||'center'}} src={zone.media_url} onError={()=>{if(active)onError();else onReady?.()}}/>
 </div>
}
function ZoneView({zone,branch,onError,onEnded,audioUnlocked=false,active=true,loopSingle=false,staticMode=false,playSignal=0,onPlaybackStatus,onReady}:{zone:Zone,branch:Branch,onError:()=>void,onEnded?:()=>void,audioUnlocked?:boolean,active?:boolean,loopSingle?:boolean,staticMode?:boolean,playSignal?:number,onPlaybackStatus?:(status:string)=>void,onReady?:()=>void}){
 const [qr,setQr]=useState('');useEffect(()=>{if(zone.kind==='qr'&&zone.link_url)QRCode.toDataURL(zone.link_url,{width:720,margin:2}).then(setQr).catch(()=>setQr(''))},[zone.kind,zone.link_url])
 useEffect(()=>{if(!['image','video'].includes(zone.kind)||staticMode)onReady?.()},[zone.kind,staticMode])
 let inner:any
 if(zone.kind==='image'&&zone.media_url)inner=<ImageZone zone={zone} onError={onError} onReady={onReady} active={active}/>
 else if(zone.kind==='video'&&zone.media_url)inner=staticMode
  ?<div className="zoneMediaWrap" data-static-video="1">{zone.poster_url?<img className="zoneMedia" src={zone.poster_url} alt=""/>:<div className="videoFallback"><img src={LOGO_URL} alt="OBS"/></div>}</div>
  :<VideoZone zone={zone} onError={onError} onEnded={onEnded} audioUnlocked={audioUnlocked} active={active} loopSingle={loopSingle} playSignal={playSignal} onPlaybackStatus={onPlaybackStatus} onReady={onReady}/>
 else if(zone.kind==='qr'&&zone.title&&zone.link_url)inner=<section className={`zoneQr size-${zoneClass(zone)}${zone.w<=600?' narrow':''}${zone.h>=900?' tall':''}`}><img className="zoneLogo" src={LOGO_URL}/><h1>{zone.title||'Escanea'}</h1>{zone.body&&<p>{zone.body}</p>}{qr?<img className="zoneQrImg" src={qr}/>:<b>Enlace QR por configurar</b>}</section>
 else if(zone.kind==='text'&&(zone.title||zone.body))inner=<section className={`zoneText size-${zoneClass(zone)}${zone.w<=600?' narrow':''}${zone.h>=900?' tall':''}`}><img className="zoneLogo" src={LOGO_URL}/><h1>{zone.title}</h1>{zone.body&&<p>{zone.body}</p>}</section>
 else if(zone.kind==='welcome')inner=<Welcome branch={branch} width={zone.w} height={zone.h}/>
 else if(zone.kind==='live')inner=<LiveView zone={zone} branch={branch}/>
 else inner=<Welcome branch={branch} width={zone.w} height={zone.h}/>
 return <div className={`zone size-${zoneClass(zone)}`} style={{left:zone.x,top:zone.y,width:zone.w,height:zone.h}}>{inner}</div>
}
function AdView({ad,branch,onError,onEnded,audioUnlocked=false,active=true,loopSingle=false,staticMode=false,playSignal=0,onPlaybackStatus,onReady}:{ad:Ad,branch:Branch,onError:()=>void,onEnded?:()=>void,audioUnlocked?:boolean,active?:boolean,loopSingle?:boolean,staticMode?:boolean,playSignal?:number,onPlaybackStatus?:(status:string)=>void,onReady?:()=>void}){
 const readyRef=useRef(false)
 const hasMedia=Boolean(ad.design?.zones?.some(z=>['image','video'].includes(z.kind)&&z.media_url)||(['image','video'].includes(ad.kind)&&ad.media_url))
 useEffect(()=>{readyRef.current=false
  // Sin medio principal (bienvenida/QR/texto/capa viva) listo al instante.
  // Con video/imagen NO hay temporizador ciego: antes a los 2.5 s —o en
  // cuanto la capa viva avisaba— el anuncio se marcaba listo aunque el
  // video siguiera cargando, y entraba trabado en cada ciclo. El watchdog
  // de la TV (8 s) sigue evitando que el ciclo se atore para siempre.
  if(!hasMedia){readyRef.current=true;onReady?.()}
 },[ad.id,ad.media_url,hasMedia,JSON.stringify(ad.design?.zones?.map(z=>z.media_url))])
 const ready=()=>{if(!readyRef.current){readyRef.current=true;onReady?.()}}
 if(ad.design?.zones?.length){
  let videoUsed=false
  return <div className={`designStage ${adSize(ad).orientation}`}>{ad.design.zones.map(z=>{
    const isVideo=z.kind==='video'&&Boolean(z.media_url)
    const primary=isVideo&&!videoUsed;if(primary)videoUsed=true
    const effectiveZone=isVideo&&!primary?{...z,kind:'image' as ZoneKind,media_url:z.poster_url||LOGO_URL}:z
    return <ZoneView key={z.id} zone={effectiveZone} branch={branch} onError={primary||z.kind==='image'?onError:()=>{}} onEnded={primary?onEnded:undefined} audioUnlocked={audioUnlocked} active={active} loopSingle={loopSingle&&primary} staticMode={staticMode} playSignal={playSignal} onPlaybackStatus={primary?onPlaybackStatus:undefined} onReady={primary||z.kind==='image'?ready:undefined}/>
  })}</div>
 }
 const main:Zone={id:'main',name:'Contenido',x:0,y:0,w:1080,h:ad.layout==='completa'?1920:1560,kind:ad.kind,title:ad.title,body:ad.body,link_url:ad.link_url,media_url:ad.media_url,media_path:ad.media_path,duration_seconds:ad.duration_seconds}
 return <div className="designStage"><ZoneView zone={main} branch={branch} onError={onError} onEnded={ad.kind==='video'?onEnded:undefined} audioUnlocked={audioUnlocked} active={active} loopSingle={loopSingle} staticMode={staticMode} playSignal={playSignal} onPlaybackStatus={onPlaybackStatus} onReady={['image','video'].includes(ad.kind)&&ad.media_url?ready:undefined}/>{ad.layout!=='completa'&&<ZoneView zone={{id:'franja',name:'Franja OBS',x:0,y:1560,w:1080,h:360,kind:'live'}} branch={branch} onError={onError}/>}</div>
}
function Stage({children,width=1080,height=1920}:{children:any,width?:number,height?:number}){
 const ref=useRef<HTMLDivElement>(null);const [scale,setScale]=useState(.3)
 useEffect(()=>{const el=ref.current;if(!el)return;const update=()=>setScale(Math.min(el.clientWidth/width,el.clientHeight/height));update();if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(update);ro.observe(el);return()=>ro.disconnect()}window.addEventListener('resize',update);const t=setInterval(update,1000);return()=>{window.removeEventListener('resize',update);clearInterval(t)}},[width,height])
 return <div ref={ref} className="stageScaler"><div className="obsStage" style={{width,height,transform:`translate(-50%,-50%) scale(${scale})`}}>{children}</div></div>
}

function StageTest(){
 const branch={...demoBranches[10],name:'San Miguel de Allende',address:'Dirección muy larga de sucursal para probar que nunca se desborda ni se encima con otros textos',whatsapp:'443 471 9644'}
 const kinds:ZoneKind[]=['text','qr','welcome','live','image']
 return <main className="stageTest">{TEMPLATES.map(t=>kinds.map(kind=>{
  const design=designFromTemplate(t.id);design.zones=design.zones.map(z=>{return{...z,kind,title:'Cotiza tu material completo para obra y remodelación hoy',body:'Escanea, mándanos tu lista completa y te cotizamos exacto por WhatsApp en tu sucursal más cercana.',link_url:'https://wa.me/524434719644',media_url:kind==='image'?LOGO_URL:'',live:{...defaultLive(),notice:true,notice_text:'Pregunta por envío a domicilio y Red Azul en esta sucursal',countdown:true,weather:true}}})
  const ad:Ad={id:t.id+kind,kind:'qr',title:'Prueba',body:'',link_url:'',media_url:'',media_path:'',layout:'franja',design,duration_seconds:10,sort_order:0,paused:false,starts_on:null,ends_on:null,deleted_at:null,branch_ids:[branch.id]}
  return <section key={t.id+kind} data-case={`${t.id}-${kind}`}><h2>{t.orientation} · {t.name} · {kind}</h2><div className={`stageTestBox ${t.orientation}`}><Stage width={t.width} height={t.height}><AdView ad={ad} branch={branch} onError={()=>{}}/></Stage></div></section>
 }))}</main>
}
