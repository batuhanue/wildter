import {setTimeout as sleep} from 'node:timers/promises'
import {V,bytes} from './authority.mjs'

export async function connect(mode,url,token){
 const api={states:[],rejects:[],pongs:new Map(),closed:false,rx:0,tx:0,stale:0}
 const started=performance.now()
 let emit,quit
 const receive=m=>{
  api.rx+=bytes(m)
  if(m.type==='welcome'){
   api.welcome=m
   api.joinMs=performance.now()-started
   api.last=m.baseline.tick
  }else if(m.type==='error')api.rejects.push(m.code)
  else if(m.type==='pong')api.pongs.set(m.n,performance.now())
  else if(m.type==='snapshot'&&api.welcome){
   if(m.epoch!==api.welcome.epoch||m.tick<=api.last){api.stale++;return}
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
  emit(data)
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
