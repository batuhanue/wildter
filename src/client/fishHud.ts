import type {Game} from '../simulation/game.ts'
import type {Angling} from '../simulation/angling.ts'

// The one bar of the fishing: how far the cast is loaded, then the tension of the line with its green
// part. Built once; only the marker, the green and three words are written while a line is out.
const TIPS=2
export function createFishHud(g:Game,signal:AbortSignal){
 document.getElementById('fish')?.remove()
 const root=document.createElement('div');root.id='fish';root.hidden=true;root.setAttribute('aria-hidden','true')
 root.innerHTML='<b></b><div class="bar"><i class="green"></i><i class="fill"></i><i class="mark"></i></div><span></span>'
 document.body.append(root)
 const [name,bar,tip]=['b','.bar','span'].map(s=>root.querySelector<HTMLElement>(s)!),[green,fill,mark]=['.green','.fill','.mark'].map(s=>root.querySelector<HTMLElement>(s)!)
 let was:Angling|null=null,phase='',landed=0,shown='',title='-',biting=false
 signal.addEventListener('abort',()=>root.remove())
 const say=(t:string,s:string)=>{if(t!==title){title=t;name.textContent=t;name.hidden=!t}if(s!==shown){shown=s;tip.textContent=s}}
 return {
  update(touch:boolean,hide:boolean){
   const a=hide?null:g.camp.line
   if(a!==was){was=a;root.hidden=!a;phase=''}
   if(!a)return
   if(a.phase!==phase){
    if(a.phase==='landed'){landed++;if(touch)navigator.vibrate?.([18,40,30])}
    if(a.phase==='fight'&&touch)navigator.vibrate?.(24)
    phase=a.phase;root.dataset.phase=phase;bar.hidden=phase!=='load'&&phase!=='fight'
   }
   if(a.biting!==biting){biting=a.biting;root.classList.toggle('bite',biting);if(biting&&touch)navigator.vibrate?.(35)}
   const help=landed<TIPS,key=touch?'Dokun':'E ya da tık'
   if(phase==='load'){fill.style.transform=`scaleX(${a.power.toFixed(3)})`;say('Atış',help?'Bırakınca gider':'')}
   else if(phase==='fight'){
    mark.style.left=(a.tension*100).toFixed(1)+'%';green.style.left=((a.zone.at-a.zone.wide/2)*100).toFixed(1)+'%';green.style.width=(a.zone.wide*100).toFixed(1)+'%'
    root.classList.toggle('strain',a.strain>.25)
    say(`Gerilim  ·  ${Math.max(0,Math.ceil(a.dist-a.bank))} m`,help?'Basınca gerilir, bırakınca gevşer · yeşilde tut':'')
   }else say('',phase==='ready'?help?`Basılı tut, bırakınca olta gider`:'':phase==='wait'?biting?'Çek!':help?`Şamandıra batınca çek · ${key}`:'':'')
  }
 }
}
