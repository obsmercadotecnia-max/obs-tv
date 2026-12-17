import {MAX_MEDIA_BYTES,MAX_VIDEO_SECONDS,Zone} from './lib'

export type PreparedVideo={file:File,duration:number,width:number,height:number,poster:File,source:string}
export type PreparedImage={original:File,optimized:File,backdrop:File,width:number,height:number,warning:string}

const even=(n:number)=>Math.max(2,Math.round(n/2)*2)
const exportHelp='Este navegador no pudo convertirlo. Expórtalo en CapCut o HandBrake como MP4 H.264 (AVC), High Profile nivel 4.1 o menor, yuv420p, máximo 1080×1920 vertical o 1920×1080 horizontal, 30 fps, unos 5 Mbps, audio AAC y Fast Start/Web Optimized; luego vuelve a subirlo.'

async function mediabunny(){
 const mb=await import('mediabunny')
 try{const aac=await import('@mediabunny/aac-encoder');aac.registerAacEncoder()}catch{/* se valida canEncodeAudio abajo */}
 return mb
}

export async function inspectVideo(file:File){
 const mb=await mediabunny()
 const input=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS})
 try{
  if(!await input.canRead())throw new Error('No se pudo leer el video. '+exportHelp)
  const videos=await input.getVideoTracks(),audios=await input.getAudioTracks()
  if(!videos.length)throw new Error('El archivo no trae pista de video. '+exportHelp)
  const v=videos[0],a=audios[0]
  const [codec,codecString,width,height,duration,canDecode]=await Promise.all([
   v.getCodec(),v.getCodecParameterString(),v.getDisplayWidth(),v.getDisplayHeight(),input.computeDuration([v]),v.canDecode()])
  const audio=a?{codec:await a.getCodec(),codecString:await a.getCodecParameterString(),channels:await a.getNumberOfChannels(),sampleRate:await a.getSampleRate(),canDecode:await a.canDecode()}:null
  let fps=0;try{fps=(await v.computeFrameRateMetrics()).averageFrameRate}catch{/* la conversión fija 30 fps */}
  return {format:(await input.getFormat()).name,videoTracks:videos.length,audioTracks:audios.length,codec,codecString,width,height,duration,fps,canDecode,audio}
 }finally{input.dispose()}
}

function targetSize(width:number,height:number,zone?:Zone){
 const portrait=height>=width
 // Nunca codificar más grande que la zona donde se va a ver: una zona de
 // 540 px con video de 1080 solo gasta red y decodificador de la TV.
 const maxW=Math.min(portrait?1080:1920,zone?zone.w:1920),maxH=Math.min(portrait?1920:1080,zone?zone.h:1920)
 const scale=Math.min(1,maxW/width,maxH/height)
 return {width:even(width*scale),height:even(height*scale)}
}

async function canvasFile(canvas:HTMLCanvasElement|OffscreenCanvas,name:string,type='image/webp',quality=.92):Promise<File>{
 const blob=canvas instanceof HTMLCanvasElement
  ?await new Promise<Blob|null>(r=>canvas.toBlob(r,type,quality))
  :await canvas.convertToBlob({type,quality})
 if(!blob)throw new Error('No se pudo generar la imagen optimizada en este navegador.')
 return new File([blob],name,{type:blob.type||type})
}

export async function videoPoster(file:File,zone?:Zone):Promise<File>{
 const mb=await mediabunny()
 const input=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS})
 try{
  const track=await input.getPrimaryVideoTrack();if(!track)throw new Error('Video sin pista para miniatura.')
  const duration=await input.computeDuration([track])
  const sink=new mb.CanvasSink(track)
  const wrapped=await sink.getCanvas(Math.min(.2,duration/2))||await sink.getCanvas(0)
  if(!wrapped)throw new Error('No se pudo sacar la imagen fija del video.')
  const src=wrapped.canvas
  const maxW=zone?zone.w:540,maxH=zone?zone.h:960
  const scale=Math.min(1,maxW/src.width,maxH/src.height)
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(src.width*scale));canvas.height=Math.max(1,Math.round(src.height*scale))
  const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(src as CanvasImageSource,0,0,canvas.width,canvas.height)
  return canvasFile(canvas,file.name.replace(/\.[^.]+$/,'')+'-poster.webp')
 }finally{input.dispose()}
}

export async function prepareVideoForTv(file:File,zone:Zone,onProgress:(pct:number,label:string)=>void):Promise<PreparedVideo>{
 onProgress(2,'Leyendo las pistas reales del video…')
 const info=await inspectVideo(file)
 if(!info.canDecode||(info.audio&&!info.audio.canDecode))throw new Error(`Este navegador no puede decodificar la pista ${info.codec||'desconocida'}${info.audio?`/${info.audio.codec||'audio'}`:''}. `+exportHelp)
 if(info.duration>MAX_VIDEO_SECONDS)throw new Error(`El video dura ${Math.ceil(info.duration)} s. A unos 5 Mbps, el máximo para quedar debajo de 50 MB es ${MAX_VIDEO_SECONDS} s. Recórtalo y vuelve a subirlo.`)
 const size=targetSize(info.width,info.height,zone)
 const bitrate=Math.round(Math.min(5_000_000,Math.max(1_200_000,size.width*size.height*30*.075)))
 const mb=await mediabunny()
 const canVideo=await mb.canEncodeVideo('avc',{width:size.width,height:size.height,quality:new mb.Quality({bitrate,bitrateMode:'variable'}),frameRate:30})
 const canAudio=!info.audio||await mb.canEncodeAudio('aac',{numberOfChannels:Math.min(2,info.audio.channels||2),sampleRate:48000,quality:new mb.Quality({bitrate:128_000})})
 if(!canVideo||!canAudio)throw new Error(exportHelp)
 const input=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS})
 const target=new mb.BufferTarget()
 const output=new mb.Output({format:new mb.Mp4OutputFormat({fastStart:'in-memory'}),target})
 let last=0
 try{
  const conversion=await mb.Conversion.init({input,output,
   video:{codec:'avc',width:size.width,height:size.height,fit:'contain',frameRate:30,quality:new mb.Quality({bitrate,bitrateMode:'variable'}),keyFrameInterval:2,forceTranscode:true,allowTransformationMetadata:false,alpha:'discard'},
   audio:info.audio?{codec:'aac',numberOfChannels:Math.min(2,info.audio.channels||2),sampleRate:48000,quality:new mb.Quality({bitrate:128_000}),forceTranscode:true}:{discard:true},
  })
  const discarded=conversion.discardedTracks.filter((t:any)=>t.reason!=='discarded_by_user')
  if(!conversion.isValid||discarded.length)throw new Error(exportHelp)
  conversion.onProgress=(progress:number)=>{const pct=Math.min(94,5+Math.round(progress*89));if(pct!==last){last=pct;onProgress(pct,`Convirtiendo a MP4 H.264 para TV… ${pct}%`)}}
  await conversion.execute()
 }catch(e:any){
  if(String(e?.message||'').includes('Este navegador'))throw e
  throw new Error('La conversión falló en este navegador. '+exportHelp)
 }finally{input.dispose()}
 if(!target.buffer)throw new Error(exportHelp)
 const converted=new File([target.buffer],file.name.replace(/\.[^.]+$/,'')+'-obs-tv.mp4',{type:'video/mp4'})
 if(converted.size>=MAX_MEDIA_BYTES)throw new Error(`El video convertido pesa ${(converted.size/1024/1024).toFixed(1)} MB y debe pesar menos de 50 MB. Recórtalo a máximo ${MAX_VIDEO_SECONDS} s y vuelve a subirlo.`)
 onProgress(96,'Verificando el video convertido…')
 const check=await inspectVideo(converted)
 const m=/^avc1\.([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(check.codecString||'')
 const profile=m?parseInt(m[1],16):0,level=m?parseInt(m[3],16):999
 if(check.codec!=='avc'||profile!==0x64||level>0x29||check.width>1920||check.height>1920||(check.audio&&check.audio.codec!=='aac'))
  throw new Error(`La verificación final no cumplió H.264 High 4.1/AAC (${check.codecString||check.codec||'sin códec'}). `+exportHelp)
 onProgress(98,'Generando imagen fija para el panel…')
 const poster=await videoPoster(converted,zone)
 onProgress(100,'Video listo para TV.')
 return {file:converted,duration:Math.max(1,Math.round(check.duration)),width:check.width,height:check.height,poster,
  source:`${info.format} ${info.codec||''}${info.audio?`/${info.audio.codec||''}`:''} ${info.width}×${info.height} → AVC High nivel ${(level/10).toFixed(1)} ${check.width}×${check.height} 30 fps`}
}

function focusPoint(focus?:string){return {x:focus==='left'?0:focus==='right'?1:.5,y:focus==='top'?0:focus==='bottom'?1:.5}}
function drawHighQuality(ctx:CanvasRenderingContext2D,img:ImageBitmap|HTMLImageElement,sx:number,sy:number,sw:number,sh:number,dx:number,dy:number,dw:number,dh:number){
 // Reducción por pasos: evita el aliasing de un solo drawImage enorme.
 let source:CanvasImageSource=img as CanvasImageSource,curW=sw,curH=sh,curX=sx,curY=sy
 while(curW>dw*2||curH>dh*2){
  const nextW=Math.max(dw,Math.round(curW/2)),nextH=Math.max(dh,Math.round(curH/2))
  const c=document.createElement('canvas');c.width=nextW;c.height=nextH
  const x=c.getContext('2d')!;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high'
  x.drawImage(source,curX,curY,curW,curH,0,0,nextW,nextH)
  source=c;curW=nextW;curH=nextH;curX=0;curY=0
 }
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 ctx.drawImage(source,curX,curY,curW,curH,dx,dy,dw,dh)
}

export async function prepareImageForZone(file:File,zone:Zone):Promise<PreparedImage>{
 const bitmap=await createImageBitmap(file).catch(async()=>{
  const url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();return img as any
 })
 const width=bitmap.width,height=bitmap.height
 const warning=width<zone.w||height<zone.h?`Se verá pixelada. Súbela de al menos ${zone.w} × ${zone.h}.`:''
 const canvas=document.createElement('canvas');canvas.width=zone.w;canvas.height=zone.h
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#0A1E4A';ctx.fillRect(0,0,zone.w,zone.h)
 const sameAspect=Math.abs(width/height-zone.w/zone.h)<.01
 if(zone.fit==='cover'||sameAspect){
  const scale=Math.max(zone.w/width,zone.h/height)
  const sw=Math.min(width,zone.w/scale),sh=Math.min(height,zone.h/scale)
  const f=focusPoint(zone.focus)
  drawHighQuality(ctx,bitmap,(width-sw)*f.x,(height-sh)*f.y,sw,sh,0,0,zone.w,zone.h)
 }else{
  const scale=Math.min(1,zone.w/width,zone.h/height) // nunca agrandar
  const dw=Math.round(width*scale),dh=Math.round(height*scale)
  drawHighQuality(ctx,bitmap,0,0,width,height,Math.round((zone.w-dw)/2),Math.round((zone.h-dh)/2),dw,dh)
 }
 const optimized=await canvasFile(canvas,file.name.replace(/\.[^.]+$/,'')+`-${zone.w}x${zone.h}.webp`)
 // Fondo borroso generado una sola vez al subir; la TV no usa filter:blur.
 const bw=Math.max(48,Math.round(zone.w/12)),bh=Math.max(48,Math.round(zone.h/12))
 const back=document.createElement('canvas');back.width=bw;back.height=bh
 const bctx=back.getContext('2d')!;bctx.filter='blur(8px) saturate(1.15) brightness(.82)';bctx.imageSmoothingEnabled=true;bctx.imageSmoothingQuality='high'
 bctx.drawImage(canvas,-bw*.08,-bh*.08,bw*1.16,bh*1.16)
 const backdrop=await canvasFile(back,file.name.replace(/\.[^.]+$/,'')+'-fondo.webp','image/webp',.82)
 if('close' in bitmap)bitmap.close()
 return {original:file,optimized,backdrop,width,height,warning}
}
