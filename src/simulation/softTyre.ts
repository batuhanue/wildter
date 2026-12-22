// The four tyres as soft things, worked out every tick of every drive. Same formulas as godot/scripts/soft_tyre.gd.
//  · Squash: the carcass is a spring whose rate comes from the air in it (Lab: 65 kN/m + 4.8 per psi).
//  · Air: a sealed tyre gains pressure as it warms (Gay-Lussac). Rolling, spinning and hard hits warm it,
//    wind, water and snow cool it.
//  · Ground: the tread is split into patches, and soft ground pushes back on each by its angle, its depth and the
//    way it moves (resistive force theory: Li, Zhang, Goldman, Science 339, 2013). Their sum carries the wheel.
//  · Frame: loads that pull its corners apart twist it, and the springs feel that.
export type Soil='asphalt'|'rock'|'gravel'|'dirt'|'mud'|'grass'|'water'|'sand'|'snow'
export type TyreIn={load:number,contact:boolean,speed:number,slipW:number,kind:Soil}
const R=.43,W=.27,N0=1800*9.81/4,PSI=14,KELVIN=273,AMBIENT=20,SIDEWALL=.125,HEAT=9000
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
const smooth=(t:number)=>{t=clamp(t,0,1);return t*t*(3-2*t)}
/** Gauge pressure of a tyre filled cold at 20 °C. */
export const hotPsi=(cold:number,c:number)=>(cold+14.7)*(KELVIN+c)/(KELVIN+AMBIENT)-14.7
/** How far a load presses the tyre together; past the sidewall the tread meets the rim. */
export function squashOf(load:number,psi:number){
 // Without air only the carcass is left, and it folds.
 const k=65000*(.5+.5*smooth(psi/6))+4800*psi,d=load/k
 return d<SIDEWALL?d:Math.min(.16,SIDEWALL+(load-k*SIDEWALL)/900000)
}
/** Length of the flat part of the tread (Lab: ground pressure = 85 % of the air's + the carcass's own). */
export const flatOf=(load:number,psi:number)=>clamp(load/(psi*5860.5+21000),.012,.24)/.28
// Stress per depth on a small plate, N/cm³, from the paper's generic coefficients: b its tilt, g the way it moves.
const lift=(b:number,g:number)=>.206+.169*Math.cos(2*b)+.212*Math.sin(2*b+g)+.358*Math.sin(g)+.055*Math.sin(g-2*b)
const drag=(b:number,g:number)=>Math.abs(-.124*Math.cos(2*b+g)+.253*Math.cos(g)+.007*Math.cos(g-2*b)+.088*Math.sin(2*b))
// The rising front of a rolling tyre, in eight patches of 6°, and the flat part under it.
export const FRONT=8
const STEP=6*Math.PI/180,rise:number[]=[],up:number[]=[],back:number[]=[],flatLift=lift(0,Math.PI/2)
for(let i=0;i<FRONT;i++){
 const a=(i+.5)*STEP,g=Math.atan2(Math.sin(a),1-Math.cos(a))
 rise.push(R*(1-Math.cos(a)));up.push(lift(a,g)*R*STEP);back.push(drag(a,g)*R*STEP)
}
/** What the ground answers at a depth, per unit of its strength: [upward, its growth with depth, backward]. */
export function bearing(z:number,flat:number){
 let f=flatLift*flat*z,k=flatLift*flat,b=0
 for(let i=0;i<FRONT;i++){const d=z-rise[i];if(d<=0)break;f+=up[i]*d;k+=up[i];b+=back[i]*d}
 return [f*W*1e6,k*W*1e6,b*W*1e6]
}
// How deep the standing truck sinks at 14 psi fixes the strength of each ground (ruts.ts uses the same depths).
const REST:Record<Soil,number>={asphalt:0,rock:0,gravel:.024,dirt:.045,mud:.085,grass:.045,water:.08,sand:.085,snow:.10}
const FLAT0=flatOf(N0,PSI),strength={} as Record<Soil,number>,plough={} as Record<Soil,number>
for(const k of Object.keys(REST) as Soil[]){const [f,,b]=REST[k]?bearing(REST[k],FLAT0):[0,0,0];strength[k]=f?N0/f:0;plough[k]=f?b/f:0}
const four=(v:number)=>[v,v,v,v]
export class SoftTyres{
 heat=four(AMBIENT);psi=four(PSI);squash=four(squashOf(N0,PSI))
 /** Depth the ground gives way to, and that against the standing truck's own. */
 sink=four(0);press=four(1)
 /** Factors on grip, on the drag of soft ground and on rolling resistance; one for the standing stock truck. */
 grip=four(1);plough=four(1);roll=four(1)
 /** Frame twist, radians: front turned against the rear, left side up positive. */
 twist=0
 reset(){this.squash.fill(squashOf(N0,PSI));this.sink.fill(0);this.twist=0}
 private speed=four(0)
 /** Presses tyre i for one tick against a strut whose force falls as the tyre gives: carcass spring and
  *  its own damping, solved together with the strut. Returns the squash. */
 squeeze(i:number,dt:number,contact:boolean,strut:(squash:number)=>number){
  const was=this.squash[i],psi=this.psi[i],a=1-Math.exp(-dt/.028)
  const next=(d:number)=>was+a*(squashOf(contact?Math.max(0,strut(d)):0,psi)-was)
  let d0=was,d1=next(was),g0=d0-d1
  // The answer lies between the two; two secant steps land within a fraction of a millimetre.
  for(let n=0;n<2&&Math.abs(d1-d0)>1e-5;n++){
   const g1=d1-next(d1),d=clamp(Math.abs(g1-g0)>1e-9?d1-g1*(d1-d0)/(g1-g0):d1,0,.16);d0=d1;g0=g1;d1=d
  }
  this.speed[i]=(d1-was)/dt
  return this.squash[i]=d1
 }
 /** Wheels in the order of config.car.axles: front right, front left, rear right, rear left. */
 step(dt:number,cold:readonly number[],wheels:TyreIn[]){
  for(let i=0;i<4;i++){
   const w=wheels[i],N=w.contact?w.load:0,v=Math.abs(w.speed),was=this.squash[i]
   const psi=this.psi[i]=Math.max(0,hotPsi(cold[i],this.heat[i]))
   // Heat: the carcass bending as it rolls, half of what slides, and the hit that is not given back.
   const bend=N*v*.012*Math.sqrt(PSI/Math.max(1,psi)),hit=Math.max(0,this.speed[i])*N*.15
   const wet=w.contact&&(w.kind==='water'||w.kind==='snow'||w.kind==='mud'),air=w.contact&&w.kind==='snow'?0:AMBIENT
   this.heat[i]=clamp(this.heat[i]+dt*(bend+.5*Math.min(30000,w.slipW)+hit-(6+1.8*v)*(wet?3:1)*(this.heat[i]-air))/HEAT,-10,130)
   // Softer air spreads the load over more tread and grips better; so does warm rubber, until it is too hot.
   const base=(PSI*5.8605+21)/(psi*5.8605+21),h=this.heat[i]
   this.grip[i]=clamp(Math.pow(base,.12),.86,1.08)*(.5+.5*smooth(psi/6))*(1+.05*smooth((h-20)/40)-.14*smooth((h-85)/40))
   this.roll[i]=Math.sqrt(PSI/Math.max(1,psi))
   const s=strength[w.kind]
   if(!N||!s){this.sink[i]*=.8;this.press[i]=N/N0;this.plough[i]=1;continue}
   // The depth where the patches together carry the load, one Newton step a tick.
   const flat=flatOf(N,psi),[f,k]=bearing(this.sink[i],flat)
   const z=this.sink[i]=clamp(this.sink[i]+(N-f*s)/(k*s),0,.26),b=bearing(z,flat)
   this.press[i]=(z/REST[w.kind])**2
   this.plough[i]=b[0]>0?clamp(b[2]/b[0]/plough[w.kind],.4,2.2):1
  }
  // Diagonal loads twist the ladder frame: 2.6 kN·m a degree.
  const n=(i:number)=>wheels[i].contact?wheels[i].load:0,torque=.405*(n(1)-n(0)-n(3)+n(2))
  this.twist+=(clamp(torque/149000,-.05,.05)-this.twist)*(1-Math.exp(-dt/.06))
 }
 /** How far the frame lets a corner rise, metres. */
 flex(i:number){return (i%2?1:-1)*(i<2?1:-1)*this.twist*.405}
}
