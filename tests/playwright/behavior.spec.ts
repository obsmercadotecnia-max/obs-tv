import {test,expect} from '@playwright/test'
import path from 'node:path'

test('logo carga en panel, TV y diagnóstico; TV muestra versión y dos capas',async({page})=>{
 const failed:string[]=[]
 page.on('response',r=>{if(r.request().resourceType()==='image'&&r.status()>=400)failed.push(`${r.status()} ${r.url()}`)})
 await page.goto('/')
 await expect(page.locator('header img')).toBeVisible()
 expect(await page.locator('header img').evaluate((i:HTMLImageElement)=>[i.naturalWidth,i.naturalHeight])).toEqual([1200,417])
 await page.goto('/tv')
 await expect(page.locator('[data-tv-version]')).toContainText('v1.8.2')
 await expect(page.locator('[data-tv-layer]')).toHaveCount(2)
 expect(await page.locator('.fsOverlay img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0)
 await page.goto('/tv?diagnostico=1')
 await expect(page.locator('[data-diagnostic]')).toBeVisible()
 await expect(page.locator('.diagVideos video')).toHaveCount(2)
 await page.waitForFunction(()=>[...document.querySelectorAll('.diagVideos video')].every((v:any)=>v.readyState>=2&&!v.error))
 await expect(page.locator('.diagVideos')).toContainText('readyState')
 await expect(page.locator('.diagVideos')).not.toContainText('Estado: cargando')
 expect(failed).toEqual([])
 await page.screenshot({path:'capturas-1.7.2/diagnostico.png',fullPage:true})
})

test('Service Worker v7 sirve rangos de video en streaming',async({page})=>{
 await page.goto('/tv')
 await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.ready).active))
 const result=await page.evaluate(async()=>{
  await fetch('/assets/diagnostico-obs.mp4')
  const res=await fetch('/assets/diagnostico-obs.mp4',{headers:{Range:'bytes=100-199'}})
  const buf=await res.arrayBuffer()
  return {status:res.status,range:res.headers.get('content-range'),length:buf.byteLength,caches:await caches.keys()}
 })
 expect(result.status).toBe(206);expect(result.length).toBe(100);expect(result.range).toMatch(/^bytes 100-199\//)
 expect(result.caches.some((c:string)=>c.includes('v16-editor-centrado-clima'))).toBeTruthy()
})

test('subir video lo convierte, crea póster y la miniatura no reproduce video',async({page})=>{
 page.on('dialog',async d=>{await d.accept()})
 await page.goto('/')
 await page.getByRole('button',{name:'+ Nuevo anuncio'}).click()
 await page.locator('.zoneList button').nth(1).click()
 await page.getByRole('button',{name:'Video',exact:true}).click()
 await page.locator('input[type=file]').setInputFiles(path.resolve('public/assets/diagnostico-obs.mp4'))
 await expect(page.locator('.uploadProgress')).toContainText(/Convirtiendo|Listo:/,{timeout:90000})
 await expect(page.getByText('Archivo listo en esta zona.')).toBeVisible({timeout:90000})
 await expect(page.locator('.editorCenter video')).toHaveCount(1)
 await page.getByPlaceholder('Nombre del anuncio').fill('Video convertido prueba')
 await page.getByRole('button',{name:'Zona Marca'}).click()
 await page.getByLabel(/Título/).fill('OBS Soluciones')
 await page.getByRole('button',{name:'Guardar',exact:true}).click()
 const card=page.locator('.card',{hasText:'Video convertido prueba'})
 await expect(card.locator('[data-static-thumb]')).toBeVisible()
 await expect(card.locator('video')).toHaveCount(0)
 await expect(card.locator('[data-static-video] img')).toHaveCount(1)
})

test('imagen chica avisa pixelada y se guarda al tamaño exacto de la zona',async({page})=>{
 let dialog=''
 page.on('dialog',async d=>{dialog=d.message();await d.accept()})
 await page.goto('/')
 await page.getByRole('button',{name:'+ Nuevo anuncio'}).click()
 await page.locator('.zoneList button').nth(1).click()
 await page.getByRole('button',{name:'Imagen',exact:true}).click()
 await page.locator('input[type=file]').setInputFiles(path.resolve('public/assets/logo-obs.png'))
 await expect(page.getByText('Archivo listo en esta zona.')).toBeVisible({timeout:30000})
 expect(dialog).toContain('Se verá pixelada. Súbela de al menos 1080 × 1320.')
 const size=await page.locator('.editorCenter .zoneMedia').first().evaluate((i:HTMLImageElement)=>[i.naturalWidth,i.naturalHeight])
 expect(size).toEqual([1080,1320])
})

test('video VP9/Opus se convierte leyendo pistas reales a H.264/AAC',async({page})=>{
 page.on('dialog',async d=>{await d.accept()})
 await page.goto('/')
 await page.getByRole('button',{name:'+ Nuevo anuncio'}).click()
 await page.locator('.zoneList button').nth(1).click()
 await page.getByRole('button',{name:'Video',exact:true}).click()
 await page.locator('input[type=file]').setInputFiles(path.resolve('tests/fixtures/prueba-vp9.webm'))
 await expect(page.locator('.uploadProgress')).toContainText(/Listo:.*vp9.*opus.*AVC High/i,{timeout:90000})
 await expect(page.getByText('Archivo listo en esta zona.')).toBeVisible()
 await page.waitForFunction(()=>{const v=document.querySelector('.editorCenter video') as HTMLVideoElement|null;return Boolean(v&&v.readyState>=2&&!v.error)})
})

test('loop no recrea el elemento video y las dos capas TV tienen fundido',async({page})=>{
 await page.goto('/tv?diagnostico=1')
 await page.waitForFunction(()=>{const v=document.querySelector('.diagVideos video') as HTMLVideoElement|null;return Boolean(v&&v.readyState>=2)})
 const looped=await page.evaluate(async()=>{
  const v=document.querySelector('.diagVideos video') as HTMLVideoElement
  ;(window as any).__obsVideo=v
  v.currentTime=Math.max(0,v.duration-0.25)
  await v.play()
  await new Promise(r=>setTimeout(r,900))
  return {same:(window as any).__obsVideo===document.querySelector('.diagVideos video'),loop:v.loop,time:v.currentTime,duration:v.duration,error:v.error?.code||0}
 })
 expect(looped.same).toBeTruthy();expect(looped.loop).toBeTruthy();expect(looped.error).toBe(0);expect(looped.time).toBeLessThan(looped.duration-0.5)
 await page.goto('/tv')
 await expect(page.locator('[data-tv-layer]')).toHaveCount(2)
 const layers=await page.evaluate(()=>[...document.querySelectorAll('[data-tv-layer]')].map(el=>{const s=getComputedStyle(el);return {opacity:s.opacity,transition:s.transitionDuration}}))
 expect(layers.map(x=>x.opacity).sort()).toEqual(['0','1'])
 expect(layers.every(x=>x.transition.includes('0.6s'))).toBeTruthy()
})

test('TVs débiles (Roku/Tizen/webOS/Fire TV) entran en modo ligero sin sucursal demo',async({browser})=>{
 const uas=[
  'Mozilla/5.0 (Roku; Philips 32PFL) AppleWebKit/537.36 Chrome/120 Safari/537.36',
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 SamsungBrowser/4.0',
  'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 LG Browser',
  'Mozilla/5.0 (Linux; Android 11; AFTKA) AppleWebKit/537.36 Silk/120',
  'Mozilla/5.0 (Linux; Android TV 12; Chromecast) AppleWebKit/537.36 Chrome/120',
 ]
 for(const userAgent of uas){
  const ctx=await browser.newContext({userAgent,viewport:{width:1920,height:1080}})
  const page=await ctx.newPage()
  await page.goto('/tv?compat=1')
  await expect(page.locator('[data-tv-version]')).toContainText('modo ligero')
  await expect(page.locator('[data-tv-layer]')).toHaveCount(2)
  await expect(page.locator('body')).not.toContainText('Bienvenido a OBS Lázaro Cárdenas')
  await ctx.close()
 }
})

test('ciclo TV avanza desde bienvenida a QR y texto sin atorarse',async({page})=>{
 await page.goto('/tv')
 const active=page.locator('[data-tv-layer].active')
 await expect(active).toContainText('Bienvenido a OBS',{timeout:10000})
 await expect(page.locator('[data-tv-status]')).toContainText('3 anuncio(s)')
 await expect(active).toContainText('Cotiza por WhatsApp',{timeout:15000})
 await expect(active).toContainText('Pinturas Osel',{timeout:15000})
 await expect(active).toContainText('Bienvenido a OBS',{timeout:15000})
})

test('video del ciclo reusa el mismo elemento y entra con buffer en cada vuelta',async({page})=>{
 await page.goto('/tv?demo-video=1')
 const active=page.locator('[data-tv-layer].active')
 await page.waitForFunction(()=>{const v=document.querySelector('[data-tv-layer].active video') as HTMLVideoElement|null;return Boolean(v&&!v.paused&&v.currentTime>0.2)},{timeout:20000})
 await page.evaluate(()=>{(window as any).__obsCycleVideo=document.querySelector('[data-tv-layer].active video')})
 // Vuelta completa: video -> texto -> video (mismo archivo) -> texto -> video
 await expect(active).toContainText('Pinturas Osel',{timeout:20000})
 await page.waitForFunction(()=>{const v=document.querySelector('[data-tv-layer].active video') as HTMLVideoElement|null;return Boolean(v&&!v.paused&&v.currentTime>0.2)},{timeout:20000})
 const second=await page.evaluate(()=>{const v=document.querySelector('[data-tv-layer].active video') as HTMLVideoElement;let ahead=0;for(let i=0;i<v.buffered.length;i++)ahead=Math.max(ahead,v.buffered.end(i)-v.currentTime);return {same:(window as any).__obsCycleVideo===v,readyState:v.readyState,ahead,error:v.error?.code||0}})
 expect(second.same).toBeTruthy();expect(second.readyState).toBeGreaterThanOrEqual(3);expect(second.ahead).toBeGreaterThan(1);expect(second.error).toBe(0)
})
