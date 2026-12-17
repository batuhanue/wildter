import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {createView} from '../../src/client/view.ts'
import {distribution} from '../g1/stats.mjs'
export async function ride(duration){
 await R.init()
 const g=new Game()
 g.select(0)
 for(let i=0;i<90;i++)g.step({})
 const v=createView(g,document.body)
 const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const s=v.stream
 if(!s)throw Error('WebGL required')
 const frames=[],cpu=[],samples=[]
 const resets=g.resets,colliders=g.world.colliders.len()
 let laps=0,ticks=0,missing=0,distance=0,minimum=Infinity
 const begin=await next()
 let last=begin
 try{
  while(last-begin<duration){
   const now=await next(),elapsed=now-begin
   frames.push(now-last)
   const target=Math.min(Math.floor(duration*.06),Math.floor(elapsed*.06))
   while(ticks<target){
    const b=g.chassis
    if(b.translation().z>=-48){
     b.setTranslation({x:30,y:b.translation().y,z:-135},true)
     laps++
    }
    const z=b.translation().z
    b.setLinvel({x:0,y:b.linvel().y,z:60/3.6},true)
    g.step({})
    const p=b.translation()
    minimum=Math.min(minimum,p.y)
    distance+=p.z-z
    if(!g.contacts().every(Boolean)||p.y<.2||g.world.colliders.len()!==colliders)missing++
    ticks++
   }
   const t=performance.now()
   v.draw((now-last)/1000,0)
   cpu.push(performance.now()-t)
   if(s.failures||g.resets!==resets||v.renderer.getContext().isContextLost())throw Error('ride interrupted '+JSON.stringify(s))
   if(elapsed>=samples.length*30000){
    const row={elapsed,ticks,missing,laps,minimum,distance,geometries:v.renderer.info.memory.geometries,
     heap:performance.memory?.usedJSHeapSize,resident:s.resident,fallback:s.fallback,frames:s.frames}
    samples.push(row);console.log('P2tick',JSON.stringify(row))
   }
   last=now
  }
  const {buildMs,prepareMs,readyMs,...stats}=s
  return {elapsed:last-begin,ticks,missing,laps,minimum,distance,colliders,stats,frames:distribution(frames),
   renderCPU:distribution(cpu),build:distribution(buildMs),prepare:distribution(prepareMs),ready:distribution(readyMs),samples}
 }finally{v.dispose();g.dispose()}
}