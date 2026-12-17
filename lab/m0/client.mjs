import {setTimeout as sleep} from 'node:timers/promises'
import {V,bytes} from './authority.mjs'

export function isCurrent(welcome,last,m){
 return m.v===V&&m.epoch===welcome.epoch&&m.id===welcome.baseline.id&&
  m.generation===welcome.baseline.generation&&Number.isSafeInteger(m.tick)&&m.tick>last
}
export async function connect(mode,url,token){
 const api={states:[],rejects:[],pongs:new Map(),closed:false,delay:0,profile:false,discarded:0,rx:0,tx:0,stale:0}
 const started=performance.now()
 let emit,quit
 let packet=0
 function receive(m){
  if(api.profile&&m.type==='snapshot'){
   const index=++packet
   if(api.profile==="loss"&&index%20===0){api.discarded++;return}
   // Repeatable application-level impairment, independent of TCP behavior.
   const jitter=api.profile==="loss"?0:index%9===0?75:((index*17)%19)-9
   setTimeout(()=>accept(m),Math.max(0,api.delay+jitter))
  }else if(api.delay)setTimeout(()=>accept(m),api.delay)
  else accept(m)
 }
 const accept=m=>{
  api.rx+=bytes(m)
  if(m.type==='welcome'){
   api.welcome=m
   api.joinMs=performance.now()-started
   api.last=m.baseline.tick
  }else if(m.type==='error')api.rejects.push(m.code)
  else if(m.type==='pong')api.pongs.set(m.n,performance.now())
  else if(m.type==='snapshot'&&api.welcome){
   if(!isCurrent(api.welcome,api.last,m)){api.stale++;return}
   api.last=m.tick
   api.states.push({at:performance.now(),state:m})
  }
 }
 if(mode==='ws'){
  const socket=new WebSocket(url)
  socket.onclose=()=>api.closed=true
  socket.onmessage=e=>receive(JSON.parse(e.data))
  emit=m=>socket.send(JSON.stringify(m))
  quit=()=>socket.close()
  await until(()=>socket.readyState===1,'native connect')
  emit({type:'hello',v:V,token})
 }else{
  const {Client}=await import('colyseus.js')
  const room=await new Client(url).joinOrCreate('track',{v:V,token})
  room.onMessage('m',receive)
  room.onLeave(()=>api.closed=true)
  emit=m=>room.send('m',m)
  quit=()=>room.leave()
 }
 await until(()=>api.welcome,'welcome')
 api.send=m=>{
  const data={v:V,session:api.welcome.session,...m}
  api.tx+=bytes(data)
  if(api.delay)setTimeout(()=>{if(!api.closed)emit(data)},api.delay)
  else emit(data)
 }
 api.close=quit
 return api
}

export async function until(predicate,description,limit=4000){
 const deadline=performance.now()+limit
 while(!predicate()){
  if(performance.now()>deadline)throw Error('Timeout: '+description)
  await sleep(8)
 }
}
