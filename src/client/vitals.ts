import {icons,type IconId} from './icons.ts'

// Survival vitals: five small rings, an icon in each. A full ring fades back so the screen stays
// clean; a ring only asks for attention when it runs low, warms up or recovers.
type Vital={id:string,icon:IconId,label:string}
const LIST:Vital[]=[
 {id:'hunger',icon:'food',label:'Tokluk'},
 {id:'thirst',icon:'water',label:'Su'},
 {id:'warmth',icon:'warmth',label:'Vücut ısısı'},
 {id:'energy',icon:'energy',label:'Enerji'},
 {id:'hygiene',icon:'clean',label:'Temizlik'},
]
export type VitalState={value:number,rising?:boolean,cold?:boolean}

export function iconize(root:ParentNode){
 root.querySelectorAll<HTMLElement>('[data-icon]').forEach(e=>{e.innerHTML=icons[e.dataset.icon as IconId]??''})
}

export function createVitals(host:HTMLElement){
 const nodes=new Map<string,{root:HTMLElement,ring:SVGCircleElement,icon:HTMLElement,cold:boolean}>()
 host.replaceChildren(...LIST.map(v=>{
  const root=document.createElement('div')
  root.className='vital ok';root.title=v.label
  root.innerHTML=`<svg class="ringSvg" viewBox="0 0 40 40"><circle class="track" cx="20" cy="20" r="17"/><circle class="ring" cx="20" cy="20" r="17" pathLength="100"/></svg><i>${icons[v.icon]}</i>`
  nodes.set(v.id,{root,ring:root.querySelector('.ring')!,icon:root.querySelector('i')!,cold:false})
  return root
 }))
 return (state:Record<string,VitalState>)=>{
  let attention=false
  for(const [id,s] of Object.entries(state)){
   const n=nodes.get(id);if(!n)continue
   const v=Math.max(0,Math.min(100,s.value))
   n.ring.style.strokeDasharray=`${v.toFixed(1)} 100`
   const level=v<15?'crit':v<35?'warn':v<70?'mid':'ok'
   n.root.className=`vital ${level}${s.rising?' rising':''}`
   if(id==='warmth'&&!!s.cold!==n.cold){n.cold=!!s.cold;n.icon.innerHTML=icons[n.cold?'cold':'warmth']}
   attention||=level!=='ok'||!!s.rising
  }
  host.classList.toggle('calm',!attention)
 }
}
