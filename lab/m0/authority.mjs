import {randomUUID} from 'node:crypto'
import {Game} from '../../src/simulation/game.ts'
import {FIXED_DT,config} from '../../src/simulation/core.ts'
import {distribution} from '../../tests/g1/stats.mjs'

export const V=1
const interval=1000*FIXED_DT
const actionKeys=['v','type','session','seq','throttle','steer','brake']
const neutral=()=>({throttle:0,steer:0,brake:1})
const vector=v=>[v.x,v.y,v.z]
export const bytes=data=>Buffer.byteLength(JSON.stringify(data))

export class Authority {
 constructor(keys){
  this.keys=keys
  this.epoch=randomUUID()
  this.game=new Game()
  this.game.select(0)
  for(let i=0;i<90;i++)this.game.step({})
  this.peers=new Map()
  this.input=neutral()
  this.seq=0
  this.received=-1
  this.tick=0
  this.frames=[]
  this.cost=[]
  this.simCost=[]
  this.lateness=[]
  this.overruns=0
  this.queuePeak=0
  this.queueMs=[]
  this.pendingAt=null
  this.rejects={}
  this.disconnects=0
  this.deadline=performance.now()+interval
  this.loop()
 }
 loop(){
  // Bound work per turn but keep the remaining debt. No authoritative ticks are skipped.
  let steps=0
  while(performance.now()>=this.deadline&&steps++<6){
   const start=performance.now()
   this.lateness.push(start-this.deadline)
   this.step()
   const spent=performance.now()-start
   this.cost.push(spent)
   if(spent>interval)this.overruns++
   this.deadline+=interval
  }
  this.timer=setTimeout(()=>this.loop(),Math.max(0,this.deadline-performance.now()))
 }
 snapshot(){
  const b=this.game.chassis,q=b.rotation(),drive=this.game.drive
  return {v:V,type:'snapshot',epoch:this.epoch,tick:this.tick,id:'trail-01',generation:1,
   p:vector(b.translation()),q:[q.x,q.y,q.z,q.w],velocity:vector(b.linvel()),omega:vector(b.angvel()),
   gear:drive.gear,ratio:drive.ratio,range:drive.range,rpm:drive.rpm,
   driver:this.peers.has('driver')?'driver':null,ack:this.seq,
   safe:this.received<0||this.tick-this.received>12}
 }
 step(){
  this.tick++
  if(this.pendingAt!==null){
   this.queueMs.push(performance.now()-this.pendingAt)
   this.pendingAt=null
  }
  if(this.tick-this.received>12)this.input=neutral()
  const start=performance.now()
  this.game.step(this.input)
  this.simCost.push(performance.now()-start)
  const send=this.tick%3===0
  const state=send?this.snapshot():null
  this.frames.push({input:this.input,ack:this.seq,state})
  if(send)for(const peer of this.peers.values()){
   const backlog=peer.buffered()
   this.queuePeak=Math.max(this.queuePeak,backlog)
   if(backlog>65536){peer.close();continue}
   peer.send(state)
  }
 }
 join(transport,options){
  const role=options?.token===this.keys.driver?'driver':options?.token===this.keys.observer?'observer':null
  if(!role||options.v!==V||this.peers.has(role)){transport.close();return}
  const peer={...transport,role,session:randomUUID(),window:performance.now(),count:0}
  this.peers.set(role,peer)
  if(role==='driver'){this.seq=0;this.received=-1;this.input=neutral()}
  peer.send({v:V,type:'welcome',session:peer.session,role,epoch:this.epoch,
    worldVersion:config.version,seed:config.seed,dt:FIXED_DT,baseline:this.snapshot()})
  return peer
 }
 leave(peer){
  if(!peer||this.peers.get(peer.role)!==peer)return
  this.peers.delete(peer.role)
  this.disconnects++
  if(peer.role==='driver'){this.input=neutral();this.received=-1;this.pendingAt=null}
 }
 message(peer,m){
  if(!peer||this.peers.get(peer.role)!==peer)return
  const reject=code=>{
   this.rejects[code]=(this.rejects[code]??0)+1
   peer.send({v:V,type:'error',code})
  }
  const now=performance.now()
  if(now-peer.window>=1000){peer.window=now;peer.count=0}
  if(++peer.count>90){peer.close();return}
  if(!m||typeof m!=='object'||Array.isArray(m)||bytes(m)>1024||m.v!==V)return reject('schema')
  if(m.session!==peer.session)return reject('session')
  if(m.type==='ping'&&Number.isSafeInteger(m.n))return peer.send({v:V,type:'pong',n:m.n,tick:this.tick})
  if(m.type!=='input'||Object.keys(m).some(k=>!actionKeys.includes(k)))return reject('schema')
  if(peer.role!=='driver')return reject('permission')
  if(!Number.isSafeInteger(m.seq)||m.seq<=this.seq||m.seq>this.seq+64)return reject('sequence')
  if(![m.throttle,m.steer,m.brake].every(Number.isFinite)||Math.abs(m.throttle)>1||
    Math.abs(m.steer)>1||m.brake<0||m.brake>1)return reject('range')
  this.input={throttle:m.throttle,steer:m.steer,brake:m.brake}
  this.pendingAt=now
  this.seq=m.seq
  this.received=this.tick
 }
 finish(){
  clearTimeout(this.timer)
  const result={ticks:this.tick,costMs:distribution(this.cost),simulationMs:distribution(this.simCost),
   latenessMs:distribution(this.lateness),overruns:this.overruns,inputWaitMs:distribution(this.queueMs),backlogBytes:this.queuePeak,
   rejects:this.rejects,disconnects:this.disconnects,frames:this.frames}
  this.game.dispose()
  return result
 }
}
