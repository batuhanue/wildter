import type {Game} from '../simulation/game.ts'

// Two or three tiny icons beside the drivetrain say what the truck is doing, without text.
// Key: rides on the engine. Each firing stroke kicks a sprung mass, so cranking shakes it in
// slow lumps, the catch throws it, and a running engine settles it to rest.
// Parking brake: the shoes close on the drum when it is pulled.
const svg=(body:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const KEY=svg('<circle cx="12" cy="7" r="4"/><path d="M12 11v10M12 20h3.2M12 16.5h2.4"/>')
const PARK=svg('<circle cx="12" cy="12" r="6"/><path d="M10.6 15V9.2h1.8a1.8 1.8 0 0 1 0 3.6h-1.8"/><path class="shoe l" d="M5.6 5.2a9.4 9.4 0 0 0 0 13.6"/><path class="shoe r" d="M18.4 5.2a9.4 9.4 0 0 1 0 13.6"/>')
const SLIDE=svg('<path d="M7 11 8.4 6.5h7.2L17 11M6 11h12v4.5H6zM8 15.5v1.8M16 15.5v1.8"/><path d="M8.5 19c-1.6.8 1 1.6-.6 2.6M15.5 19c1.6.8-1 1.6.6 2.6"/>')
const HOOK=svg('<path d="M12 3v6M9.5 9h5v3h-5zM12 12v2.5a3.4 3.4 0 1 1-3.4 3.4"/>')

export function truckIcons(host:HTMLElement,act:{ignition:()=>void,park:()=>void}){
 const make=(id:string,html:string,title:string,fn?:()=>void)=>{
  const b=document.createElement('button')
  b.type='button';b.id=id;b.title=title;b.innerHTML=html;b.tabIndex=-1
  b.setAttribute('aria-label',title)
  if(fn)b.onclick=fn
  return b
 }
 const key=make('keyIcon',KEY,'Kontak (I)',act.ignition),park=make('parkIcon',PARK,'El freni (P)',act.park)
 const slide=make('slideIcon',SLIDE,'Çekiş kontrolü (X)'),hook=make('hookIcon',HOOK,'Vinç (B)')
 host.replaceChildren(key,park,slide,hook)
 const art=key.firstElementChild as SVGElement
 // Key position in degrees, its spring state, and the crank angle in firing strokes.
 let turn=0,x=0,v=0,stroke=0,last=''
 const set=(b:HTMLElement,state:string)=>{if(b.dataset.state!==state)b.dataset.state=state}
 return (g:Game,dt:number)=>{
  const ph=g.ignition.phase,cranking=ph==='CRANKING'||ph==='FAILED'&&g.ignition.elapsed<.25
  const rpm=cranking?190+40*Math.sin(g.ignition.elapsed*9):ph==='CATCHING'?320+g.ignition.elapsed*900:ph==='RUNNING'?Math.max(500,g.drive.rpm):0
  if(ph!==last){if(ph==='CATCHING')v+=190;if(ph==='STOPPING')v-=70;last=ph}
  turn+=((cranking?62:ph==='RUNNING'||ph==='CATCHING'?34:0)-turn)*(1-Math.exp(-dt*16))
  // A V8 fires four times per turn. Above idle the strokes blur and the mounts swallow them.
  const kick=cranking?170:ph==='CATCHING'?120:0
  for(let left=Math.min(dt,.05);left>1e-4;left-=.004){
   const h=Math.min(.004,left)
   stroke+=rpm/60*4*h
   if(stroke>=1){stroke-=1;v+=kick*(v>0?-1:1)}
   v+=(-2600*x-22*v)*h;x+=v*h
  }
  const live=Math.abs(x)>.02||Math.abs(v)>.5
  art.style.transform=`rotate(${(turn+x*2.2).toFixed(1)}deg) translateX(${live?(x*.16).toFixed(2):0}px)`
  set(key,cranking?'crank':ph==='CATCHING'||ph==='RUNNING'?'on':ph==='FAILED'?'fail':'off')
  set(park,g.drive.handbrake?'on':'off')
  set(slide,!g.drive.tc?'fail':g.drive.tcActive?'on':'off')
  slide.hidden=g.drive.tc&&!g.drive.tcActive
  hook.hidden=!g.winch.attached
 }
}
