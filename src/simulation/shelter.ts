import {height} from '../world.ts'

// The first roof of the game, built by hand: four steel poles the player sets up where they like, and a
// canvas that is tied to one pole, dragged to the next and tied again. The canvas is a real cloth
// (Verlet points that resist stretching, lie on the ground and catch the wind). Mirrored in shelter.gd.
type P={x:number,y:number,z:number}
/** Poles round the plan: metres to the side, to the back, height. The open side is the first two. */
export const POSTS=[[-1.45,-1.15,1.82],[1.45,-1.15,1.82],[1.35,1.2,.98],[-1.35,1.2,.98]] as const
export const COLS=8,ROWS=7
export const CLOTH={w:3.1,d:2.72,plant:1.5,tie:1.1,reach:2.1,slip:2.5,lean:.13,sunk:.42} as const
const N=COLS*ROWS,CORNER=[0,COLS-1,N-1,N-COLS]
/** Threads between neighbours, across both ways, and one diagonal: [from, to, length]. */
const LINKS:[number,number,number][]=[]
{
 const du=CLOTH.w/(COLS-1),dv=CLOTH.d/(ROWS-1),dd=Math.hypot(du,dv)
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
  const i=r*COLS+c
  if(c+1<COLS)LINKS.push([i,i+1,du]);if(r+1<ROWS)LINKS.push([i,i+COLS,dv])
  if(c+1<COLS&&r+1<ROWS)LINKS.push((r+c)%2?[i+1,i+COLS,dd]:[i,i+COLS+1,dd])
 }
}
export type Spot={x:number,z:number,yaw:number}
export type ShelterPart='site'|'post'|'tie'|'cloth'

export class Shelter{
 /** Where it stands; null until the first pole goes in. */
 at:Spot|null=null
 planted=[false,false,false,false]
 tied=[false,false,false,false]
 /** The canvas is out of the bag, and which corner of it is in the hand (-1: none). */
 out=false
 held=-1
 /** What the hands are at, 0 to 1. */
 work:{what:'plant'|'tie',i:number,t:number}|null=null
 /** Where the plan would go: shown while the player looks for a place. */
 ghost:(Spot&{ok:boolean,why:string})|null=null
 /** For the ear, and for the story: taken by the game. */
 heard:string[]=[]
 did:string[]=[]
 pos=new Float32Array(N*3)
 private old=new Float32Array(N*3)
 private loose=0
 private time=0
 get done(){return this.tied.every(Boolean)}
 get posts(){return this.planted.filter(Boolean).length}
 /** All of the work, 0 to 1. */
 get part(){return (this.posts+this.tied.filter(Boolean).length+(this.work?.t??0))/8}
 /** Foot of a pole, for a plan that stands or is only thought of. */
 /** The ground under a finished roof is trodden flat: nothing tall grows through the bed. */
 bare(x:number,z:number){
  if(!this.done||!this.at)return false
  const {x:a,z:b,yaw}=this.at,c=Math.cos(yaw),s=Math.sin(yaw),u=(x-a)*c-(z-b)*s,v=(x-a)*s+(z-b)*c
  return Math.abs(u)<1.35&&Math.abs(v)<1.3
 }
 foot(i:number,s:Spot=this.at!):P{
  const [u,v]=POSTS[i],c=Math.cos(s.yaw),n=Math.sin(s.yaw),x=s.x+u*c+v*n,z=s.z-u*n+v*c
  return {x,y:height(x,z),z}
 }
 /** Top of a pole: the poles lean outwards a little, against the pull. */
 top(i:number,s:Spot=this.at!):P{
  const f=this.foot(i,s),[u,v,h]=POSTS[i],k=CLOTH.lean/Math.hypot(u,v),c=Math.cos(s.yaw),n=Math.sin(s.yaw)
  return {x:f.x+(u*c+v*n)*k,y:f.y+h,z:f.z+(-u*n+v*c)*k}
 }
 /** The four feet have to be on nearly level ground. */
 static level(s:Spot){
  const h=POSTS.map(([u,v])=>{const c=Math.cos(s.yaw),n=Math.sin(s.yaw);return height(s.x+u*c+v*n,s.z-u*n+v*c)})
  return Math.max(...h)-Math.min(...h)<.75
 }
 begin(what:'plant'|'tie',i:number){this.work={what,i,t:0};if(what==='tie'){if(!this.out)this.unroll(i);this.held=i}}
 /** The canvas comes out of the bag as a bundle hanging from the first pole. */
 private unroll(i:number){
  const p=this.top(i);this.out=true;this.held=i;this.loose=0
  const c0=CORNER[i]%COLS,r0=Math.floor(CORNER[i]/COLS)
  for(let k=0;k<N;k++){
   const c=Math.abs(k%COLS-c0),r=Math.abs(Math.floor(k/COLS)-r0),a=k*2.4
   const x=p.x+Math.cos(a)*.05*(c+r),z=p.z+Math.sin(a)*.05*(c+r)
   this.pos.set([x,Math.max(height(x,z)+.03,p.y-.12*(c+r)),z],k*3)
  }
  this.old.set(this.pos)
 }
 /** Spread between its poles; what is not tied lies at their feet. */
 private spread(){
  const q=POSTS.map((_,i)=>this.tied[i]?this.top(i):{...this.foot(i),y:this.foot(i).y+.03})
  for(let k=0;k<N;k++){
   const a=(k%COLS)/(COLS-1),b=Math.floor(k/COLS)/(ROWS-1),w=[(1-a)*(1-b),a*(1-b),a*b,(1-a)*b]
   for(const [j,ax] of (['x','y','z'] as const).entries())this.pos[k*3+j]=q.reduce((s,p,i)=>s+p[ax]*w[i],0)
  }
  this.old.set(this.pos)
 }
 corner(i:number):P{const k=CORNER[i]*3;return {x:this.pos[k],y:this.pos[k+1],z:this.pos[k+2]}}
 /** The untied corner lying nearest to a point. */
 nearest(p:P){
  let best=-1,d=1e9
  for(let i=0;i<4;i++)if(!this.tied[i]){const c=this.corner(i),e=Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z);if(e<d){d=e;best=i}}
  return best
 }
 /** A corner is led on its cord: it follows the hand as far as the tied corners let it. */
 private led(i:number,hand:P){
  const c=CORNER[i],at={...hand};let over=0
  for(let n=0;n<2;n++)for(let j=0;j<4;j++){
   if(!this.tied[j])continue
   const q=this.top(j),e=CORNER[j],l=1.02*Math.hypot((c%COLS-e%COLS)/(COLS-1)*CLOTH.w,(Math.floor(c/COLS)-Math.floor(e/COLS))/(ROWS-1)*CLOTH.d)
   const d=Math.hypot(at.x-q.x,at.y-q.y,at.z-q.z);if(d<=l)continue
   over=Math.max(over,d-l);at.x=q.x+(at.x-q.x)*l/d;at.y=q.y+(at.y-q.y)*l/d;at.z=q.z+(at.z-q.z)*l/d
  }
  return {at,over}
 }
 /** One tick. `hand`: where the player's hand is; `holding`: the button is down; `gust` 0..1. */
 step(dt:number,hand:P|null,holding:boolean,gust=0){
  const w=this.work
  if(w){
   const f=this.foot(w.i),far=!hand||Math.hypot(hand.x-f.x,hand.z-f.z)>CLOTH.reach+.9,before=w.t
   w.t+=holding&&!far?dt/(w.what==='plant'?CLOTH.plant:CLOTH.tie):-dt*1.6
   if(w.t<=0||far)this.work=null
   else if(w.what==='plant'){
    // Four blows drive it in.
    if(Math.floor(w.t*4+.35)>Math.floor(before*4+.35))this.heard.push('peg')
    if(w.t>=1){this.planted[w.i]=true;this.work=null;this.did.push('plant')}
   }else if(w.t>=1){
    this.tied[w.i]=true;this.held=-1;this.work=null;this.heard.push('rope');this.did.push('tie')
    // The next corner comes to hand by itself.
    if(!this.done&&hand)this.held=this.nearest(this.top((w.i+1)%4))
   }
  }
  if(this.out)this.cloth(dt,hand,gust)
 }
 private cloth(dt:number,hand:P|null,gust:number){
  const p=this.pos,o=this.old,still=this.done?.955:.982,g=9.81*dt*dt,s=this.at!
  if(!hand&&!this.work)this.held=-1
  // The hand takes the corner whose pole the player walks towards.
  if(this.held>=0&&hand&&!this.work){
   let d=1e9,to=this.held
   for(let i=0;i<4;i++)if(!this.tied[i]){const t=this.top(i),e=Math.hypot(t.x-hand.x,t.z-hand.z)-(i===this.held?.5:0);if(e<d){d=e;to=i}}
   this.held=to
  }
  const grip=this.held>=0&&hand?this.led(this.held,hand):null
  const t=this.time=(this.time+dt)%1000,push=(.0016+.006*gust)*dt*60*(this.done?.6:1)
  for(let i=0;i<N;i++){
   const k=i*3,flap=push*(.5+.5*Math.sin(t*3.1+i*.7))
   for(let a=0;a<3;a++){const v=(p[k+a]-o[k+a])*still;o[k+a]=p[k+a];p[k+a]+=Math.max(-.12,Math.min(.12,v))}
   p[k]+=Math.sin(s.yaw+.6)*flap*.4;p[k+1]+=flap*.5-g;p[k+2]+=Math.cos(s.yaw+.6)*flap*.4
  }
  // Once every corner is tied the cords are drawn tight.
  const tight=this.done?.955:1
  for(let n=0;n<6;n++){
   for(const [a,b,rest] of LINKS){
    const l=rest*tight
    const i=a*3,j=b*3,dx=p[j]-p[i],dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6
    // It cannot stretch, but it folds easily.
    const f=(d-l)/d*(d>l?.5:.045)
    p[i]+=dx*f;p[i+1]+=dy*f;p[i+2]+=dz*f;p[j]-=dx*f;p[j+1]-=dy*f;p[j+2]-=dz*f
   }
   for(let i=0;i<4;i++){
    const k=CORNER[i]*3
    let q:P|null=this.tied[i]?this.top(i):null
    if(!q&&this.work?.what==='tie'&&this.work.i===i&&hand){
     const e=this.top(i),t=Math.min(1,this.work.t),m=t*t*(3-2*t);q={x:hand.x+(e.x-hand.x)*m,y:hand.y+(e.y-hand.y)*m,z:hand.z+(e.z-hand.z)*m}
    }else if(!q&&this.held===i&&grip)q=grip.at
    if(!q)continue
    // A corner is drawn to the hand, not thrown at it.
    const dx=q.x-p[k],dy=q.y-p[k+1],dz=q.z-p[k+2],d=Math.hypot(dx,dy,dz),m=this.tied[i]||d<.12?1:.12/d
    p[k]+=dx*m;p[k+1]+=dy*m;p[k+2]+=dz*m
   }
  }
  for(let i=0;i<N;i++){
   const k=i*3,y=height(p[k],p[k+2])+.025
   if(p[k+1]<y){p[k+1]=y;o[k]+=(p[k]-o[k])*.6;o[k+2]+=(p[k+2]-o[k+2])*.6;o[k+1]=y}
  }
  // Walked away with it: it slips out of the hand.
  if(this.held>=0&&grip&&!this.work){
   const far=grip.over>CLOTH.slip
   this.loose=far?this.loose+dt:0
   if(this.loose>.15){this.held=-1;this.loose=0;this.did.push('slip')}
  }
 }
 /** Takes it all down. */
 clear(){this.at=null;this.planted.fill(false);this.tied.fill(false);this.out=false;this.held=-1;this.work=null;this.ghost=null}
 snapshot(){
  const r=(v:number)=>Math.round(v*1000)/1000
  return this.at&&this.posts?{x:r(this.at.x),z:r(this.at.z),yaw:r(this.at.yaw),planted:this.planted.map(Number),tied:this.tied.map(Number),out:this.out?1:0}:null
 }
 restore(d:unknown,limit:number){
  this.clear()
  const s=d as {x?:unknown,z?:unknown,yaw?:unknown,planted?:unknown,tied?:unknown,out?:unknown}|null
  if(!s||typeof s!=='object'||![s.x,s.z,s.yaw].every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<limit)||!Array.isArray(s.planted)||!Array.isArray(s.tied))return
  this.at={x:s.x as number,z:s.z as number,yaw:s.yaw as number}
  for(let i=0;i<4;i++){this.planted[i]=!!s.planted[i];this.tied[i]=!!s.tied[i]&&this.planted[i]&&!!s.out}
  this.out=!!s.out
  if(this.out)this.spread()
 }
}
