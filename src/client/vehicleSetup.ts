import type {Game} from '../simulation/game.ts'

export function vehicleSetup(g:Game,canvas:HTMLElement,signal:AbortSignal){
 const d=g.drive,t=d.train,c=d.setup
 const panel=document.createElement('dialog')
 panel.style.cssText='width:min(340px,86vw);max-height:74dvh;overflow:auto;background:#14201ff7;color:#ecf3e9;border:1px solid #768a7866;border-radius:16px;padding:18px;font:14px system-ui;touch-action:pan-y'
 panel.innerHTML='<button style="float:right;padding:6px 10px" autofocus>Kapat</button><strong>Aktarma ve lastikler</strong><pre style="font:12px/1.6 monospace;color:#c1eca7"></pre>'
 document.body.append(panel)
 const close=()=>panel.close()
 panel.querySelector('button')!.onclick=close
 function row(title:string,control:HTMLElement){
  const label=document.createElement('label')
  label.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #ffffff16'
  label.append(title,control);panel.append(label)
 }
 const updates:Array<()=>void>=[]
 function choice(title:string,items:Record<string,string>,get:()=>string,set:(v:string)=>void){
  const input=document.createElement('select')
  for(const [k,v] of Object.entries(items))input.add(new Option(v,k))
  input.style.cssText='background:#2b403b;color:white;padding:5px;border-radius:6px'
  input.onchange=()=>set(input.value)
  updates.push(()=>{input.value=get()})
  row(title,input)
 }
 const modes={open:'Açık',lsd:'LSD',lock:'Kilitli'}
 choice('Tahrik',{rwd:'Arka · 2H',fwd:'Ön', '4open':'4×4 açık','4lsd':'4×4 LSD','4lock':'4×4 kilitli'},()=>t.range==='2H'?'rwd':d.center,v=>{
  if(v==='rwd')t.range='2H'
  else{d.center=v;if(t.range==='2H')t.range='4H'}
 })
 choice('Arazi oranı',{high:'H',low:'L · 2,70'},()=>t.range==='4L'?'low':'high',v=>{t.range=v==='low'?'4L':'4H'})
 for(const front of [true,false]){
  const key=front?'lockFront':'lockRear',lsd=front?'lsdFront':'lsdRear'
  choice(front?'Ön diferansiyel':'Arka diferansiyel',modes,()=>t[key]?'lock':d[lsd]?'lsd':'open',v=>{t[key]=v==='lock';d[lsd]=v==='lsd'})
 }
 choice('Kavrama',{auto:'Otomatik',manual:'Manuel'},()=>c.clutch,v=>{c.clutch=v})
 choice('Süspansiyon', {valley:'Valley',lab:'Lab · ayarlı'},()=>c.labSpring?'lab':'valley',v=>{c.labSpring=v==='lab'})
 for(const [key,name,min,max,step] of [['engage','Kavrama %',0,100,1],['psi','Basınç · psi',8,36,1],['bias','LSD oranı',1,5,.1],['spring','Lab yay · kN/m',15,65,1],['comp','Lab sıkışma',600,6500,100],['reb','Lab geri açılma',800,9000,100],['sway','Lab denge %',0,100,5]] as const){
  const input=document.createElement('input'),group=document.createElement('span'),value=document.createElement('b')
  input.type='range';input.min=String(min);input.max=String(max);input.step=String(step)
  input.value=String(c[key]);input.style.width='100px';value.textContent=input.value
  input.oninput=()=>{c[key]=Number(input.value);value.textContent=input.value}
  group.append(input,value);row(name,group)
 }
 choice('ABS',{on:'Açık',off:'Kapalı'},()=>c.abs?'on':'off',v=>{c.abs=v==='on'})
 choice('Çekiş kontrolü',{on:'Açık',off:'Kapalı'},()=>d.tc?'on':'off',v=>{d.tc=v==='on'})
 function open(){
  if(g.walker||panel.open)return
  updates.forEach(fn=>fn());document.exitPointerLock?.();panel.showModal()
 }
 canvas.style.pointerEvents='auto';canvas.style.cursor='pointer';canvas.title='Aktarma ayarları · U'
 canvas.setAttribute('role','button');canvas.tabIndex=0
 canvas.addEventListener('click',open,{signal})
 canvas.addEventListener('keydown',e=>{if(e.key==='Enter')open()},{signal})
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='KeyU')close()})
 signal.addEventListener('abort',()=>panel.remove())
 let last=0
 return {open,draw(now:number){
  if(!panel.open||now-last<100)return
  last=now
  const p=d.lab.power
  panel.querySelector('pre')!.textContent=[
   'TEKER    PSI   °C  EZİLME   YÜK  KAYMA',
   ...[1,0,3,2].map((i,j)=>{
    const w=d.wheels[i]
    return ['ÖN SOL','ÖN SAĞ','AR SOL','AR SAĞ'][j]+' '+d.soft.psi[i].toFixed(1).padStart(5)+String(Math.round(d.soft.heat[i])).padStart(5)+(Math.round(d.soft.squash[i]*1000)+' mm').padStart(8)+(w.load/1000).toFixed(1).padStart(6)+(w.contact?Math.round(w.slip*100)+'%':'—').padStart(7)
   }),
   'Ön / arka  '+Math.round(d.lab.frontT||0)+' / '+Math.round(d.lab.rearT||0)+' Nm',
   'Kayma kaybı  '+((p.slip||0)/1000).toFixed(2)+' kW'
  ].join('\n')
 }}
}
