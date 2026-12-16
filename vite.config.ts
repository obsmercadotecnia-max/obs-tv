import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';
// GitHub Pages sirve en /<repo>/ ; Actions pasa VITE_BASE_PATH. Local queda '/'.
const base=process.env.VITE_BASE_PATH||'/';
export default defineConfig({base,plugins:[react()],server:{port:5190,host:true,headers:{'Cache-Control':'no-store'}},preview:{port:5190,host:true,headers:{'Cache-Control':'no-store'}}})
