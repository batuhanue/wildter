import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {FixedClock} from '../src/simulation/core.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
await R.init()
const g=new Game(),clock=new FixedClock()
g.select(0)
const count=72000,samples=new Float64Array(count),heap=[]
const start=performance.now()
let direction=1,turns=0,distance=0
const measure=()=>{global.gc?.();heap.push({tick:g.tick,bytes:process.memoryUsage().heapUsed})}
measure()
for(let i=0;i<count/2;i++){
 clock.advance(1/30,t=>{
  const z=g.chassis.translation().z
  if((z> -70&&direction===1)||(z< -127&&direction===-1)){direction*=-1;turns++}
  const before=performance.now()
  g.step({throttle:direction*.7})
  samples[t]=performance.now()-before
  distance+=Math.abs(g.chassis.translation().z-z)
 })
 if(g.tick%3600===0)measure()
}
samples.sort()
const metrics={ticks:g.tick,seconds:g.tick/60,wallSeconds:(performance.now()-start)/1000,turns,distance,
 p50:samples[count/2],p95:samples[count*.95],backlog:clock.peakBacklog,dropped:clock.dropped,
 heapDelta:heap.at(-1).bytes-heap[0].bytes,resets:g.resets-2}
console.log('V09',JSON.stringify(metrics))
fs.mkdirSync('test-results',{recursive:true})
fs.writeFileSync('test-results/soak.json',JSON.stringify({metrics,heap},null,2))
g.dispose()
assert(g.tick===count&&turns>50&&Number.isFinite(distance)&&metrics.resets===0)