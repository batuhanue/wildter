// Exports the web game's world for the Godot project: node tools/godot/bake.mjs (dev server on 5199).
import http from 'node:http'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=process.argv[2]??'.cache/godot-bake',site=process.env.SITE??'http://localhost:5199'
fs.mkdirSync(out,{recursive:true})
const server=http.createServer((q,r)=>{
 r.setHeader('access-control-allow-origin','*');r.setHeader('access-control-allow-headers','*')
 if(q.method!=='POST')return r.end()
 const [name,more]=q.url.slice(1).split('?')
 q.pipe(fs.createWriteStream(out+'/'+name.replace(/[^\w.-]/g,'_'),{flags:more?'a':'w'})).on('finish',()=>r.end())
}).listen(0,'127.0.0.1')
await new Promise(r=>server.on('listening',r))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage();page.on('pageerror',e=>console.log('page',e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
await page.goto(site+'/tools/godot/empty.html')
// A dev server that has never served this page finds its packages now and reloads the page once.
await page.evaluate(()=>import('/tools/godot/page.ts')).catch(()=>{});await page.waitForTimeout(3000);await page.waitForLoadState()
console.log(JSON.stringify(await page.evaluate(async url=>(await import('/tools/godot/page.ts')).bake(url),'http://127.0.0.1:'+server.address().port),null,1))
await browser.close();server.close()
console.log(await (await import('./art/apply.mjs')).apply(out))
