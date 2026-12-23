// The doors of the barns: two boarded leaves on a rail that slide apart along the wall, so that they clear a truck, a
// bank or a snow drift in front. Behind them stands a barn one can walk and drive into. Mirrored in barn.gd.
import type {Site} from '../valley.ts'
import type {Block} from '../world.ts'

/** In metres on the model: half the doorway and its head, one leaf, the rail it hangs on, floor, front edge of the loft. */
export const GATE={half:2.07,top:3.32,leaf:2.08,rail:3.55,floor:.15,loft:-1.75} as const
/** The model's own box: where its middle lies, its foot, its size. */
export const BOX={x:-1.21,y:-.03,w:11.8,h:7.59,d:13.48} as const
/** Solid parts, metres from the middle of the lot: [x0, x1, z0, z1, height]. The first is the back wall. */
export const WALLS:readonly (readonly [number,number,number,number,number])[]=[
 [-3,5.42,-6.32,-6.06,7],[-3.02,-2.76,-6.2,6.2,4.3],[5.18,5.44,-6.2,6.2,4.3],[-3,-.86,6.04,6.3,7],[3.28,5.42,6.04,6.3,7],
 // Posts of the loft, bales, the calf's stall, the bench, barrel and sacks.
 [-.4,-.18,-1.74,-1.52,2.8],[2.6,2.82,-1.74,-1.52,2.8],[-2.7,.65,-6.05,-4.88,1.5],[2.68,5.1,-6.05,-4.12,1.3],[4.33,5.2,1.05,3.58,1],[-2.72,-2.02,.7,4.25,.8],
 // The lean-to: its posts and the bales in it.
 ...[-5.2,-1.75,1.75,5.2].map(z=>[-5.76,-5.52,z-.12,z+.12,2.5] as const),[-4.66,-3.52,-4.77,-2.43,1.7]]
/** Middle of a leaf when shut, how far it runs, where it hangs before the wall, seconds for the whole way. */
export const RUN={shut:1.05,way:2.06,out:6.35,time:2.1} as const
/** Size and foot of the two models that go with it (houses.ts), metres. */
export const LEAF={w:2.14,h:3.54,d:.17,y:.19} as const
export const HOLD={x:0,z:0,w:8.1,h:7.24,d:12.38,y:.08} as const

type P={x:number,z:number}
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)}
/** A place on the model, on the ground plan of the valley. */
export function spot(s:Site,x:number,z:number):P{
 const u=(x-BOX.x)*s.w/BOX.w,v=z*s.d/BOX.d,c=Math.cos(s.yaw),n=Math.sin(s.yaw)
 return {x:s.x+u*c+v*n,z:s.z-u*n+v*c}
}
/** And back: where a point of the valley lies on the model. */
export function inside(s:Site,x:number,z:number):P{
 const dx=x-s.x,dz=z-s.z,c=Math.cos(s.yaw),n=Math.sin(s.yaw)
 return {x:(dx*c-dz*n)*BOX.w/s.w+BOX.x,z:(dx*n+dz*c)*BOX.d/s.d}
}
/** How far a leaf (0 left, 1 right) has run: the second one is pushed a moment later. */
export const run=(open:number,i:number)=>smooth(open*1.18-i*.18)*RUN.way
/** A leaf as a thing of the valley. */
export function leafSite(s:Site,i:number,open=0):Site{
 const side=i?1:-1,p=spot(s,side*(RUN.shut+run(open,i)),RUN.out+.055),h=s.h/BOX.h
 return {id:'barn_door',x:p.x,y:s.y+(LEAF.y-BOX.y)*h,z:p.z,w:LEAF.w*s.w/BOX.w,h:LEAF.h*h,d:LEAF.d,yaw:s.yaw}
}
export function holdSite(s:Site):Site{
 const p=spot(s,HOLD.x,HOLD.z),h=s.h/BOX.h
 return {id:'barn_inside',x:p.x,y:s.y+(HOLD.y-BOX.y)*h,z:p.z,w:HOLD.w*s.w/BOX.w,h:HOLD.h*h,d:HOLD.d*s.d/BOX.d,yaw:s.yaw}
}

export type Barn={site:Site,leaves:[Site,Site],hold:Site,gate:Block|undefined,open:number,to:0|1}
export class Barns{
 list:Barn[]=[]
 /** For the ear: what sounded, and where. */
 heard:{id:string,x:number,y:number,z:number}[]=[]
 private solid:(out:Block|undefined,into:Block|undefined)=>void
 constructor(sites:readonly Site[],solid:(out:Block|undefined,into:Block|undefined)=>void){
  this.solid=solid
  const doors=sites.filter(s=>s.id==='barn_door')
  sites.filter(s=>s.id==='barn').forEach((site,i)=>{const a=doors[i*2],b=doors[i*2+1];if(a&&b)this.list.push({site,leaves:[a,b],hold:holdSite(site),gate:a.gate,open:0,to:0})})
 }
 near(x:number,z:number,r=12){return this.list.find(b=>(b.site.x-x)**2+(b.site.z-z)**2<r*r)}
 /** Under one of these roofs. */
 roofed(x:number,z:number){const b=this.near(x,z);if(!b)return false;const p=inside(b.site,x,z);return Math.abs(p.x)<4.1&&Math.abs(p.z)<6.2}
 /** Where a hand would take hold: the nearest part of the leaves for eyes at (x, z). */
 grip(b:Barn,x:number,z:number):P&{y:number}{
  const p=inside(b.site,x,z),edge=b.to?GATE.half+.12:0,u=Math.max(-3.9,Math.min(3.9,p.x))
  return {...spot(b.site,b.to&&Math.abs(u)<edge?(u<0?-edge:edge):u,RUN.out),y:b.site.y+1.5}
 }
 /** Slides the doors; `body` are points that must not stand in the doorway when they shut. */
 use(b:Barn,body:readonly P[]):string{
  if(b.to&&body.some(q=>{const p=inside(b.site,q.x,q.z);return Math.abs(p.x)<GATE.half+.25&&Math.abs(p.z-RUN.out)<.55}))return 'Kapının arası dolu'
  b.to=b.to?0:1
  const at=spot(b.site,0,RUN.out);this.heard.push({id:'gate',x:at.x,y:b.site.y+3,z:at.z})
  if(b.to)this.solid(b.gate,undefined);else this.solid(undefined,b.gate)
  return ''
 }
 step(dt:number){
  for(const b of this.list){
   if(b.open===b.to)continue
   b.open=b.to?Math.min(1,b.open+dt/RUN.time):Math.max(0,b.open-dt/RUN.time)
   if(b.open===b.to){const at=spot(b.site,0,RUN.out);this.heard.push({id:'gatestop',x:at.x,y:b.site.y+2,z:at.z})}
  }
 }
 private set(b:Barn,to:0|1){if(b.to!==to){if(to)this.solid(b.gate,undefined);else this.solid(undefined,b.gate)};b.to=to;b.open=to}
 reset(){for(const b of this.list)this.set(b,0);this.heard.length=0}
 /** The doors left open, by where the barn stands. */
 snapshot(){return this.list.filter(b=>b.to).map(b=>[Math.round(b.site.x),Math.round(b.site.z)])}
 restore(d:unknown){
  for(const e of Array.isArray(d)?d.slice(0,200):[]){const b=Array.isArray(e)&&this.list.find(b=>Math.round(b.site.x)===e[0]&&Math.round(b.site.z)===e[1]);if(b)this.set(b,1)}
 }
}
