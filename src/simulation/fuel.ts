import {height} from '../world.ts'

// Diesel: burnt by the work the engine does, bought at the pumps of the three stations, carried in a can
// on the truck's side. Everything is done by hand: the nozzle off the pump, its hose behind it, into the
// filler, and back. Mirrored in godot/scripts/fuel.gd.
/** Litres, lira a litre, litres per kWh and an hour at idle; the valley is small, so an hour here burns `pace` hours' worth. */
export const FUEL={size:80,reserve:12,start:60,can:20,tow:10,price:4,perKwh:.3,idle:1.1,pace:12,flow:2.4,pour:1.6,hose:7} as const
/** The filler and the can's shelf on the left rear panel, in the truck's own metres from its middle. */
export const FILLER=[.785,.385,-1.28] as const
export const SHELF=[.795,.512,-1.28] as const
/** Where the hose leaves the pump: out from its side, up, along the lot. */
export const ROOT=[.03,.7,-.24] as const
/** The pumps stand on an island this much higher than the road, which ends `v` in front of them. */
export const ISLAND={h:.34,v:.6} as const
export type Pump={x:number,y:number,z:number,yaw:number}
export type Held='nozzle'|'jerrycan'|null
const near=(a:{x:number,z:number},b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export const litres=(v:number)=>v.toFixed(v<10?1:0).replace('.',',')
export class Fuel{
 tank:number=FUEL.start
 can:number=FUEL.can
 /** The can: on its shelf, carried, or put down somewhere. */
 at:'truck'|'hand'|{x:number,z:number,yaw:number}='truck'
 pouring=false
 pumps:Pump[]=[]
 nozzle:{pump:number,to:'hand'|'tank'|'can',flow:boolean,litres:number,paid:number}|null=null
 wallet?:{get():number,spend(n:number):boolean}
 messages:string[]=[]
 /** Times the nozzle has clicked off, for the ear. */
 clicks=0
 private due=0
 reset(){this.tank=FUEL.start;this.can=FUEL.can;this.at='truck';this.pouring=false;this.nozzle=null;this.due=0}
 /** Towed home: with enough in the tank to reach a pump. */
 rescue(){this.nozzle=null;this.pouring=false;if(this.tank<FUEL.tow)this.tank=FUEL.tow}
 burn(dt:number,kW:number){
  const was=this.tank;if(!was)return
  this.tank=Math.max(0,was-(FUEL.idle+FUEL.perKwh*Math.max(0,kW))*FUEL.pace/3600*dt)
  if(was>=FUEL.reserve&&this.tank<FUEL.reserve)this.messages.push('Yakıt azaldı · en yakın benzinlik haritada')
  if(!this.tank)this.messages.push(this.can>0?'Yakıt bitti · bidondan doldur':'Yakıt bitti · aracı kurtar')
 }
 /** Air in the line: the last drops reach the engine in gulps. */
 gulp(clock:number){return this.tank>.4||Math.sin(clock*9)+Math.sin(clock*3.7)<.3?1:0}
 private hang(why=''){this.nozzle=null;this.due=0;if(why)this.messages.push(why)}
 private receipt(what:string){const n=this.nozzle!;n.flow=false;if(this.due>.5&&this.wallet?.spend(1))n.paid++;this.due=0;this.clicks++;this.messages.push(`${what} · ${litres(n.litres)} L · ${n.paid}₺`)}
 /** `feet` is null while the player sits in the truck. */
 step(dt:number,feet:{x:number,z:number}|null,filler:{x:number,z:number},speed:number){
  if(this.pouring){
   const n=Math.min(FUEL.pour*dt,this.can,FUEL.size-this.tank);this.can-=n;this.tank+=n
   if(!feet||near(feet,filler)>2.2||speed>.5)this.pouring=false
   else if(this.can<1e-6){this.can=0;this.pouring=false;this.messages.push(`Bidon boşaldı · depoda ${litres(this.tank)} L`)}
   else if(this.tank>FUEL.size-1e-6){this.pouring=false;this.messages.push('Depo doldu')}
  }
  const n=this.nozzle;if(!n)return
  const p=this.pumps[n.pump]
  if(n.to==='hand'){if(!feet||near(feet,p)>FUEL.hose)this.hang('Hortum buraya yetişmiyor · tabanca yerine asıldı');return}
  if(speed>.6||near(filler,p)>FUEL.hose+.8){this.hang('Tabanca depoda kalmıştı · yerine asıldı');return}
  if(!n.flow)return
  const tank=n.to==='tank',room=tank?FUEL.size-this.tank:FUEL.can-this.can,l=Math.min(FUEL.flow*dt,room)
  this.due+=l*FUEL.price
  while(this.due>=1){
   if(!this.wallet?.spend(1)){this.due=0;this.receipt('Paran bitti');return}
   this.due--;n.paid++
  }
  n.litres+=l;if(tank)this.tank+=l;else this.can+=l
  if(room-l<1e-6)this.receipt(tank?'Depo doldu':'Bidon doldu')
 }
 /** What a press does at the pump, the filler or the can; says what the hands hold after it. */
 use(what:'pump'|'filler'|'can',i:number,held:Held):[Held,string]{
  const n=this.nozzle
  if(what==='pump'){
   if(held==='nozzle'){this.hang();return [null,'']}
   if(held||n)return [held,n?'Tabanca depoda':'']
   this.nozzle={pump:i,to:'hand',flow:false,litres:0,paid:0};return ['nozzle','Tabancayı depoya ya da bidona tak']
  }
  if(held==='nozzle'&&n){
   const room=what==='filler'?FUEL.size-this.tank:FUEL.can-this.can,cash=this.wallet?.get()??0
   if(what==='can'&&this.at!=='truck')return [held,'']
   if(room<.5)return [held,what==='filler'?'Depo zaten dolu':'Bidon zaten dolu']
   if(cash<FUEL.price)return [held,`Mazot ${FUEL.price}₺/L · paran yetmiyor (${Math.round(cash)}₺)`]
   n.to=what==='filler'?'tank':'can';n.flow=true;n.litres=n.paid=0;return [null,'']
  }
  if(!held&&n&&n.to===(what==='filler'?'tank':'can')){
   if(n.flow){this.receipt('Durduruldu');return [null,'']}
   n.to='hand';return ['nozzle','']
  }
  if(what==='filler'){
   if(held!=='jerrycan')return [held,'']
   if(this.pouring){this.pouring=false;return [held,'']}
   if(this.can<=0)return [held,'Bidon boş · benzinlikte doldur']
   if(this.tank>FUEL.size-.5)return [held,'Depo zaten dolu']
   this.pouring=true;return [held,'']
  }
  if(held==='jerrycan'){this.at='truck';this.pouring=false;return [null,'Bidon yerinde']}
  if(held||this.at==='hand')return [held,'']
  this.at='hand';return ['jerrycan','']
 }
 label(what:'pump'|'filler'|'can',held:Held){
  const n=this.nozzle,mine=n&&n.to===(what==='filler'?'tank':'can'),tank=`Depo ${litres(this.tank)}/${FUEL.size} L`,can=`Bidon ${litres(this.can)}/${FUEL.can} L`
  if(what==='pump')return held==='nozzle'?'[E] Tabancayı yerine as':n?`Mazot · ${litres(n.litres)} L · ${n.paid}₺`:`Mazot ${FUEL.price}₺/L · [E] Tabancayı al`
  const name=what==='filler'?tank:can
  if(mine)return `${name} · ${n.paid}₺ · [E] ${n.flow?'Durdur':'Tabancayı çıkar'}`
  if(held==='nozzle')return `${name} · [E] Doldur`
  if(what==='filler')return held==='jerrycan'?`${tank} · [E] ${this.pouring?'Durdur':`Bidondan doldur (${litres(this.can)} L)`}`:tank
  return held==='jerrycan'?'[E] Bidonu yerine tak':`${can} · [E] Al`
 }
 snapshot(){const r=(v:number)=>Math.round(v*1000)/1000,a=this.at;return {tank:r(this.tank),can:r(this.can),at:typeof a==='string'?a:[r(a.x),r(a.z),r(a.yaw)]}}
 /** A can that was being carried is back on its shelf. */
 restore(d:unknown,limit:number){
  const q=d as {tank?:unknown,can?:unknown,at?:unknown}|null,num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)
  this.reset()
  if(!q||typeof q!=='object')return
  if(num(q.tank))this.tank=Math.max(0,Math.min(FUEL.size,q.tank))
  if(num(q.can))this.can=Math.max(0,Math.min(FUEL.can,q.can))
  const a=q.at
  if(Array.isArray(a)&&a.length===3&&a.every(num)&&Math.max(Math.abs(a[0]),Math.abs(a[1]))<limit)this.at={x:a[0],z:a[1],yaw:a[2]}
 }
}
/** Where a point of the pump's side (out, up, along) is in the world. */
export function atPump(p:Pump,[u,h,v]:readonly [number,number,number]):[number,number,number]{
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw);return [p.x+u*c+v*s,p.y+h,p.z-u*s+v*c]
}
/** The hose from the pump to the nozzle: it sags to the ground and goes round the back of a truck standing in between. */
export function hoseLine(p:Pump,end:readonly [number,number,number],truck:{x:number,z:number,yaw:number}|null):[number,number,number][]{
 const root=atPump(p,ROOT),clear=atPump(p,[.3,0,-.05]),way:[number,number][]=[[root[0],root[2]],[clear[0],clear[2]]]
 if(truck){
  const s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),dx=root[0]-truck.x,dz=root[2]-truck.z
  const x=dx*c-dz*s,z=dx*s+dz*c,out=(u:number,v:number):[number,number]=>[truck.x+u*c+v*s,truck.z-u*s+v*c]
  if(x<.9&&z>-2.4&&z<2.6){if(x<-.6)way.push(out(-1.15,-2.35));way.push(out(1.2,-2.4))}
 }
 way.push([end[0],end[2]])
 const len=way.slice(1).map((q,i)=>Math.hypot(q[0]-way[i][0],q[1]-way[i][1])),all=len.reduce((a,b)=>a+b,0),n=way.length>3?28:20
 // What the hose has to spare hangs down in the middle.
 const slack=Math.max(.15,FUEL.hose-all),sag=Math.min(2.5,Math.sqrt(slack*Math.max(.4,all)*.375)),out:[number,number,number][]=[]
 for(let i=0;i<=n;i++){
  const t=i/n;let d=t*all,k=0;while(k<len.length-1&&d>len[k])d-=len[k++]
  const f=len[k]>1e-6?Math.min(1,d/len[k]):0,x=way[k][0]+(way[k+1][0]-way[k][0])*f,z=way[k][1]+(way[k+1][1]-way[k][1])*f
  const floor=(x-p.x)*Math.sin(p.yaw)+(z-p.z)*Math.cos(p.yaw)<ISLAND.v?Math.max(p.y+.06,height(x,z)+.02):height(x,z)+.02
  out.push([x,Math.max(i&&i<n?floor:-1e9,root[1]+(end[1]-root[1])*t-4*t*(1-t)*sag),z])
 }
 return out
}
