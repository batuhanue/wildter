// One way to draw the valley's map, used by the small map and the full one. Ground, roads, route and
// markers all go through the same transform, so nothing can slide against anything else.
import {valley,roads} from '../valley.ts'
import {roadX,SIZE} from '../world.ts'
import {towns,campgrounds} from '../townPlans.ts'

export type Mark={x:number,z:number,kind:'job'|'offer'|'depot'|'pin'|'truck'|'camp'|'tent'|'fire'|'shop'|'water'|'wood'|'sale'|'home'|'fuel'|'goal',edge?:boolean,name?:string}
export type Eye={x:number,z:number,/** pixels a metre */k:number,/** map turned by, radians */turn:number,/** where the eye is on the canvas */cx:number,cy:number,w:number,h:number}
export const PINK='#ff4fa3'
const mirror=valley?-1:1
/** Right and down on the map, metres. */
export const mx=(x:number)=>mirror*x,my=(z:number)=>-z
export const heading=(q:{x:number,y:number,z:number,w:number})=>Math.atan2(mx(2*(q.x*q.z+q.w*q.y)),1-2*(q.x*q.x+q.y*q.y))
export function toScreen(e:Eye,x:number,z:number):[number,number]{
 const a=(mx(x)-mx(e.x))*e.k,b=(my(z)-my(e.z))*e.k,c=Math.cos(e.turn),s=Math.sin(e.turn)
 return [e.cx+a*c-b*s,e.cy+a*s+b*c]
}
export function toWorld(e:Eye,px:number,py:number):{x:number,z:number}{
 const a=(px-e.cx)/e.k,b=(py-e.cy)/e.k,c=Math.cos(e.turn),s=Math.sin(e.turn)
 return {x:e.x+mirror*(a*c+b*s),z:e.z-(b*c-a*s)}
}
const FILL:Record<Mark['kind'],string>={job:PINK,offer:'#f2a24a',depot:'#8f7a55',pin:'#e8503f',truck:'#3d4a3a',camp:'#5d7a48',tent:'#7f9a68',fire:'#e2762f',shop:'#8a5fb0',water:'#3f82b5',wood:'#8a6340',sale:'#cfae5a',home:'#4f8d4a',fuel:'#b5452f',goal:'#f2a24a'}
// Which marks are worth showing from how far out (pixels a metre).
const FROM:Partial<Record<Mark['kind'],number>>={water:.8,wood:1.3,tent:.4,fire:.4,sale:.3,depot:.22}

export function createMapView(){
 // Shaded ground with contour lines, painted ahead of time (tools/godot/ui.mjs).
 const listeners=new Set<()=>void>(),base=new Image();let drawn=false
 if(valley){base.onload=()=>{drawn=true;for(const f of listeners)f()};base.src='/map.webp'}
 // Roads as paths in map metres: sharp however far in the map is.
 const lines:{path:Path2D,width:number,main:boolean}[]=[]
 if(valley)for(const r of roads){
  const path=new Path2D()
  for(let i=0;i<r.x.length;i+=2)i?path.lineTo(mx(r.x[i]),my(r.z[i])):path.moveTo(mx(r.x[i]),my(r.z[i]))
  path.lineTo(mx(r.x[r.x.length-1]),my(r.z[r.z.length-1]))
  lines.push({path,width:r.kind==='asphalt'?8:r.kind==='cobble'?6:4.5,main:r.kind==='asphalt'})
 }else{const path=new Path2D();for(let z=-SIZE/2;z<=SIZE/2;z+=4)path.lineTo(mx(roadX(z)),my(z));lines.push({path,width:7,main:true})}
 // The small map blits roads drawn once; stroking the whole network thirty times a second is not free.
 const lanes=document.createElement('canvas');lanes.width=lanes.height=2048
 const strokes=(c:CanvasRenderingContext2D,k:number)=>{
  c.lineCap=c.lineJoin='round'
  for(const pass of [0,1])for(const l of lines){const w=Math.max(l.width,(l.main?2.6:1.7)/k);c.strokeStyle=pass?(l.main?'#e39a3c':l.width>5?'#d8cba6':'#c9b88c'):'#33392a';c.lineWidth=pass?w:w+Math.min(3,2/k);c.stroke(l.path)}
 }
 {const c=lanes.getContext('2d')!,k=2048/SIZE;c.setTransform(k,0,0,k,1024,1024);strokes(c,k*1.6)}

 function icon(c:CanvasRenderingContext2D,m:Mark,x:number,y:number,r:number){
  c.save();c.translate(x,y)
  c.lineJoin=c.lineCap='round'
  if(m.kind==='pin'){
   c.fillStyle=FILL.pin;c.strokeStyle='#fff';c.lineWidth=r*.2;c.beginPath();c.arc(0,-r*1.5,r*.95,Math.PI*.85,Math.PI*.15);c.lineTo(0,0);c.closePath();c.fill();c.stroke()
   c.fillStyle='#fff';c.beginPath();c.arc(0,-r*1.5,r*.34,0,7);c.fill();c.restore();return
  }
  if(m.kind==='goal'){
   c.rotate(Math.PI/4);const u=r*.72;c.fillStyle=FILL.goal;c.strokeStyle='#2a2115';c.lineWidth=r*.26;c.beginPath();c.rect(-u,-u,u*2,u*2);c.stroke();c.fill();c.restore();return
  }
  c.fillStyle=FILL[m.kind];c.strokeStyle='#f6f1e2';c.lineWidth=r*.2;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.stroke()
  c.fillStyle='#f6f1e2';c.strokeStyle='#f6f1e2';c.lineWidth=r*.2;const u=r*.5;c.beginPath()
  switch(m.kind){
   case 'camp':case 'tent':c.moveTo(0,-u);c.lineTo(u*1.15,u*.8);c.lineTo(-u*1.15,u*.8);c.closePath();c.fill();break
   case 'water':c.moveTo(0,-u*1.2);c.quadraticCurveTo(u*1.5,u*.5,0,u);c.quadraticCurveTo(-u*1.5,u*.5,0,-u*1.2);c.fill();break
   case 'fire':c.moveTo(0,-u*1.2);c.quadraticCurveTo(u*1.6,u*.2,u*.4,u);c.lineTo(-u*.4,u);c.quadraticCurveTo(-u*1.4,0,0,-u*1.2);c.fill();break
   case 'shop':c.rect(-u*.9,-u*.3,u*1.8,u*1.2);c.fill();c.beginPath();c.arc(0,-u*.3,u*.5,Math.PI,0);c.stroke();break
   case 'fuel':c.rect(-u*.9,-u,u*1.15,u*1.9);c.fill();c.fillStyle=FILL.fuel;c.fillRect(-u*.62,-u*.7,u*.6,u*.55);c.beginPath();c.moveTo(u*.25,-u*.1);c.lineTo(u*.55,-u*.1);c.lineTo(u*.55,u*.6);c.lineTo(u,u*.6);c.lineTo(u,-u*.6);c.stroke();break
   case 'home':c.moveTo(0,-u*1.1);c.lineTo(u*1.1,0);c.lineTo(u*.75,0);c.lineTo(u*.75,u);c.lineTo(-u*.75,u);c.lineTo(-u*.75,0);c.lineTo(-u*1.1,0);c.closePath();c.fill();break
   case 'truck':c.rect(-u*.6,-u*1.1,u*1.2,u*2.2);c.fill();c.fillStyle=FILL.truck;c.fillRect(-u*.38,-u*.45,u*.76,u*.45);break
   case 'sale':c.font=`700 ${r*1.15}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText('₺',0,r*.06);break
   default:for(const o of [-1,0,1]){c.moveTo(-u,o*u*.7);c.lineTo(u,o*u*.7)}c.stroke()
  }
  c.restore()
 }
 return {
  onReady(f:()=>void){listeners.add(f)},
  /** Everything but the player, in canvas pixels; `d` is the device pixel ratio. */
  paint(c:CanvasRenderingContext2D,e:Eye,o:{marks:Mark[],route?:[number,number][],d:number,small:boolean}){
   const {d,small}=o,r=(small?8:11)*d
   c.setTransform(1,0,0,1,0,0);c.fillStyle='#46503a';c.fillRect(0,0,e.w,e.h)
   const co=Math.cos(e.turn)*e.k,si=Math.sin(e.turn)*e.k
   const plane=()=>c.setTransform(co,si,-si,co,e.cx-mx(e.x)*co+my(e.z)*si,e.cy-mx(e.x)*si-my(e.z)*co)
   plane();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
   if(drawn)c.drawImage(base,-SIZE/2,-SIZE/2,SIZE,SIZE)
   if(small)c.drawImage(lanes,-SIZE/2,-SIZE/2,SIZE,SIZE);else strokes(c,e.k/d)
   if(o.route){
    c.lineCap=c.lineJoin='round'
    for(const [w,col] of [[small?6.5:8,'#7a1f4a'],[small?4:5,PINK]] as [number,string][]){
     c.strokeStyle=col;c.lineWidth=w*d/e.k;c.beginPath();o.route.forEach(([x,z],i)=>i?c.lineTo(mx(x),my(z)):c.moveTo(mx(x),my(z)));c.stroke()
    }
   }
   c.setTransform(1,0,0,1,0,0)
   if(!small&&valley){
    // Names of towns and camps; a dark edge keeps them readable on snow and on forest.
    c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';c.strokeStyle='#1c2219d9'
    const text=(t:string,x:number,z:number,px:number,weight:number,fill:string,off:number)=>{const [a,b]=toScreen(e,x,z);if(a<-90*d||b<-30*d||a>e.w+90*d||b>e.h+40*d)return;c.font=`${weight} ${px*d}px system-ui`;c.lineWidth=3.4*d;c.strokeText(t,a,b+off*d);c.fillStyle=fill;c.fillText(t,a,b+off*d)}
    if(e.k/d>.24)for(const [t,x,z] of campgrounds)text(t,x,z,12,600,'#e9ecd8',27)
    for(const t of towns)text(t.name,t.x,t.z,e.k/d>.6?18:14,700,'#fff',-18)
   }
   const pad=small?11*d:0
   for(const m of o.marks){
    if(!small&&e.k/d<(FROM[m.kind]??0))continue
    let [x,y]=toScreen(e,m.x,m.z),s=1
    if(x<pad||y<pad||x>e.w-pad||y>e.h-pad){
     if(!m.edge||!small)continue
     const a=x-e.cx,b=y-e.cy,t=Math.min(Math.abs(((a>0?e.w-pad:pad)-e.cx)/(a||1e-6)),Math.abs(((b>0?e.h-pad:pad)-e.cy)/(b||1e-6)));x=e.cx+a*t;y=e.cy+b*t;s=.8
     if(m.kind==='pin')y+=r
    }
    icon(c,m,x,y,r*s*(m.kind==='tent'||m.kind==='water'||m.kind==='wood'||m.kind==='depot'||m.kind==='sale'?.8:1))
   }
  },
  me(c:CanvasRenderingContext2D,x:number,y:number,turn:number,s:number){
   c.save();c.translate(x,y);c.rotate(turn);c.fillStyle='#fff';c.strokeStyle='#1c2219';c.lineWidth=2.2*s;c.lineJoin='round'
   c.beginPath();c.moveTo(0,-11*s);c.lineTo(8*s,8.5*s);c.lineTo(0,4.5*s);c.lineTo(-8*s,8.5*s);c.closePath();c.stroke();c.fill();c.restore()
  }
 }
}
