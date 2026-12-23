import type {Game} from '../simulation/game.ts'
import {CHAPTERS,type News} from '../simulation/story.ts'
import {ITEMS,type InventoryItemId} from '../simulation/inventory.ts'
import {WATER} from '../simulation/camp.ts'
import {icons,itemIcons} from './icons.ts'

// What the screen says about the story and the bag: the step at hand under the clock, a tick where the
// clock is when a mission is done, the list on the right (J) and the strip of things below (Tab).
// All of it is still DOM: it is written only when something in it has changed.
const ORDER:InventoryItemId[]=['can','cookedFish','smokedFish','fruit','flashlight','matches','brush','wood','metal','nails','canvas','tarp','pot','axe','saw','mix','rod','fish','chair','lantern','battery']
const CAPTION:Partial<Record<InventoryItemId,(g:Game)=>string>>={
 can:g=>`${g.camp.can.toFixed(1).replace('.',',')} / ${WATER.can} L`,
 saw:g=>`depo %${Math.ceil(g.camp.sawFuel*100)}`,
 flashlight:g=>g.camp.torchOn?`açık · %${Math.ceil(g.camp.torchCharge)}`:`%${Math.ceil(g.camp.torchCharge)}`
}
export type StripUse=(id:InventoryItemId)=>void

export function createStoryHud(g:Game,use:StripUse,signal:AbortSignal){
 const make=(id:string,cls='',tag='div')=>{document.getElementById(id)?.remove();const e=document.createElement(tag);e.id=id;e.className=cls;return e}
 const header=document.querySelector('header')!,clock=document.getElementById('clock')!
 const goal=make('goal','','button') as HTMLButtonElement;goal.type='button';goal.setAttribute('aria-label','Görev listesi');goal.innerHTML=`<i>${icons.list}</i><span></span><b></b><em><u></u></em>`
 const toast=make('toast');toast.hidden=true;toast.setAttribute('role','status')
 header.append(goal,toast)
 const strip=make('strip'),list=make('quests'),hint=make('bagHint','','button') as HTMLButtonElement
 strip.hidden=list.hidden=true;strip.setAttribute('aria-label','Çanta');list.setAttribute('aria-label','Görevler')
 hint.type='button';hint.setAttribute('aria-label','Çantayı aç');hint.innerHTML=`${icons.bag}<kbd>Tab</kbd>`
 document.body.append(strip,list,hint)
 const text=goal.querySelector('span')!,num=goal.querySelector('b')!,work=goal.querySelector('em')!,bar=goal.querySelector('u')!
 let slots:InventoryItemId[]=[],wasGoal='',wasStrip='',wasList='',busy=false,timer=0,closing=0
 const queue:News[]=[]

 // --- The strip -------------------------------------------------------------------------------
 const held=()=>ORDER.filter(id=>g.camp.backpack.count(id)>0)
 const drawStrip=(fresh=false)=>{
  const ids=held(),key=ids.map(id=>id+g.camp.backpack.count(id)+(CAPTION[id]?.(g)??'')).join()
  if(key===wasStrip&&!fresh)return
  wasStrip=key;slots=ids
  strip.classList.toggle('still',!fresh)
  strip.replaceChildren(...ids.length?ids.map((id,i)=>{
   const b=document.createElement('button'),n=g.camp.backpack.count(id),cap=CAPTION[id]?.(g)??(n>1?'×'+n:'')
   b.type='button';b.style.setProperty('--i',String(i));b.title=ITEMS[id].desc
   b.innerHTML=`<i>${itemIcons[id]}</i><span>${ITEMS[id].name}</span><small>${cap}</small>${i<9?`<kbd>${i+1}</kbd>`:''}`
   b.addEventListener('click',()=>pick(i));return b
  }):[Object.assign(document.createElement('p'),{textContent:'Çantan boş'})])
 }
 const pick=(i:number)=>{const id=slots[i];if(id){use(id);drawStrip()}}
 const showStrip=(on:boolean)=>{
  if(on===!strip.hidden&&!strip.classList.contains('out'))return
  clearTimeout(closing)
  if(on){strip.classList.remove('out');strip.hidden=false;drawStrip(true)}
  else{strip.classList.add('out');closing=window.setTimeout(()=>{strip.hidden=true},170)}
  hint.classList.toggle('off',on)
 }

 // --- The list --------------------------------------------------------------------------------
 const drawList=()=>{
  const s=g.story,c=CHAPTERS[s.chapter],now=s.now,key=[s.chapter,s.done.size,s.count.map(n=>Math.floor(n)).join(),s.xp,g.freight.money].join('|')
  if(key===wasList)return
  wasList=key
  const row=(cls:string,name:string,extra='')=>`<li class="${cls}"><i>${cls.includes('done')?icons.tick:icons.cross}</i><span>${name}</span>${extra}</li>`
  const next=CHAPTERS[s.chapter+1]
  list.innerHTML=`<div class="qHead"><strong>${c.name}</strong><small>Seviye ${s.level} · ${g.freight.money.toLocaleString('tr-TR')} ₺</small><em><u style="width:${(100*s.part).toFixed(1)}%"></u></em></div><ul>`+
   c.missions.map(m=>{
    const done=s.done.has(m.id),at=m===now
    return row(done?'done':at?'now':'wait',m.name)+(at?m.steps.map((t,i)=>row('step '+(s.full(i)?'done':'todo'),t.text,s.need(t)>1?`<b>${Math.floor(s.count[i])}/${s.need(t)}</b>`:'')).join(''):'')
   }).join('')+(now||!next?'':row('wait',`${next.name} · hazırlanıyor`))+'</ul>'
  list.querySelector('.now')?.scrollIntoView({block:'center'})
 }
 const showList=(on:boolean)=>{list.hidden=!on;if(on){wasList='';drawList()}}

 // --- Done ------------------------------------------------------------------------------------
 const next=()=>{
  const n=queue.shift();if(!n){busy=false;toast.hidden=true;clock.classList.remove('away');return}
  busy=true
  const notes:string[]=[];if(n.pay)notes.push(`+${n.pay} ₺`)
  while(n.kind==='mission'&&queue[0]?.kind==='level')notes.push(queue.shift()!.text)
  const bits=Array.from({length:18},(_,i)=>{const a=i*2.4,r=20+(i*7%5)*6;return `<s style="--x:${(Math.cos(a)*r).toFixed(1)}px;--y:${(Math.sin(a)*r).toFixed(1)}px;--d:${(i%4)*28}ms;--s:${2+i%3}px"></s>`}).join('')
  toast.innerHTML=`<i><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" pathLength="100"/><path d="M12.500 20.500 18 26l10-11.500" pathLength="100"/></svg>${bits}</i><div><strong></strong><small></small></div>`
  toast.querySelector('strong')!.textContent=n.kind==='chapter'?`Yeni bölüm: ${n.text}`:n.text;toast.querySelector('small')!.textContent=notes.join(' · ')||(n.kind==='mission'?'Görev tamamlandı':'')
  clock.classList.add('away');toast.hidden=false;toast.style.animation='none';void toast.offsetWidth;toast.style.animation=''
  g.heard.push('done')
  timer=window.setTimeout(next,n.kind==='level'?2300:3600)
 }
 goal.addEventListener('click',()=>showList(list.hidden),{signal})
 hint.addEventListener('click',()=>showStrip(strip.hidden),{signal})
 signal.addEventListener('abort',()=>{clearTimeout(timer);clearTimeout(closing);clock.classList.remove('away');for(const e of [goal,toast,strip,list,hint])e.remove()})
 return {
  get strip(){return !strip.hidden&&!strip.classList.contains('out')},
  get list(){return !list.hidden},
  showStrip,showList,pick,
  /** Every frame; it only reads until something is different. */
  update(){
   for(const n of g.story.news.splice(0)){
    if(n.kind==='step'){goal.classList.remove('fresh');void goal.offsetWidth;goal.classList.add('fresh')}else queue.push(n)
   }
   if(queue.length&&!busy)next()
   const s=g.story.step,w=g.camp.shelter.work,need=s?g.story.need(s.step):0
   const key=s?s.step.text+(need>1?`|${Math.floor(g.story.count[s.i])}/${need}`:'|'):''
   if(key!==wasGoal){wasGoal=key;const [a,b]=key.split('|');goal.hidden=!key;text.textContent=a??'';num.textContent=b??''}
   if(work.hidden===!!w)work.hidden=!w
   if(w)bar.style.width=`${(100*w.t).toFixed(0)}%`
   if(!strip.hidden)drawStrip()
   if(!list.hidden)drawList()
  },
 }
}
