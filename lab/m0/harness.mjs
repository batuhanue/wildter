import {fork} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {connect,until,isCurrent} from './client.mjs'

export const input=(seq,throttle=.6)=>({type:'input',seq,throttle,steer:0,brake:0})
export async function experiment(mode,test){
 const keys={driver:randomUUID(),observer:randomUUID()}
 const child=fork(new URL('./server.mjs',import.meta.url),[mode],{
  env:{...process.env,M0_KEYS:JSON.stringify(keys)},stdio:['ignore','inherit','inherit','ipc']})
 child.on('exit',(code,signal)=>console.log('M0 child exit',mode,code,signal))
 const messages=[]
 // Ignore framework lifecycle notifications on the shared IPC channel.
 child.on('message',m=>{
  if(['ready','sample','report'].includes(m?.kind))messages.push(m)
 })
 async function request(kind){
  if(kind!=='ready')child.send(kind)
  await until(()=>messages.length||child.exitCode!==null,kind,10000)
  const m=messages.shift()
  assert.equal(m?.kind,kind==='stop'?'report':kind)
  return m
 }
 try{
  const {port}=await request('ready')
  const open=role=>connect(mode,'ws://127.0.0.1:'+port,keys[role])
  const driver=await open('driver')
  const observer=await open('observer')
  assert.equal(driver.welcome.role,'driver')
  assert.equal(observer.welcome.role,'observer')
  assert.equal(observer.welcome.epoch,driver.welcome.epoch)
  assert.equal(driver.welcome.baseline.id,'trail-01')
  const sample=()=>request('sample')
  const metrics=await test({driver,observer,open,sample})
  const exit=once(child,'exit')
  const {report}=await request('stop')
  const [code]=await exit
  assert.equal(code,0)
  await until(()=>driver.closed&&observer.closed,'both participants closed')
  return {metrics,report}
 }finally{if(child.exitCode===null)child.kill()}
}

export async function smoke(mode){
 const {metrics,report}=await experiment(mode,async({driver:d,observer:b,open,sample})=>{
  const next={...d.welcome.baseline,tick:d.last+3}
  assert(isCurrent(d.welcome,d.last,next))
  assert(!isCurrent(d.welcome,d.last,{...next,epoch:randomUUID()}))
  assert(!isCurrent(d.welcome,d.last,{...next,generation:0}))
  assert(!isCurrent(d.welcome,d.last,{...next,tick:d.last}))
  d.send({type:'move',x:200,y:10,z:0})
  d.send({...input(1),x:120})
  d.send(input(1,2))
  d.send({...input(1),session:'stale'})
  b.send(input(1))
  await until(()=>d.rejects.length===4&&b.rejects.length===1,'authority checks')
  assert.deepEqual(d.rejects,['schema','schema','range','session'])
  assert.deepEqual(b.rejects,['permission'])
  const baseline=(await sample()).state
  assert.equal(baseline.ack,0)
  assert(Math.abs(baseline.p[2]+128)<.5)
  d.send(input(1))
  d.send(input(1))
  await until(()=>d.rejects.includes('sequence'),'duplicate rejected')
  for(let i=2;i<=28;i++){d.send(input(i));await sleep(32)}
  await until(()=>b.states.at(-1)?.state.ack===28,'driver ACK visible')
  const last=b.states.at(-1).state
  assert(last.p[2]>baseline.p[2]+.5)
  d.close()
  await until(()=>b.states.at(-1)?.state.driver===null,'driver release')
  assert(b.states.at(-1).state.safe)
  const replacement=await open('driver')
  assert.notEqual(replacement.welcome.session,d.welcome.session)
  const state=replacement.welcome.baseline
  assert.equal(state.id,last.id)
  assert.equal(state.epoch,last.epoch)
  assert(state.tick>last.tick&&state.p[2]>baseline.p[2]+.5)
  replacement.send({...input(1),session:d.welcome.session})
  await until(()=>replacement.rejects.includes('session'),'expired session')
  replacement.send(input(1))
  await until(()=>replacement.states.some(x=>x.state.ack===1),'fresh session')
  await until(()=>replacement.states.at(-1)?.state.safe,'input timeout')
  assert.equal(d.stale+b.stale+replacement.stale,0)
  replacement.close()
  await until(()=>replacement.closed,'reconnected driver closed')
  return {reconnectMs:replacement.joinMs,driverDelta:last.p[2]-baseline.p[2]}
 })
 console.log('M0TEST',mode,JSON.stringify({...metrics,rejects:report.rejects}))
 return {...metrics,rejects:report.rejects}
}
