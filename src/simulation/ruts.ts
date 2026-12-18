import {surfaceAt,type Surface} from '../world.ts'

// Deformable ground: a sparse height-offset field the tyres press into.
// Positive values sit below the terrain (ruts), negative values are the pushed-up lips.
// 32 m tiles at 25 cm, created on first touch, so untouched ground costs nothing.
export const RUT={tile:32,res:.25,max:.3}
const N=RUT.tile/RUT.res
// How far each surface gives under a loaded tyre (metres at full load) and how much it bulges.
export const softness:Record<Surface,{depth:number,lip:number}>={
 mud:{depth:.17,lip:.45},water:{depth:.13,lip:.2},dirt:{depth:.12,lip:.35},grass:{depth:.07,lip:.25},
 gravel:{depth:.035,lip:.15},asphalt:{depth:0,lip:0},rock:{depth:0,lip:0}
}

export class Ruts{
 tiles=new Map<string,Float32Array>()
 /** Tiles changed since the client last uploaded them. */
 dirty=new Set<string>()
 version=0
 static key(i:number,j:number){return i+','+j}
 tile(i:number,j:number,create:boolean){
  const k=Ruts.key(i,j)
  let t=this.tiles.get(k)
  if(!t&&create){t=new Float32Array(N*N);this.tiles.set(k,t)}
  return t
 }
 private cell(gx:number,gz:number){
  const i=Math.floor(gx/N),j=Math.floor(gz/N)
  return {t:this.tile(i,j,false),o:(gz-j*N)*N+(gx-i*N)}
 }
 private raw(gx:number,gz:number){const {t,o}=this.cell(gx,gz);return t?t[o]:0}
 /** Bilinear rut depth at a world point. */
 depth(x:number,z:number){
  const fx=x/RUT.res,fz=z/RUT.res,gx=Math.floor(fx),gz=Math.floor(fz),u=fx-gx,v=fz-gz
  return (this.raw(gx,gz)*(1-u)+this.raw(gx+1,gz)*u)*(1-v)+(this.raw(gx,gz+1)*(1-u)+this.raw(gx+1,gz+1)*u)*v
 }
 /**
  * Press a tyre footprint into the ground. (fx,fz) is the rolling direction, `press` 0..1
  * the load share, `dig` extra depth from wheel spin. Returns the surface pressed.
  */
 stamp(x:number,z:number,fx:number,fz:number,width:number,press:number,dig:number){
  const kind=surfaceAt(x,z),s=softness[kind]
  if(s.depth<=0||press<=0)return kind
  const target=Math.min(RUT.max,s.depth*press*(1+dig*.5))
  const half=width/2,len=.32,reach=half+.3
  const r=Math.ceil((reach+len)/RUT.res)
  const cx=Math.round(x/RUT.res),cz=Math.round(z/RUT.res)
  const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l
  for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   const gx=cx+dx,gz=cz+dz,px=gx*RUT.res-x,pz=gz*RUT.res-z
   const along=Math.abs(px*fx+pz*fz),across=Math.abs(px*fz-pz*fx)
   if(along>len+.15||across>reach)continue
   const i=Math.floor(gx/N),j=Math.floor(gz/N),t=this.tile(i,j,true)!,o=(gz-j*N)*N+(gx-i*N)
   const fall=Math.min(1,Math.max(0,(len+.15-along)/.15))
   if(across<half){
    // Tread bed: rounded profile, deepening a little on every pass.
    // A rolling tyre presses to its load depth; only a spinning one keeps digging.
    const shape=Math.sqrt(1-(across/half)**2)*fall,want=target*(.6+.4*shape)
    const next=t[o]<want?t[o]+(want-Math.max(0,t[o]))*.35:t[o]+target*.004*dig*shape
    t[o]=Math.min(RUT.max,next)
   }else if(t[o]<=0){
    // Displaced soil heaps up just outside the tread.
    const k=1-(across-half)/(reach-half)
    t[o]=Math.min(t[o],-target*s.lip*Math.sin(Math.PI*k)*fall)
   }
   this.dirty.add(Ruts.key(i,j))
  }
  this.version++
  return kind
 }
 clear(){this.tiles.clear();this.dirty.clear();this.version++}
}
