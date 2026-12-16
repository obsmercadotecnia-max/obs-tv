import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('GitHub Pages: base repo, SPA tv, SW scope, Actions vars',()=>{
 assert.match(read('vite.config.ts'),/VITE_BASE_PATH/);
 assert.match(read('package.json'),/404\.html/);
 assert.match(read('src/App.tsx'),/#\/tv/);
 assert.match(read('src/main.tsx'),/BASE_URL\+'sw\.js'/);
 assert.match(read('public/sw.js'),/registration\.scope/);
 const y=read('.github/workflows/deploy-pages.yml');
 assert.match(y,/deploy-pages/);assert.match(y,/vars\.VITE_SUPABASE_URL/);assert.match(y,/secrets\.VITE_SUPABASE_ANON_KEY/);
 assert.match(y,/node-version: 24/); // core.test importa fit.ts; Node 20 falla con ERR_UNKNOWN_FILE_EXTENSION
 assert.equal(fs.existsSync(new URL('../netlify.toml',import.meta.url)),false);
});
