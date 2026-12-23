// What refreshing the plant and tree lists costs while the camera travels: processor time per refresh and
// bytes sent to the graphics card. No picture is drawn, so the numbers do not depend on the renderer.
//   node tools/perf/repack.mjs [port]
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright'),port=process.argv[2]??5199
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage()
await p.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
p.on('pageerror',e=>console.error('HATA',e.message));await p.goto(`http://localhost:${port}/`)
const out=await p.evaluate(async()=>{
 const T=await import('/node_modules/.vite/deps/three.js'),R=await import('/src/client/landscape.ts'),V=await import('/src/valley.ts'),W=await import('/src/world.ts'),I=await import('/src/client/impostors.ts')
 let clock=1e6;const real=performance.now.bind(performance);let began=real();performance.now=()=>clock+real()-began
 V.useValley(true);const {sites}=W.buildWorld()
 const canvas=document.createElement('canvas'),scene=new T.Scene(),land=R.scenery(scene,sites,canvas)
 await land.ready
 const cam=new T.PerspectiveCamera(60,16/9,.1,1400),height=W.height
 let bytes=0,marks=0
 const drain=()=>{const seen=new Set();scene.traverse(o=>{if(!o.isInstancedMesh||!o.visible)return
  for(const a of [o.instanceMatrix,o.instanceColor,o.geometry.attributes.aSpecies])if(a&&!seen.has(a)){seen.add(a);if(a.__v!==a.version){a.__v=a.version;marks++
   bytes+=(a.updateRanges.length?a.updateRanges.reduce((s,u)=>s+u.count,0):a.array.length)*4;a.clearUpdateRanges()}}})}
 // Sixty frames a second along a path from (x, z): what the refreshing asks for in a second of driving.
 const run=(name,x,z,speed,turn,sec=12)=>{
  let yaw=.4;const ms=[],hits=[];const n=sec*60
  const go=()=>{cam.position.set(x,height(x,z)+2,z);cam.rotation.set(0,yaw,0,'YXZ');cam.updateMatrixWorld();clock+=1000/60;began=real();land.update(cam);return real()-began}
  for(let i=0;i<240;i++)go()
  drain();bytes=marks=0
  for(let i=0;i<n;i++){x-=Math.sin(yaw)*speed/60;z-=Math.cos(yaw)*speed/60;yaw+=turn/60*Math.sin(i/50);const was=marks,t=go();drain();ms.push(t);if(marks>was)hits.push(t)}
  hits.sort((a,b)=>a-b);const at=(l,q)=>+(l[Math.min(l.length-1,Math.floor(l.length*q))]??0).toFixed(2)
  return {[name]:{'yenileme/sn':+(hits.length/sec).toFixed(1),'yenileme ms p50':at(hits,.5),'ms p95':at(hits,.95),'işlemci ms/sn':+(ms.reduce((a,b)=>a+b,0)/sec).toFixed(1),'kB/sn':Math.round(bytes/1024/sec),'tampon/sn':Math.round(marks/sec)}}
 }
 run('ısınma',-60,80,14,.3,4)
 const out={...run('orman yolu',-60,80,14,.3),...run('açık vadi',420,-300,18,.3),...run('yerinde bakınma',-60,80,0,1.6)}
 // The lists themselves, so that two versions can be compared: with the clock standing still inside a call,
 // planting does not depend on how fast the machine is.
 let hash=2166136261,items=0;performance.now=()=>clock
 const mix=a=>{const u=new Uint32Array(a.buffer,a.byteOffset,a.length);for(let i=0;i<u.length;i++)hash=Math.imul(hash^u[i],16777619)>>>0}
 for(let i=0,x=-60,z=80,yaw=.4;i<160;i++){
  yaw+=i%9===8?1.9:.07;x-=Math.sin(yaw)*7;z-=Math.cos(yaw)*7;if(i%40===39){x=300-i*5;z=i*6-500}
  cam.position.set(x,height(x,z)+2+(i%20===19?60:0),z);cam.rotation.set(-.1,yaw,0,'YXZ');cam.updateMatrixWorld();clock+=200;land.update(cam)
  for(const o of [...scene.children].filter(o=>o.isInstancedMesh&&o.count).sort((a,b)=>a.name.replace('-far','')<b.name.replace('-far','')?-1:1)){items+=o.count;mix(o.instanceMatrix.array.subarray(0,o.count*16));if(o.instanceColor)mix(o.instanceColor.array.subarray(0,o.count*3))}
 }
 let shown=0;scene.traverse(o=>{if(o.isInstancedMesh)shown+=o.count})
 return {...out,nesne:shown,'liste özeti':hash.toString(16)+' / '+items}
})
console.log(JSON.stringify(out,null,1));await b.close()
