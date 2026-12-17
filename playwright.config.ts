import {defineConfig} from '@playwright/test';import fs from 'node:fs';import os from 'node:os';import path from 'node:path'
const installed=fs.existsSync(path.join(os.homedir(),'.cache/ms-playwright'))
const exe=process.env.PLAYWRIGHT_CHROMIUM_PATH||(!installed&&fs.existsSync('/opt/meta-chromium/chrome')?'/opt/meta-chromium/chrome':'')
export default defineConfig({testDir:'tests/playwright',timeout:120000,use:{baseURL:'http://127.0.0.1:5188',viewport:{width:1500,height:1000},launchOptions:{...(exe?{executablePath:exe}:{}),args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}},webServer:{command:'npm run dev -- --host 127.0.0.1 --port 5188',url:'http://127.0.0.1:5188',reuseExistingServer:true,timeout:120000}})
