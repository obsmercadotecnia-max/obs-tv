import {test,expect} from '@playwright/test'
test('Stage plantillas y contenidos sin desborde ni encime',async({page})=>{
 await page.goto('/?stage-test=1');await page.waitForSelector('[data-case]');await page.waitForTimeout(1200)
 const cases=await page.locator('[data-case]').count();expect(cases).toBe(80)
 const problems=await page.evaluate(()=>{
  const out:string[]=[]
  document.querySelectorAll('[data-case]').forEach(sec=>{
   const name=sec.getAttribute('data-case')
   sec.querySelectorAll('.obsStage .zone').forEach(zone=>{
    const z=zone.getBoundingClientRect()
    zone.querySelectorAll('h1,p,small,b,strong,span,img').forEach(el=>{
     const r=el.getBoundingClientRect();if(!r.width||!r.height)return
     if(r.left<z.left-2||r.right>z.right+2||r.top<z.top-2||r.bottom>z.bottom+2)out.push(`${name}: ${el.tagName} "${(el.textContent||'').slice(0,40)}" fuera de zona`)
    })
    const texts=[...zone.querySelectorAll('h1,p')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height)
    for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){const a=texts[i],b=texts[j];const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>4&&oy>4)out.push(`${name}: textos encimados`)}
   })
  });return out
 })
 expect(problems,problems.join('\n')).toEqual([])
 await page.screenshot({path:'capturas-etapa2/stage-plantillas-contenidos.png',fullPage:true})
 for(const c of ['completa-welcome','franja-qr','tres-live','cuadricula-text','principal-qr-qr'])await page.locator(`[data-case="${c}"]`).screenshot({path:`capturas-etapa2/${c}.png`})
})
