import type {AudioBus} from './audioBus.ts'
import type {Game} from '../simulation/game.ts'
import {surfaceAt} from '../world.ts'
import {snowAt} from '../valley.ts'

// The player's own sounds, made here rather than recorded: a foot on each kind of ground, the axe in
// wood, a tree coming down. godot/tools/sound.gd makes the same ones.
// ground: how bright the grit is, how long it lasts, how much of the heel's thud is heard
export const STEP:Record<string,[bright:number,length:number,thud:number]>={
 grass:[.2,.13,.5],dirt:[.3,.1,.7],mud:[.12,.17,.8],gravel:[.75,.14,.45],rock:[.5,.06,.8],asphalt:[.42,.06,.75],cobble:[.5,.06,.8],snow:[.62,.2,.3],water:[.4,.24,.3]}
export function footstep(rate:number,kind:string,seed:number){
 const [bright,length,thud]=STEP[kind]??STEP.dirt,x=new Float32Array(Math.round(rate*(length+.12)))
 let a=0,b=0,s=seed*7919+17
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  const w=s/2147483648-1;a+=(w-a)*Math.min(1,(.12+bright*.75)*22050/rate);b+=(w-b)*.05*22050/rate
  // Heel, then the sole rolling down a moment later.
  const grit=Math.exp(-t/(length*.28))+.55*Math.exp(-(((t-length*.62)/(length*.24))**2)),crack=bright>.5?(.55+.45*Math.sign(Math.sin(t*(900+seed*130)+w*2))):1
  x[i]=(a-b)*grit*crack*.5+Math.sin(2*Math.PI*(58+seed*3)*t)*Math.exp(-t/.035)*thud*.5
 }
 return x
}
export function chop(rate:number,seed:number){
 const x=new Float32Array(Math.round(rate*.34));let a=0,s=seed*104729+5
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  a+=((s/2147483648-1)-a)*.5
  x[i]=a*Math.exp(-t/.012)*.9+Math.sin(2*Math.PI*(212+seed*9)*t)*Math.exp(-t/.05)*.42+Math.sin(2*Math.PI*(468+seed*21)*t)*Math.exp(-t/.026)*.3+Math.sin(2*Math.PI*88*t)*Math.exp(-t/.07)*.4
 }
 return x
}
/** The bit slides off: a slap on bark, the steel rings. */
export function glance(rate:number){
 const x=new Float32Array(Math.round(rate*.3));let a=0,s=61
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  a+=((s/2147483648-1)-a)*.35
  x[i]=a*Math.exp(-t/.018)*.8+(Math.sin(2*Math.PI*1730*t)+.6*Math.sin(2*Math.PI*2610*t))*Math.exp(-t/.06)*.09+Math.sin(2*Math.PI*150*t)*Math.exp(-t/.03)*.3
 }
 return x
}
/** Wood that splits right through. */
export function crack(rate:number){
 const x=new Float32Array(Math.round(rate*.26));let a=0,s=37
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  const w=s/2147483648-1;a+=(w-a)*.6
  let g=0;for(const k of [.004,.019,.031,.058,.083])if(t>=k)g+=Math.exp(-(t-k)/.0045)*(1-k*7)
  x[i]=a*g*.8+Math.sin(2*Math.PI*330*t)*Math.exp(-t/.03)*.18
 }
 return x
}
/** A trunk about to go: slow, dry, a few fibres at a time. */
export function creak(rate:number){
 const x=new Float32Array(Math.round(rate*1.1));let a=0,s=143
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  a+=((s/2147483648-1)-a)*.3
  const pull=Math.max(0,Math.sin(2*Math.PI*(26*t-9*t*t)+Math.sin(t*21)))**10
  x[i]=(a*.9+Math.sin(2*Math.PI*410*t)*.18)*pull*Math.sin(Math.PI*Math.min(1,t/1.05))**.7
 }
 return x
}
export function timber(rate:number){
 const x=new Float32Array(Math.round(rate*2.9));let a=0,b=0,s=91
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  const w=s/2147483648-1;a+=(w-a)*.3;b+=(w-b)*.03
  // Fibres giving way, air through the crown, the ground.
  const creak=Math.max(0,Math.sin(t*t*34+Math.sin(t*9)*2))**14*Math.max(0,1-t/1.3),air=Math.min(1,t/1.7)**2*(t<1.85?1:Math.exp(-(t-1.85)/.3)),d=t-1.84
  x[i]=a*creak*.9+(a-b)*air*.35+(d>0?(b*3.2+Math.sin(2*Math.PI*46*d))*Math.exp(-d/.2)*.6:0)
 }
 return x
}
/** The truck coming down, or into something: the ground, the frame ringing, everything loose inside; a crash adds sheet metal. */
export function slam(rate:number,crash:boolean){
 const x=new Float32Array(Math.round(rate*(crash?.95:.7)));let a=0,b=0,s=crash?417:233
 for(let i=0;i<x.length;i++){
  const t=i/rate;s=(Math.imul(s,1664525)+1013904223)>>>0
  const w=s/2147483648-1;a+=(w-a)*Math.min(1,.42*22050/rate);b+=(w-b)*Math.min(1,.06*22050/rate)
  const boom=Math.sin(2*Math.PI*(38*t+1.9*(1-Math.exp(-t/.05))))*Math.exp(-t/.13)
  const loose=(a-b)*(Math.exp(-(((t-.07)/.03)**2))*.5+Math.exp(-(((t-.19)/.045)**2))*.28+Math.exp(-(((t-.33)/.05)**2))*.12)
  const metal=crash?(a-b)*Math.exp(-t/.11)*1.1+(Math.sin(2*Math.PI*311*t)+Math.sin(2*Math.PI*523*t+w*.6)*.7)*Math.exp(-t/.09)*.16:0
  x[i]=boom*.95+b*Math.exp(-t/.05)*1.6+loose+metal
 }
 return x
}
export class BodySound{
 private made=new Map<string,AudioBuffer>()
 private hits=-1
 private bus:AudioBus
 constructor(bus:AudioBus){this.bus=bus}
 private play(id:string,make:(rate:number)=>Float32Array,gain:number,rate:number){
  const c=this.bus.ctx;let b=this.made.get(id)
  if(!b){const x=make(c.sampleRate);b=c.createBuffer(1,x.length,c.sampleRate);b.getChannelData(0).set(x);this.made.set(id,b)}
  this.bus.play(b,false,this.bus.world,()=>{}).set(gain,rate,.001)
 }
 update(game:Game,foot:number){
  const camp=game.camp,w=game.walker,n=Math.floor(Math.random()*3)
  if(foot&&w){
   const f=w.feet(),kind=snowAt(f.x,f.z)>.5?'snow':surfaceAt(f.x,f.z),run=Math.min(1,w.speed/5.5)
   this.play('step-'+kind+n,r=>footstep(r,kind,n),.32+.4*run,.94+Math.random()*.1+run*.05)
  }
  const i=game.impact
  if(this.hits>=0&&i.hits>this.hits){const part=Math.min(1,i.force/8);this.play(i.crashed?'crash':'slam',r=>slam(r,i.crashed),.2+1.1*part,1.12-.24*part+Math.random()*.06)}
  this.hits=i.hits
  for(const id of camp.sounds.splice(0)){
   const v=.95+Math.random()*.1
   if(id==='timber')this.play('timber',timber,1.5,1)
   else if(id==='creak')this.play('creak',creak,.9,v)
   else if(id==='glance')this.play('glance',glance,.8,v)
   else{this.play('chop'+n,r=>chop(r,n),id==='best'?1.4:1.2,id==='best'?v*.92:v);if(id==='best')this.play('crack',crack,.75,v)}
  }
 }
}
