import {windAt} from './air.ts'
import type {AudioBus} from './audioBus.ts'
import type {Sound} from './audioBus.ts'
import type {Game} from '../simulation/game.ts'
import type {Party} from './herdView.ts'
import {surfaceAt} from '../world.ts'

// Voices of the valley, made here: cattle, sheep, a cow bell, crows, the church clock, someone at work
// behind a workshop door, running water. tools/godot/life.mjs writes out the same ones for the Android game.
const TAU=Math.PI*2
function noise(seed:number){let s=seed*7919+17;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2147483648-1}}
/** Two resonances a time over a buzzing source: enough for a throat. */
function throat(rate:number,long:number,pitch:(t:number)=>number,env:(t:number)=>number,form:(t:number)=>[number,number][],breath:number,seed:number){
 const n=Math.round(rate*long),x=new Float32Array(n),w=noise(seed);let ph=0;const z=[[0,0],[0,0],[0,0]]
 for(let i=0;i<n;i++){
  const t=i/rate;ph+=pitch(t)/rate
  const f=ph%1,src=(f<.6?Math.sin(f/.6*Math.PI)**2:-.35*Math.sin((f-.6)/.4*Math.PI))+w()*breath;let y=0
  form(t).forEach(([hz,gain],k)=>{const r=Math.exp(-Math.PI*hz*.16/rate),a=2*r*Math.cos(TAU*hz/rate),v=src*(1-r)+a*z[k][0]-r*r*z[k][1];z[k][1]=z[k][0];z[k][0]=v;y+=v*gain})
  x[i]=y*env(t)
 }
 let top=0;for(const v of x)top=Math.max(top,Math.abs(v));for(let i=0;i<n;i++)x[i]*=.85/top
 return x
}
const hump=(t:number,a:number,b:number,long:number)=>Math.min(1,t/a)*Math.min(1,Math.max(0,(long-t)/b))
function ring(rate:number,long:number,parts:[number,number,number][],hit=.2,seed=3){
 const x=new Float32Array(Math.round(rate*long)),w=noise(seed)
 for(let i=0;i<x.length;i++){const t=i/rate;let v=w()*Math.exp(-t/.004)*hit;for(const [hz,g,d] of parts)v+=Math.sin(TAU*hz*t)*g*Math.exp(-t/d);x[i]=v*Math.min(1,(long-t)*20)}
 return x
}
export const LIFE:Record<string,(rate:number)=>Float32Array>={}
for(let q=0;q<3;q++){
 const L=[1.7,1.25,2.1][q],base=[96,112,88][q]
 LIFE['moo'+q]=r=>throat(r,L,t=>base*(1+.34*Math.sin(Math.min(1,t/L*1.15)*Math.PI)**1.4)*(1+.012*Math.sin(t*34)),t=>hump(t,.16,.35,L),t=>{const o=Math.min(1,t/.35);return [[270+260*o,1],[720+330*o,.5*o+.1],[2300,.05]]},.07,q+2)
 const M=[.75,.55,.95][q],high=[310,360,270][q]
 LIFE['baa'+q]=r=>throat(r,M,t=>high*(1+.06*Math.sin(t*TAU*8.5))*(1-.12*t/M),t=>hump(t,.04,.18,M)*(.55+.45*Math.sin(t*TAU*8.5)),()=>[[640,1],[1450,.7],[2700,.22]],.22,q+9)
 LIFE['caw'+q]=r=>{const c=.27+q*.03,gap=c+.13,l=gap*2+c,p=(t:number)=>t%gap;return throat(r,l,t=>(520+q*45)*(1+.18*Math.sin(Math.min(1,p(t)/c)*Math.PI)),t=>p(t)<c?hump(p(t),.02,.08,c):0,()=>[[1150,1],[1750,.8],[3100,.3]],.75,q+15)}
 LIFE['work'+q]=r=>ring(r,.9,[[620+q*90,.4,.12],[1710+q*160,.28,.2],[2930+q*210,.2,.16],[4350+q*90,.1,.09],[140,.3,.04]],.5,q+21)
 LIFE['cowbell'+q]=r=>ring(r,.7,[[540+q*46,.42,.16],[815+q*61,.36,.13],[1390+q*70,.16,.07],[2210,.08,.04]],.12,q+27)
}
// Hum, prime, minor third, fifth, nominal: what makes a cast bell sound like one.
LIFE.bell=r=>ring(r,4.5,[[147,.2,3],[294,.34,1.9],[350,.24,1.4],[441,.14,1],[588,.3,.9],[882,.12,.5],[1180,.07,.35]],.12,5)
LIFE.flap=r=>{const x=new Float32Array(Math.round(r*1.3)),w=noise(8);let a=0;for(let i=0;i<x.length;i++){const t=i/r;a+=(w()-a)*.22;x[i]=a*Math.max(0,Math.sin(t*TAU*(9-t*2)))**3*Math.exp(-t/.55)*1.6}return x}
/** Wind in grass and needles: soft noise, breathing a little. Loops; how loud follows the gust that bends the grass. */
LIFE.breeze=r=>{
 const n=Math.round(r*6),x=new Float32Array(n),w=noise(31);let a=0,b=0,c=0
 for(let i=0;i<n;i++){const t=i/n*TAU;a+=(w()-a)*(.16+.07*Math.sin(t*2)+.05*Math.sin(t*5+1));b+=(a-b)*.03;c+=(a-b-c)*.5;x[i]=c*(.75+.18*Math.sin(t*3)+.12*Math.sin(t*7+2))}
 const over=Math.round(r*.25);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x
}
/** Water over stones: a hiss under many small falling bubbles. Loops. */
LIFE.brook=r=>{
 const n=Math.round(r*5),x=new Float32Array(n),w=noise(12);let a=0,b=0
 for(let i=0;i<n;i++){a+=(w()-a)*.3;b+=(a-b)*.04;x[i]=(a-b)*.16}
 for(let k=0;k<420;k++){const at=Math.floor((w()*.5+.5)*n),hz=380+(w()*.5+.5)**2*1500,d=.012+(w()*.5+.5)*.03,g=.05+.12*(w()*.5+.5)**2,m=Math.round(r*d*5);for(let j=0;j<m;j++){const t=j/r;x[(at+j)%n]+=Math.sin(TAU*hz*t*(1+t*9))*Math.exp(-t/d)*g*Math.min(1,t*900)}}
 const over=Math.round(r*.05);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x
}

/** A 12 volt twin compressor: two pistons knocking against the air, the motor singing above them. Loops. */
LIFE.pump=r=>{
 const n=Math.round(r*2),x=new Float32Array(n),w=noise(41);let a=0
 for(let i=0;i<n;i++){const t=i/r,b=(t*31)%1;a+=(w()-a)*.35;x[i]=Math.exp(-b*7)*Math.sin(b*9)*.42+Math.sin(TAU*31*t)*.16+Math.sin(TAU*186*t+Math.sin(TAU*31*t)*.8)*.12+Math.sin(TAU*372*t)*.05+a*(.1+.16*Math.exp(-b*5))}
 return x
}
/** Air let out through a valve. Loops. */
LIFE.hiss=r=>{
 const n=Math.round(r*2),x=new Float32Array(n),w=noise(43);let a=0,b=0
 for(let i=0;i<n;i++){const t=i/n*TAU,v=w();a+=(v-a)*.55;b+=(a-b)*.22;x[i]=(a-b)*(.5+.05*Math.sin(t*9)+.04*Math.sin(t*23))}
 const over=Math.round(r*.05);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x
}
/** Diesel through a nozzle: the station's motor humming in the cabinet, the stream hissing in the neck. Loops. */
LIFE.flow=r=>{
 const n=Math.round(r*2),x=new Float32Array(n),w=noise(53);let a=0,b=0
 for(let i=0;i<n;i++){const t=i/r,v=w();a+=(v-a)*.3;b+=(a-b)*.05;x[i]=Math.sin(TAU*49*t)*.12+Math.sin(TAU*98*t+.6)*.1+Math.sin(TAU*147*t)*.035+(a-b)*(.3+.05*Math.sin(TAU*3*t))}
 const over=Math.round(r*.05);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x
}
/** A can emptying: it swallows air between the gulps. Loops. */
LIFE.glug=r=>{
 const n=Math.round(r*2.4),x=new Float32Array(n),w=noise(59);let a=0,b=0
 for(let i=0;i<n;i++){a+=(w()-a)*.24;b+=(a-b)*.05;x[i]=(a-b)*.14}
 for(let k=0;k<8;k++){
  const at=Math.floor((k+.18*w())*.3*r),hz=118+w()*22
  for(let j=0;j<r*.26;j++){const t=j/r;x[(at+j+n)%n]+=Math.sin(TAU*hz*t*(1+t*2.6))*Math.exp(-t/.07)*Math.min(1,t*90)*.55}
  for(let q=0;q<3;q++){const o=at+Math.floor((.05+q*.045)*r),f=420+190*(w()+1);for(let j=0;j<r*.05;j++){const t=j/r;x[(o+j+n)%n]+=Math.sin(TAU*f*t*(1+t*7))*Math.exp(-t/.012)*.16}}
 }
 return x
}
/** The nozzle's valve snapping shut. */
LIFE.click=r=>{
 const x=new Float32Array(Math.round(r*.16)),w=noise(61)
 for(let i=0;i<x.length;i++){const t=i/r;x[i]=(w()*Math.exp(-t/.0025)*.7+Math.sin(TAU*1850*t)*Math.exp(-t/.012)*.35+Math.sin(TAU*640*t)*Math.exp(-t/.03)*.3)*Math.min(1,(.16-t)*60)}
 return x
}
/** A tyre letting go. */
LIFE.burst=r=>{
 const x=new Float32Array(Math.round(r*1.1)),w=noise(47);let a=0,b=0
 for(let i=0;i<x.length;i++){const t=i/r,v=w();a+=(v-a)*.5;b+=(v-b)*.06;x[i]=(a*Math.exp(-t/.018)*1.1+b*Math.exp(-t/.07)*2.4+(a-b)*.32*Math.exp(-t/.35)+Math.sin(TAU*62*t)*Math.exp(-t/.06)*.5)*Math.min(1,(1.1-t)*12)}
 return x
}

type Place={x:number,y:number,z:number}
const dist=(a:Place,b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export class LifeSound{
 private made=new Map<string,AudioBuffer>()
 private breeze?:Sound
 private brook?:{sound:Sound,pan:PannerNode};private look=0;private near:[Place,number]|null=null
 private air?:{id:string,sound:Sound,pan:PannerNode}
 private hour=-1;private strikes=0;private next=0;private wait=4;private call=6;private clock=0
 private church:Place[];private shops:Place[]
 private bus:AudioBus
 constructor(bus:AudioBus,game:Game){
  this.bus=bus
  this.church=game.terrain.sites.filter(s=>s.id==='church').map(s=>({x:s.x,y:s.y+8,z:s.z}))
  this.shops=game.terrain.sites.filter(s=>/workshop|repair_shop|lumber_mill/.test(s.id)).map(s=>({x:s.x,y:s.y+1.5,z:s.z}))
 }
 private buffer(id:string){
  let b=this.made.get(id);if(!b){const c=this.bus.ctx,x=LIFE[id](22050);b=c.createBuffer(1,x.length,22050);b.getChannelData(0).set(x);this.made.set(id,b)}
  return b
 }
 private pan(p:Place,ref:number){const n=this.bus.ctx.createPanner();n.distanceModel='inverse';n.refDistance=ref;n.panningModel='equalpower';n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z;n.connect(this.bus.master);return n}
 private at(id:string,p:Place,gain:number,rate=1,ref=6){const n=this.pan(p,ref);this.bus.play(this.buffer(id),false,n,()=>n.disconnect()).set(gain,rate,.002)}
 update(game:Game,eye:Place,cabin:boolean,flown:Party|null,dt:number){
  const k=cabin?.45:1,q=Math.floor(Math.random()*3),day=game.time.state()
  this.clock+=dt
  if(flown){this.at('flap',flown,.7*k,1,8);this.at('caw'+q,flown,.4*k,.95+Math.random()*.1,9)}
  // Cattle now and then, a bell as one walks; hurried animals complain.
  if((this.call-=dt)<=0){
   const l=game.herds.beasts.filter(b=>b.near&&Math.hypot(b.x-eye.x,b.z-eye.z)<75),b=l[Math.floor(Math.random()*l.length)]
   this.call=b?1.2+Math.random()*3:3
   if(b){const p={x:b.x,y:eye.y,z:b.z},kind=b.home.kind
    if(kind==='cow'&&(b.speed>.2||Math.random()<.35))this.at('cowbell'+Math.floor(b.home.seed*3),p,.3*k,1,4)
    if(kind!=='reindeer'&&(b.fear>0||day.daylight>.3&&Math.random()<.22))this.at((kind==='cow'?'moo':'baa')+q,p,.42*k,(b.home.size<.8?1.35:1)*(.94+Math.random()*.1),6)}
  }
  // The church clock: one stroke for each hour, by day.
  const hour=Math.floor(day.hours)
  if(this.hour>=0&&hour!==this.hour&&hour>=7&&hour<=21){this.strikes=(hour+11)%12+1;this.next=0}
  this.hour=hour
  if(this.strikes>0&&(this.next-=dt)<=0){this.strikes--;this.next=1.9;for(const c of this.church)if(dist(c,eye)<420)this.at('bell',c,.8*k,1,30)}
  // Hammering in the workshops during working hours.
  if((this.wait-=dt)<=0){
   const s=day.hours>8&&day.hours<17.5&&!(day.hours>12&&day.hours<13)?this.shops.find(s=>dist(s,eye)<70):undefined
   this.wait=s?(Math.random()<.7?.42+Math.random()*.1:3+Math.random()*6):4
   if(s)this.at('work'+q,s,.24*k,1,6)
  }
  // The compressor, a valve let open, a tyre that has just been cut; diesel from the pump or out of the can.
  const kit=game.drive.kit,fuel=game.fuel,b=game.chassis.translation(),id=fuel.pouring?'glug':fuel.nozzle?.flow?'flow':kit.blowing>0?'pump':kit.blowing<0||kit.hole.some((h,i)=>h&&kit.cold[i]>.5)?'hiss':''
  for(const i of kit.pops.splice(0))this.at('burst',{x:b.x,y:b.y,z:b.z},.9,.95+i*.03,8)
  if(fuel.clicks){fuel.clicks=0;this.at('click',b,.5*k,1,4)}
  if(this.air&&this.air.id!==id){this.air.sound.stop(.12);this.air=undefined}
  if(id&&!this.air){const pan=this.pan(b,2.5);this.air={id,pan,sound:this.bus.play(this.buffer(id),true,pan,()=>pan.disconnect())}}
  if(this.air){this.air.pan.positionX.value=b.x;this.air.pan.positionY.value=b.y;this.air.pan.positionZ.value=b.z;this.air.sound.set((id==='pump'?.5:id==='glug'?.55:.34)*k,id==='pump'?1.04-.1*Math.min(1,kit.cold[kit.pump!.wheel]/28):1,.08)}
  // The gust you hear is the one that runs through the grass around you.
  if(!this.breeze)this.breeze=this.bus.play(this.buffer('breeze'),true,this.bus.master,()=>{})
  const g=windAt(eye.x,eye.z,performance.now()/1000%3600);this.breeze.set((.1+.75*g)*k*k,.82+.3*g,.3)
  // Running water where a stream or the river is close.
  if((this.look-=dt)<=0){
   this.look=.8;this.near=null
   for(const r of [3,7,12,18,26]){for(let i=0;i<12;i++){const a=i*TAU/12,x=eye.x+Math.cos(a)*r,z=eye.z+Math.sin(a)*r;if(surfaceAt(x,z)==='water'){this.near=[{x,y:eye.y-1.5,z},r];break}}if(this.near)break}
  }
  if(this.near){
   if(!this.brook){const pan=this.pan(this.near[0],5);this.brook={pan,sound:this.bus.play(this.buffer('brook'),true,pan,()=>pan.disconnect())}}
   const t=this.bus.ctx.currentTime,p=this.near[0];this.brook.pan.positionX.setTargetAtTime(p.x,t,.6);this.brook.pan.positionY.setTargetAtTime(p.y,t,.6);this.brook.pan.positionZ.setTargetAtTime(p.z,t,.6)
   this.brook.sound.set(.34*k,1,.6)
  }else if(this.brook){this.brook.sound.stop(1);this.brook=undefined}
 }
 dispose(){this.breeze?.stop(.05);this.brook?.sound.stop(.05);this.air?.sound.stop(.05)}
}
