// The small map (heading up, always beside the clock or the dash) and the full map: drag, pinch or
// wheel to look round, tap to put a mark down. The road route to the mark or the job is on both.
import {valley,roads,type Site} from '../valley.ts'
import {SIZE} from '../world.ts'
import type {Game} from '../simulation/game.ts'
import {FUEL} from '../simulation/fuel.ts'
import {RoadGraph} from './route.ts'
import {createMapView,heading,toScreen,toWorld,mx,my,type Eye,type Mark} from './mapView.ts'
import {campgrounds} from '../townPlans.ts'

type P={x:number,z:number}
type Q={x:number,y:number,z:number,w:number}
const metres=(m:number)=>m<950?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toFixed(m<9500?1:0)+' km'

export function createMap(el:(id:string)=>HTMLElement,_sites:Site[],game:Game,hooks:{open:()=>boolean,close:()=>void},signal:AbortSignal){
 const {camp,freight}=game
 const box=el('minimap'),small=el('map') as HTMLCanvasElement,ctx=small.getContext('2d')!
 const compact=document.body.classList.contains('mobile-ui'),view=createMapView()
 const dpr=()=>Math.min(2,devicePixelRatio||1)
 box.querySelector('.mapLayer')?.remove();document.getElementById('bigMap')?.remove()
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
  if(valley)campgrounds.forEach(([,x,z],i)=>out.push({x,z,kind:'camp',edge:i===0&&!own}))
  if(!freight.target)for(const o of freight.offers)out.push({x:o.from.x,z:o.from.z,kind:'offer'})
  else out.push({x:freight.target.x,z:freight.target.z,kind:'job',edge:true})
  if(game.walker){const t=game.chassis.translation();out.push({x:t.x,z:t.z,kind:'truck',edge:true})}
  if(game.guide)out.push({x:game.guide.x,z:game.guide.z,kind:'goal',edge:true})
  if(game.mark)out.push({...game.mark,kind:'pin',edge:true})
  return out
 }

 // --- Full map ---
 const big=document.createElement('div');big.id='bigMap';big.hidden=true
 big.innerHTML=`<canvas aria-label="Harita"></canvas><button type="button" class="mapClose" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
<div class="mapTools"><button type="button" data-z="1" aria-label="Yakınlaştır"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" data-z="-1" aria-label="Uzaklaştır"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button type="button" data-z="0" aria-label="Konumum"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div>
<div class="mapFoot"><span></span><button type="button" hidden>İşareti kaldır</button></div>`
 document.body.append(big)
 const canvas=big.querySelector('canvas')!,bctx=canvas.getContext('2d')!,foot=big.querySelector('.mapFoot span')!,clear=big.querySelector('.mapFoot button') as HTMLButtonElement
 // Metres in the middle and CSS pixels a metre.
 let cx=0,cz=0,zoom=1,goalZoom=1,anchor:[number,number]|null=null,dirty=true,raf=0
 const least=()=>Math.min(innerWidth,innerHeight)/SIZE*.98,most=5
 const eye=():Eye=>{const d=dpr();return {x:cx,z:cz,k:zoom*d,turn:0,cx:canvas.width/2,cy:canvas.height/2,w:canvas.width,h:canvas.height}}
 const hold=()=>{
  const a=Math.max(0,SIZE/2-innerWidth/2/zoom*.6),b=Math.max(0,SIZE/2-innerHeight/2/zoom*.6)
  cx=Math.max(-a,Math.min(a,cx));cz=Math.max(-b,Math.min(b,cz));dirty=true
 }
 /** Zooms about a point of the screen: the ground under the finger stays there. */
 const zoomTo=(k:number,px:number,py:number)=>{
  const d=dpr(),was=toWorld(eye(),px*d,py*d);zoom=Math.max(least(),Math.min(most,k))
  const now=toWorld(eye(),px*d,py*d);cx+=was.x-now.x;cz+=was.z-now.z;hold()
 }
 const render=()=>{
  if(big.hidden)return
  raf=requestAnimationFrame(render)
  if(Math.abs(goalZoom/zoom-1)>.002&&anchor)zoomTo(zoom*(goalZoom/zoom)**.28,...anchor);else if(!dirty)return
  dirty=false
  const d=dpr(),w=Math.round(innerWidth*d),h=Math.round(innerHeight*d)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const e=eye()
  guide(performance.now())
  view.paint(bctx,e,{marks:marks(),route:route?.points,d,small:false})
  const [x,y]=toScreen(e,me.x,me.z);view.me(bctx,x,y,way,d*1.15)
  foot.textContent=route?(game.mark?'İşaretin ':freight.target?'İş durağı ':'Görev ')+metres(route.length)+' yol':'Bir yere dokun, yol çizilsin'
  clear.hidden=!game.mark
 }
 const setMark=(p:P|null)=>{game.mark=p;routeKey='';dirty=true}
 const show=(open:boolean)=>{
  if(open===!big.hidden)return
  if(open&&!hooks.open())return
  big.hidden=!open;document.body.classList.toggle('big-map',open);touch.clear()
  if(open){cx=me.x;cz=me.z;zoom=goalZoom=Math.max(least(),Math.min(1.1,.75*Math.min(innerWidth,innerHeight)/500));hold();raf=requestAnimationFrame(render)}
  else{cancelAnimationFrame(raf);hooks.close()}
 }
 const touch=new Map<number,{x:number,y:number}>();let moved=0,downAt=0
 const opt={signal}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touch.size===1){moved=0;downAt=performance.now()}else moved=99;goalZoom=zoom},opt)
 canvas.addEventListener('pointermove',e=>{
  const t=touch.get(e.pointerId);if(!t)return
  const x=e.clientX,y=e.clientY
  if(touch.size===1){const a=toWorld(eye(),0,0),d=dpr(),b=toWorld(eye(),(x-t.x)*d,(y-t.y)*d);moved+=Math.hypot(x-t.x,y-t.y);if(moved>7){cx-=b.x-a.x;cz-=b.z-a.z;hold()}}
  else{
   const o=[...touch].find(([id])=>id!==e.pointerId)![1],before=Math.hypot(t.x-o.x,t.y-o.y)||1,after=Math.hypot(x-o.x,y-o.y)||1,d=dpr()
   const mid=toWorld(eye(),(t.x+o.x)/2*d,(t.y+o.y)/2*d);zoom=goalZoom=Math.max(least(),Math.min(most,zoom*after/before))
   const now=toWorld(eye(),(x+o.x)/2*d,(y+o.y)/2*d);cx+=mid.x-now.x;cz+=mid.z-now.z;hold()
  }
  t.x=x;t.y=y
 },opt)
 for(const name of ['pointerup','pointercancel'] as const)canvas.addEventListener(name,e=>{
  if(!touch.delete(e.pointerId)||name!=='pointerup'||touch.size||moved>7||performance.now()-downAt>600)return
  const d=dpr(),view=eye(),at=toWorld(view,e.clientX*d,e.clientY*d)
  if(game.mark){const [x,y]=toScreen(view,game.mark.x,game.mark.z);if(Math.hypot(x/d-e.clientX,y/d-12-e.clientY)<24){setMark(null);return}}
  // A tap on a sign means that place, not the grass beside it.
  let best:P|null=null,near=22
  for(const m of marks())if(m.kind!=='pin'&&m.kind!=='truck'){const [x,y]=toScreen(view,m.x,m.z),l=Math.hypot(x/d-e.clientX,y/d-e.clientY);if(l<near&&zoom>.5){near=l;best=m}}
  const lim=SIZE/2-6;setMark({x:Math.max(-lim,Math.min(lim,(best??at).x)),z:Math.max(-lim,Math.min(lim,(best??at).z))})
 },opt)
 canvas.addEventListener('wheel',e=>{e.preventDefault();anchor=[e.clientX,e.clientY];goalZoom=Math.max(least(),Math.min(most,goalZoom*Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*.0022)))},{passive:false,signal})
 for(const b of big.querySelectorAll<HTMLButtonElement>('[data-z]'))b.addEventListener('click',()=>{
  const z=Number(b.dataset.z);anchor=[innerWidth/2,innerHeight/2]
  if(z)goalZoom=Math.max(least(),Math.min(most,goalZoom*1.7**z));else{cx=me.x;cz=me.z;goalZoom=Math.max(1.4,goalZoom);hold()}
 },opt)
 big.querySelector('.mapClose')!.addEventListener('click',()=>show(false),opt)
 clear.addEventListener('click',()=>setMark(null),opt)
 box.addEventListener('click',()=>show(true),opt)
 addEventListener('resize',()=>{if(!big.hidden)hold()},opt)
 addEventListener('keydown',e=>{
  if(big.hidden)return
  if(e.code==='Escape'||e.code==='KeyM'){e.preventDefault();e.stopImmediatePropagation();show(false)}
  else if(e.code==='Equal'||e.code==='NumpadAdd'||e.code==='Minus'||e.code==='NumpadSubtract'){anchor=[innerWidth/2,innerHeight/2];goalZoom=Math.max(least(),Math.min(most,goalZoom*(e.code.includes('Add')||e.code==='Equal'?1.4:1/1.4)))}
  else if(e.code.startsWith('Arrow')){const k=90/zoom;cx+=(e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0)*k*Math.sign(mx(1));cz+=(e.code==='ArrowUp'?1:e.code==='ArrowDown'?-1:0)*k*-Math.sign(my(1));hold()}
 },{capture:true,signal})
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);big.remove()},{once:true})
 view.onReady(()=>{dirty=true})

 let last=0
 function draw(p:P,q:Q){
  me={x:p.x,z:p.z};way=heading(q)
  const now=performance.now()
  if(game.mark&&Math.hypot(game.mark.x-p.x,game.mark.z-p.z)<14)setMark(null)
  if(box.hidden||now-last<(compact?50:33))return
  last=now
  const d=dpr(),W=box.clientWidth,H=box.clientHeight,w=Math.round(W*d),h=Math.round(H*d)
  if(!w||!h)return
  if(small.width!==w||small.height!==h){small.width=w;small.height=h}
  guide(now)
  // About 260 m ahead of the player, a little less when small.
  const e:Eye={x:p.x,z:p.z,k:Math.max(.42,H/330)*d,turn:-way,cx:w/2,cy:h*.68,w,h}
  view.paint(ctx,e,{marks:marks().filter(m=>m.kind!=='wood'),route:route?.points,d,small:true})
  view.me(ctx,e.cx,e.cy,0,d*(compact?.75:.95))
  // North on the rim.
  const [nx,ny]=[Math.sin(-way),-Math.cos(-way)],m=11*d,t=Math.min(Math.abs(((nx>0?w-m:m)-e.cx)/(nx||1e-6)),Math.abs(((ny>0?h-m:m)-e.cy)/(ny||1e-6)))
  ctx.fillStyle='#1c2219';ctx.beginPath();ctx.arc(e.cx+nx*t,e.cy+ny*t,8*d,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font=`700 ${10*d}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('K',e.cx+nx*t,e.cy+ny*t+.5*d)
  dist.hidden=!route;if(route)dist.textContent=metres(route.length)
 }
 return Object.assign(draw,{show,toggle:()=>show(big.hidden),get open(){return !big.hidden}})
}
