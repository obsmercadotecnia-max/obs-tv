import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles.css';

// Etapa 4: Service Worker versionado para reproducir sin internet.
// Solo en /tv: el panel siempre trabaja en línea contra Supabase.
if('serviceWorker' in navigator && (/(^|\/)tv(\/|$)/.test(location.pathname)||location.hash.startsWith('#/tv'))){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL}).then(reg=>{
      setInterval(()=>{reg.update().catch(()=>{})},60*60*1000);
    }).catch(()=>{/* sin SW la TV reproduce en línea */});
  });
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
