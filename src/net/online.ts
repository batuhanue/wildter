import type {Ruts} from '../simulation/ruts.ts'
// Connection to the room server: sends this truck's state, keeps a short buffer of every
// other player's states and reads them back ~120 ms in the past, so remote trucks move
// smoothly between 15 Hz updates.
import {PROTOCOL,RATE,pack,type PlayerState,type Profile,type ServerMessage} from './protocol.ts'
import type {Session} from './auth.ts'

export type Remote=Profile&{state:PlayerState}
type Sample={t:number,s:PlayerState}
const DELAY=120

const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
function slerp(a:number[],b:number[],k:number){
 // Updates are 66 ms apart: normalised lerp is indistinguishable from a true slerp here.
 const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1
 const q=a.map((v,i)=>lerp(v,b[i]*s,k)),l=Math.hypot(...q)||1
 return q.map(v=>v/l) as PlayerState['q']
}

export class Online{
 status:'connecting'|'online'|'retrying'|'closed'='connecting'
 soil?:Ruts
 self?:Profile
 roster=new Map<string,Profile>()
 private buffers=new Map<string,Sample[]>()
 private socket?:WebSocket
 private retry=0
 private timer=0
 private offset:number|undefined
 private seq=0
 private sent=0
 private stopped=false
 rejected=0
 constructor(private session:Session,private on:{change():void,kicked(reason:string):void,invalid():void}){this.open()}
 private open(){
  if(this.stopped)return
  const url=this.session.server.replace(/^http/,'ws')+'/play'
  const ws=this.socket=new WebSocket(url)
  ws.onopen=()=>ws.send(JSON.stringify({type:'hello',protocol:PROTOCOL,token:this.session.token}))
  ws.onmessage=e=>{try{this.receive(JSON.parse(e.data as string) as ServerMessage)}catch(err){console.warn('online',err)}}
  ws.onclose=e=>{
   if(this.socket!==ws)return
   this.roster.clear();this.buffers.clear()
   // Session refused: sign in again. Replaced/kicked: stay offline until asked.
   if(e.code===4004){this.status='closed';this.on.invalid();this.on.change();return}
   if(e.code===4006||e.code===4005||e.code===4002){this.status='closed';this.on.change();return}
   this.status='retrying';this.on.change()
   this.timer=window.setTimeout(()=>this.open(),Math.min(30e3,1000*2**this.retry++))
  }
 }
 private receive(m:ServerMessage){
  const now=performance.now()
  if(m.type==='welcome'){
   this.status='online';this.retry=0;this.self=m.self
   this.roster=new Map(m.roster.map(p=>[p.id,p]))
   this.offset=m.t-now
   this.on.change()
  }else if(m.type==='join'){this.roster.set(m.player.id,m.player);this.on.change()}
  else if(m.type==='leave'){this.roster.delete(m.id);this.buffers.delete(m.id);this.on.change()}
  else if(m.type==='snap'){
   // Server clock: follow the earliest-arriving estimate, drift slowly towards later ones.
   const o=m.t-now
   this.offset=this.offset===undefined||o>this.offset?o:this.offset+(o-this.offset)*.02
   for(const p of m.players){
    const b=this.buffers.get(p.id)??[]
    if(b.length&&b[b.length-1].s.seq>=p.seq)continue
    b.push({t:m.t,s:p});if(b.length>20)b.shift()
    this.buffers.set(p.id,b)
   }
   for(const id of this.buffers.keys())if(!m.players.some(p=>p.id===id))this.buffers.delete(id)
  }else if(m.type==='soil')this.soil?.apply(m.nodes)
  else if(m.type==='reject')this.rejected++
  else if(m.type==='kick'){this.status='closed';this.on.kicked(m.reason);this.on.change()}
 }
 // Called every frame; sends at RATE.send.
 send(state:Omit<PlayerState,'seq'>,now=performance.now()){
  if(this.status!=='online'||now-this.sent<1000/RATE.send||this.socket?.readyState!==1)return
  this.sent=now
  const next=pack({...state,seq:++this.seq})
  if(this.soil)next.soil=this.soil.drain(next.p[0],next.p[2])
  this.socket.send(JSON.stringify({type:'state',state:next}))
 }
 // Other players, interpolated DELAY ms in the past of the server clock.
 remotes(now=performance.now()):Remote[]{
  if(this.offset===undefined)return []
  const t=now+this.offset-DELAY,out:Remote[]=[]
  for(const [id,b] of this.buffers){
   const profile=this.roster.get(id)
   if(!profile||!b.length)continue
   let i=b.length-1
   while(i>0&&b[i-1].t>t)i--
   const a=i>0?b[i-1]:b[i],c=b[i]
   if(c.t<=t||a===c){
    // Past the newest sample: extrapolate briefly, then hold.
    const dt=Math.min(.25,Math.max(0,(t-c.t)/1000)),s=c.s
    out.push({...profile,state:{...s,p:s.p.map((v,k)=>v+s.v[k]*dt) as PlayerState['p']}})
    continue
   }
   const k=Math.min(1,Math.max(0,(t-a.t)/(c.t-a.t)))
   const s={...c.s,p:a.s.p.map((v,j)=>lerp(v,c.s.p[j],k)) as PlayerState['p'],q:slerp(a.s.q,c.s.q,k),
    steer:lerp(a.s.steer,c.s.steer,k),rpm:lerp(a.s.rpm,c.s.rpm,k),
    walk:a.s.walk&&c.s.walk?a.s.walk.map((v,j)=>lerp(v,c.s.walk![j],k)) as PlayerState['walk']:c.s.walk}
   out.push({...profile,state:s})
  }
  return out
 }
 close(){
  this.stopped=true;clearTimeout(this.timer)
  const s=this.socket;this.socket=undefined;s?.close(1000)
  this.status='closed'
 }
}
