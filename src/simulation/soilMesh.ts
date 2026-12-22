import R from '@dimforge/rapier3d-compat'
import {GRID,SIZE} from '../world.ts'
import {RUT,Ruts} from './ruts.ts'

// 40 m Rapier pages. Retriangulate only 2.5 m squares with changed nodes.
// Page boundaries share the same samples. A changed edge marks both neighbours.
const PAGE=40,CELLS=16,SUB=10,STEP=PAGE/CELLS,AHEAD=3
// Without this a tyre pressed into flat ground catches on the unseen edge between two triangles and is
// thrown sideways: hard landings on a level road rolled the truck over.
const SMOOTH=R.TriMeshFlags.FIX_INTERNAL_EDGES
export class SoilMesh{
 private pages=new Map<string,R.Collider>()
 private active=new Set<string>()
 private verts:Float32Array
 private ruts:Ruts
 private world:R.World
 rebuilds=0
 constructor(world:R.World,verts:Float32Array,ruts:Ruts){
  this.world=world;this.verts=verts;this.ruts=ruts
  if(STEP!==SIZE/GRID||SUB*RUT.res!==STEP||SIZE%(2*PAGE))throw Error('Invalid valley grid')
 }
 // Pages are made as the truck or the player comes near, never all at once: the whole map is
 // thousands of meshes, and each one costs Rapier memory and a garbage collection.
 private make(i:number,j:number){
  const key=Ruts.key(i,j)
  if(this.pages.has(key)||Math.abs(i+.5)>SIZE/2/PAGE||Math.abs(j+.5)>SIZE/2/PAGE)return false
  const [v,t]=this.geometry(i,j)
  const page=this.world.createCollider(R.ColliderDesc.trimesh(v,t,SMOOTH).setFriction(.9))
  this.pages.set(key,page);this.ruts.ground.add(page.handle)
  return true
 }
 private wanted:[number,number][]=[]
 private centre:number[]=[]
 // The page underfoot and its neighbours at once; the ring out to 120-160 m one page per step.
 // Runs before every physics step, so nothing ever stands on ground that is not there yet.
 approach(x:number,z:number,truck:{x:number,z:number},loose:R.RigidBody[]=[]){
  const region=[x,z,truck.x,truck.z].map(n=>Math.floor(n/PAGE))
  for(const b of loose)if(!b.isSleeping()){const p=b.translation();this.make(Math.floor(p.x/PAGE),Math.floor(p.z/PAGE))}
  if(region.some((v,k)=>v!==this.centre[k])){
   this.centre=region
   this.wanted.length=0
   for(let k=0;k<4;k+=2)for(let d=0;d<=AHEAD;d++)for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==d)continue
    const a=region[k]+i,b=region[k+1]+j
    if(d<2)this.make(a,b)
    else if(!this.pages.has(Ruts.key(a,b)))this.wanted.push([a,b])
   }
  }
  while(this.wanted.length){const [a,b]=this.wanted.shift()!;if(this.make(a,b))break}
 }
 private geometry(i:number,j:number,detail?:Set<number>){
  const base=(CELLS+1)**2,extra=detail?.size??0
  const v=new Float32Array((base+extra*(SUB+1)**2)*3)
  const t=new Uint32Array((CELLS**2+extra*(SUB**2-1))*6)
  const ox=i*PAGE,oz=j*PAGE
  let p=0,n=0
  const face=(a:number,s:number)=>{
   t[n++]=a;t[n++]=a+s;t[n++]=a+1;t[n++]=a+1;t[n++]=a+s;t[n++]=a+s+1
  }
  for(let z=0;z<=CELLS;z++)for(let x=0;x<=CELLS;x++){
   const k=(j*CELLS+GRID/2+z)*(GRID+1)+i*CELLS+GRID/2+x
   v[p++]=ox+x*STEP;v[p++]=this.verts[3*k+1];v[p++]=oz+z*STEP
  }
  for(let z=0;z<CELLS;z++)for(let x=0;x<CELLS;x++){
   const a=z*(CELLS+1)+x
   if(!detail?.has(z*CELLS+x)){face(a,CELLS+1);continue}
   const A=v[3*a+1],B=v[3*(a+1)+1],C=v[3*(a+CELLS+1)+1],D=v[3*(a+CELLS+2)+1]
   for(let y=0;y<=SUB;y++)for(let u=0;u<=SUB;u++){
    const X=ox+x*STEP+u*RUT.res,Z=oz+z*STEP+y*RUT.res
    const h=u+y<=SUB?A+(B-A)*u/SUB+(C-A)*y/SUB:D+(C-D)*(1-u/SUB)+(B-D)*(1-y/SUB)
    if(y<SUB&&u<SUB)face(p/3,SUB+1)
    v[p++]=X;v[p++]=h-this.ruts.node(X/RUT.res,Z/RUT.res);v[p++]=Z
   }
  }
  return [v,t] as const
 }
 private squares(i:number,j:number){
  const cells=new Set<number>(),x=i*PAGE,z=j*PAGE,N=RUT.tile/RUT.res
  for(let b=Math.floor(z/RUT.tile);b<=Math.floor((z+PAGE)/RUT.tile);b++)
   for(let a=Math.floor(x/RUT.tile);a<=Math.floor((x+PAGE)/RUT.tile);a++){
    this.ruts.tile(a,b,false)?.forEach((_,o)=>{
     const u=a*N+o%N-x/RUT.res,v=b*N+Math.floor(o/N)-z/RUT.res
     if(u<0||v<0||u>CELLS*SUB||v>CELLS*SUB)return
     for(let r=Math.max(0,Math.floor((v-1)/SUB));r<=Math.min(CELLS-1,Math.floor(v/SUB));r++)
      for(let c=Math.max(0,Math.floor((u-1)/SUB));c<=Math.min(CELLS-1,Math.floor(u/SUB));c++)cells.add(r*CELLS+c)
    })
   }
  return cells
 }
 private last=''
 sync(x:number,z:number,truck:{x:number,z:number}){
  this.approach(x,z,truck)
  const region=[x,z,truck.x,truck.z].map(n=>Math.floor(n/PAGE))
  const tag=region.join('/'),dirty=this.ruts.physics
  if(tag===this.last&&!dirty.size)return
  const next=new Set<string>()
  for(let k=0;k<4;k+=2)for(let i=region[k]-1;i<=region[k]+1;i++)for(let j=region[k+1]-1;j<=region[k+1]+1;j++)next.add(Ruts.key(i,j))
  const refresh=new Set<string>()
  for(const key of this.active)if(!next.has(key))refresh.add(key)
  for(const key of next)if(!this.active.has(key))refresh.add(key)
  for(const key of dirty){
   const [a,b]=key.split(',').map(v=>Number(v)*RUT.tile)
   for(let i=Math.floor((a-RUT.res)/PAGE);i<=Math.floor((a+RUT.tile-RUT.res)/PAGE);i++)
    for(let j=Math.floor((b-RUT.res)/PAGE);j<=Math.floor((b+RUT.tile-RUT.res)/PAGE);j++){
     const id=Ruts.key(i,j)
     if(next.has(id))refresh.add(id)
    }
  }
  for(const key of refresh){
   const page=this.pages.get(key)
   if(!page)continue
   const [i,j]=key.split(',').map(Number)
   const cells=next.has(key)?this.squares(i,j):undefined
   if(!cells?.size&&!this.refined.has(key))continue
   page.setShape(new R.TriMesh(...this.geometry(i,j,cells),SMOOTH))
   if(cells?.size)this.refined.add(key)
   else this.refined.delete(key)
   this.rebuilds++
  }
  this.last=tag;this.active=next;dirty.clear()
 }
 private refined=new Set<string>()
}
