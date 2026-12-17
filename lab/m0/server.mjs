import {registerHooks} from 'node:module'
import http from 'node:http'
import R from '@dimforge/rapier3d-compat'
import {Authority} from './authority.mjs'

const mode=process.argv[2]
const host='127.0.0.1'
const server=http.createServer()
const sockets=new Set()
server.on('connection',socket=>sockets.add(socket))
// The harness joins sequentially, driver first. Count only upgraded connections.
const upgraded=new Set()
server.on('upgrade',(_,socket)=>{
 upgraded.add(socket)
 socket.once('close',()=>upgraded.delete(socket))
})
const clients=()=>[...upgraded]
  .map(s=>({rx:s.bytesRead,tx:s.bytesWritten}))
const totals=()=>[...sockets].reduce((v,s)=>({rx:v.rx+s.bytesRead,tx:v.tx+s.bytesWritten}),{rx:0,tx:0})
await R.init()
const keys=JSON.parse(process.env.M0_KEYS)
let game,stop
if(mode==='ws'){
 const {WebSocketServer}=await import('ws')
 const wss=new WebSocketServer({server,maxPayload:2048,perMessageDeflate:false})
 wss.on('connection',socket=>{
  let peer
  const transport={send:m=>socket.send(JSON.stringify(m)),close:()=>socket.close(1008),buffered:()=>socket.bufferedAmount}
  socket.on('error',()=>socket.terminate())
  socket.on('close',()=>game.leave(peer))
  socket.on('message',data=>{
   let m
   try{m=JSON.parse(data.toString())}catch{socket.close(1007);return}
   if(!peer){
    if(m?.type!=='hello')return transport.close()
    peer=game.join(transport,m)
   }else game.message(peer,m)
  })
 })
 await new Promise(resolve=>server.listen(0,host,resolve))
 stop=()=>{wss.close();server.close()}
}else{
 // Core 0.16 imports nanoid v2's default. Keep the patched v3 dependency.
 const adapter=registerHooks({resolve(name,ctx,next){
  if(name==='nanoid'&&ctx.parentURL?.includes('/node_modules/@colyseus/core/'))
   return {shortCircuit:true,url:new URL('./nanoid-compat.mjs',import.meta.url).href}
  return next(name,ctx)
 }})
 process.on('uncaughtExceptionMonitor',err=>console.error('Server exception',err))

 const {Room,Server}=await import('@colyseus/core')
 const {WebSocketTransport}=await import('@colyseus/ws-transport')
 adapter.deregister()

 class Track extends Room {
  onCreate(){
   this.maxClients=2
   this.onMessage('m',(client,m)=>game.message(client.userData,m))
  }
  onJoin(client,options){
   client.userData=game.join({send:m=>client.send('m',m),close:()=>client.leave(4001),
    buffered:()=>client.ref?.bufferedAmount??0},options)
  }
  onLeave(client){game.leave(client.userData)}
 }
 const app=new Server({transport:new WebSocketTransport({server,maxPayload:2048,perMessageDeflate:false}),
  greet:false,gracefullyShutdown:false})
 app.define('track',Track)

 await app.listen(0,host)

 stop=()=>app.gracefullyShutdown(false)
}
game=new Authority(keys)
process.on('message',async msg=>{
 if(msg==='sample')process.send({kind:'sample',at:performance.now(),totals:totals(),clients:clients(),state:game.snapshot()})
 if(msg==='stop'){
  const report=game.finish()
  for(const peer of game.peers.values())peer.close()
  await stop()
  process.send({kind:'report',report},()=>process.exit(0))
 }
})
process.on('disconnect',()=>process.exit(0))
process.send({kind:'ready',port:server.address().port})
