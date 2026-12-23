import type {Game} from '../simulation/game.ts'
import {ARC,type Chop} from '../simulation/chop.ts'
import {Saw} from '../simulation/saw.ts'

// The arc of the axe work: a bowl with one painted part and a needle that never stops. It is built
// once; while there is work only the needle's and the painted part's angles are written.
const R=104,W=15,turn=(deg:number)=>`rotate(${deg.toFixed(2)}deg)`
const point=(deg:number,r:number)=>{const a=deg*Math.PI/180;return `${(Math.sin(a)*r).toFixed(2)} ${(Math.cos(a)*r).toFixed(2)}`}
/** A slice of the bowl from a to b degrees, zero hanging straight down. */
const slice=(a:number,b:number,r0:number,r1:number)=>`M${point(a,r1)}A${r1} ${r1} 0 ${b-a>180?1:0} 0 ${point(b,r1)}L${point(b,r0)}A${r0} ${r0} 0 ${b-a>180?1:0} 1 ${point(a,r0)}Z`
export function createChopHud(g:Game,signal:AbortSignal){
 document.getElementById('chop')?.remove()
 const root=document.createElement('div');root.id='chop';root.hidden=true;root.setAttribute('aria-hidden','true')
 root.innerHTML=`<svg viewBox="-130 -14 260 150"><path class="bowl" d="${slice(-ARC.reach-6,ARC.reach+6,R-W,R)}"/><g class="zone"><path/><path class="core"/></g><g class="needle"><path d="M-1.300 30L1.300 30L2 ${R+9}L-2 ${R+9}Z"/></g></svg><span></span>`
 document.body.append(root)
 const zone=root.querySelector<SVGElement>('.zone')!,[wide,core]=zone.querySelectorAll('path'),needle=root.querySelector<SVGElement>('.needle')!,tip=root.querySelector('span')!
 let was:Chop|null=null,width=0,struck=false,learnt=0,sawn=0,shown=''
 signal.addEventListener('abort',()=>root.remove())
 return {
  /** Every frame. `touch`: which word the hint uses. */
  update(touch:boolean,hide:boolean){
   const w=hide?null:g.camp.work
   if(w!==was){was=w;root.hidden=!w;struck=false;root.classList.remove('clean','best','miss')}
   if(!w)return
   if(width!==w.zone.wide){
    width=w.zone.wide;wide.setAttribute('d',slice(-width/2,width/2,R-W-2,R+2));core.setAttribute('d',slice(-width*ARC.core/2,width*ARC.core/2,R-W-2,R+2))
   }
   zone.style.transform=turn(-w.zone.at);needle.style.transform=turn(-w.needle)
   const s=w.stroke,saw=w instanceof Saw?w:null
   // The saw has no strokes: the needle turns red while the bar is stuck.
   if(saw){const bad=saw.stuck>0;if(bad!==struck){struck=bad;root.classList.toggle('miss',bad);if(!bad)root.classList.remove('miss');else if(touch)navigator.vibrate?.(30)}if(saw.done>sawn)sawn=saw.done}
   else
   if(!!s?.landed!==struck){
    struck=!!s?.landed;root.classList.remove('clean','best','miss')
    if(s&&struck){void root.offsetWidth;root.classList.add(s.best?'best':s.clean?'clean':'miss');if(s.clean)learnt++;if(touch)navigator.vibrate?.(s.best?26:s.clean?16:7)}
   }
   const text=saw?sawn<4?touch?'Basılı tut  ·  boğulmadan bırak':'E basılı tut  ·  boğulmadan bırak':'':learnt<3?touch?'Yeşilde dokun':'Yeşilde vur  ·  E ya da tık':''
   if(text!==shown){shown=text;tip.textContent=text}
  }
 }
}
