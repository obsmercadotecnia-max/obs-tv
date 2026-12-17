export type PairingSession={code:string;secret:string;expires_at?:string}
export type PairingStorage={
 getItem(key:string):string|null
 setItem(key:string,value:string):void
 removeItem(key:string):void
}
export const TV_CREDENTIAL_KEY='obs_tv_credential'
export const TV_PAIRING_KEY='obs_tv_pairing'

export function safeStorageRead(storage:PairingStorage|null|undefined,key:string){
 try{return storage?.getItem(key)||''}catch{return ''}
}
export function safeStorageWrite(storage:PairingStorage|null|undefined,key:string,value:string){
 try{
  storage?.setItem(key,value)
  return Boolean(storage&&storage.getItem(key)===value)
 }catch{return false}
}
export function safeStorageRemove(storage:PairingStorage|null|undefined,key:string){
 try{storage?.removeItem(key)}catch{/* la credencial también vive en memoria */}
}
export function browserStorage():PairingStorage|null{
 try{return window.localStorage}catch{return null}
}
export function readStoredPairing(storage:PairingStorage|null|undefined,now=Date.now()):PairingSession|null{
 try{
  const pair=JSON.parse(safeStorageRead(storage,TV_PAIRING_KEY)||'null')
  if(!/^\d{6}$/.test(pair?.code||'')||typeof pair?.secret!=='string'||pair.secret.length<32)return null
  // Si ya fue reclamado, el secreto permite recuperar la credencial aunque
  // hayan pasado los 15 minutos del código visible.
  if(pair.expires_at&&Date.parse(pair.expires_at)<=now&&!pair.claimed)return null
  return pair
 }catch{return null}
}
export function storePairing(storage:PairingStorage|null|undefined,pair:PairingSession,claimed=false){
 return safeStorageWrite(storage,TV_PAIRING_KEY,JSON.stringify({...pair,claimed}))
}

type RpcResult={data:any;error:any}
export async function pollPairingOnce(options:{
 rpc:(secret:string)=>Promise<RpcResult>
 pair:PairingSession
 storage?:PairingStorage|null
 onCredential:(token:string,persisted:boolean)=>void
 onClaimed?:()=>void
}){
 const {data,error}=await options.rpc(options.pair.secret)
 if(error)return{status:'error' as const,error}
 if(data?.device_token){
  const token=String(data.device_token)
  // Primero memoria: algunas TVs bloquean o no conservan localStorage.
  // La pantalla debe cambiar aunque el guardado permanente falle.
  const persisted=safeStorageWrite(options.storage,TV_CREDENTIAL_KEY,token)
  if(persisted)safeStorageRemove(options.storage,TV_PAIRING_KEY)
  else storePairing(options.storage,options.pair,true)
  options.onCredential(token,persisted)
  return{status:'claimed' as const,persisted}
 }
 if(data?.status==='claimed'){
  // Servidor anterior o respuesta perdida: no abandonar el secreto.
  // La migración 0005 vuelve a entregar la misma credencial al sondear.
  storePairing(options.storage,options.pair,true)
  options.onClaimed?.()
  return{status:'claimed-waiting-credential' as const}
 }
 if(data?.status==='expired'||data?.status==='invalid'){
  safeStorageRemove(options.storage,TV_PAIRING_KEY)
  return{status:data.status as 'expired'|'invalid'}
 }
 return{status:'waiting' as const}
}
