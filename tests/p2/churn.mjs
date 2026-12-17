import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {createView} from '../../src/client/view.ts'
import {height} from '../../src/world.ts'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const wait=()=>new Promise(r=>setTimeout(r,5))
export async function churn(){
 await R.init()
 const g=new Game()
 g.select(0)
 for(let i=0;i<90;i++)g.step({})
 const colliders=g.world.colliders.len()
 const poses=[[30,-128,0],[-18,0,0],[-18,0,Math.PI],[-32,65,1.2],[0,-135,0]]
 function pose([x,z,yaw]){
  g.chassis.setTranslation({x,y:height(x,z)+1,z},true)
  g.chassis.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
  g.resets++
 }
 const baseline=createView(g,document.body,'spatial',false)
 function read(v){
  const gl=v.renderer.getContext(),p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
  gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p)
  check(!gl.getError()&&p.some((x,i)=>i%4===0&&x!==p[0]),'empty frame')
  return p
 }
 const pixels=poses.map(p=>{pose(p);baseline.draw(0,1);return read(baseline)})
 baseline.dispose()
 const v=createView(g,document.body)
 const s=v.stream
 const samples=[],diff=[]
 const draw=()=>{
  const before=s.fallback
  v.draw(1/60,1)
  check(!s.failures&&s.resident<=36&&s.peakCpu<=3&&s.created-s.disposed===s.resident,'lifecycle')
  check(g.world.colliders.len()===colliders,'collider loss')
  check(before!==s.fallback||s.visible>0,'empty terrain')
  return before===s.fallback
 }
 async function settle(){
  for(let n=0;n<220;n++){
   if(draw()&&!s.queued&&!s.ready)return
   await wait()
  }
  throw Error('timeout '+JSON.stringify(s))
 }
 try{
  // Force a turn with an outstanding request before the browser dispatches a reply.
  pose([-130,-130,Math.PI/4]);draw()
  pose([130,130,Math.PI/4]);draw()
  await settle()
  check(s.stale>0,'no obsolete response rejected')
  for(const [i,p] of poses.entries()){
   pose(p);await settle()
   const actual=read(v)
   let max=0,changed=0
   for(let k=0;k<actual.length;k++){
    const d=Math.abs(actual[k]-pixels[i][k])
    max=Math.max(max,d)
    if(d>3)changed++
   }
   diff.push({i,max,changed})
   console.log('P2diff',JSON.stringify(diff.at(-1)))
   if(changed){
    const positions=[]
    for(let k=0;k<actual.length&&positions.length<10;k+=4)
     if([0,1,2].some(j=>Math.abs(actual[k+j]-pixels[i][k+j])>3))
      positions.push([k/4%320,Math.floor(k/1280),...pixels[i].slice(k,k+3),...actual.slice(k,k+3)])
    console.log('P2pixel',JSON.stringify(positions))
   }
  }
  v.renderer.setSize(96,54)
  for(let i=0;i<100;i++){
   const sign=i%2?1:-1
   pose([sign*90,sign*90,sign>0?.25:Math.PI+.25])
   draw()
   // Hold past the cooling interval while the worker drains.
   await new Promise(r=>setTimeout(r,360))
   await settle()
   if(i%10===9){
    globalThis.gc()
    const row={crossings:i+1,heap:performance.memory.usedJSHeapSize,geometries:v.renderer.info.memory.geometries,
     textures:v.renderer.info.memory.textures,resident:s.resident,bytes:s.bytes,disposed:s.disposed,peak:s.peak}
    samples.push(row)
    console.log('P2cache',JSON.stringify(row))
   }
  }
  const tail=samples.slice(-5)
  const spread=k=>Math.max(...tail.map(x=>x[k]))-Math.min(...tail.map(x=>x[k]))
  check(s.disposed>=500&&spread('geometries')<=1&&spread('heap')<2000000,'resource plateau')
  const {created,stale,peakCpu,peak,frames,fallback}=s
  v.dispose()
  check(s.disposed===created&&s.bytes===0&&s.resident===0,'leak on shutdown')
  check(diff.every(x=>x.changed===0),'pixel mismatch')
  return {diff,created,stale,peakCpu,peak,frames,fallback,disposed:s.disposed,heapSpread:spread('heap'),geometrySpread:spread('geometries'),samples}
 }finally{g.dispose()}
}