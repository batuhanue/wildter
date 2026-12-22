// Main menu, loading, pause and settings: one stack of plain text screens over the scene.
// Only the top screen shows and takes input; closing it gives focus back to the one below.
export type Screen='main'|'loading'|'pause'|'settings'|'error'

type Row=
 |{kind:'choice',label:string,hint?:string,options:()=>[value:string,text:string][],get:()=>string,set:(v:string)=>void}
 |{kind:'level',label:string,get:()=>number,set:(v:number)=>void}
 |{kind:'info',label:string,text:()=>string}
 |{kind:'keys',title:string,keys:[string,string][]}
export type Tab={name:string,rows:Row[]}
type Item={id:string,text:()=>string,act:()=>void,show?:()=>boolean}

export function createMenu(host:HTMLElement,main:Item[],pause:Item[],tabs:Tab[],onBack:()=>void,signal:AbortSignal){
 const stack:Screen[]=[]
 let tab=0
 const from=new Map<Screen,HTMLElement>()
 const node=<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text
  return n
 }
 const button=(text:string,act:()=>void,cls='')=>{
  const b=node('button',cls,text);b.type='button';b.onclick=act
  return b
 }
 host.replaceChildren()
 host.hidden=true
 const pages={} as Record<Screen,HTMLElement>
 for(const s of ['main','loading','pause','settings','error'] as const){
  const page=node('section','page '+s);page.hidden=true
  pages[s]=page;host.append(page)
 }
 const list=(items:Item[])=>{
  const nav=node('nav')
  for(const it of items){const b=button(it.text(),it.act);b.id=it.id;nav.append(b)}
  return nav
 }
 pages.main.append(node('h1','','Wildter'),list(main))
 pages.pause.append(node('h2','','Durduruldu'),list(pause))
 const bar=node('i'),line=node('div','bar'),step=node('p')
 line.append(bar)
 pages.loading.append(node('h2','','Yükleniyor'),line,step)
 const retry=button('Yeniden dene',()=>{});retry.id='retry'
 pages.error.append(node('h2','','Oyun durdu'),node('p','','Bir sorun çıktı. Kaydın duruyor.'),retry)

 const head=node('div','tabs'),body=node('div','rows')
 head.setAttribute('role','tablist')
 pages.settings.append(node('h2','','Ayarlar'),head,body,button('Geri',()=>back(),'back'))
 const drawRows=()=>{
  head.replaceChildren(...tabs.map((t,i)=>{
   const b=button(t.name,()=>{tab=i;drawRows();(head.children[i] as HTMLElement).focus()})
   b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===tab))
   return b
  }))
  body.replaceChildren(...tabs[tab].rows.map(r=>{
   const row=node('div','row '+r.kind)
   if(r.kind==='keys'){
    row.append(node('h3','',r.title))
    const dl=node('dl')
    for(const [k,v] of r.keys){const p=node('div');p.append(node('dt','',k),node('dd','',v));dl.append(p)}
    row.append(dl)
    return row
   }
   const label=node('span','',r.label);row.append(label)
   if(r.kind==='info')row.append(node('em','',r.text()))
   else if(r.kind==='level'){
    const input=node('input');input.type='range';input.min='0';input.max='100';input.step='5'
    input.value=String(Math.round(r.get()*100));input.setAttribute('aria-label',r.label)
    const value=node('em','',input.value)
    input.oninput=()=>{r.set(Number(input.value)/100);value.textContent=input.value}
    row.append(input,value)
   }else{
    const group=node('div','opts');group.setAttribute('role','group');group.setAttribute('aria-label',r.label)
    for(const [v,text] of r.options()){
     const b=button(text,()=>{r.set(v);for(const x of group.children)x.setAttribute('aria-pressed',String(x===b))})
     b.setAttribute('aria-pressed',String(v===r.get()));group.append(b)
    }
    row.append(group)
    if(r.hint)row.append(node('small','',r.hint))
   }
   return row
  }))
 }

 const refresh=()=>{
  for(const it of [...main,...pause]){
   const b=document.getElementById(it.id)
   if(b){b.textContent=it.text();b.hidden=it.show?!it.show():false}
  }
 }
 const top=()=>stack[stack.length-1] as Screen|undefined
 const visible=()=>top()?[...pages[top()!].querySelectorAll<HTMLElement>('button,input')].filter(b=>b.offsetParent!==null):[]
 function apply(){
  const now=top()
  host.hidden=!now
  for(const s of Object.keys(pages) as Screen[])pages[s].hidden=s!==now
  if(now)document.body.dataset.menu=now
  else delete document.body.dataset.menu
  if(now==='settings')drawRows()
  refresh()
  if(!now)return
  const last=from.get(now),all=visible()
  ;(last&&all.includes(last)?last:all[0])?.focus({preventScroll:true})
 }
 // Replaces everything on screen; null closes the menu.
 function show(s:Screen|null){stack.length=0;from.clear();if(s)stack.push(s);apply()}
 function push(s:Screen){
  const now=top()
  if(now&&document.activeElement instanceof HTMLElement)from.set(now,document.activeElement)
  stack.push(s);apply()
 }
 function back(){
  if(stack.length>1){stack.pop();apply()}
  else if(top()==='pause')onBack()
 }
 const move=(by:number)=>{
  const all=visible(),i=all.indexOf(document.activeElement as HTMLElement)
  all[i<0?0:(i+by+all.length)%all.length]?.focus()
 }
 window.addEventListener('keydown',e=>{
  if(!top()||document.querySelector('dialog[open]'))return
  const range=e.target instanceof HTMLInputElement
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back()}
  else if(e.code==='ArrowDown'||e.code==='ArrowRight'&&!range){e.preventDefault();move(1)}
  else if(e.code==='ArrowUp'||e.code==='ArrowLeft'&&!range){e.preventDefault();move(-1)}
  // Focus stays inside the menu, and the game never sees these keys.
  else if(e.code==='Tab'){e.preventDefault();move(e.shiftKey?-1:1)}
  e.stopImmediatePropagation()
 },{signal})
 // The game loop rests while a menu is open, so the pad is read here.
 let held=true
 const pad=window.setInterval(()=>{
  if(!top()){held=true;return}
  const p=navigator.getGamepads?.().find(Boolean)
  if(!p)return
  const down=(i:number)=>!!p.buttons[i]?.pressed,y=p.axes[1]??0
  const any=down(0)||down(1)||down(9)||down(12)||down(13)||Math.abs(y)>.6
  if(any&&!held){
   if(down(13)||y>.6)move(1)
   else if(down(12)||y<-.6)move(-1)
   else if(down(0))(document.activeElement as HTMLElement|null)?.click()
   else back()
  }
  held=any
 },80)
 signal.addEventListener('abort',()=>clearInterval(pad))
 return {show,push,back,refresh,
  get open(){return top()},
  progress(k:number,text:string){bar.style.width=Math.round(k*100)+'%';step.textContent=text},
  fail(again:()=>void){retry.onclick=()=>{retry.onclick=null;again()};show('error')}
 }
}
