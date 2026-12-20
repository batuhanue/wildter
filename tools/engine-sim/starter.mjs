// Cranking for the Engine Simulator bank, made from the engine's own sound.
// Engine Simulator's starter phase is a flat 200 rpm with broadband hiss.
// Synthetic gear whine sounds artificial next to the simulated engine, so
// cranking is built from the simulator's own idle recording instead: the
// recording is played back at crank speed (an idle firing pulse becomes a
// compression stroke), with the crank slowing at every compression and
// speeding up after it. The timbre stays the engine's, and the rhythm is
// that of a starter turning it over. Only a low motor growl and the
// solenoid clunks are added.
export const SR=44100
const TAU=Math.PI*2

function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296)*2-1)}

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

// Compression load over one cylinder interval φ∈[0,1): builds toward TDC,
// then the trapped charge pushes back and the crank recovers.
const load=p=>p<.78?(p/.78)**2.4:Math.max(0,1-(p-.78)/.16)**1.6

/**
 * Render cranking from an idle recording of the same engine.
 * @param {object} o
 * @param {Float32Array} o.source idle recording (mono, SR)
 * @param {number} o.sourceRpm mean rpm of that recording
 * @param {number} o.seconds total length
 * @param {number} o.engage time the solenoid drops out
 * @param {number} [o.handoff] time the running engine takes over; the cranked sound fades out after it
 * @param {number} [o.crank] cranking speed in rpm
 * @param {number} [o.battery] 1 = healthy; lower cranks slower and weaker
 * @param {number} [o.cylinders] compressions per 720°
 * @param {number} [o.seed]
 */
export function crank({source,sourceRpm,seconds,engage,handoff=engage,crank=185,battery=1,cylinders=8,seed=454}){
 const n=Math.round(seconds*SR),out=new Float32Array(n),r=rng(seed)
 const pulses=cylinders/2
 const norm=.25/rms(source)
 const cyl=Array.from({length:cylinders},()=>.8+.4*Math.abs(r())) // per-cylinder compression spread
 let theta=0,omega=0,armPhase=0,prevPhi=0,next=0,pos=SR*.05
 // firing pulses in the recording: peaks of a 4 ms envelope, one per firing interval
 const interval=SR*120/sourceRpm/cylinders,span=interval*1.6,peaks=[]
 {let e=0,best=-1,bestV=0,from=0;const env=new Float32Array(source.length)
  for(let i=0;i<source.length;i++){e+=(Math.abs(source[i])-e)*(1/(SR*.004));env[i]=e}
  for(let i=Math.round(interval);i<source.length-span-1;i++){
   if(env[i]>bestV){bestV=env[i];best=i}
   if(i-from>=interval*.999){if(best>0)peaks.push(Math.max(0,best-Math.round(SR*.004)));from=i;bestV=0;best=-1}
  }}
 const grains=[]
 const engineEq=[new Biquad().set('hp',32,.7),new Biquad().set('pk',140,1,2),new Biquad().set('lp',2600,.6)]
 const growl=new Biquad().set('lp',220,.7),growl2=new Biquad().set('bp',90,1.5)
 const clicks=[{t:0,f:1400,a:.5,d:.005,low:130},{t:.035,f:700,a:.7,d:.016,low:80},{t:engage,f:1100,a:.3,d:.008,low:110}]
 const cf=clicks.map(c=>[new Biquad().set('bp',c.f,2.5),new Biquad().set('lp',1800,.7)])
 for(let i=0;i<n;i++){
  const t=i/SR,on=t<engage
  const phi=(theta*pulses/TAU)%1,k=Math.floor(theta*pulses/TAU)%cylinders,L=load(phi)*cyl[k]
  const spin=t<.04?0:1-Math.exp(-(t-.04)/.1)
  const target=on?crank*battery*spin*(1-.24*L)*(1-.03*t):0
  omega+=(target/60*TAU-omega)*Math.min(1,(on?50:8)*60/SR)
  theta+=omega/SR
  const rpm=omega*60/TAU
  // a compression stroke: start the next firing pulse of the recording,
  // played slowed to crank speed so its rhythm and timbre stay the engine's
  if(phi>=.7&&prevPhi<.7&&rpm>20){
   grains.push({at:peaks[next%peaks.length],pos:0,amp:cyl[k]})
   next++
  }
  prevPhi=phi
  const rate=rpm/sourceRpm
  let x=0
  for(let g=grains.length-1;g>=0;g--){
   const gr=grains[g],p=gr.at+gr.pos,j=Math.floor(p),f=p-j
   if(gr.pos>span||j+1>=source.length){grains.splice(g,1);continue}
   const w=gr.pos<span*.06?gr.pos/(span*.06):Math.cos((gr.pos-span*.06)/(span*.94)*Math.PI/2)**1.5
   x+=(source[j]*(1-f)+source[j+1]*f)*norm*w*gr.amp
   gr.pos+=rate
  }
  // underneath, the recording itself turning over slowly keeps the sound continuous
  pos+=rate
  {const j=Math.floor(pos)%(source.length-1),f=pos-Math.floor(pos);x+=(source[j]*(1-f)+source[j+1]*f)*norm*(.3+.45*L)}
  for(const b of engineEq)x=b.run(x)
  const fade=t<handoff?1:Math.max(0,1-(t-handoff)/.12)
  let y=x*fade*Math.min(1,rpm/60)
  // starter motor: a low growl that strains on every compression, no whine
  const drive=on?Math.min(1,t/.05):Math.max(0,1-(t-engage)/.08)
  if(drive>0){
   armPhase+=TAU*(rpm/60)*17/SR
   const g=growl.run(r())*1.4+growl2.run(r())*.8+Math.sin(armPhase)*.05
   y+=g*drive*(.25+.5*L)*.35
  }
  for(let c=0;c<clicks.length;c++){
   const e=t-clicks[c].t;if(e<0||e>.1)continue
   const env=Math.exp(-e/clicks[c].d)
   y+=cf[c][1].run(cf[c][0].run(r()*env))*clicks[c].a*.6+Math.sin(TAU*clicks[c].low*e)*env*clicks[c].a*.35
  }
  out[i]=y
 }
 return out
}

export const rms=(a,s=0,e=a.length)=>{let q=0;for(let i=s;i<e;i++)q+=a[i]*a[i];return Math.sqrt(q/Math.max(1,e-s))}
