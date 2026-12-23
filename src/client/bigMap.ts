// The full map: the living valley from above (overview.ts) with pins, the road to the goal and the player on
// it. Drag, wheel or pinch to look round, twist or drag with the right button to turn, tap to put a mark
// down. Where there is no graphics card to draw the valley, the painted sheet of mapView.ts stands in.
import {valley,lakes} from '../valley.ts'
import {SIZE} from '../world.ts'
import {towns} from '../townPlans.ts'
import {toScreen,toWorld,FILL,type Eye,type Mark,type MapView} from './mapView.ts'
import {frameCap} from './quality.ts'
import type {Gaze,Overview} from './overview.ts'

type P={x:number,z:number}
export type Source={
 view:MapView,overview:Overview|null
 marks:()=>Mark[]
 /** Works out the way to the goal and gives it back; `text` says what lies at its end. */
 route:()=>{points:[number,number][],text:string}|undefined
 me:()=>{x:number,z:number,/** compass way, clockwise from north */way:number}
 mark:()=>P|null,setMark:(p:P|null)=>void
 open:()=>boolean,close:()=>void
}
// What is called by its name, in the order it gets room on the screen, and from how near (pixels a metre).
const NAMED:Partial<Record<Mark['kind'],[string,number]>>={goal:['Görev',0],job:['Teslimat',0],pin:['',0],truck:['Araç',0],camp:['Kamp',0],home:['Arsam',0],town:['',0],lake:['',.3],fuel:['Yakıt',.9],shop:['Market',1.4],offer:['İş',1.4],depot:['Kereste',2.2]}
const ORDER=Object.keys(NAMED)
/** Everyday things: a small round sign, only when close enough to walk there. */
const NEAR:Partial<Record<Mark['kind'],number>>={sale:.55,fire:1.1,tent:1.1,water:1.6,wood:4.5}

export function createBigMap(o:Source,signal:AbortSignal){
 const {view,overview}=o
 document.getElementById('bigMap')?.remove()
 const big=document.createElement('div');big.id='bigMap';big.hidden=true;big.classList.toggle('live',!!overview)
 big.innerHTML=`<canvas aria-label="Harita"></canvas><button type="button" class="mapClose" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
<div class="mapTools"><button type="button" data-z="n" aria-label="Kuzeye çevir" hidden><svg viewBox="0 0 24 24"><path d="M12 3l4 9H8z" fill="#f0a33c" stroke="none"/><path d="M12 21l-4-9h8z" fill="currentColor" stroke="none"/></svg></button><button type="button" data-z="1" aria-label="Yakınlaştır"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" data-z="-1" aria-label="Uzaklaştır"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button type="button" data-z="0" aria-label="Konumum"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div>
<div class="mapFoot"><span></span><button type="button" hidden>İşareti kaldır</button></div>`
 document.body.append(big)
 const canvas=big.querySelector('canvas')!,c=canvas.getContext('2d')!,foot=big.querySelector('.mapFoot span') as HTMLElement,clear=big.querySelector('.mapFoot button') as HTMLButtonElement,needle=big.querySelector('[data-z=n]') as HTMLButtonElement
 const dpr=()=>devicePixelRatio||1
 const g:Gaze={x:0,z:0,zoom:1,turn:0}
 let goalZoom=1,goalTurn:number|null=null,fly:P|null=null,anchor:[number,number]|null=null,raf=0,last=0,stirred=0
 // --- The painted sheet, seen through the same eye as the valley. ---
 const eye=():Eye=>{const d=dpr();return {x:g.x,z:g.z,k:g.zoom*d,turn:0,cx:canvas.width/2,cy:canvas.height/2,w:canvas.width,h:canvas.height}}
 const project=(x:number,z:number,y?:number):[number,number]=>{if(overview)return overview.project(x,z,y);const d=dpr(),[a,b]=toScreen(eye(),x,z);return [a/d,b/d]}
 const pick=(x:number,y:number,flat=false):P=>overview?overview.pick(x,y,flat):toWorld(eye(),x*dpr(),y*dpr())
 const least=()=>overview?Math.min(innerWidth/SIZE,innerHeight/SIZE/.8)*.98:Math.min(innerWidth,innerHeight)/SIZE*.98,most=()=>overview?10:5
 const stir=()=>{stirred=performance.now()}
 const hold=()=>{
  const a=Math.max(0,SIZE/2-innerWidth/2/g.zoom*.6),b=Math.max(0,SIZE/2-innerHeight/2/g.zoom*.6)
  g.x=Math.max(-a,Math.min(a,g.x));g.z=Math.max(-b,Math.min(b,g.z));stir()
 }
 /** Changes the eye while the ground under one point of the screen stays where it is. */
 const about=(px:number,py:number,change:()=>void,qx=px,qy=py)=>{
  const was=pick(px,py,true);change();overview?.look(g)
  const now=pick(qx,qy,true);g.x+=was.x-now.x;g.z+=was.z-now.z;hold();overview?.look(g)
 }
 const fit=(k:number)=>Math.max(least(),Math.min(most(),k))

 // --- Signs ---
 const boxes:[number,number,number,number][]=[]
 const free=(x:number,y:number,w:number,h:number)=>!boxes.some(b=>x<b[0]+b[2]&&b[0]<x+w&&y<b[1]+b[3]&&b[1]<y+h)
 /** A cream pin standing on its place with the name beside it: on the left where the right has no room. */
 function pin(m:Mark,name:string,x:number,y:number){
  const R=13,top=y-31
  c.font='600 15px system-ui';const wide=name?c.measureText(name).width+24:0
  const room=(l:number)=>l>=4&&l+R*2+wide<=innerWidth-4&&free(l,top-R,R*2+wide,R*2+17),left=x-R-wide
  const flip=!!wide&&!room(x-R)&&room(left)
  if(!flip&&!free(x-R,top-R,R*2+wide,R*2+17)&&m.kind!=='pin'&&m.kind!=='goal')return
  boxes.push([flip?left:x-R,top-R,R*2+wide,R*2+17])
  if(name){
   c.fillStyle='#1f2519e6';c.beginPath();c.roundRect(flip?left:x+4,top-14,wide+R-4,28,7);c.fill()
   c.fillStyle='#f6eed9';c.textAlign='left';c.textBaseline='middle';c.fillText(name,flip?left+9:x+R+7,top+1)
  }
  c.fillStyle='#1c221659';c.beginPath();c.ellipse(x,y,6,2.6,0,0,7);c.fill()
  c.fillStyle='#f6eed9';c.strokeStyle='#2a2f22';c.lineWidth=1.6;c.beginPath()
  c.arc(x,top,R,Math.PI*.83,Math.PI*.17);c.quadraticCurveTo(x+4,y-9,x,y);c.quadraticCurveTo(x-4,y-9,x-R*Math.cos(Math.PI*.17),top+R*Math.sin(Math.PI*.17));c.closePath();c.fill();c.stroke()
  if(m.kind==='pin'){c.fillStyle=FILL.pin;c.beginPath();c.arc(x,top,5.6,0,7);c.fill()}
  else view.icon(c,m,x,top,9.2,true)
 }
 function signs(list:Mark[]){
  // Room for the text and the buttons in the corners.
  boxes.length=0;boxes.push([0,innerHeight-66,foot.parentElement!.offsetWidth+24,66],[innerWidth-74,innerHeight-160,74,160],[innerWidth-74,0,74,74])
  const rows=list.flatMap(m=>{
   const n=NAMED[m.kind],from=n?n[1]:NEAR[m.kind]??.8
   if(g.zoom<from)return []
   const [x,y]=project(m.x,m.z)
   if(x<-120||y<-10||x>innerWidth+40||y>innerHeight+60)return []
   return [{m,x,y,n,rank:n?ORDER.indexOf(m.kind):99}]
  }).sort((a,b)=>a.rank-b.rank)
  const me=o.me(),[mx,my]=project(me.x,me.z);boxes.push([mx-12,my-12,24,24])
  const draw:(()=>void)[]=[]
  for(const {m,x,y,n} of rows){
   if(n)pin(m,m.name??n[0],x,y)
   else if(free(x-9,y-9,18,18)){boxes.push([x-9,y-9,18,18]);draw.push(()=>view.icon(c,m,x,y,9))}
  }
  for(const f of draw)f()
 }
 /** The road to the goal: dashes that creep towards it, lying on the ground. */
 let way:{key:unknown,line:[number,number,number][]}={key:null,line:[]}
 function road(points:[number,number][],now:number){
  if(way.key!==points)way={key:points,line:points.map(([x,z])=>[x,(overview?overview.height(x,z):0)+.4,z])}
  c.lineCap='butt';c.lineJoin='round';c.beginPath()
  let pen=false
  for(const [x,y,z] of way.line){const [a,b]=project(x,z,y);if(a<-9e3){pen=false;continue}if(pen)c.lineTo(a,b);else c.moveTo(a,b);pen=true}
  c.setLineDash([15,9]);c.lineDashOffset=-now*.014%24
  c.strokeStyle='#6d3d0ecc';c.lineWidth=8;c.stroke();c.strokeStyle='#f8b13f';c.lineWidth=5;c.stroke();c.setLineDash([])
 }
 /** An arrow lying on the ground, pointing the way the player faces. */
 function me(){
  const p=o.me(),[x,y]=project(p.x,p.z),[ax,ay]=project(p.x,p.z+4/g.zoom),[bx,by]=project(p.x-4/g.zoom,p.z)
  const n:[number,number]=[(ax-x)/4,(ay-y)/4],e:[number,number]=[(bx-x)/4,(by-y)/4],s=Math.sin(p.way),k=Math.cos(p.way)
  c.beginPath()
  for(const [r,f] of [[0,17],[12.5,-13],[0,-7],[-12.5,-13]]){const u=r*k+f*s,v=f*k-r*s;c.lineTo(x+e[0]*u+n[0]*v,y+e[1]*u+n[1]*v)}
  c.closePath();c.lineJoin='round';c.strokeStyle='#5b3009';c.lineWidth=6.5;c.stroke();c.strokeStyle='#fff3da';c.lineWidth=3.6;c.stroke();c.fillStyle='#f39a2b';c.fill()
 }
 const render=(now:number)=>{
  if(big.hidden)return
  raf=requestAnimationFrame(render)
  // A map nobody touches needs no more than the drift of its water and trees.
  const pace=now-stirred>900?30:frameCap.fps
  if(now-last<1000/pace-3)return
  const dt=Math.min(.1,(now-last)/1000);last=now
  const ease=1-Math.exp(-dt*9)
  if(fly){g.x+=(fly.x-g.x)*ease;g.z+=(fly.z-g.z)*ease;if(Math.hypot(fly.x-g.x,fly.z-g.z)<.5)fly=null;stir()}
  if(goalTurn!==null){g.turn+=Math.atan2(Math.sin(goalTurn-g.turn),Math.cos(goalTurn-g.turn))*ease;if(Math.abs(g.turn-goalTurn)<.004){g.turn=goalTurn;goalTurn=null}stir()}
  if(Math.abs(goalZoom/g.zoom-1)>.002){const k=g.zoom*(goalZoom/g.zoom)**ease,a=anchor&&!fly?anchor:[innerWidth/2,innerHeight/2] as [number,number];if(fly){g.zoom=k;hold()}else about(...a,()=>{g.zoom=fit(k)})}
  const d=dpr(),w=Math.round(innerWidth*d),h=Math.round(innerHeight*d)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(overview){overview.draw(g,now/1000);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)}
  else view.paint(c,eye(),{marks:[],d,small:false})
  c.setTransform(d,0,0,d,0,0)
  const r=o.route();if(r)road(r.points,now)
  me();signs(marks())
  const text=r?r.text:'Bir yere dokun, yol çizilsin';if(foot.textContent!==text)foot.textContent=text
  clear.hidden=!o.mark();needle.hidden=Math.abs(g.turn)<.01;if(!needle.hidden)(needle.firstElementChild as SVGElement).style.transform=`rotate(${g.turn}rad)`
 }
 const places:Mark[]=[...(valley?towns.map((t):Mark=>({x:t.x,z:t.z,kind:'town',name:t.name})):[]),...(valley?lakes.filter((l,i)=>lakes.findIndex(k=>k.name===l.name)===i).map((l):Mark=>({x:l.x,z:l.z,kind:'lake',name:towns.some(t=>t.name===l.name)?'Göl':l.name})):[])]
 const marks=()=>[...o.marks(),...places]
 const show=(open:boolean)=>{
  if(open===!big.hidden)return
  if(open&&!o.open())return
  big.hidden=!open;document.body.classList.toggle('big-map',open);touch.clear()
  if(open){
   const m=o.me();g.x=m.x;g.z=m.z;g.turn=0;goalTurn=null;fly=null;anchor=null
   goalZoom=overview?fit(Math.min(innerWidth/420,innerHeight/250)):fit(.75*Math.min(innerWidth,innerHeight)/500)
   // The eye lifts off from the player.
   g.zoom=overview?fit(goalZoom*2.6):goalZoom
   overview?.open(g);hold();last=performance.now();raf=requestAnimationFrame(render)
  }else{cancelAnimationFrame(raf);overview?.close();o.close()}
 }
 const touch=new Map<number,{x:number,y:number}>();let moved=0,downAt=0,spin=false
 const opt={signal}
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),opt)
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,{x:e.clientX,y:e.clientY});spin=!!overview&&e.button===2;if(touch.size===1){moved=0;downAt=e.timeStamp}else moved=99;goalZoom=g.zoom;fly=null;goalTurn=null},opt)
 canvas.addEventListener('pointermove',e=>{
  const t=touch.get(e.pointerId);if(!t)return
  const x=e.clientX,y=e.clientY
  if(touch.size===1){
   moved+=Math.hypot(x-t.x,y-t.y)
   if(moved>7){if(spin)about(innerWidth/2,innerHeight/2,()=>{g.turn+=(x-t.x)*.006});else about(t.x,t.y,()=>{},x,y)}
  }else{
   const q=[...touch].find(([id])=>id!==e.pointerId)![1],before=Math.hypot(t.x-q.x,t.y-q.y)||1,after=Math.hypot(x-q.x,y-q.y)||1
   const twist=Math.atan2(y-q.y,x-q.x)-Math.atan2(t.y-q.y,t.x-q.x)
   about((t.x+q.x)/2,(t.y+q.y)/2,()=>{g.zoom=goalZoom=fit(g.zoom*after/before);if(overview)g.turn+=Math.atan2(Math.sin(twist),Math.cos(twist))},(x+q.x)/2,(y+q.y)/2)
  }
  t.x=x;t.y=y
 },opt)
 for(const name of ['pointerup','pointercancel'] as const)canvas.addEventListener(name,e=>{
  if(!touch.delete(e.pointerId)||name!=='pointerup'||touch.size||spin||moved>7||e.timeStamp-downAt>600)return // the events' own clock: a slow frame must not swallow a tap
  stir()
  const was=o.mark()
  if(was){const [x,y]=project(was.x,was.z);if(Math.hypot(x-e.clientX,y-24-e.clientY)<24){o.setMark(null);return}}
  // A tap on a sign means that place, not the grass beside it.
  let best:P|null=null,near=22
  for(const m of marks()){
   const n=NAMED[m.kind];if(m.kind==='pin'||m.kind==='truck'||g.zoom<(n?n[1]:NEAR[m.kind]??.8))continue
   const [x,y]=project(m.x,m.z),l=Math.hypot(x-e.clientX,y-(n?26:0)-e.clientY);if(l<near){near=l;best=m}
  }
  const at=best??pick(e.clientX,e.clientY),lim=SIZE/2-6
  o.setMark({x:Math.max(-lim,Math.min(lim,at.x)),z:Math.max(-lim,Math.min(lim,at.z))})
 },opt)
 const zoomBy=(k:number,at:[number,number]=[innerWidth/2,innerHeight/2])=>{anchor=at;goalZoom=fit(goalZoom*k);stir()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*.0022),[e.clientX,e.clientY])},{passive:false,signal})
 for(const b of big.querySelectorAll<HTMLButtonElement>('[data-z]'))b.addEventListener('click',()=>{
  const z=b.dataset.z
  if(z==='n')goalTurn=0;else if(z==='0'){const m=o.me();fly={x:m.x,z:m.z};goalZoom=Math.max(fit(overview?2.6:1.4),goalZoom)}else zoomBy(1.7**Number(z))
  stir()
 },opt)
 big.querySelector('.mapClose')!.addEventListener('click',()=>show(false),opt)
 clear.addEventListener('click',()=>o.setMark(null),opt)
 addEventListener('resize',()=>{if(!big.hidden)hold()},opt)
 addEventListener('keydown',e=>{
  if(big.hidden)return
  if(e.code==='Escape'||e.code==='KeyM'){e.preventDefault();e.stopImmediatePropagation();show(false)}
  else if(e.code==='Equal'||e.code==='NumpadAdd'||e.code==='Minus'||e.code==='NumpadSubtract')zoomBy(e.code.includes('Add')||e.code==='Equal'?1.35:1/1.35)
  else if(overview&&(e.code==='KeyQ'||e.code==='KeyE')){goalTurn=(goalTurn??g.turn)+(e.code==='KeyQ'?1:-1)*Math.PI/8;stir()}
  else if(e.code.startsWith('Arrow')){const s=90;about(innerWidth/2,innerHeight/2,()=>{},innerWidth/2+(e.code==='ArrowRight'?-s:e.code==='ArrowLeft'?s:0),innerHeight/2+(e.code==='ArrowUp'?s:e.code==='ArrowDown'?-s:0))}
 },{capture:true,signal})
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);big.remove()},{once:true})
 view.onReady(stir)
 return {show,toggle:()=>show(big.hidden),get open(){return !big.hidden},gaze:g,/** Stays at the zoom it has now. */settle(){goalZoom=g.zoom;hold()}}
}
