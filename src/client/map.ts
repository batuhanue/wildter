// The small map: heading up, always beside the clock or the dash. The full one is in bigMap.ts; marks and
// the road to the goal are worked out here for both.
import {valley,roads,type Site} from '../valley.ts'
import type {Game} from '../simulation/game.ts'
import {FUEL} from '../simulation/fuel.ts'
import {RoadGraph} from './route.ts'
import {createMapView,heading,type Eye,type Mark} from './mapView.ts'
import {createBigMap} from './bigMap.ts'
import type {Overview} from './overview.ts'
import {campgrounds} from '../townPlans.ts'

type P={x:number,z:number}
type Q={x:number,y:number,z:number,w:number}
const metres=(m:number)=>m<950?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toFixed(m<9500?1:0)+' km'

export function createMap(el:(id:string)=>HTMLElement,_sites:Site[],game:Game,hooks:{open:()=>boolean,close:()=>void},signal:AbortSignal,overview:Overview|null=null){
 const {camp,freight}=game
 const box=el('minimap'),small=el('map') as HTMLCanvasElement,ctx=small.getContext('2d')!
 const compact=document.body.classList.contains('mobile-ui'),view=createMapView()
 const dpr=()=>devicePixelRatio||1
 box.querySelector('.mapLayer')?.remove();
 const dist=document.createElement('span');dist.className='mapDist mapLayer';dist.hidden=true;box.append(dist)

 const graph=valley?new RoadGraph(roads):null
 let me:P={x:0,z:0},way=0,route:{points:[number,number][],length:number}|undefined,routeKey='',routeAt=0
 const goal=():P|undefined=>game.mark??freight.target??(game.guide&&Math.hypot(game.guide.x-me.x,game.guide.z-me.z)>90?game.guide:undefined)
 function guide(now:number){
  const g=goal()
  if(!g){route=undefined;return}
  const key=g.x+','+g.z
  if(key===routeKey&&route&&now-routeAt<1000)return
  route=graph?graph.route(me.x,me.z,g.x,g.z):{points:[[me.x,me.z],[g.x,g.z]],length:Math.hypot(g.x-me.x,g.z-me.z)}
  routeKey=key;routeAt=now
 }
 function marks():Mark[]{
  const out:Mark[]=[]
  for(const f of camp.fountains)out.push({...f,kind:'water'})
  for(const k of camp.racks)out.push({x:k.x,z:k.z,kind:'wood'})
  for(const d of freight.depots)out.push({x:d.x,z:d.z,kind:'depot'})
  for(const s of camp.shops)out.push({x:s.x,z:s.z,kind:'shop'})
  // Low on diesel: the nearest pump stays on the small map's edge.
  {const low=game.fuel.tank<FUEL.reserve,far=(s:P)=>Math.hypot(s.x-me.x,s.z-me.z),l=[...camp.pumps].sort((a,b)=>far(a)-far(b));l.forEach((s,i)=>out.push({x:s.x,z:s.z,kind:'fuel',edge:low&&!i}))}
  let near='',nd=1e9
  for(const p of camp.land?.plots??[])if(!p.state.owned){const d=Math.hypot(p.x-me.x,p.z-me.z);if(d<nd){nd=d;near=p.id}}
  for(const p of camp.land?.plots??[])out.push({x:p.x,z:p.z,kind:p.state.owned?'home':'sale',edge:p.state.owned||p.id===near})
  for(const t of camp.tents)if(!t.fixed)out.push({x:t.x,z:t.z,kind:'tent'})
  for(const f of camp.fires)if(f.lit)out.push({x:f.x,z:f.z,kind:'fire'})
  // The first camp is the player's own, until they found one themselves.
  const own=camp.campsite.at
  if(own)out.push({x:own.x,z:own.z,kind:'camp',edge:true})
  if(valley)campgrounds.forEach(([name,x,z],i)=>out.push({x,z,name,kind:'camp',edge:i===0&&!own}))
  if(!freight.target)for(const o of freight.offers)out.push({x:o.from.x,z:o.from.z,kind:'offer'})
  else out.push({x:freight.target.x,z:freight.target.z,kind:'job',edge:true})
  if(game.walker){const t=game.chassis.translation();out.push({x:t.x,z:t.z,kind:'truck',edge:true})}
  if(game.guide)out.push({x:game.guide.x,z:game.guide.z,kind:'goal',edge:true})
  if(game.mark)out.push({...game.mark,kind:'pin',edge:true})
  return out
 }

 const setMark=(p:P|null)=>{game.mark=p;routeKey=''}
 const big=createBigMap({view,overview,marks,me:()=>({...me,way}),mark:()=>game.mark,setMark,...hooks,
  route(){guide(performance.now());return route&&{points:route.points,text:(game.mark?'İşaretin ':freight.target?'İş durağı ':'Görev ')+metres(route.length)+' yol'}}},signal)
 box.addEventListener('click',()=>big.show(true),{signal})

 let last=0,drawn:number[]=[],shown='',drew:typeof route
 view.onReady(()=>{drawn=[]})
 function draw(p:P,q:Q){
  me={x:p.x,z:p.z};way=heading(q)
  const now=performance.now()
  if(game.mark&&Math.hypot(game.mark.x-p.x,game.mark.z-p.z)<14)setMark(null)
  if(box.hidden||now-last<(compact?50:33))return
  last=now
  const d=dpr(),W=box.clientWidth,H=box.clientHeight,w=Math.round(W*d),h=Math.round(H*d)
  if(!w||!h)return
  if(small.width!==w||small.height!==h){small.width=w;small.height=h;drawn=[]}
  guide(now)
  // About 260 m ahead of the player, a little less when small.
  const e:Eye={x:p.x,z:p.z,k:Math.max(.42,H/330)*d,turn:-way,cx:w/2,cy:h*.68,w,h}
  // Standing still, the same map again: leave the one that is there (a twentieth of a pixel is the same place).
  const list=marks().filter(m=>m.kind!=='wood'),what=list.map(m=>m.kind+Math.round(m.x*20)+','+Math.round(m.z*20)+m.edge).join(),where=[p.x*e.k,p.z*e.k,Math.sin(way)*h,Math.cos(way)*h]
  if(what===shown&&route===drew&&drawn.length&&where.every((v,i)=>Math.abs(v-drawn[i])<.05))return
  drawn=where;shown=what;drew=route
  view.paint(ctx,e,{marks:list,route:route?.points,d,small:true})
  view.me(ctx,e.cx,e.cy,0,d*(compact?.75:.95))
  // North on the rim.
  const [nx,ny]=[Math.sin(-way),-Math.cos(-way)],m=11*d,t=Math.min(Math.abs(((nx>0?w-m:m)-e.cx)/(nx||1e-6)),Math.abs(((ny>0?h-m:m)-e.cy)/(ny||1e-6)))
  ctx.fillStyle='#1c2219';ctx.beginPath();ctx.arc(e.cx+nx*t,e.cy+ny*t,8*d,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font=`700 ${10*d}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('K',e.cx+nx*t,e.cy+ny*t+.5*d)
  dist.hidden=!route;if(route)dist.textContent=metres(route.length)
 }
 return Object.assign(draw,{big})
}
