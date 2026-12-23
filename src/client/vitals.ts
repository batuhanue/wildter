import {icons,type IconId} from './icons.ts'

// Survival vitals: five small icons, a short bar under each. A full one fades back so the screen stays
// clean; it only asks for attention when it runs low, warms up or recovers.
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
 const nodes=new Map<string,{root:HTMLElement,bar:HTMLElement,icon:HTMLElement,cold:boolean,width:string,look:string}>()
 host.replaceChildren(...LIST.map(v=>{
  const root=document.createElement('div')
  root.className='vital ok';root.title=v.label
  root.innerHTML=`<i>${icons[v.icon]}</i><em><u></u></em>`
  nodes.set(v.id,{root,bar:root.querySelector('u')!,icon:root.querySelector('i')!,cold:false,width:'',look:''})
  return root
 }))
 return (state:Record<string,VitalState>)=>{
  let attention=false
  for(const [id,s] of Object.entries(state)){
   const n=nodes.get(id);if(!n)continue
   const v=Math.max(0,Math.min(100,s.value))
   const width=`scaleX(${(v/100).toFixed(3)})`;if(width!==n.width)n.bar.style.transform=n.width=width
   const level=v<15?'crit':v<35?'warn':v<70?'mid':'ok'
   const look=`vital ${level}${s.rising?' rising':''}`;if(look!==n.look)n.root.className=n.look=look
   if(id==='warmth'&&!!s.cold!==n.cold){n.cold=!!s.cold;n.icon.innerHTML=icons[n.cold?'cold':'warmth']}
   attention||=level!=='ok'||!!s.rising
  }
  host.classList.toggle('calm',!attention)
 }
}
