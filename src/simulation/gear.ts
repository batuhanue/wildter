import type {Soil} from './ruts.ts'
import {height} from '../world.ts'
import {JACK,Spare} from './spare.ts'

// The tools that get an off-roader home, worked by hand beside the truck: a compressor with a hose to
// every valve, plugs for a cut tyre and a pair of recovery boards. Mirrored in godot/scripts/gear.gd.
export const PUMP={up:.9,down:1.6,leak:1.5,mend:4,steps:[8,11,14,18,22,28]} as const
export const BOARD={l:1.16,w:.33,gap:.66} as const
/** Wheels in the drive's order: right is −x, front +z. */
export const HUBS=[[-.81,1.25],[.81,1.25],[-.81,-1.25],[.81,-1.25]] as const
export const WHERE=['Ön sağ','Ön sol','Arka sağ','Arka sol'] as const
export type Board={x:number,z:number,yaw:number}
export class Gear{
 /** Pressure of each tyre when cold, psi, and which are cut. */
 cold=[14,14,14,14]
 hole=[false,false,false,false]
 /** The compressor stands by a wheel until every sound tyre has reached `goal`. */
 pump:{wheel:number,goal:number,rest:number}|null=null
 mending:{wheel:number,t:number}|null=null
 /** Recovery boards: on the truck, in the hands (neither), or lying on the ground. */
 stowed=true
 boards:Board[]=[]
 /** Tyres that just let go, for the ear. */
 pops:number[]=[]
 messages:string[]=[]
 /** The torn sidewalls, the fifth wheel and the jack. */
 spare=new Spare()
 private set=14
 private setup:{psi:number}
 constructor(setup:{psi:number}){this.setup=setup;this.set=setup.psi;this.cold.fill(this.set)}
 reset(){this.cold.fill(this.set);this.hole.fill(false);this.pump=this.mending=null;this.stowed=true;this.boards=[];this.pops.length=0;this.spare.reset()}
 /** Towed home: nobody is left standing on a flat tyre. */
 rescue(){for(let i=0;i<4;i++)if(this.hole[i]){this.hole[i]=false;this.cold[i]=this.set};this.pump=this.mending=null;this.spare.reset()}
 /** New tyres from the stack at a workshop: every torn or cut one, and the one on the tailgate. */
 get worn(){return this.spare.torn.filter(Boolean).length+(this.spare.good?0:1)}
 renew(){for(let i=0;i<4;i++)if(this.spare.torn[i]){this.hole[i]=false;this.cold[i]=this.set}this.spare.reset()}
 /** `setup.psi` is what the owner asked for in the settings; the compressor writes it back when it is done. */
 step(dt:number,wheels:readonly {contact:boolean,squash:number,kind:Soil}[],speed:number){
  const setup=this.setup
  if(setup.psi!==this.set){this.set=setup.psi;this.pump=null;for(let i=0;i<4;i++)if(!this.hole[i])this.cold[i]=this.set}
  wheels.forEach((w,i)=>{
   // Rock cuts a tyre that is squeezed onto its rim; one run nearly empty is pinched by any hard ground.
   if(!this.hole[i]&&w.contact&&(w.kind==='rock'&&w.squash>.146||this.cold[i]<9.5&&w.squash>.15&&w.kind!=='mud'&&w.kind!=='water')){
    // Taken at speed the edge goes through the side of the tyre, where no plug holds.
    const rip=this.spare.torn[i]=w.kind==='rock'&&Math.abs(speed)>JACK.rip
    this.hole[i]=true;this.pops.push(i);this.messages.push(rip?`${WHERE[i]} lastiğin yanağı yırtıldı · tekerleği değiştir`:`${WHERE[i]} lastik patladı · yanına gidip onar`)
   }
   if(this.hole[i])this.cold[i]=Math.max(0,this.cold[i]-PUMP.leak*dt)
  })
  if(Math.abs(speed)>.8){this.pump=null;this.mending=null}
  const m=this.mending
  if(m&&(m.t+=dt)>=PUMP.mend){this.mending=null;this.hole[m.wheel]=false;this.pump={wheel:m.wheel,goal:this.set,rest:0};this.messages.push('Delik kapandı · hava basılıyor')}
  if(this.spare.step(dt)){const w=this.spare.job!.wheel;this.hole[w]=false;this.cold[w]=this.set}
  const p=this.pump
  if(p){
   let busy=false
   for(let i=0;i<4;i++){
    if(this.hole[i])continue
    const d=p.goal-this.cold[i];if(Math.abs(d)>1e-6)busy=true
    this.cold[i]+=Math.max(-PUMP.down*dt,Math.min(PUMP.up*dt,d))
   }
   if(busy)p.rest=0
   else{
    if(!p.rest){this.set=setup.psi=p.goal;this.messages.push(`Lastikler ${p.goal} psi`)}
    if((p.rest+=dt)>2.5)this.pump=null
   }
  }
 }
 get blowing(){return this.pump&&!this.pump.rest?this.cold.some((c,i)=>!this.hole[i]&&c<this.pump!.goal-1e-6)?1:-1:0}
 /** The next mark on the gauge above or below what the tyres are heading for. */
 turn(wheel:number,up:boolean){
  const now=this.pump&&!this.pump.rest?this.pump.goal:this.set,s=PUMP.steps,goal=up?s.find(v=>v>now+.1):[...s].reverse().find(v=>v<now-.1)
  if(goal===undefined)return up?'Bundan fazlası lastiğe zarar':'Bundan azında lastik janttan çıkar'
  this.pump={wheel:this.pump?.wheel??wheel,goal,rest:0}
  return up?`${goal} psi'ye şişiriliyor`:`${goal} psi'ye indiriliyor`+(goal<14?' · yumuşak zeminde daha az batar':'')
 }
 mend(wheel:number){this.mending={wheel,t:0};return ''}
 /** Lays the pair against both tyres of an axle, on the side (+1 ahead, −1 behind) that is looked at. */
 lay(x:number,z:number,yaw:number,wheel:number,side:number){
  const s=Math.sin(yaw),c=Math.cos(yaw),w=HUBS[wheel][1]+side*BOARD.gap
  this.boards=[-.81,.81].map(u=>({x:x+u*c+w*s,z:z-u*s+w*c,yaw}))
 }
 /** Drops the pair side by side ahead of the feet. */
 drop(x:number,z:number,yaw:number){const s=Math.sin(yaw),c=Math.cos(yaw);this.boards=[-.24,.24].map(u=>({x:x+u*c+1.2*s,z:z-u*s+1.2*c,yaw}))}
 on(x:number,z:number){
  for(const b of this.boards){
   const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>.6)continue
   const s=Math.sin(b.yaw),c=Math.cos(b.yaw)
   if(Math.abs(dx*s+dz*c)<BOARD.l/2+.1&&Math.abs(dx*c-dz*s)<BOARD.w/2+.1)return true
  }
  return false
 }
 snapshot(){const r=(v:number)=>Math.round(v*1000)/1000;return {set:this.set,cold:this.cold.map(r),hole:this.hole.map(Number),torn:this.spare.torn.map(Number),spare:this.spare.good?1:0,stowed:this.boards.length?0:1,boards:this.boards.map(b=>[r(b.x),r(b.z),r(b.yaw)])}}
 restore(d:unknown,limit:number){
  const q=d as {set?:unknown,cold?:unknown,hole?:unknown,torn?:unknown,spare?:unknown,boards?:unknown}|null,num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)
  if(!q||typeof q!=='object')return
  const cold=q.cold,hole=q.hole
  if(num(q.set)&&q.set>=8&&q.set<=36)this.set=this.setup.psi=q.set
  if(Array.isArray(cold)&&cold.length===4&&cold.every(num))this.cold=cold.map(v=>Math.max(0,Math.min(40,v)))
  if(Array.isArray(hole)&&hole.length===4)this.hole=hole.map(v=>v===1)
  this.spare.reset();this.spare.good=q.spare!==0
  if(Array.isArray(q.torn)&&q.torn.length===4)this.spare.torn=q.torn.map((v,i)=>v===1&&this.hole[i])
  const b=Array.isArray(q.boards)?q.boards.filter(e=>Array.isArray(e)&&e.length===3&&e.every(num)&&Math.max(Math.abs(e[0]),Math.abs(e[1]))<limit):[]
  if(b.length===2){this.stowed=false;this.boards=b.map(([x,z,yaw])=>({x,z,yaw}))}
 }
}
/** How a board lies: its middle, and the ground's fall along and across it. */
export function lie(b:Board){
 const s=Math.sin(b.yaw),c=Math.cos(b.yaw),h=BOARD.l*.42,w=BOARD.w*.4
 const f=height(b.x+s*h,b.z+c*h),k=height(b.x-s*h,b.z-c*h),l=height(b.x+c*w,b.z-s*w),r=height(b.x-c*w,b.z+s*w)
 return {y:Math.max((f+k)/2,height(b.x,b.z)),pitch:-Math.atan2(f-k,2*h),roll:Math.atan2(l-r,2*w)}
}
/** Where the compressor stands beside wheel `w`, in the truck's own metres. */
export const pumpAt=(w:number)=>[Math.sign(HUBS[w][0])*1.24,HUBS[w][1]-Math.sign(HUBS[w][1])*.72] as const
/** The hose from the compressor to the valve of wheel `i`: x and z in the truck's metres, height over the ground. */
export function hose(w:number,i:number):[number,number,number][]{
 const [px,pz]=pumpAt(w),s=Math.sign(px),e=Math.sign(HUBS[w][1]),[hx,hz]=HUBS[i],o=Math.sign(hx),k=.02*i
 const p:[number,number,number][]=[[px+s*.02,pz+e*.19,.11],[px+s*(.07+k),pz+e*.32,.03]]
 if(o!==s)p.push([s*(1.3+k),e*1.7,.03],[s*.95,e*(2.42+k),.03],[-s*.1,e*(2.5+k),.03],[-s*.98,e*(2.38+k),.03],[-s*(1.28+k),e*1.75,.03])
 if(hz*e<0)p.push([o*(1.34+k),e*.55,.03],[o*(1.22+k),-e*.35,.03])
 p.push([o*(1.2+k),hz+.16*e,.03],[o*1.13,hz+.1,.2],[o*1.05,hz+.1,.36],[o*.94,hz+.09,.4])
 // Laid by hand, not by ruler: a smooth line through the points.
 const out:[number,number,number][]=[],at=(j:number)=>p[Math.max(0,Math.min(p.length-1,j))]
 for(let j=0;j+1<p.length;j++)for(let q=0;q<4;q++){
  const t=q/4,a=at(j-1),b=at(j),c=at(j+1),d=at(j+2),f=(n:number)=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t)
  out.push([f(0),f(1),Math.max(.03,f(2))])
 }
 out.push(at(p.length-1));return out
}
