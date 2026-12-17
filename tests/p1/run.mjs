import {build} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {cells,foliage,fogDepth} from '../../src/client/visibility.ts'
import * as T from 'three'
const trees=[{x:0,y:0,z:-100,h:10,w:1,d:1}]
assert.equal(cells(trees)[0].bounds.max.x,2.5)
assert.equal(fogDepth(0),Infinity)
const eye=new T.PerspectiveCamera(60,1,.1,850)
const light=new T.DirectionalLight()
light.position.set(0,100,100)
light.shadow.camera.far=10
light.shadow.camera.updateProjectionMatrix()
const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
const test=foliage(trees,[batch])
const cut=fogDepth(.025)-97.5
for(const [z,count] of [[cut-.01,1],[cut+.01,0],[cut-.01,1]]){
 eye.position.z=z
 test.update(eye,light,.025)
 assert.equal(batch.count,count)
}
eye.rotation.y=Math.PI
test.update(eye,light,.025)
assert.equal(batch.count,0)
console.log('P1META fog boundary and reverse camera verified')
const bundle=await build({configFile:false,build:{write:false,target:'es2022',
 lib:{entry:'tests/p1/probe.mjs',name:'Probe',formats:['iife']}}})
const code=(Array.isArray(bundle)?bundle[0]:bundle).output.find(f=>f.type==='chunk').code
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 await page.addScriptTag({content:code})
 const result=await page.evaluate(()=>window.Probe.run())
 result.sha=process.env.GITHUB_SHA
 console.log('P1META',result.count,result.colliders)
 for(const row of result.rows)console.log('P1ROW',JSON.stringify(row))
 fs.writeFileSync('visibility.json',JSON.stringify(result,null,2))
 const spatial=result.rows.slice(5,10),fog=result.rows.slice(15)
 assert(spatial.every((r,i)=>r.diff===0&&r.calls<=result.rows[i].calls&&r.triangles<=result.rows[i].triangles))
 assert(spatial.some(r=>r.shadowOnly>0)&&spatial.some(r=>r.submitted<result.count))
 assert(fog.some(r=>r.fogged>0)&&fog.every(r=>r.diff===0))
}finally{await browser.close()}
