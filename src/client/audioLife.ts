import {WIND_TURN,windAt} from './air.ts'
import type {AudioBus} from './audioBus.ts'
import type {Sound} from './audioBus.ts'
import type {Game} from '../simulation/game.ts'
import type {Party} from './herdView.ts'
import {surfaceAt} from '../world.ts'
import {Saw} from '../simulation/saw.ts'
import {shoreOf} from '../simulation/guide.ts'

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
/** Small waves running up a shore: soft noise that swells and falls back. Loops; heard only near a lake. */
LIFE.shore=r=>{
 const n=Math.round(r*6),x=new Float32Array(n),w=noise(31);let a=0,b=0,c=0
 for(let i=0;i<n;i++){const t=i/n*TAU;a+=(w()-a)*(.16+.07*Math.sin(t*2)+.05*Math.sin(t*5+1));b+=(a-b)*.03;c+=(a-b-c)*.5;x[i]=c*(.75+.18*Math.sin(t*3)+.12*Math.sin(t*7+2))}
 const over=Math.round(r*.25);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x
}
/** Wind in grass and needles: a thin, dark hush that never swells like surf. Loops. */
LIFE.breeze=r=>{
 const n=Math.round(r*9),x=new Float32Array(n),w=noise(67);let a=0,b=0,c=0,d=0,q=.5,to=.5
 for(let i=0;i<n;i++){
  if(i%Math.round(r*.35)===0)to=.5+w()*.5
  q+=(to-q)*4/r;const v=w();a+=(v-a)*(.055+.03*q);b+=(a-b)*.012;c+=(v-c)*.6;d+=(c-d)*.3
  x[i]=(a-b)*(.5+.12*q)+(c-d)*.018*q
 }
 const over=Math.round(r*.5);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*Math.sqrt(k)+x[n-over+i]*Math.sqrt(1-k)}
 return x.subarray(0,n-over)
}
/** An insect going past the ear: wings beating against the air, higher coming than going. */
const buzz=(hz:number,long:number,soft:number,seed:number)=>(r:number)=>{
 const n=Math.round(r*long),x=new Float32Array(n),w=noise(seed);let ph=0,a=0,y=0
 for(let i=0;i<n;i++){
  const t=i/n*2-1,near=1/(1+t*t*14),way=1-.055*t/Math.sqrt(.03+t*t);a+=(w()-a)*.002
  ph+=hz*way*(1+a*1.6+.012*Math.sin(i/r*TAU*(5+seed%3)))/r
  const f=ph%1,v=Math.sin(TAU*f)+.55*Math.sin(TAU*2*f+.7)+.32*Math.sin(TAU*3*f+1.9)+.16*Math.sin(TAU*5*f);y+=(v-y)*soft
  x[i]=y*.42*near*Math.min(1,(1-Math.abs(t))*6)*(.86+.14*Math.sin(i/r*TAU*23))
 }
 return x
}
LIFE.fly0=buzz(196,2.3,.5,71);LIFE.fly1=buzz(174,3.1,.45,73);LIFE.bee=buzz(232,3.6,.22,79)
export {shoreOf}
/** Waves grow louder all the way from 110 m to the edge. */
export const surf=(d:number)=>{const k=Math.max(0,Math.min(1,1-(d-3)/107));return k*k*(.6+.4*k)}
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
/** A two-stroke at 110 bangs a second: each bang its own strength, a tin muffler ringing, the chain over it. Loops. */
LIFE.saw=r=>{
 const beats=165,n=Math.round(r*beats/110),x=new Float32Array(n),w=noise(61),loud=Array.from({length:beats},()=>.72+.28*w());let a=0,b=0,y1=0,y2=0,z1=0,z2=0
 const q=.985,c=2*q*Math.cos(TAU*395/r),d=.96,e=2*d*Math.cos(TAU*1180/r)
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){ // twice round, so the end runs into the beginning
  const u=i/n*beats,p=u%1,g=loud[Math.floor(u)%beats],v=w();a+=(v-a)*.5;b+=(v-b)*.08
  const s=g*(Math.exp(-p*9)*(1+.7*a)-.32*Math.exp(-(((p-.45)/.13)**2))),y=s*.06+c*y1-q*q*y2;y2=y1;y1=y;const z=(s+a*.3)*.05+e*z1-d*d*z2;z2=z1;z1=z
  x[i]=Math.tanh((s*.5+y*.9+z*.5+(a-b)*.16*(.6+.4*Math.sin(TAU*u*3)))*1.25)*.6
 }
 return x
}
/** The cord pulled twice, the engine only coughing; then it catches. */
LIFE.cord=r=>{
 const n=Math.round(r*.95),x=new Float32Array(n),w=noise(63);let a=0
 for(let i=0;i<n;i++){const t=i/r,v=w();a+=(v-a)*.45;let s=0;for(const [t0,l] of [[.02,.3],[.5,.34]]){const p=(t-t0)/l;if(p>0&&p<1){const f=t0>.3?34:26,b=((t-t0)*f*(1+p))%1;s+=(Math.exp(-b*11)*(.55*Math.sin(b*24)+a*.7)+a*.12)*Math.sin(Math.PI*p)**.5}}x[i]=Math.tanh(s*1.5)*.55*Math.min(1,(.95-t)*20)}
 return x
}
LIFE.catch=r=>{
 const n=Math.round(r*.7),x=new Float32Array(n),w=noise(65);let a=0,ph=0
 for(let i=0;i<n;i++){const t=i/r,f=40+110*Math.min(1,t/.28)-45*Math.max(0,(t-.35)/.35);ph+=f/r;const p=ph%1;a+=(w()-a)*.45;x[i]=Math.tanh(Math.exp(-p*8)*(1+a)*1.3+a*.2)*.55*Math.min(1,t*40)*Math.min(1,(.7-t)*5)}
 return x
}
/** Pressed too hard: the bangs come apart, the chain stops with a clack. */
LIFE.choke=r=>{
 const n=Math.round(r*.6),x=new Float32Array(n),w=noise(67);let a=0,ph=0
 for(let i=0;i<n;i++){const t=i/r,f=Math.max(14,62-150*t);ph+=f/r;const p=ph%1;a+=(w()-a)*.4;x[i]=Math.tanh(Math.exp(-p*6)*(1+.8*a)*1.2*Math.exp(-t*3)+a*Math.exp(-(((t-.33)/.012)**2))*1.6+Math.sin(TAU*1450*t)*Math.exp(-Math.max(0,t-.33)*45)*(t>.33?.35:0))*.6*Math.min(1,(.6-t)*12)}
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

/** The farm jack's pin dropping into the next hole. */
LIFE.clack=r=>{
 const x=new Float32Array(Math.round(r*.3)),w=noise(107);let a=0
 for(let i=0;i<x.length;i++){
  let s=0;for(const [at,g] of [[0,.45],[.055,1]]){const t=i/r-at;if(t<0)continue;a+=(w()-a)*.5;s+=g*(a*Math.exp(-t/.004)*1.1+Math.sin(TAU*1460*t)*Math.exp(-t/.018)*.3+Math.sin(TAU*2380*t)*Math.exp(-t/.011)*.2+Math.sin(TAU*310*t)*Math.exp(-t/.03)*.45)}
  x[i]=s*.8
 }
 return x
}
/** A wheel nut giving way: a dry creak and a tick. */
LIFE.nut=r=>{
 const x=new Float32Array(Math.round(r*.34)),w=noise(109);let a=0,b=0
 for(let i=0;i<x.length;i++){const t=i/r,v=w();a+=(v-a)*.6;b+=(a-b)*.15;const c=Math.exp(-(((t-.05)/.035)**2)),g=.35+.65*Math.max(0,Math.sin(TAU*(150-220*t)*t))**4;x[i]=(a-b)*c*g*1.3+Math.sin(TAU*(610+300*t)*t)*c*g*.22+(t>.13?(a*Math.exp(-(t-.13)/.004)+Math.sin(TAU*1900*(t-.13))*Math.exp(-(t-.13)/.012)*.3)*.6:0)}
 return x
}
/** An oar: the lock creaks, the blade goes in and the water swirls round it. */
LIFE.dip=r=>{
 const x=new Float32Array(Math.round(r*.95)),w=noise(127);let a=0,b=0,c=0
 for(let i=0;i<x.length;i++){
  const t=i/r,v=w();a+=(v-a)*.3;b+=(v-b)*.045;c+=(v-c)*.12
  const creak=Math.exp(-(((t-.07)/.05)**2))*Math.max(0,Math.sin(TAU*(88+60*t)*t))**6,inn=Math.exp(-(((t-.13)/.045)**2)),swirl=Math.exp(-(((t-.42)/.2)**2))*(.7+.3*Math.sin(TAU*(7+5*t)*t))
  x[i]=(Math.sin(TAU*430*t)*creak*.1+(c-b)*creak*.5+(a-b)*inn*.55+Math.sin(TAU*(190+260*t)*t)*inn*.1+(c-b)*swirl*.6)*Math.min(1,(.95-t)*9)
 }
 return x
}
/** The blade comes out and drips. */
LIFE.lift=r=>{
 const x=new Float32Array(Math.round(r*.8)),w=noise(131);let a=0,b=0
 for(let i=0;i<x.length;i++){
  const t=i/r,v=w();a+=(v-a)*.42;b+=(v-b)*.1;let s=(a-b)*Math.exp(-(((t-.05)/.04)**2))*.32
  for(let k=0;k<7;k++){const u=t-.12-k*.075-(k*k%5)*.013;if(u>0&&u<.05)s+=Math.sin(TAU*(1150+k*37%400+u*6500)*u)*Math.exp(-u/.009)*.11*(1-k*.1)}
  x[i]=s
 }
 return x
}
/** A wooden bottom over gravel. */
LIFE.scrape=r=>{
 const x=new Float32Array(Math.round(r*1.3)),w=noise(137);let a=0,b=0,g=0
 for(let i=0;i<x.length;i++){
  const t=i/r,v=w();a+=(v-a)*.22;b+=(v-b)*.03;if(v>.985)g=1;g*=.9965
  x[i]=((a-b)*(.35+.65*g)+b*1.5*(.5+.5*Math.sin(TAU*9*t)))*Math.sin(Math.PI*Math.min(1,t/1.3))**.6*.7
 }
 return x
}
/** The hull against a post, and a step onto its boards. */
LIFE.bump=r=>{
 const x=new Float32Array(Math.round(r*.5)),w=noise(139);let a=0
 for(let i=0;i<x.length;i++){const t=i/r;a+=(w()-a)*.2;x[i]=(Math.sin(TAU*118*t)*Math.exp(-t/.09)*.6+Math.sin(TAU*263*t)*Math.exp(-t/.05)*.3+a*Math.exp(-t/.012)*.9)*Math.min(1,(.5-t)*20)}
 return x
}
LIFE.board=r=>{
 const x=new Float32Array(Math.round(r*.9)),w=noise(149);let a=0
 for(let i=0;i<x.length;i++){let s=0;for(const [at,g] of [[0,.7],[.34,1]]){const t=i/r-at;if(t<0)continue;a+=(w()-a)*.16;s+=g*(Math.sin(TAU*96*t)*Math.exp(-t/.08)*.6+Math.sin(TAU*205*t)*Math.exp(-t/.045)*.25+a*Math.exp(-t/.02)*.5)}x[i]=s*Math.min(1,(.9-i/r)*12)}
 return x
}
/** A barn door on its rail: iron rollers over the joints of the rail, boards that rattle, a dry squeal at the start. */
LIFE.gate=r=>{
 const L=2.1,n=Math.round(r*L),x=new Float32Array(n),w=noise(151);let a=0,b=0,ph=0,sq=0
 for(let i=0;i<n;i++){
  const t=i/r,u=t/L,v=Math.sin(Math.PI*Math.min(1,u*1.02))**.7,k=w();a+=(k-a)*.09;b+=(k-b)*.4;ph+=(5+9*v)/r;const p=ph%1
  sq+=(430+90*Math.sin(t*5.3)+60*v)/r
  const roll=a*2.4*v+(Math.exp(-p*13)*(Math.sin(TAU*92*t)*.5+b*.5))*v*.55,squeal=(Math.sin(TAU*sq)+.45*Math.sin(TAU*sq*2.02)+.2*Math.sin(TAU*sq*3.05))*.13*Math.exp(-(((t-.32)/.2)**2))+(Math.sin(TAU*sq*1.31))*.05*Math.exp(-(((t-1.5)/.16)**2))
  x[i]=Math.tanh((roll+squeal)*1.1)*.7*Math.min(1,t*25)*Math.min(1,(L-t)*12)
 }
 return x
}
/** The leaves run against their stops. */
LIFE.gatestop=r=>{
 const x=new Float32Array(Math.round(r*.7)),w=noise(157);let a=0
 for(let i=0;i<x.length;i++){let s=0;for(const [at,g] of [[0,1],[.11,.45],[.2,.18]]){const t=i/r-at;if(t<0)continue;a+=(w()-a)*.14;s+=g*(Math.sin(TAU*(88-20*Math.min(.6,t))*t)*Math.exp(-t/.07)*.7+Math.sin(TAU*231*t)*Math.exp(-t/.04)*.25+Math.sin(TAU*640*t)*Math.exp(-t/.06)*.09+a*Math.exp(-t/.02)*.8)}x[i]=s*.75*Math.min(1,(.7-i/r)*12)}
 return x
}
/** A heavy wheel set down on the ground. */
LIFE.thud=r=>{
 const x=new Float32Array(Math.round(r*.6)),w=noise(113);let a=0
 for(let i=0;i<x.length;i++){let s=0;for(const [at,g] of [[0,1],[.17,.3]]){const t=i/r-at;if(t<0)continue;a+=(w()-a)*.1;s+=g*(Math.sin(TAU*(74-46*Math.min(.5,t))*t)*Math.exp(-t/.07)*.9+a*Math.exp(-t/.03)*2)}x[i]=s*.85}
 return x
}
/** The truck's radio: the squelch opens, a voice too far away to make out, the squelch closes. */
LIFE.radio=r=>{
 const long=2.3,x=new Float32Array(Math.round(r*long)),w=noise(127);let ph=0,a=0,b=0,y1=0,y2=0
 for(let i=0;i<x.length;i++){
  const t=i/r,v=w();a+=(v-a)*.6;b+=(v-b)*.12;const hiss=(a-b)*.16
  // Syllables of uneven length on a falling line, squeezed through a small speaker.
  const syl=Math.max(0,Math.sin(TAU*(3.9*t+.35*Math.sin(TAU*.8*t))))**.6*(t>.3&&t<1.98?1:0)*(Math.abs(t-1.16)<.09?0:1)
  ph+=(128-14*(t-.3)+16*Math.sin(TAU*1.7*t))/r;const f=ph%1,src=f<.5?1-4*f*(1-f):-.4+v*.25
  const hz=720+520*Math.sin(TAU*2.3*t+1),k=Math.exp(-Math.PI*170/r),q=2*k*Math.cos(TAU*hz/r)*y1-k*k*y2+src*(1-k);y2=y1;y1=q
  const click=Math.exp(-(((t-.05)/.006)**2))*.5-Math.exp(-(((t-2.12)/.01)**2))*.6
  x[i]=Math.tanh((q*syl*2.6+hiss*(t<2.12?1:.0)+click)*1.4)*.55*Math.min(1,t*60)*Math.min(1,(long-t)*20)
 }
 return x
}
/** A mallet on the head of a steel pipe: the blow in the ground, the pipe ringing over it. */
LIFE.peg=r=>{
 const x=new Float32Array(Math.round(r*.34)),w=noise(71);let a=0
 for(let i=0;i<x.length;i++){const t=i/r;a+=(w()-a)*.2;x[i]=(a*Math.exp(-t/.012)*1.6+Math.sin(TAU*(92-50*t)*t)*Math.exp(-t/.05)*.75+(Math.sin(TAU*1210*t)*.16+Math.sin(TAU*2790*t+.4)*.09)*Math.exp(-t/.06))*Math.min(1,(.34-t)*30)}
 return x
}
/** Cord drawn tight round a pole: two short creaks and the knot. */
LIFE.rope=r=>{
 const x=new Float32Array(Math.round(r*.62)),w=noise(73);let a=0,b=0
 for(let i=0;i<x.length;i++){
  const t=i/r,v=w();a+=(v-a)*.45;b+=(a-b)*.12
  const e=Math.exp(-(((t-.12)/.07)**2))+.8*Math.exp(-(((t-.32)/.06)**2)),grain=.4+.6*Math.max(0,Math.sin(TAU*(64+40*t)*t))**3
  x[i]=(a-b)*e*grain*.75+a*Math.exp(-(((t-.47)/.012)**2))*.8
 }
 return x
}
/** Heavy canvas shaken out. */
LIFE.canvas=r=>{
 const x=new Float32Array(Math.round(r*.8)),w=noise(79);let a=0,b=0
 for(let i=0;i<x.length;i++){const t=i/r,v=w();a+=(v-a)*.3;b+=(a-b)*.05;const e=Math.min(1,t*14)*Math.exp(-t/.2)*(.55+.45*Math.sin(TAU*(9-5*t)*t));x[i]=(a-b)*e*1.1+b*Math.exp(-t/.06)*1.4}
 return x
}
/** A mission done: one short, solid knock with a warm tone in it. */
LIFE.done=r=>{
 const x=new Float32Array(Math.round(r*.7)),w=noise(83);let a=0
 for(let i=0;i<x.length;i++){const t=i/r;a+=(w()-a)*.12;x[i]=(Math.sin(TAU*(74+60*Math.exp(-t/.02))*t)*Math.exp(-t/.1)*.8+a*Math.exp(-t/.01)*1.2+(Math.sin(TAU*294*t)*.2+Math.sin(TAU*441*t+.3)*.12)*Math.exp(-t/.17)*Math.min(1,t*160))*Math.min(1,(.7-t)*12)}
 return x
}

/** Rain on grass and leaves: countless soft drops, nearer ones told apart. Loops. */
LIFE.rain=r=>{
 const n=Math.round(r*6),x=new Float32Array(n),w=noise(89);let a=0,b=0,c=0
 for(let i=0;i<n;i++){const t=i/n*TAU,v=w();a+=(v-a)*.42;b+=(a-b)*.07;c+=(a-b-c)*.5;x[i]=c*(.34+.03*Math.sin(t*2)+.025*Math.sin(t*5+1))}
 for(let k=0;k<1500;k++){
  const at=Math.floor((w()*.5+.5)*n),near=(w()*.5+.5)**4,hz=900+(w()*.5+.5)*2600,m=Math.round(r*(.004+.012*near));let q=0
  for(let j=0;j<m*3;j++){const t=j/m;q+=(w()-q)*.5;x[(at+j)%n]+=(q*.5+Math.sin(TAU*hz*j/r)*.35)*Math.exp(-t*2.2)*(.03+.3*near)}
 }
 const over=Math.round(r*.2);for(let i=0;i<over;i++){const k=i/over;x[i]=x[i]*k+x[n-over+i]*(1-k)}
 return x.subarray(0,n-over)
}
/** The same rain on the steel over your head: dull taps, each on its own patch of the roof. Loops. */
LIFE.drum=r=>{
 const n=Math.round(r*5),x=new Float32Array(n),w=noise(97);let a=0,b=0
 for(let i=0;i<n;i++){a+=(w()-a)*.12;b+=(a-b)*.01;x[i]=(a-b)*.22}
 for(let k=0;k<330;k++){
  const at=Math.floor((w()*.5+.5)*n),hard=.25+.75*(w()*.5+.5)**2,hz=170+(w()*.5+.5)*260,m=Math.round(r*.07);let q=0
  for(let j=0;j<m;j++){const t=j/r;q+=(w()-q)*.35;x[(at+j)%n]+=(Math.sin(TAU*hz*t)*Math.exp(-t/.016)*.34+Math.sin(TAU*hz*2.7*t)*Math.exp(-t/.007)*.14+q*Math.exp(-t/.003)*.5)*hard}
 }
 return x
}
/** Thunder a few kilometres off: a crack worn down by the way, then the hills handing it on. */
for(let q=0;q<2;q++)LIFE['thunder'+q]=r=>{
 const l=6.5+q*1.5,x=new Float32Array(Math.round(r*l)),w=noise(101+q*6),rolls=[[.1,1,.5],[.75+q*.3,.75,.7],[1.7,.9,.9],[2.9+q*.5,.5,1.2]];let a=0,b=0,c=0
 for(let i=0;i<x.length;i++){
  const t=i/r;a+=(w()-a)*(.012+.05*Math.exp(-t/.5));b+=(a-b)*(.02+.08*Math.exp(-t/.6));c+=(b-c)*.0011
  let e=0;for(const [at,g,d] of rolls)if(t>at)e+=g*Math.min(1,(t-at)*9)*Math.exp(-(t-at)/d)
  x[i]=Math.max(-1,Math.min(1,(b-c)*e*9*(.8+.2*Math.sin(t*23+Math.sin(t*7)*2))))*Math.min(1,(l-t)*.8)
 }
 return x
}

type Place={x:number,y:number,z:number}
const dist=(a:Place,b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export class LifeSound{
 private made=new Map<string,AudioBuffer>()
 private rain?:Sound;private saw?:Sound;private drum?:Sound;private roll=0;private breeze?:Sound;private waves?:{sound:Sound,pan:PannerNode};private wing=9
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
  for(const id of game.camp.shelter.heard.splice(0))this.at(id,eye,id==='peg'?.5:.34,.94+Math.random()*.12,3)
  for(const id of game.heard.splice(0))this.at(id,eye,.55,1,3)
  for(const h of game.camp.barns.heard.splice(0))this.at(h.id,h,h.id==='gate'?.6:.75,.96+Math.random()*.08,5)
  // The compressor, a valve let open, a tyre that has just been cut; diesel from the pump or out of the can.
  const kit=game.drive.kit,fuel=game.fuel,b=game.chassis.translation(),id=fuel.pouring?'glug':fuel.nozzle?.flow?'flow':kit.blowing>0?'pump':kit.blowing<0||kit.hole.some((h,i)=>h&&kit.cold[i]>.5)?'hiss':''
  for(const w of kit.spare.heard.splice(0))this.at(w,{x:b.x,y:b.y,z:b.z},w==='thud'?.8:.55,.94+Math.random()*.12,5)
  for(const i of kit.pops.splice(0))this.at('burst',{x:b.x,y:b.y,z:b.z},.9,.95+i*.03,8)
  if(fuel.clicks){fuel.clicks=0;this.at('click',b,.5*k,1,4)}
  // Rain outside, on the roof of the cab, and on the canvas a walker stands under. Thunder follows a storm now and then.
  const wet=game.sky.rain,under=cabin||!!game.walker&&game.camp.roofed(eye.x,eye.z),loop=(old:Sound|undefined,id:string,gain:number,rate=1,ease=.5)=>{
   if(gain<.002){old?.stop(ease*1.6);return undefined}
   const s=old??this.bus.play(this.buffer(id),true,this.bus.master,()=>{});s.set(gain,rate,ease);return s
  }
  // The motor saw in the hands: its loop follows the engine, and sinks under load.
  const saw=game.camp.work instanceof Saw?game.camp.work:null;if(saw)for(const id of saw.heard.splice(0))this.at(id,eye,.62,1,3)
  this.saw=loop(this.saw,'saw',saw?.running?.2+.24*saw.rev+.1*saw.bite:0,saw?.38+.95*saw.rev:1,.07)
  this.rain=loop(this.rain,'rain',.42*Math.sqrt(wet)*k);this.drum=loop(this.drum,'drum',under?.4*wet:0)
  if(game.sky.storm>.25&&(this.roll-=dt)<=0){
   if(this.roll>-1){const a=Math.random()*TAU;this.at('thunder'+q%2,{x:eye.x+Math.sin(a)*60,y:eye.y+25,z:eye.z+Math.cos(a)*60},(.3+.4*Math.random())*k,.85+Math.random()*.2,60)}
   this.roll=18+Math.random()*45
  }
  if(this.air&&this.air.id!==id){this.air.sound.stop(.12);this.air=undefined}
  if(id&&!this.air){const pan=this.pan(b,2.5);this.air={id,pan,sound:this.bus.play(this.buffer(id),true,pan,()=>pan.disconnect())}}
  if(this.air){this.air.pan.positionX.value=b.x;this.air.pan.positionY.value=b.y;this.air.pan.positionZ.value=b.z;this.air.sound.set((id==='pump'?.5:id==='glug'?.55:.34)*k,id==='pump'?1.04-.1*Math.min(1,kit.cold[kit.pump!.wheel]/28):1,.08)}
  // The gust you hear is the one that runs through the grass around you.
  if(!this.breeze)this.breeze=this.bus.play(this.buffer('breeze'),true,this.bus.master,()=>{})
  const g=windAt(eye.x,eye.z,performance.now()/1000%WIND_TURN);this.breeze.set((.05+.2*g)*k*k,.9+.16*g,.5)
  // A lake is heard from afar and grows with every step toward it.
  const s=shoreOf(eye.x,eye.z),loud=surf(s.d)
  if(loud>.004){
   if(!this.waves){const n=this.bus.ctx.createPanner();n.distanceModel='linear';n.rolloffFactor=0;n.panningModel='equalpower';n.connect(this.bus.master);this.waves={pan:n,sound:this.bus.play(this.buffer('shore'),true,n,()=>n.disconnect())}}
   const t=this.bus.ctx.currentTime,p=this.waves.pan,by=s.d<2?0:1
   p.positionX.setTargetAtTime(eye.x+(s.x-eye.x)*by,t,.5);p.positionY.setTargetAtTime(eye.y-1,t,.5);p.positionZ.setTargetAtTime(eye.z+(s.z-eye.z)*by+.01,t,.5)
   this.waves.sound.set(loud*(.4+.35*g)*k*k,.84+.22*g,.4)
  }else if(this.waves){this.waves.sound.stop(1);this.waves=undefined}
  // Now and then, on a still warm day, a fly or a bee goes past. Rarely: it is a guest, not a loop.
  if((this.wing-=dt)<=0){
   this.wing=22+Math.random()*40
   if(!cabin&&!wet&&game.walker&&day.daylight>.55&&g<.55&&surfaceAt(eye.x,eye.z)==='grass'){
    const a=Math.random()*TAU,p={x:eye.x+Math.cos(a)*1.4,y:eye.y+.2-Math.random()*.7,z:eye.z+Math.sin(a)*1.4}
    this.at(['fly0','bee','fly1'][q],p,.085,.94+Math.random()*.12,1.4)
   }
  }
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
 dispose(){this.breeze?.stop(.05);this.rain?.stop(.05);this.saw?.stop(.05);this.drum?.stop(.05);this.waves?.sound.stop(.05);this.brook?.sound.stop(.05);this.air?.sound.stop(.05)}
}
