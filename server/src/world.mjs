// One shared valley. Pure room logic (no sockets): the transport hands in messages and a
// send function per player, which keeps the rules testable without a network.
import {checkState,plausible,LIMITS,PROTOCOL,RATE} from '../../src/net/protocol.ts'

export class World{
 players=new Map()
 constructor(clock=()=>Date.now()){this.now=clock}
 roster(){return [...this.players.values()].map(p=>p.profile)}
 // A second login of the same account replaces the first connection.
 join(profile,send){
  const old=this.players.get(profile.id)
  if(old){old.send({type:'kick',reason:'Bu hesapla başka bir cihazdan girildi'});old.close?.();this.players.delete(profile.id)}
  if(this.players.size>=LIMITS.players){send({type:'kick',reason:'Vadi dolu'});return null}
  const p={profile,send,close:null,state:undefined,at:0,strikes:0,budget:30,refill:this.now()}
  send({type:'welcome',protocol:PROTOCOL,self:profile,roster:this.roster(),t:this.now()})
  for(const o of this.players.values())o.send({type:'join',player:profile})
  this.players.set(profile.id,p)
  return p
 }
 leave(p){
  if(!p||this.players.get(p.profile.id)!==p)return
  this.players.delete(p.profile.id)
  for(const o of this.players.values())o.send({type:'leave',id:p.profile.id})
 }
 // Returns false when the connection should be closed (flooding or repeated cheating).
 message(p,m){
  const now=this.now()
  // Token bucket: 30 messages, refilled at 25/s.
  p.budget=Math.min(30,p.budget+(now-p.refill)*.025);p.refill=now
  if((p.budget-=1)<0)return false
  if(m?.type==='ping'&&Number.isFinite(m.t)){p.send({type:'pong',t:m.t,server:now});return true}
  if(m?.type!=='state')return ++p.strikes<20
  const s=checkState(m.state)
  if(!s||!plausible(p.state,s,(now-p.at)/1000)){
   p.send({type:'reject',reason:s?'movement':'shape',seq:s?.seq??-1})
   return ++p.strikes<20
  }
  p.state=s;p.at=now
  p.strikes=Math.max(0,p.strikes-.05)
  return true
 }
 // Each player gets the others within the interest radius.
 broadcast(){
  const t=this.now(),r2=LIMITS.interest**2
  for(const me of this.players.values()){
   const near=[]
   for(const o of this.players.values()){
    if(o===me||!o.state||t-o.at>5000)continue
    if(me.state){const dx=o.state.p[0]-me.state.p[0],dz=o.state.p[2]-me.state.p[2];if(dx*dx+dz*dz>r2)continue}
    near.push({id:o.profile.id,...o.state})
   }
   me.send({type:'snap',t,players:near})
  }
 }
 static interval=1000/RATE.broadcast
}
