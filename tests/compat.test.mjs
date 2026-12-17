import test from 'node:test';import assert from 'node:assert/strict'
import {isWeakTvBrowser} from '../src/compat.ts'
const full={serviceWorker:true,fullscreen:true,wakeLock:true,resizeObserver:true}
test('Roku entra en compatibilidad aunque reporte funciones',()=>{
 assert.equal(isWeakTvBrowser('Mozilla/5.0 (Roku; Philips) AppleWebKit/537.36',full),true)
 assert.equal(isWeakTvBrowser('Mozilla/5.0 (X11; Linux) Chrome/140',full),false)
 assert.equal(isWeakTvBrowser('Mozilla/5.0 Chrome/140',{...full,serviceWorker:false}),true)
 assert.equal(isWeakTvBrowser('Mozilla/5.0 (Roku)',full,'?compat=0'),false)
 assert.equal(isWeakTvBrowser('Mozilla/5.0 Chrome/140',full,'?compat=1'),true)
})
