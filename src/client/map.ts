// Mini-map: a tilted, heading-up view of the valley in a rounded glass panel (the map plane
// leans away like a 3D map), with the road route to the current job in pink, the distance
// left, a north marker on the rim and upright markers for jobs on offer and camp items.
import type RAPIER from '@dimforge/rapier3d-compat'
import {valley,roads,snowAt,type Site} from '../valley.ts'
import {roadX,surfaceAt,height,SIZE} from '../world.ts'
import type {CampSystem} from '../simulation/camp.ts'
import type {Freight} from '../simulation/freight.ts'
import {RoadGraph} from './route.ts'
import {towns,campgrounds} from '../townPlans.ts'

const TILT=52*Math.PI/180,PERSPECTIVE=520
const PINK='#ff4fa3'

type Blip={el:HTMLElement,x:number,z:number,edge:boolean}

export function createMap(el:(id:string)=>HTMLElement,sites:Site[]=[],camp?:CampSystem,freight?:Freight){
 void sites
 const box=el('minimap'),map=el('map') as HTMLCanvasElement
 const compact=document.body.classList.contains('mobile-ui')
 // Match the CSS plane and marker projection instead of cropping a desktop-sized canvas.
 const CANVAS=compact?360:700,VIEW=compact?260:410
 map.style.width=map.style.height=CANVAS+'px'
 const dpr=Math.min(2,devicePixelRatio||1)
 map.width=map.height=Math.round(CANVAS*dpr)
 const ctx=map.getContext('2d')!
 const mirror=valley?-1:1
 // World (x,z) to map metres: right = mirror·x, up = +z (canvas y = -z).
 const mx=(x:number)=>mirror*x,my=(z:number)=>-z

 // Base image, built a few rows at a time so start-up is not held up.
 // Phones build a quarter of the pixels: the shaded base costs five height samples per pixel.
 const N=valley?(compact?512:1024):300,base=document.createElement('canvas');base.width=base.height=N
 const bc=base.getContext('2d')!
 const img=bc.createImageData(N,N)
 const palette:Record<string,[number,number,number]>={water:[78,128,168],grass:[118,140,104],mud:[128,104,82],dirt:[160,146,118],gravel:[168,160,140],rock:[150,148,144],asphalt:[104,104,108],cobble:[122,116,110],snow:[222,230,236]}
 let row=0
 const wx=(px:number)=>mirror*((px+.5)/N-.5)*SIZE,wz=(py:number)=>(.5-(py+.5)/N)*SIZE
 const build=()=>{
  const until=performance.now()+6
  for(;row<N&&performance.now()<until;row++)for(let x=0;x<N;x++){
   const X=wx(x),Z=wz(row),s=surfaceAt(X,Z)
   const key=s!=='water'&&valley&&snowAt(X,Z)>.35?'snow':s
   const c=palette[key]??palette.grass
   // Soft hill shading, light from the north-west.
   const e=SIZE/N,dx=height(X+e,Z)-height(X-e,Z),dz=height(X,Z+e)-height(X,Z-e)
   const shade=s==='water'?1:Math.max(.78,Math.min(1.16,1+(-dx*mirror*.5+dz*.5)/(2*e)*.55))
   const i=(row*N+x)*4
   img.data[i]=c[0]*shade;img.data[i+1]=c[1]*shade;img.data[i+2]=c[2]*shade;img.data[i+3]=255
  }
  bc.putImageData(img,0,0)
  if(row<N)setTimeout(build,16)
 }
 // Roads on their own layer, ready at once (the ground fills in behind them).
 const lanes=document.createElement('canvas');lanes.width=lanes.height=N*2
 const roadsOn=()=>{
  const bc=lanes.getContext('2d')!
  const k=N*2/SIZE,P=(x:number,z:number):[number,number]=>[(mx(x)+SIZE/2)*k,(my(z)+SIZE/2)*k]
  bc.lineCap=bc.lineJoin='round'
  if(valley){
   for(const pass of [0,1])for(const r of roads){
    const w=(r.kind==='asphalt'?7:r.kind==='cobble'?5:4)*k
    bc.strokeStyle=pass?(r.kind==='asphalt'?'#f4f4f6':'#e2ddd0'):'#3d423e';bc.lineWidth=pass?w:w+3*k;bc.beginPath()
    for(let i=0;i<r.x.length;i+=2){const [x,y]=P(r.x[i],r.z[i]);i?bc.lineTo(x,y):bc.moveTo(x,y)}
    bc.stroke()
   }
  }else{
   bc.strokeStyle='#e9e9ec';bc.lineWidth=7*k;bc.beginPath()
   for(let i=0;i<=N;i++){const z=(.5-i/N)*SIZE,[x,y]=P(roadX(z),z);i?bc.lineTo(x,y):bc.moveTo(x,y)}
   bc.stroke()
  }
 }
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const o=(i*N+j)*4;img.data[o]=118;img.data[o+1]=140;img.data[o+2]=104;img.data[o+3]=255}
 roadsOn()
 build()

 const graph=valley?new RoadGraph(roads):null
 let route:{points:[number,number][],length:number}|undefined,routeKey='',routeAt=0

 // Upright markers and labels live in screen space above the tilted plane.
 box.querySelector('.mapLayer')?.remove()
 const layer=document.createElement('div');layer.className='mapLayer';box.append(layer)
 const north=document.createElement('b');north.className='mapNorth';north.textContent='N'
 const me=document.createElement('i');me.className='mapMe'
 const dist=document.createElement('span');dist.className='mapDist';dist.hidden=true
 layer.append(north,me,dist)
 const blips=new Map<string,Blip>()
 const blip=(id:string,cls:string,text:string,x:number,z:number,edge=false)=>{
  let b=blips.get(id)
  if(!b){const e=document.createElement('em');layer.append(e);b={el:e,x,z,edge};blips.set(id,b)}
  b.el.className='mapBlip '+cls;if(b.el.textContent!==text)b.el.textContent=text
  b.x=x;b.z=z;b.edge=edge
  return b
 }

 // Full map: tap the mini-map to see the whole valley, north up, with the route, jobs and plots.
 const big=document.createElement('div');big.id='bigMap';big.hidden=true
 big.innerHTML='<canvas></canvas><small>Kapatmak için dokun</small>'
 document.body.append(big)
 const bigCanvas=big.querySelector('canvas')!,bctx=bigCanvas.getContext('2d')!
 let bigAt=0
 const setBig=(open:boolean)=>{big.hidden=!open;bigAt=0;document.body.classList.toggle('big-map',open)}
 box.addEventListener('click',()=>setBig(true))
 big.addEventListener('click',()=>setBig(false))
 addEventListener('keydown',e=>{if(e.code==='Escape'&&!big.hidden)setBig(false)})
 function drawBig(p:{x:number,z:number},yaw:number,now:number){
  if(now-bigAt<200)return
  bigAt=now
  const side=Math.floor(Math.min(innerWidth,innerHeight)*.92),r=Math.min(2,devicePixelRatio||1)
  if(bigCanvas.width!==side*r){bigCanvas.width=bigCanvas.height=side*r;bigCanvas.style.width=bigCanvas.style.height=side+'px'}
  const k=side*r/SIZE,P=(x:number,z:number):[number,number]=>[(mx(x)+SIZE/2)*k,(my(z)+SIZE/2)*k]
  bctx.setTransform(1,0,0,1,0,0)
  bctx.imageSmoothingEnabled=true
  bctx.drawImage(base,0,0,side*r,side*r);bctx.drawImage(lanes,0,0,side*r,side*r)
  const dot=(x:number,z:number,c:string,rad:number)=>{const [a,b]=P(x,z);bctx.fillStyle=c;bctx.strokeStyle='#14201b';bctx.lineWidth=2*r;bctx.beginPath();bctx.arc(a,b,rad*r,0,7);bctx.fill();bctx.stroke()}
  if(route){
   bctx.strokeStyle=PINK;bctx.lineWidth=4*r;bctx.lineCap=bctx.lineJoin='round';bctx.beginPath()
   route.points.forEach(([x,z],i)=>{const [a,b]=P(x,z);i?bctx.lineTo(a,b):bctx.moveTo(a,b)})
   bctx.stroke()
  }
  if(freight){
   for(const d of freight.depots)dot(d.x,d.z,'#f2c94c',5)
   const stop=freight.target
   if(stop)dot(stop.x,stop.z,PINK,8)
   else for(const o of freight.offers)dot(o.from.x,o.from.z,'#f2994a',7)
  }
  if(camp?.land)for(const pl of camp.land.plots)dot(pl.x,pl.z,pl.state.owned?'#7fd18b':'#e9e2c8',pl.state.owned?7:4)
  if(camp){camp.fountains.forEach(f=>dot(f.x,f.z,'#4fa3e0',3));camp.shops.forEach(sh=>dot(sh.x,sh.z,'#c58cff',6));camp.tents.forEach(t=>dot(t.x,t.z,'#9fc3e6',4));camp.fires.forEach(f=>dot(f.x,f.z,f.lit?'#ff8a3d':'#9a8a7a',4))}
  // Names above their places; camps in a lighter weight.
  if(valley){
   bctx.textAlign='center';bctx.lineJoin='round';bctx.strokeStyle='#14201bcc';bctx.lineWidth=3*r
   const name=(t:string,x:number,z:number,px:number,weight:number)=>{
    const [a,b]=P(x,z);bctx.font=`${weight} ${px*r}px system-ui`
    // Keep names off the map's rim.
    const half=bctx.measureText(t).width/2+4*r,X=Math.max(half,Math.min(side*r-half,a))
    bctx.strokeText(t,X,b-11*r);bctx.fillText(t,X,b-11*r)
   }
   const size=side<520?10:13
   bctx.fillStyle='#e6ecd9';for(const [t,x,z] of campgrounds)if(t!=='Çamlıgöl Kampı')name(t,x,z,size-2,500)
   bctx.fillStyle='#fff';for(const t of towns)name(t.name,t.x,t.z,size,700)
  }
  // Player: an arrow along the heading.
  const [a,b]=P(p.x,p.z)
  bctx.save();bctx.translate(a,b);bctx.rotate(yaw)
  bctx.fillStyle='#fff';bctx.strokeStyle='#14201b';bctx.lineWidth=2.5*r;bctx.beginPath()
  bctx.moveTo(0,-13*r);bctx.lineTo(9*r,10*r);bctx.lineTo(0,5*r);bctx.lineTo(-9*r,10*r);bctx.closePath();bctx.fill();bctx.stroke()
  bctx.restore()
  bctx.fillStyle='#fff';bctx.font=`bold ${14*r}px system-ui`;bctx.textAlign='center';bctx.fillText('N',side*r/2,18*r)
 }

 let last=0
 return function drawMap(p:RAPIER.Vector|{x:number,y:number,z:number},q:RAPIER.Rotation|{x:number,y:number,z:number,w:number}){
  const now=performance.now()
  if(!big.hidden){
   const fx=2*(q.x*q.z+q.w*q.y),fz=1-2*(q.x*q.x+q.y*q.y)
   drawBig(p,Math.atan2(mx(fx),-my(fz)),now)
  }
  if(box.hidden)return
  if(now-last<(compact?50:33))return
  last=now
  const W=box.clientWidth,H=box.clientHeight
  // Heading: forward of the truck (or walker) on the map, rotated to point up.
  const fx=2*(q.x*q.z+q.w*q.y),fz=1-2*(q.x*q.x+q.y*q.y)
  const yaw=Math.atan2(mx(fx),-my(fz))
  const ox=W/2,oy=H*(compact?.65:.72)
  map.style.left=ox-CANVAS/2+'px';map.style.top=oy-CANVAS/2+'px'
  const scale=CANVAS/2/VIEW*dpr
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,map.width,map.height)
  ctx.setTransform(scale,0,0,scale,map.width/2,map.height/2)
  ctx.rotate(-yaw)
  ctx.translate(-mx(p.x),-my(p.z))
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(base,-SIZE/2,-SIZE/2,SIZE,SIZE)
  ctx.drawImage(lanes,-SIZE/2,-SIZE/2,SIZE,SIZE)

  // Route to the job's next stop (pick-up or drop-off), refreshed every second.
  const stop=freight?.target
  if(stop){
   const key=stop.x+','+stop.z
   if(key!==routeKey||now-routeAt>1000){
    route=graph?graph.route(p.x,p.z,stop.x,stop.z):{points:[[p.x,p.z],[stop.x,stop.z]],length:Math.hypot(stop.x-p.x,stop.z-p.z)}
    routeKey=key;routeAt=now
   }
   const pts=route!.points
   ctx.lineCap=ctx.lineJoin='round'
   for(const [w,c] of [[9,'#ff4fa355'],[5,PINK]] as [number,string][]){
    ctx.strokeStyle=c;ctx.lineWidth=w/scale*dpr;ctx.beginPath()
    ctx.moveTo(mx(p.x),my(p.z))
    for(let i=1;i<pts.length;i++)ctx.lineTo(mx(pts[i][0]),my(pts[i][1]))
    ctx.stroke()
   }
  }else route=undefined

  // Projection of a world point through the canvas rotation and the CSS tilt.
  const project=(x:number,z:number)=>{
   const dx=mx(x)-mx(p.x),dy=my(z)-my(p.z),c=Math.cos(-yaw),s=Math.sin(-yaw)
   const u=(dx*c-dy*s)*CANVAS/2/VIEW,v=(dx*s+dy*c)*CANVAS/2/VIEW
   const zz=v*Math.sin(TILT)
   // Behind the eye of the tilted plane: give the flat direction, far outside the panel.
   if(zz>PERSPECTIVE*.7){const l=Math.hypot(u,v*Math.cos(TILT))||1;return [ox+u/l*1e4,oy+v*Math.cos(TILT)/l*1e4] as const}
   const k=PERSPECTIVE/(PERSPECTIVE-zz)
   return [ox+u*k,oy+v*Math.cos(TILT)*k] as const
  }
  const place=(b:Blip)=>{
   let [x,y]=project(b.x,b.z)
   const m=14,inside=x>m&&x<W-m&&y>m&&y<H-m
   if(!inside){
    if(!b.edge){b.el.style.display='none';return}
    // Clamp along the ray from the player to the panel edge.
    const dx=x-ox,dy=y-oy,t=Math.min(Math.abs((dx>0?W-m-ox:m-ox)/(dx||1e-6)),Math.abs((dy>0?H-m-oy:m-oy)/(dy||1e-6)))
    x=ox+dx*t;y=oy+dy*t
   }
   b.el.style.display='';b.el.style.transform=`translate(${x}px,${y}px)`
   b.el.classList.toggle('edge',!inside)
  }
  const seen=new Set<string>()
  const show=(id:string,cls:string,text:string,x:number,z:number,edge=false)=>{seen.add(id);place(blip(id,cls,text,x,z,edge))}
  if(freight){
   if(stop)show('target','target','',stop.x,stop.z,true)
   else for(const o of freight.offers)show('offer:'+o.from.name,'offer','',o.from.x,o.from.z,true)
   for(const d of freight.depots)if(d!==stop)show('depot:'+d.name,'depot','',d.x,d.z)
  }
  if(camp?.land){
   // Owned plots show at the panel edge so the way home is never lost; plots for sale only nearby.
   let near='',nd=1e9
   for(const pl of camp.land.plots)if(!pl.state.owned){const d=Math.hypot(pl.x-p.x,pl.z-p.z);if(d<nd){nd=d;near=pl.id}}
   for(const pl of camp.land.plots){
    const own=pl.state.owned
    show(pl.id,own?(pl.state.stage>=4?'plot home':'plot owned'):'plot sale',own?'':'₺',pl.x,pl.z,own||pl.id===near)
   }
  }
  if(camp){
   camp.tents.forEach((t,i)=>show('tent'+i,'tent','',t.x,t.z))
   camp.fires.forEach((f,i)=>show('fire'+i,f.lit?'fire lit':'fire','',f.x,f.z))
  }
  for(const [id,b] of blips)if(!seen.has(id)){b.el.remove();blips.delete(id)}

  // North marker on the rim, distance to the stop above the panel.
  const [nx,ny]=project(p.x,p.z+VIEW*3)
  {const dx=nx-ox,dy=ny-oy,m=12,t=Math.min(Math.abs((dx>0?W-m-ox:m-ox)/(dx||1e-6)),Math.abs((dy>0?H-m-oy:m-oy)/(dy||1e-6)))
   north.style.transform=`translate(${ox+dx*t}px,${oy+dy*t}px)`}
  me.style.transform=`translate(${ox}px,${oy}px)`
  dist.hidden=!route
  if(route){const m=route.length;dist.textContent=m<950?Math.round(m/10)*10+' m':(m/1000).toFixed(m<9500?1:0)+' km'}
 }
}
