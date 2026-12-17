import test from 'node:test'
import assert from 'node:assert/strict'
import {pollPairingOnce,readStoredPairing,storePairing,TV_CREDENTIAL_KEY,TV_PAIRING_KEY} from '../src/pairing.ts'

const pair={code:'123456',secret:'s'.repeat(64),expires_at:new Date(Date.now()+60000).toISOString()}
function memoryStorage(){
 const map=new Map()
 return{map,getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
}

test('enlace TV: respuesta perdida se recupera en el siguiente sondeo',async()=>{
 const storage=memoryStorage();storePairing(storage,pair)
 const answers=[
  {data:{status:'waiting'},error:null},
  {data:{status:'claimed'},error:null}, // servidor viejo / credencial no entregada
  {data:{status:'claimed',device_token:'credencial-tv'},error:null},
 ]
 let credential='',claimed=false
 for(let i=0;i<answers.length;i++){
  const result=await pollPairingOnce({
   rpc:async()=>answers[i],pair,storage,
   onClaimed:()=>{claimed=true},
   onCredential:(token,persisted)=>{credential=token;assert.equal(persisted,true)},
  })
  if(i===1)assert.equal(result.status,'claimed-waiting-credential')
 }
 assert.equal(claimed,true)
 assert.equal(credential,'credencial-tv')
 assert.equal(storage.getItem(TV_CREDENTIAL_KEY),'credencial-tv')
 assert.equal(storage.getItem(TV_PAIRING_KEY),null)
})

test('enlace TV: cambia aunque localStorage falle al guardar',async()=>{
 const broken={
  getItem:()=>null,
  setItem:()=>{throw new Error('storage bloqueado')},
  removeItem:()=>{throw new Error('storage bloqueado')},
 }
 let credential='',persisted=true
 const result=await pollPairingOnce({
  rpc:async()=>({data:{status:'claimed',device_token:'credencial-en-memoria'},error:null}),
  pair,storage:broken,
  onCredential:(token,wasPersisted)=>{credential=token;persisted=wasPersisted},
 })
 assert.equal(result.status,'claimed')
 assert.equal(credential,'credencial-en-memoria')
 assert.equal(persisted,false)
})

test('enlace TV: reanuda el mismo código tras recargar y conserva reclamo vencido',()=>{
 const storage=memoryStorage();storePairing(storage,pair)
 assert.deepEqual(readStoredPairing(storage),{...pair,claimed:false})
 const claimed={...pair,expires_at:new Date(Date.now()-60000).toISOString()}
 storePairing(storage,claimed,true)
 assert.equal(readStoredPairing(storage).code,pair.code)
 storePairing(storage,claimed,false)
 assert.equal(readStoredPairing(storage),null)
})
