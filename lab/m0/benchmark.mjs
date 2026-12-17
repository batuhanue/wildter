import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import os from 'node:os'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {distribution} from '../../tests/g1/stats.mjs'
import {experiment,input,smoke} from './harness.mjs'
import {until} from './client.mjs'
await R.init()
mkdirSync('results',{recursive:true})
const results={sha:process.env.GITHUB_SHA??null,node:process.version,rapier:R.version(),cpu:os.cpus()[0].model,
 sourceBytes:Object.fromEntries(['authority','client','server','harness','benchmark'].map(k=>[k,statSync(k+'.mjs').size])),checks:{},runs:[]}
const delta=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]))
console.log('M0META',JSON.stringify(results))
const commands=Array.from({length:120},(_,n)=>({...input(n+1,n<85?.7:0),steer:n>=40&&n<60?.08:0,brake:n>=85?1:0}))
const measure=async(mode,rtt,impaired)=>{
 const {metrics,report}=await experiment(mode,async({driver,observer,sample})=>{
  const both=[driver,observer]
  const half=rtt/2
  for(const p of both){p.delay=half;p.profile=impaired}
  const rtts=[],sent=new Map(),pings=new Map()
  await sleep(rtt+150)
  const start=await sample()
  const now=performance.now()
  const offsets=both.map(p=>p.states.length)
  for(const cmd of commands){
   await sleep(Math.max(0,now+(cmd.seq-1)*1000/30-performance.now()))
   sent.set(cmd.seq,performance.now())
   driver.send(cmd)
   if(cmd.seq%10===0){
    pings.set(cmd.seq,performance.now())
    driver.send({type:'ping',n:cmd.seq})
   }
  }
  await until(()=>driver.pongs.size===pings.size&&both.every(p=>p.states.at(-1)?.state.ack===120),'last input and ping')
  await sleep(180)
  const finish=await sample()
  for(const [n,t] of pings)rtts.push(driver.pongs.get(n)-t)
  const seconds=(finish.at-start.at)/1000
  const states=both.map((p,i)=>p.states.slice(offsets[i]))
  const times=[]
  let previous=0
  for(const item of states[0]){
   if(item.state.ack>previous){
    previous=item.state.ack
    times.push(item.at-sent.get(previous))
   }
  }
  assert(previous===120&&times.length>30)
  assert(both.every(p=>!p.rejects.length))
  const observerIndex=new Map(states[1].map(m=>[m.state.tick,m.state]))
  let matched=0
  for(const {state} of states[0]){
   assert(state.tick%3===0)
   const copy=observerIndex.get(state.tick)
   if(copy){matched++;assert.deepEqual(state,copy)}
  }
  assert(matched>40&&finish.state.p[2]-start.state.p[2]>5)
  if(impaired==='loss')assert(both.every(p=>p.discarded>0&&p.stale===0))
  if(impaired==='jitter')assert(both.every(p=>p.discarded===0&&p.stale>0))
  // Extrapolate the previous sample to the next accepted server tick.
  const errors=states[1].slice(1).map(({state},i)=>{
   const prior=states[1][i].state
   return delta(state.p,prior.p.map((x,k)=>x+prior.velocity[k]*(state.tick-prior.tick)/60))
  })
  const traffic=both.map((p,i)=>({
   role:p.welcome.role,
   upstreamBps:(finish.clients[i].rx-start.clients[i].rx)/seconds,
   downstreamBps:(finish.clients[i].tx-start.clients[i].tx)/seconds
  }))
  return {traffic,forecastErrorM:distribution(errors),seconds,from:start.state.tick,to:finish.state.tick,matched,
   rttMs:distribution(rtts),ackMs:distribution(times),counts:states.map(s=>s.length),
   perClientRxServerBytesPerSec:(finish.totals.rx-start.totals.rx)/(2*seconds),
   perClientTxServerBytesPerSec:(finish.totals.tx-start.totals.tx)/(2*seconds),
   discarded:both.map(p=>p.discarded),staleRejected:both.map(p=>p.stale),
   firstEpoch:driver.welcome.epoch,states}
 })
 const {frames,...perf}=report
 // Same process version, fresh world. Compare every replicated position against
 // the commands actually consumed at the authoritative tick, not client wall time.
 const replay=new Game()
 replay.select(0)
 for(let n=0;n<90;n++)replay.step({})
 const differences=[],pos=[]
 try{
  for(const {input,state} of frames){
   replay.step(input)
   const p=replay.chassis.translation()
   pos.push([p.x,p.y,p.z])
   if(state)differences.push(delta(pos.at(-1),state.p))
  }
 }finally{replay.dispose()}
 assert(Math.max(...differences)<.001)
 // Diagnostic drift of a remote view held at the last packet for half an RTT.
 // No prediction or correction is applied in M0.
 const drift=[]
 for(const {state} of metrics.states[1]){
  const current=pos[state.tick-1+Math.round(rtt*.03)]
  if(current)drift.push(delta(current,state.p))
 }
 const id=mode+'-'+rtt+(impaired?'-'+impaired:'')
 writeFileSync('results/'+id+'.json',JSON.stringify({commands,frames,metrics,perf,drift,differences}))
 const {states,firstEpoch,...network}=metrics
 const summary={id,mode,rtt,impaired,...network,...perf,replayErrorM:distribution(differences),
  estimatedHalfRttTravelM:distribution(drift)}
 console.log('M0REPORT',JSON.stringify(summary))
 return {summary,firstEpoch}
}
for(const mode of ['ws','colyseus'])results.checks[mode]=await smoke(mode)
const epochs=new Set()
for(const [rtt,impaired] of [[20,false],[80,false],[150,false],[80,'jitter'],[80,'loss']]){
 for(const mode of ['ws','colyseus']){
  const {summary,firstEpoch}=await measure(mode,rtt,impaired)
  assert(!epochs.has(firstEpoch))
  epochs.add(firstEpoch)
  results.runs.push(summary)
 }
}
writeFileSync('results/summary.json',JSON.stringify(results,null,2))
console.log('M0TEST ten independent servers and fresh epochs',epochs.size)
