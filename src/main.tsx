import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles.css';
import {isCompatTv} from './compat';

// Etapa 4: Service Worker versionado para reproducir sin internet en TVs
// capaces. En modo compatibilidad (Roku/Tizen/webOS/Fire TV y navegadores
// débiles) NO se registra: un SW viejo dejaba la TV con programa y sucursal
// anteriores. Ahí se quita cualquier SW previo y la TV trabaja en línea.
const isTv=/(^|\/)tv(\/|$)/.test(location.pathname)||location.hash.startsWith('#/tv');
if('serviceWorker' in navigator && isTv){
  if(isCompatTv()){
    navigator.serviceWorker.getRegistrations().then(regs=>regs.forEach(r=>r.unregister())).catch(()=>{});
    if(window.caches)caches.keys().then(keys=>keys.filter(k=>k.indexOf('obs-carteleria-')===0).forEach(k=>caches.delete(k))).catch(()=>{});
  }else{
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL}).then(reg=>{
        setInterval(()=>{reg.update().catch(()=>{})},60*60*1000);
      }).catch(()=>{/* sin SW la TV reproduce en línea */});
    });
  }
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
