import {defineConfig} from '@playwright/test';import fs from 'node:fs'
const exe=process.env.PLAYWRIGHT_CHROMIUM_PATH||('/opt/meta-chromium/chrome')
export default defineConfig({testDir:'tests/playwright',timeout:120000,use:{baseURL:'http://127.0.0.1:5188',viewport:{width:1500,height:1000},launchOptions:fs.existsSync(exe)?{executablePath:exe,args:['--no-sandbox']}:{args:['--no-sandbox']}},webServer:{command:'npm run dev -- --host 127.0.0.1 --port 5188',url:'http://127.0.0.1:5188',reuseExistingServer:true,timeout:120000}})
