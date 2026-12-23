import {lakes} from '../valley.ts'
import {campgrounds} from '../townPlans.ts'
import {height} from '../world.ts'
import type {Game} from './game.ts'
import type {Site} from '../valley.ts'
import {PART,type PartId} from './campsite.ts'

/** Nearest point of a lake's edge and how far it is; below zero out on the water. */
export function shoreOf(x:number,z:number){
 let best={x:0,z:0,d:Infinity}
 for(const l of lakes){
  if(l.name==='Bataklık'||l.rx<20)continue
  const dx=x-l.x,dz=z-l.z,n=Math.hypot(dx/l.rx,dz/l.rz)||1e-6,d=Math.hypot(dx,dz)*(1-1/n)
  if(d<best.d)best={x:l.x+dx/n,z:l.z+dz/n,d}
 }
 return best
}

type At={x:number,z:number}
const near=<T extends At>(l:Iterable<T>,p:At,ok:(t:T)=>boolean=()=>true)=>{
 let best:T|null=null,d=1e12
 for(const t of l){const e=(t.x-p.x)**2+(t.z-p.z)**2;if(e<d&&ok(t)){d=e;best=t}}
 return best
}
/** Where the step the player is at has its place: the mark on the map and in the world. Mirrored in guide.gd. */
export function guide(g:Game):{x:number,y:number,z:number}|null{
 const at=g.story.step?.step.at,c=g.camp,truck=g.chassis.translation(),me:At=g.walker?.feet()??truck
 if(!at)return null
 const sites=(id:(s:Site)=>boolean,r=90)=>near(c.things.near(me.x,me.z,r),me,id),drop=(p:At|null|undefined,up=1)=>p?{x:p.x,y:height(p.x,p.z)+up,z:p.z}:null
 switch(at){
  case 'metal':case 'brush':return drop(near(c.pickups,me,p=>p.kind===at&&!p.collected),.4)
  case 'trunk':{const t=c.trunkPoint(g.chassis);return {...t,y:t.y+.5}}
  case 'truck':return {x:truck.x,y:truck.y+1.5,z:truck.z}
  case 'shelter':{const s=c.shelter;if(!s.at)return null;const i=[0,1,2,3].find(i=>s.posts<4?!s.planted[i]:!s.tied[i])
   return i===undefined?drop(s.at,1.4):s.posts<4?drop(s.foot(i),.5):s.top(i)}
  case 'fire':return drop(near(c.fires,me),1.3)
  case 'lake':{const s=shoreOf(me.x,me.z);return s.d<4?null:drop(s,.6)}
  case 'axe':return drop(sites(s=>s.id==='chop_block'),1.1)
  case 'tree':return drop(sites(s=>/spruce|fir|pine|larch|birch|oak/.test(s.id)&&!c.fruitTrees.some(t=>t.x===s.x&&t.z===s.z),45),2.2)
  case 'log':return drop(sites(s=>s.id==='fallen_log'||s.id==='log_stack'),.9)
  case 'bough':return drop(sites(s=>s.id.startsWith('bough')),.9)
  case 'rack':return drop(near(c.racks,me,k=>!!k.own),1.9)
  case 'part':{const p=PART[g.story.step!.step.has as PartId],o=c.campsite;return o.at?drop(p?o.place(p):o.at,p?Math.min(2,p.h*.75):1.6):null}
  case 'pump':return drop(near(c.pumps,me),1.9)
  case 'board':return drop(near(c.boards,me),1.9)
  case 'shop':return drop(near(c.shops,me),1.9)
  case 'job':return drop(g.freight.target??near(c.boards,me),2)
  case 'summit':return drop({x:campgrounds[1][1],z:campgrounds[1][2]},2)
  case 'plot':return drop(near(g.land.plots,me,p=>p.state.owned)??near(g.land.plots,me),2)
 }
 return null
}
