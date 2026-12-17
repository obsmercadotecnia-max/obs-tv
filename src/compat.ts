// Modo compatibilidad para navegadores débiles de TV (Roku/Philips y similares):
// sin Service Worker confiable, sin pantalla completa real, poca memoria y
// WebSocket inestable. En ese modo la TV aplica el programa al instante,
// sondea por HTTP y reproduce una sola capa, sin esperar descargas completas.
export type TvFeatures={serviceWorker:boolean;fullscreen:boolean;wakeLock:boolean;resizeObserver:boolean}
export function isWeakTvBrowser(userAgent:string,features:TvFeatures,search=''){
 const q=new URLSearchParams(search)
 if(q.get('compat')==='1')return true
 if(q.get('compat')==='0')return false
 if(/roku|philips|smarttv|smart-tv|tizen|webos|hbbtv|netcast|viera|bravia|aquos|crkey|aft[a-z0-9]*|fire ?tv|android ?tv|googletv|google tv|chromecast|shield|mi ?box|hisense|vidaa|tcl|insignia|onn\.|element|westinghouse/i.test(userAgent||''))return true
 return !features.serviceWorker||!features.fullscreen||!features.resizeObserver
}
export function currentTvFeatures():TvFeatures{
 return{
  serviceWorker:typeof navigator!=='undefined'&&'serviceWorker' in navigator,
  fullscreen:typeof document!=='undefined'&&Boolean((document as any).fullscreenEnabled||(document.documentElement as any)?.requestFullscreen),
  wakeLock:typeof navigator!=='undefined'&&'wakeLock' in navigator,
  resizeObserver:typeof window!=='undefined'&&'ResizeObserver' in window,
 }
}
export const isCompatTv=()=>isWeakTvBrowser(typeof navigator!=='undefined'?navigator.userAgent:'',currentTvFeatures(),typeof location!=='undefined'?location.search:'')
