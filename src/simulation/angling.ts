// Fishing as a game of the hand: load the cast and let go, watch the float, strike when it goes
// under, then keep the line's tension in the green while the fish pulls. One button does it all,
// pressed and held or let go. Mirrored in angling.gd; no engine calls, so it can be tested alone.
export type Fish={id:string,name:string,kg:number,pull:number,zone:number}
export type Phase='ready'|'load'|'fly'|'wait'|'fight'|'landed'
export const LINE={near:5,far:19,load:1.15,fly:.95,bite:.85,snap:1.15,slack:1.9,close:2.2} as const
/** Weights in kilograms, how hard each pulls, how wide its green is, and the hours it feeds. */
export const FISHES=[
 {id:'perch',name:'Tatlısu levreği',min:.2,max:.9,pull:.55,zone:.34,often:5,dawn:0},
 {id:'trout',name:'Alabalık',min:.4,max:2.4,pull:.8,zone:.3,often:4,dawn:2},
 {id:'carp',name:'Sazan',min:1,max:6,pull:.7,zone:.28,often:2,dawn:0},
 {id:'pike',name:'Turna',min:1.4,max:7.5,pull:1.1,zone:.24,often:1,dawn:1}
] as const
/** How keen the fish are: dawn and dusk are best, noon and deep night slow. */
export const keen=(minutes:number)=>{const h=minutes/60,near=(at:number)=>Math.max(0,1-Math.abs(h-at)/2.6);return .55+.75*Math.max(near(6.3),near(19.2))}
/** Portions a fish gives to the pan. */
export const portions=(kg:number)=>kg<1?1:kg<2.8?2:3

export class Angling{
 phase:Phase='ready'
 /** Seconds in this phase. */
 t=0
 down=false
 /** 0..1: how far the cast is loaded, swinging up and down while held. */
 power=0
 /** Metres of line out, and how far to the side the fish has taken it. */
 dist=0
 side=0
 cast=0
 /** The float: 0 rides high, 1 under water. */
 dip=0
 tension=.3
 zone={at:.5,wide:.3}
 fish:Fish|null=null
 /** What just happened, for the sounds, the rings on the water and the words. */
 heard:string[]=[]
 still=false
 /** Where the angler stands, which way the rod points, and where the bank cuts the line, metres out. */
 x=0
 z=0
 yaw=0
 bank:number=LINE.close
 private speed=0
 private next=0
 private bites=0
 private over=0
 private under=0
 private surge=0
 private surgeFor=0
 private way=1
 private seed:number
 private open:number
 /** `open`: 0..1, how far from the bank the angler is, in a boat. */
 constructor(seed=1,open=0){this.open=open;this.seed=(Math.abs(Math.round(seed))+1)>>>0}
 private random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 private go(p:Phase){this.phase=p;this.t=0}
 /** Button down. */
 press(){
  if(this.down)return
  this.down=true
  if(this.phase==='ready'){this.power=0;this.go('load')}
  else if(this.phase==='wait'){
   if(this.biting){this.heard.push('hook');this.over=this.under=0;this.tension=.42;this.speed=0;this.surgeFor=0;this.go('fight')}
   else if(this.t>.5){
    // Struck at nothing or at a nibble: whatever was there is gone for a while.
    this.heard.push('early');this.bites=0;this.dip=0;this.next=this.t+4+this.random()*4
   }
  }else if(this.phase==='landed'&&this.t>1)this.again()
 }
 release(){
  if(!this.down)return
  this.down=false
  if(this.phase==='load'){this.cast=LINE.near+(LINE.far-LINE.near)*this.power;this.heard.push('cast');this.go('fly')}
 }
 again(){this.fish=null;this.bank=LINE.close;this.dist=this.side=this.dip=this.power=0;this.go('ready')}
 get biting(){return this.phase==='wait'&&this.fish!==null&&this.dip>.8}
 /** The rod follows the eye until the line is out. */
 aim(x:number,z:number,yaw:number){if(this.phase==='ready'||this.phase==='load'){this.x=x;this.z=z;this.yaw=yaw}}
 /** The float over the ground: down the line and off to the side; it comes back in as the line shortens. */
 spot(d=this.phase==='fly'?this.cast*Math.min(1,this.t/LINE.fly):this.dist){
  const s=Math.sin(this.yaw),c=Math.cos(this.yaw),o=this.phase==='fly'?0:this.side*Math.min(1,d/7)
  return {x:this.x+s*d-c*o,z:this.z+c*d+s*o}
 }
 /** The float has come down: `wet` tells water from land. */
 settle(wet:(x:number,z:number)=>boolean,minutes:number){
  const at=(d:number)=>{const q=this.spot(d);return wet(q.x,q.z)}
  this.dist=this.cast;this.side=0
  if(!at(this.cast)){this.heard.push('dry');this.again();return}
  let d=this.cast;while(d>LINE.close&&at(d-.4))d-=.4
  this.bank=Math.max(LINE.close,d+.3)
  this.heard.push('plop');this.keen=keen(minutes);this.plan(2.5);this.go('wait')
 }
 private keen=1
 private plan(least:number){this.fish=null;this.bites=1+Math.floor(this.random()*3);this.next=this.t+least+(3+this.random()*7)/this.keen}
 private choose():Fish{
  // Farther out there is deeper water and bigger fish.
  const deep=Math.min(1,this.open+(this.cast-LINE.near)/(LINE.far-LINE.near)),w=FISHES.map(k=>k.often*(k.max>3?.4+1.4*deep:1.3-.5*deep)*(1+k.dawn*Math.max(0,this.keen-.8)));let r=this.random()*w.reduce((a,b)=>a+b)
  const k=FISHES[Math.max(0,w.findIndex(v=>(r-=v)<0))],s=this.random()**2.2*(.55+.45*deep),kg=Math.round((k.min+(k.max-k.min)*s)*20)/20
  return {id:k.id,name:k.name,kg,pull:k.pull*(.75+.45*(kg-k.min)/(k.max-k.min)),zone:k.zone}
 }
 /** One tick; true in the tick the float comes down and `settle` must be told where. */
 step(dt:number):boolean{
  this.t+=dt
  if(this.phase==='load'){const u=this.t/LINE.load%2;this.power=u<1?u:2-u}
  else if(this.phase==='fly')return this.t>=LINE.fly&&this.t-dt<LINE.fly
  else if(this.phase==='wait')this.wait()
  else if(this.phase==='fight')this.fight(dt)
  return false
 }
 private wait(){
  const u=this.t-this.next
  if(u<0){this.dip=0;return}
  if(this.bites>0){
   // Nibbles: short tugs that must not be answered.
   this.dip=.42*Math.max(0,Math.sin(Math.min(1,u/.34)*Math.PI))
   if(u-1/60<=0)this.heard.push('nibble')
   if(u>=.34){this.bites--;this.next=this.t+.5+this.random()*1.6}
  }else{
   if(!this.fish){this.fish=this.choose();this.heard.push('bite')}
   this.dip=u<LINE.bite?1:0
   if(u>=LINE.bite){this.heard.push('gone');this.plan(3)}
  }
 }
 private fight(dt:number){
  const f=this.fish!
  // It runs, rests and turns; a heavy one longer.
  this.surgeFor-=dt
  if(this.surgeFor<=0){
   const run=this.surge<=0;this.surge=run?f.pull*(.6+.5*this.random()):-.25*this.random();this.surgeFor=run?.7+this.random()*1.1+f.kg*.06:.8+this.random()*1.2
   if(run){this.heard.push('run');if(this.random()<.55)this.way=-this.way}
  }
  const tired=Math.max(.45,1-this.t*.018),run=Math.max(0,this.surge)*tired
  this.speed+=((this.down?1.05:-.95)+this.surge*.75*tired-this.speed*2.1)*dt
  this.tension+=this.speed*dt
  if(this.tension<0){this.tension=0;this.speed=Math.max(0,this.speed)}
  if(this.tension>1){this.tension=1;this.speed=Math.min(0,this.speed)}
  // The green drifts slowly and shrinks for the strong ones.
  this.zone.wide=f.zone+.1*(1-Math.min(1,f.kg/5));this.zone.at=.54+.14*Math.sin(this.t*.55+f.kg)
  const off=(this.tension-this.zone.at)/(this.zone.wide/2)
  this.side+=(this.way*run*2.6-this.side*.35)*dt
  if(Math.abs(off)<=1){this.dist-=(1.75-run*.75)*dt;this.over=Math.max(0,this.over-dt*1.5);this.under=Math.max(0,this.under-dt*1.5)}
  else if(off>1){this.over+=dt;this.dist-=.5*dt;if(this.over>=LINE.snap){this.lose('snap');return}}
  else{this.under+=dt;this.dist=Math.min(LINE.far+6,this.dist+(.4+run*1.6)*dt);if(this.under>=LINE.slack){this.lose('slip');return}}
  this.dip=1
  if(this.dist<=this.bank){this.heard.push('land');this.go('landed')}
 }
 private lose(how:string){this.heard.push(how);this.again()}
 /** 0..1: how near the line is to breaking, or the hook to slipping. */
 get strain(){return Math.max(this.over/LINE.snap,this.under/LINE.slack)}
}
/** 2.35 → "2,35 kg", 0.4 → "400 g". */
export const kilo=(kg:number)=>kg<1?`${Math.round(kg*1000)} g`:`${kg.toFixed(kg<3?2:1).replace('.',',')} kg`
