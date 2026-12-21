// Local transport smoke test. Uses the actual M1 room with two isolated socket clients.
import {WebSocketServer,WebSocket} from 'ws'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {World} from '../server/src/world.mjs'
import {Ruts} from '../src/simulation/ruts.ts'
import {useValley} from '../src/valley.ts'
import {pack} from '../src/net/protocol.ts'
const server=new WebSocketServer({host:'127.0.0.1',port:0})
const world=new World(),clients=[]
useValley(true)
const timeout=setTimeout(()=>{throw Error('room timeout')},8000)
try{
 await once(server,'listening')
 let index=0
 server.on('connection',socket=>{
  const id=String(index++)
  const player=world.join({id,name:id,color:0},m=>socket.send(JSON.stringify(m)))
  socket.on('message',buf=>{
   assert.ok(world.message(player,JSON.parse(buf.toString())))
   world.broadcast()
  })
  socket.on('close',()=>world.leave(player))
 })
 const connect=async()=>{
  const c=new WebSocket('ws://127.0.0.1:'+server.address().port)
  clients.push(c)
  await once(c,'open')
  return c
 }
 const receiver=await connect(),sender=await connect()
 const x=-700,z=-650
 const send=(c,soil)=>c.send(JSON.stringify({type:'state',state:pack({seq:1,p:[x,10,z],q:[0,0,0,1],v:[0,0,0],rpm:800,gear:1,steer:0,lights:false,resets:0,walk:null,soil})}))
 const next=(c,type)=>new Promise(resolve=>{
  function listener(buf){
   const m=JSON.parse(buf.toString())
   if(m.type===type){c.off('message',listener);resolve(m)}
  }
  c.on('message',listener)
 })
 const ack=next(receiver,'snap')
 send(receiver,[])
 await ack
 const a=new Ruts(),b=new Ruts()
 for(let i=0;i<20;i++)a.stamp(x,z,0,1,.32,1,0)
 const update=next(receiver,'soil')
 send(sender,a.drain(x,z))
 const {nodes}=await update
 b.apply(nodes)
 assert.ok(a.depth(x,z)>.02)
 assert.equal(a.depth(x,z),b.depth(x,z))
 console.log('SOIL sockets',JSON.stringify({cells:nodes.length,sender:a.depth(x,z),receiver:b.depth(x,z)}))
}finally{
 clearTimeout(timeout)
 for(const c of clients)c.terminate()
 for(const c of server.clients)c.terminate()
 server.close()
}
