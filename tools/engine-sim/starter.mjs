// Cranking synthesiser for the Engine Simulator bank.
// Engine Simulator models combustion well but its starter phase is a flat
// 200 rpm with broadband hiss. A real cranking sound comes from parts the
// simulator does not model: the solenoid, the pinion meshing a ring gear,
// the armature and brushes, and the crank slowing at every compression.
// This builds those from a crank-angle model so pitch and loudness follow
// the compression rhythm, then hands over to the simulator at first firing.
export const SR=44100
const TAU=Math.PI*2

function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296)*2-1)}

// RBJ biquad with coefficients that can change while running.
class Biquad{
 constructor(){this.b0=1;this.b1=this.b2=this.a1=this.a2=0;this.x1=this.x2=this.y1=this.y2=0}
 set(type,f,q,gainDb=0){
  const w=TAU*Math.min(f,SR*.45)/SR,c=Math.cos(w),a=Math.sin(w)/(2*q),A=10**(gainDb/40)
  let b0,b1,b2,a0,a1,a2
  if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=b0;a0=1+a;a1=-2*c;a2=1-a}
  else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=b0;a0=1+a;a1=-2*c;a2=1-a}
  else if(type==='bp'){b0=a;b1=0;b2=-a;a0=1+a;a1=-2*c;a2=1-a}
  else{b0=1+a*A;b1=-2*c;b2=1-a*A;a0=1+a/A;a1=-2*c;a2=1-a/A}
  this.b0=b0/a0;this.b1=b1/a0;this.b2=b2/a0;this.a1=a1/a0;this.a2=a2/a0;return this
 }
 run(x){const y=this.b0*x+this.b1*this.x1+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y}
}

// Compression load over one cylinder interval φ∈[0,1): builds slowly toward
// TDC, then the trapped charge pushes back and the crank recovers.
const load=p=>p<.78?(p/.78)**2.4:Math.max(0,1-(p-.78)/.16)**1.6

/**
 * Render cranking.
 * @param {object} o
 * @param {number} o.seconds total length
 * @param {number} o.engage starter release time (solenoid drops out)
 * @param {(t:number)=>number|null} [o.rpm] optional crank speed override (e.g. the simulator's trace once it fires)
 * @param {number} [o.cylinders] compressions per 720°
 * @param {number} [o.crank] cranking speed in rpm
 * @param {number} [o.battery] 1 = healthy; lower cranks slower and weaker
 * @param {number} [o.seed]
 */
export function crank({seconds,engage,rpm=null,cylinders=8,crank=175,battery=1,seed=454}){
 const n=Math.round(seconds*SR),out=new Float32Array(n),r=rng(seed)
 const ring=153,pinion=9,armTeeth=ring/pinion,segments=27
 const pulses=cylinders/2 // compressions per crank revolution
 const cyl=Array.from({length:cylinders},()=>.82+.36*Math.abs(r())) // leak-down spread, fixed per cylinder
 let theta=0,omega=0,armPhase=0,meshPhase=0,commPhase=0,lastTooth=0
 const comm=new Biquad(),brush=new Biquad(),gear=new Biquad(),metal=[[1450,9,.5],[2650,11,.35],[4300,12,.18]].map(([f,q,a])=>({b:new Biquad().set('bp',f,q),a})),chuffLp=new Biquad().set('lp',260,.8),intake=new Biquad()
 const body=[new Biquad().set('pk',95,1.1,5),new Biquad().set('pk',310,1.4,3),new Biquad().set('pk',1800,2,-3),new Biquad().set('lp',7000,.7)]
 const thump={a:0,f:70,ph:0},chuff={a:0},clicks=[]
 // solenoid pull-in, pinion clunk into the ring gear, and the drop-out click
 clicks.push({t:0,f:2600,q:4,a:.55,d:.006},{t:.004,f:700,q:2,a:.6,d:.018,low:120},{t:.045,f:1250,q:3,a:.5,d:.02,low:75})
 clicks.push({t:engage,f:2200,q:4,a:.35,d:.008},{t:engage+.012,f:900,q:2,a:.3,d:.015,low:95})
 const cf=clicks.map(()=>new Biquad())
 clicks.forEach((c,i)=>cf[i].set('bp',c.f,c.q))
 let lastSeg=-1
 for(let i=0;i<n;i++){
  const t=i/SR
  const on=t<engage
  // crank speed: spin-up, then compression dips around a battery-limited mean
  const phi=(theta*pulses/TAU)%1,k=Math.floor(theta*pulses/TAU)%cylinders,L=load(phi)*cyl[k]
  const forced=rpm?.(t)
  let target
  if(forced!=null)target=forced
  else if(on){const spin=1-Math.exp(-(t-.05)/.09);target=t<.05?0:crank*battery*spin*(1-.2*L)*(1-.025*t)}
  else target=0
  omega+=(target/60*TAU-omega)*Math.min(1,(on||forced!=null?55:9)/SR*60)
  theta+=omega/SR
  const rev=omega/TAU // crank rev/s
  // starter motor works only while engaged; its current rises with load
  const drive=on?Math.min(1,(t-.04)/.03):Math.max(0,1-(t-engage)/.09)
  if(drive>0){
   const current=.45+.85*L*(forced!=null?.2:1)
   const fMesh=rev*ring,fArm=rev*armTeeth
   // each pinion tooth striking the ring gear is an impulse that rings the
   // housing: a gritty comb, not a clean sine
   meshPhase+=fMesh/SR
   const tooth=Math.floor(meshPhase)
   let hit=0;if(tooth!==lastTooth){hit=.7+.3*r();lastTooth=tooth}
   let rung=0;for(const m of metal)rung+=m.b.run(hit)*m.a*8
   armPhase+=TAU*fArm/SR
   const hum=Math.sin(armPhase)*.7+Math.sin(armPhase*2)*.35
   // commutator: one tick per segment, rung through a resonance
   commPhase+=fArm*segments/SR
   const seg=Math.floor(commPhase)
   let tick=0;if(seg!==lastSeg){tick=.6+.4*r();lastSeg=seg}
   if((i&31)===0){comm.set('bp',Math.max(300,fArm*segments),6);gear.set('bp',Math.max(150,fMesh),3);brush.set('bp',3800,1.2)}
   const g=gear.run(hit*3+r()*.15)
   out[i]+=drive*current*(g*.9+rung*.9+hum*.06+comm.run(tick)*1.1+brush.run(r())*.05)
  }
  // compression release: the charge pushes the piston back down — a dull "chuff"
  if(phi>.78&&phi-(omega*pulses/TAU)/SR<=.78&&omega>.5){thump.a=.36*cyl[k];thump.f=60+12*r();thump.ph=0;chuff.a=.55*cyl[k]}
  thump.ph+=TAU*thump.f/SR;thump.a*=.9988
  chuff.a*=.9965
  // intake and valve breathing, swelling with each compression
  if((i&63)===0)intake.set('bp',420+600*rev/3,1.3)
  const breath=intake.run(r())*(.04+.08*L)*Math.min(1,rev/2)
  out[i]+=thump.a*Math.sin(thump.ph)+chuffLp.run(r())*chuff.a*1.6+breath
  for(let c=0;c<clicks.length;c++){
   const e=t-clicks[c].t;if(e<0||e>.12)continue
   const env=Math.exp(-e/clicks[c].d)
   out[i]+=cf[c].run(r()*env*clicks[c].a*2)+(clicks[c].low?Math.sin(TAU*clicks[c].low*e)*env*clicks[c].a*.8:0)
  }
 }
 for(let i=0;i<n;i++){let x=out[i];for(const b of body)x=b.run(x);out[i]=x}
 return out
}

export const rms=(a,s=0,e=a.length)=>{let q=0;for(let i=s;i<e;i++)q+=a[i]*a[i];return Math.sqrt(q/Math.max(1,e-s))}
