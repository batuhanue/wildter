import {build} from 'vite'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {summarize} from './stats.mjs'

const sha=process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const cpu=process.argv.includes('--cpu')
const long=process.argv.includes('--long')
const duration=long?1200000:15000
const [width,height]=cpu?[800,600]:[1920,1080]
const folder='test-results/g1'
fs.mkdirSync(folder,{recursive:true})
const bundle=await build({configFile:false,build:{write:false,target:'es2022',
 lib:{entry:'tests/g1/probe.mjs',name:'WildterProbe',formats:['iife']}}})
const code=(Array.isArray(bundle)?bundle[0]:bundle).output.find(f=>f.type==='chunk').code
const kit=folder+'/Wildter-G1.html'
const template=fs.readFileSync('tests/g1/standalone.html','utf8')
assert(/^[a-f0-9]{40}$/i.test(sha))
fs.writeFileSync(kit,template.replaceAll('__SHA__',sha)
 .replace('/* BUNDLE */',()=>code.replace(/<\/script/gi,'<\\/script')))
const browser=await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl']:process.argv.includes('--software')?['--enable-unsafe-swiftshader']:[]})
try{
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().startsWith('tick '))console.log(m.text())})
 await page.route(/^https?:/,route=>route.abort())
 await page.goto(pathToFileURL(kit).href)
 await page.evaluate(()=>document.body.classList.add('busy'))
 for(let i=0;i<(long?1:3);i++){
  const trace=await page.evaluate(ms=>window.WildterProbe.measure(ms,s=>console.log('tick '+s.tick)),duration)
  const run={sha,reference:'9630eddc86e1b9c4a0e8d8c01d4f197e36ea959e',cpu:os.cpus()[0].model,
   os:os.platform()+' '+os.release(),cache:i?'warm process':'first in process',network:'in memory',
   run:i+1,route:'asphalt-shuttle-v1',...trace}
  const s=trace.summary
  const id=(cpu?'cpu':'webgl')+'-'+duration+'-'+i
  fs.writeFileSync(folder+'/'+id+'.json',JSON.stringify(run))
  console.log('G1 '+id,JSON.stringify(s))
  console.log('RESOURCES '+id,JSON.stringify([trace.raw.samples[0],trace.raw.samples.at(-1)]))
  assert.equal(s.continuous,true,'Interrupted trace: '+s.issues.join(','))
  assert.equal(s.backend,cpu?'CPU':'WebGL 2')
  assert(s.elapsed>=duration&&s.frame.count>0&&s.ticks===s.physics.count&&s.distance>5)
  assert.deepEqual(s.frame,summarize(trace.raw).frame)
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
