import {unpackSoil,validSoil} from '../net/protocol.ts'
import {surfaceAt,type Surface} from '../world.ts'
import {snowAt,valley,waterDist} from '../valley.ts'

// World-space nodes shared by collision, drawing, storage and the room protocol.
// Positive millimetres are depressions, negative values displaced shoulders.
export const RUT={tile:32,res:.25,max:.3}
const N=RUT.tile/RUT.res
export type Soil=Surface|'sand'|'snow'
export const softness:Record<Soil,{depth:number,lip:number}>={
 mud:{depth:.085,lip:.32},water:{depth:.08,lip:.2},dirt:{depth:.045,lip:.32},grass:{depth:.045,lip:.24},
 gravel:{depth:.024,lip:.15},asphalt:{depth:0,lip:0},rock:{depth:0,lip:0},
 sand:{depth:.085,lip:.36},snow:{depth:.10,lip:.3}
}
export function soilAt(x:number,z:number,kind=surfaceAt(x,z)):Soil{
 if(valley&&kind==='grass'){
  if(snowAt(x,z)>.5)return 'snow'
  const shore=waterDist(x,z)
  if(shore>=1.05&&shore<1.21)return 'sand'
 }
 return kind
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
export function footprint(kind:Soil,load:number,width:number,spin:number,speed:number,wet:number){
 const pressure=Math.min(4,Math.max(0,load)*.32/Math.max(.12,width))
 const moisture=kind==='dirt'?1+1.5*wet:kind==='grass'?1+.65*wet:kind==='mud'?1+.24*wet:1
 const dwell=1/(1+.025*Math.abs(speed))
 return Math.min(RUT.max,softness[kind].depth*Math.sqrt(pressure)*moisture*dwell*(1+.5*clamp(spin)))
}
// Idempotent merge. A bed always supersedes a lip. Replaying a packet cannot dig again.
const merge=(a:number,b:number)=>a>0||b>0?Math.max(a,b):Math.min(a,b)
export class Ruts{
 ground=new Set<number>()
 tiles=new Map<string,Map<number,number>>()
 dirty=new Set<string>()
 pending=new Set<string>()
 physics=new Set<string>()
 outgoing=new Map<number,number>()
 version=0
 static key(i:number,j:number){return i+','+j}
 tile(i:number,j:number,create:boolean){
  const k=Ruts.key(i,j)
  let t=this.tiles.get(k)
  if(!t&&create){t=new Map();this.tiles.set(k,t)}
  return t
 }
 node(gx:number,gz:number){
  const i=Math.floor(gx/N),j=Math.floor(gz/N)
  return (this.tile(i,j,false)?.get((gz-j*N)*N+gx-i*N)??0)*.001
 }
 // Same diagonal as the Rapier triangles, including at negative coordinates.
 depth(x:number,z:number){
  const fx=x/RUT.res,fz=z/RUT.res,gx=Math.floor(fx),gz=Math.floor(fz),u=fx-gx,v=fz-gz
  const b=this.node(gx+1,gz),c=this.node(gx,gz+1)
  return u+v<=1?this.node(gx,gz)*(1-u-v)+b*u+c*v:this.node(gx+1,gz+1)*(u+v-1)+b*(1-v)+c*(1-u)
 }
 private changed(k:string,save=true){
  this.dirty.add(k);this.physics.add(k)
  if(save)this.pending.add(k)
  this.version++
 }
 private write(gx:number,gz:number,mm:number,local:boolean){
  const i=Math.floor(gx/N),j=Math.floor(gz/N),o=(gz-j*N)*N+gx-i*N
  const t=this.tile(i,j,true)!,old=t.get(o)??0,next=merge(old,mm)
  if(old===next)return
  t.set(o,next);this.changed(Ruts.key(i,j))
  if(local){
   const id=(gz+8192)*16384+gx+8192
   this.outgoing.set(id,next)
   if(this.outgoing.size>256)this.outgoing.delete(this.outgoing.keys().next().value!)
  }
 }
 stamp(x:number,z:number,fx:number,fz:number,width:number,press:number,dig:number,speed=3,wet=0,kind=soilAt(x,z)){
  const s=softness[kind],l=Math.hypot(fx,fz)
  if(!s.depth||press<=0||!l||!Number.isFinite(x+z+l+press+dig+width+speed+wet)||width<=0||width>2)return kind
  const target=footprint(kind,press,width,dig,speed,wet)
  const half=width/2,len=.32,reach=half+.3
  const r=Math.ceil(Math.hypot(reach,len+.14)/RUT.res)
  const cx=Math.round(x/RUT.res),cz=Math.round(z/RUT.res)
  fx/=l;fz/=l
  for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   const gx=cx+dx,gz=cz+dz,px=gx*RUT.res-x,pz=gz*RUT.res-z
   const along=Math.abs(px*fx+pz*fz),across=Math.abs(px*fz-pz*fx)
   if(along>=len+.14||across>=reach)continue
   const fall=clamp((len+.14-along)/.24)
   const old=this.node(gx,gz)
   // Soft shoulder transition avoids a step when a tread straddles two grid nodes.
   const bed=clamp((half+.08-across)/.14)
   const shape=fall*bed
   // A hard landing presses its hollow at once.
   const rate=Math.min(.8,.17*clamp(Math.abs(speed)/3)+.022*clamp(dig)+.3*Math.max(0,press-1.65))
   const next=bed>0?Math.max(0,old)+Math.max(0,target*shape-Math.max(0,old))*rate+
    shape*(.0008*clamp(dig)+.00016*clamp(Math.abs(speed)/3)):
    -target*s.lip*Math.sin(Math.PI*(reach-across)/(reach-half-.08))*fall
   const mm=Math.round(Math.max(-.12,Math.min(target*1.1+.025,RUT.max,next))*1000)
   if(!mm||merge(Math.round(old*1000),mm)===Math.round(old*1000))continue
   // Don't spread a soft shoulder onto an adjoining paved road.
   if(!old&&!softness[surfaceAt(gx*RUT.res,gz*RUT.res)].depth)continue
   this.write(gx,gz,mm,true)
  }
  return kind
 }
 drain(x:number,z:number){
  const batch:number[]=[]
  for(const [id,mm] of this.outgoing){
   this.outgoing.delete(id)
   const n=id*512+mm+120
   if(validSoil(n,x,z))batch.push(n)
   if(batch.length===64)break
  }
  return batch
 }
 apply(nodes:number[]){
  for(const n of nodes){
   const {x,z,mm}=unpackSoil(n)
   if(!validSoil(n,x,z)||!softness[surfaceAt(x,z)].depth)continue
   this.write(x/RUT.res,z/RUT.res,mm,false)
  }
 }
 pack(k:string){
  const t=this.tiles.get(k),out=new Int16Array(2*(t?.size??0))
  let p=0
  t?.forEach((mm,i)=>{out[p++]=i;out[p++]=mm})
  return out
 }
 restore(k:string,data:Int16Array){
  if(!(data instanceof Int16Array)||data.length%2||data.length>2*N*N)return false
  for(let i=0;i<data.length;i+=2)if(data[i]<0||data[i]>=N*N||data[i+1]<-120||data[i+1]>300)return false
  const t=this.tiles.get(k)??new Map<number,number>()
  for(let i=0;i<data.length;i+=2)t.set(data[i],merge(t.get(data[i])??0,data[i+1]))
  if(t.size){this.tiles.set(k,t);this.changed(k,false)}
  return true
 }
 evict(k:string){
  if(!this.pending.has(k)&&this.tiles.delete(k))this.changed(k,false)
 }
 clear(){
  for(const k of this.tiles.keys())this.changed(k)
  this.tiles.clear();this.outgoing.clear()
 }
}
