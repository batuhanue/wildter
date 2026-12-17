// Verify the offline handoff itself, independently of the automated probe calls.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {summarize} from './stats.mjs'

const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})
try {
 const page=await browser.newPage({viewport:{width:800,height:600}})
 const blocked=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route(/^https?:/,r=>{blocked.push(r.request().url());return r.abort()})
 await page.goto(pathToFileURL('test-results/g1/Wildter-G1.html').href)
 await page.click('#short')
 await page.waitForSelector('#export:visible',{timeout:120000})
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#export')])
 const rows=JSON.parse(fs.readFileSync(await file.path(),'utf8'))
 assert.equal(rows.length,3)
 for(const {sha,raw,summary,changed,route} of rows){
  if(process.env.GITHUB_SHA)assert.equal(sha,process.env.GITHUB_SHA)
  assert.equal(route,'asphalt-shuttle-v1')
  assert.equal(changed,false)
  assert.equal(summary.continuous,true)
  assert.deepEqual(summary.issues,[])
  assert.equal(summary.backend,'CPU')
  assert(summary.elapsed>=15000&&summary.distance>5)
  const derived=summarize(raw)
  for(const k of Object.keys(derived))assert.deepEqual(derived[k],summary[k])
  assert.equal(raw.frame.length,raw.renderCPU.length)
  assert.equal(summary.ticks,raw.physics.length)
  assert.equal(raw.samples.at(-1).tick,summary.ticks)
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(blocked,[])
 console.log('G1 offline kit: three exported runs, all summary fields reproduced, no network requests')
} finally {await browser.close()}
