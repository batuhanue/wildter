// Animals out at grass: cows, sheep and reindeer. Each keeps to a few spots of its own, checked for
// a free way between them when the world is built, and gives way to the truck and to whoever walks up.
// Runs only near the viewer; godot/scripts/herds.gd is the same code.
export type Kind='cow'|'sheep'|'reindeer'
export const KINDS:Kind[]=['cow','sheep','reindeer']
export type Home={kind:Kind,size:number,tint:number,seed:number,spots:[number,number][]}
export const BEAST:Record<Kind,{walk:number,run:number,stride:number,shy:number,long:number}>={
 cow:{walk:.75,run:4.6,stride:1.5,shy:2.6,long:1.1},
 sheep:{walk:.7,run:5.4,stride:.8,shy:4.5,long:.6},
 reindeer:{walk:1,run:8,stride:1.3,shy:9,long:.9}
}
export type Beast={home:Home,x:number,z:number,yaw:number,speed:number,phase:number,graze:number,to:number,wait:number,down:boolean,fear:number,near:boolean}
export type Threat={x:number,z:number,vx:number,vz:number,truck:boolean}
export const REACH=170
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

export class Herds{
 beasts:Beast[]
 private n=0
 constructor(homes:Home[]){
  this.beasts=homes.map(home=>({home,x:home.spots[0][0],z:home.spots[0][1],yaw:home.seed*6.28,speed:0,phase:home.seed,graze:home.seed>.3?1:0,to:0,wait:2+home.seed*12,down:home.seed>.3,fear:0,near:false}))
 }
 private roll(){this.n=(Math.imul(this.n,1664525)+1013904223)>>>0;return this.n/4294967296}
 step(dt:number,eye:{x:number,z:number},threats:Threat[]){
  dt=Math.min(dt,.1)
  for(const b of this.beasts){
   b.near=(b.x-eye.x)**2+(b.z-eye.z)**2<REACH*REACH
   if(b.near)this.one(b,dt,threats)
  }
 }
 private one(b:Beast,dt:number,threats:Threat[]){
  const k=BEAST[b.home.kind];let goal=NaN,want=0
  b.fear=Math.max(0,b.fear-dt)
  for(const t of threats){
   const dx=b.x-t.x,dz=b.z-t.z,v=Math.hypot(t.vx,t.vz)
   if(t.truck&&v>1){
    // Out of the way of the truck: across its path, to the side the animal already stands on.
    const fx=t.vx/v,fz=t.vz/v,along=dx*fx+dz*fz,side=dx*fz-dz*fx
    if(along>-3&&along<6+v*2.4&&Math.abs(side)<k.shy*.6+2.6){const s=side<0?-1:1;goal=Math.atan2(fz*s+fx*.25,-fx*s+fz*.25);want=k.run;b.fear=1.6}
   }else if(Math.hypot(dx,dz)<(t.truck?3.4:v>3.5?k.shy*1.5:k.shy*.7)){goal=Math.atan2(dx,dz);want=t.truck||v>3.5||k.shy>6?k.run*.7:k.walk*1.4;b.fear=Math.max(b.fear,1.2)}
  }
  if(want){b.down=false;b.wait=2}
  else if(b.fear>0){goal=b.yaw;want=Math.min(b.speed,k.run*.5)}
  else if(b.to>=0&&b.wait<=0){
   const [x,z]=b.home.spots[b.to],dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz)
   if(d<.5){b.to=-1;b.wait=5+this.roll()*16;b.down=this.roll()<.75}else{goal=Math.atan2(dx,dz);want=k.walk*Math.min(1,.35+d*.5);b.down=false}
  }else{
   b.wait-=dt
   if(b.wait<=0){if(b.down&&this.roll()<.35){b.down=false;b.wait=2+this.roll()*4}else if(!b.down&&this.roll()<.4){b.down=true;b.wait=5+this.roll()*9}else{b.to=Math.floor(this.roll()*b.home.spots.length);b.wait=0}}
  }
  b.speed+=(want-b.speed)*(1-Math.exp(-dt*(want>b.speed?5:3)))
  if(!Number.isNaN(goal)){const a=wrap(goal-b.yaw),r=(want>k.walk*1.5?6:1.6)*dt;b.yaw=wrap(b.yaw+Math.max(-r,Math.min(r,a)));if(want<=k.walk&&Math.abs(a)>1)b.speed*=1-Math.min(1,dt*4)}
  if(b.speed<.03)b.speed=0
  // At the last moment an animal jumps straight aside, whatever way it faces.
  if(want===k.run){b.x+=Math.sin(goal)*want*dt;b.z+=Math.cos(goal)*want*dt}else{b.x+=Math.sin(b.yaw)*b.speed*dt;b.z+=Math.cos(b.yaw)*b.speed*dt}
  b.phase=(b.phase+b.speed*dt/k.stride)%1
  b.graze+=((b.down&&b.speed<.2?1:0)-b.graze)*(1-Math.exp(-dt*2.2))
 }
}
