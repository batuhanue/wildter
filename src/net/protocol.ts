// Wire protocol shared by the browser client and the Node room server (server/).
// Pure and dependency-free: the server imports this file directly.
//
// M1 authority: each client simulates its own truck and reports its state; the server
// checks every report (shape, map bounds, speed, distance since the last accepted report)
// and relays accepted states to the others. Server-run physics for every truck is a later
// milestone (see docs/network/M1.md).
export const PROTOCOL=2
export const RATE={send:15,broadcast:15}
export const LIMITS={half:1100,minY:-80,maxY:600,speed:75,interest:700,players:24,name:24}

type V3=[number,number,number]
export type PlayerState={
 seq:number
 soil?:number[] // optional packed, absolute quarter-metre nodes near this truck
 p:V3            // chassis position, m
 q:[number,number,number,number] // chassis rotation (x,y,z,w)
 v:V3            // linear velocity, m/s
 rpm:number
 gear:number     // -1 reverse, 0 neutral, 1..5
 steer:number    // front wheel angle, rad
 lights:boolean
 resets:number   // recovery count: a jump is legal only when this grows
 walk:null|[number,number,number,number] // on foot: feet x,y,z and heading
}
export type Profile={id:string,name:string,color:number}
export type ClientMessage=
 |{type:'hello',protocol:number,token:string}
 |{type:'state',state:PlayerState}
 |{type:'ping',t:number}
export type ServerMessage=
 |{type:'welcome',protocol:number,self:Profile,roster:Profile[],t:number}
 |{type:'join',player:Profile}
 |{type:'leave',id:string}
 |{type:'snap',t:number,players:({id:string}&PlayerState)[]}
 |{type:'soil',nodes:number[]}
 |{type:'reject',reason:string,seq:number}
 |{type:'pong',t:number,server:number}
 |{type:'kick',reason:string}

const num=(x:unknown,lo:number,hi:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi
const vec=(x:unknown,n:number,lo:number,hi:number)=>Array.isArray(x)&&x.length===n&&x.every(v=>num(v,lo,hi))

// 14 bits per signed axis (bias 8192), 9 bits of signed millimetres.
// Use arithmetic instead of JS bit shifts for this 37-bit integer.
export function unpackSoil(n:number){
 const id=Math.floor(n/512)
 return {id,x:(id%16384-8192)/4,z:(Math.floor(id/16384)-8192)/4,mm:n%512-120}
}
export function validSoil(n:number,x:number,z:number){
 if(!Number.isSafeInteger(n)||n<0||n>=2**37)return false
 const node=unpackSoil(n)
 return node.mm!==0&&node.mm<=300&&Math.abs(node.x)<=1440&&Math.abs(node.z)<=1440&&
  (node.x-x)**2+(node.z-z)**2<=25
}

// Shape and range check of a client state. Returns a clean copy or null.
export function checkState(s:unknown):PlayerState|null{
 if(!s||typeof s!=='object')return null
 const m=s as Record<string,unknown>
 const L=LIMITS
 if(!Number.isSafeInteger(m.seq)||(m.seq as number)<0)return null
 if(!vec(m.p,3,-L.half*2,L.half*2)||!vec(m.q,4,-1.01,1.01)||!vec(m.v,3,-200,200))return null
 const [x,y,z]=m.p as V3
 if(Math.abs(x)>L.half||Math.abs(z)>L.half||y<L.minY||y>L.maxY)return null
 const q=m.q as number[],len=Math.hypot(...q)
 if(len<.98||len>1.02)return null
 if(Math.hypot(...(m.v as V3))>L.speed)return null
 if(!num(m.rpm,0,9000)||!Number.isInteger(m.gear)||!num(m.gear,-1,5)||!num(m.steer,-1,1))return null
 if(typeof m.lights!=='boolean'||!Number.isSafeInteger(m.resets)||(m.resets as number)<0)return null
 if(m.walk!==null&&!vec(m.walk,4,-L.half*2,L.half*2))return null
 const soil=m.soil
 if(soil!==undefined&&(!Array.isArray(soil)||soil.length>64||!soil.every(n=>validSoil(n,x,z))))return null
 return {...(Array.isArray(soil)?{soil:[...soil]}:{}),seq:m.seq as number,p:[...m.p as V3],q:[...q] as PlayerState['q'],v:[...m.v as V3],rpm:m.rpm as number,gear:m.gear as number,
  steer:m.steer as number,lights:m.lights as boolean,resets:m.resets as number,walk:m.walk?[...m.walk as number[]] as PlayerState['walk']:null}
}

// Movement since the last accepted state: no faster than the speed limit allows (with
// slack for jitter in send times), unless the player used recovery (resets grew).
export function plausible(prev:PlayerState|undefined,next:PlayerState,seconds:number){
 if(!prev)return true
 if(next.seq<=prev.seq)return false
 if(next.resets!==prev.resets)return next.resets===prev.resets+1
 const d=Math.hypot(next.p[0]-prev.p[0],next.p[1]-prev.p[1],next.p[2]-prev.p[2])
 return d<=LIMITS.speed*Math.max(seconds,.05)*1.5+2
}

// Compact numbers on the wire: centimetres, 1e-4 for rotation.
export const round=(x:number,step:number)=>Math.round(x/step)*step
export function pack(s:PlayerState):PlayerState{
 const r=(v:number[],k:number)=>v.map(x=>+round(x,k).toFixed(4))
 return {...s,p:r(s.p,.01) as PlayerState['p'],q:r(s.q,1e-4) as PlayerState['q'],v:r(s.v,.01) as PlayerState['v'],
  rpm:Math.round(s.rpm),steer:+s.steer.toFixed(3),walk:s.walk?r(s.walk,.01) as PlayerState['walk']:null}
}

// Display name: first name only, trimmed, no control characters.
export function displayName(raw:unknown){
 const s=typeof raw==='string'?raw.replace(/[\u0000-\u001f\u007f<>]/g,'').trim():''
 return (s.split(/\s+/)[0]||'Sürücü').slice(0,LIMITS.name)
}
