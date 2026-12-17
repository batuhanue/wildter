import {build} from 'vite'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const mode=process.argv[2]
const bundle=await build({configFile:false,build:{write:false,target:'es2022',
 lib:{entry:'tests/p2/'+mode+'.mjs',name:'Probe',formats:['iife']}}})
const code=(Array.isArray(bundle)?bundle[0]:bundle).output.find(f=>f.type==='chunk').code
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--expose-gc','--enable-precise-memory-info']})
try{
 const page=await browser.newPage({viewport:{width:320,height:180}})
 page.on('console',m=>{if(m.text().startsWith('P2')||m.type()==='error')console.log(m.text())})
 page.on('pageerror',e=>console.error(e.message))
 await page.addScriptTag({content:code})
 const result=await page.evaluate(mode=>window.Probe[mode](600000),mode)
 result.sha=process.env.GITHUB_SHA
 fs.writeFileSync(mode+'.json',JSON.stringify(result,null,2))
 const {samples,...summary}=result
 console.log('P2RESULT',JSON.stringify(summary))
 if(mode==='ride'){
  assert(result.ticks===36000&&result.missing===0&&result.laps>100&&result.distance>9900)
  assert(result.stats.created>0&&result.stats.frames>result.stats.fallback)
 }
}finally{await browser.close()}
