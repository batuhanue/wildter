import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import type {Site} from '../valley.ts'
import {cutAt,type Chop} from '../simulation/chop.ts'
import {Saw} from '../simulation/saw.ts'
import {height} from '../world.ts'
import {bare} from './craft.ts'
import {firewood} from './campModels.ts'

// What the axe leaves to see: a dashed ring where the cut goes, filling up stroke by stroke; the notch
// that opens in a standing trunk; the pieces that fall off a log. Three draw calls while there is work,
// none otherwise. Ring and notch are laid on the tree's own surface, so every tree wears them right.
const COLS=19,ROWS=3,SPAN=.98,HALF=.19
export function createChopView(scene:T.Scene,game:Game,loose:(id:string,count?:number)=>T.InstancedMesh|null){
 const camp=game.camp,bin:{dispose():void}[]=[]
 const keep=<X extends {dispose():void}>(x:X)=>{bin.push(x);return x}
 const mesh=(max:number,m:T.Material)=>{
  const g=keep(new T.BufferGeometry());g.setAttribute('position',new T.BufferAttribute(new Float32Array(max*9),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(max*12),4).setUsage(T.DynamicDrawUsage))
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(max*9),3));const o=new T.Mesh(g,keep(m));o.frustumCulled=false;o.visible=false;scene.add(o);return o
 }
 const SEG=5,RING=12
 const ring=mesh(RING*SEG*2,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false,toneMapped:false}))
 const notch=mesh((COLS-1)*4,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x3a2c1a,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}));notch.receiveShadow=true
 const wood=new T.InstancedMesh(keep(bare([firewood()])),keep(new T.MeshLambertMaterial({vertexColors:true})),8);wood.count=0;wood.visible=false;wood.frustumCulled=false;wood.castShadow=true;scene.add(wood)
 const bits:{p:T.Vector3,v:T.Vector3,t:number,spin:number,yaw:number}[]=[]
 const ray=new T.Raycaster(),o=new T.Vector3(),d=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),k=new T.Vector3(),col=new T.Color(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const CREAM=new T.Color(0xf6eed6),DONE=new T.Color(0xf2a24a),PALE=new T.Color(0xf2d6a4),SHADE=new T.Color(0xcfa56c),CORE=new T.Color(0x7d5836)
 let was:Chop|null=null,site:Site|null=null,drawn=-1,after=0,glow=0
 let trunk:{x:number,z:number,y:number,r:number,face:number,skin:Float32Array}|null=null
 /** Feels the trunk's surface at the height of the cut. */
 const feel=(s:Site)=>{
  const probe=loose(s.id);if(!probe)return null
  probe.setMatrixAt(0,m.compose(o.set(s.x,s.y,s.z),q.setFromEuler(e.set(0,s.yaw,0)),k.set(s.w,s.h,s.d)));probe.updateMatrixWorld()
  const y=cutAt(s,s).y,to=(cx:number,cz:number,t:number,up:number)=>{
   // From outside towards the middle; what is met far out is a bough, not the trunk.
   ray.set(o.set(cx+Math.sin(t)*1.1,y+up,cz+Math.cos(t)*1.1),d.set(-Math.sin(t),0,-Math.cos(t)));ray.far=1.1
   const hit=ray.intersectObject(probe,false).at(-1);return hit?1.1-hit.distance:NaN
  }
  let cx=s.x,cz=s.z,r=.25
  for(let pass=0;pass<2;pass++){
   const got:[number,number][]=[];for(let i=0;i<14;i++){const t=i/14*Math.PI*2,l=to(cx,cz,t,0);if(l>0)got.push([t,l])}
   if(!got.length)break
   const mid=got.map(g=>g[1]).sort((x,y)=>x-y)[got.length>>1],near=got.filter(g=>g[1]<mid*1.5)
   cx+=near.reduce((n,g)=>n+Math.sin(g[0])*g[1],0)/near.length;cz+=near.reduce((n,g)=>n+Math.cos(g[0])*g[1],0)/near.length;r=mid
  }
  const f=game.walker?.feet()??s,face=Math.atan2(f.x-cx,f.z-cz),skin=new Float32Array(COLS*ROWS)
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const l=to(cx,cz,face+(i/(COLS-1)*2-1)*SPAN,(j-1)*HALF);skin[j*COLS+i]=l>r*.6&&l<r*1.5?l:r}
  // Lifted to the sharpest edge beside it, or the patch would sink behind the ridges of the bark.
  const flat=skin.slice();for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)skin[j*COLS+i]=Math.max(...[-1,0,1].flatMap(p=>[0,1,2].map(v=>flat[v*COLS+Math.max(0,Math.min(COLS-1,i+p))]*(p?.992:1))))
  probe.removeFromParent();probe.dispose()
  return {x:cx,z:cz,y,r,face,skin}
 }
 const put=(g:T.BufferGeometry,i:number,v:T.Vector3,n:T.Vector3|null,h:T.Color,alpha:number)=>{
  (g.attributes.position as T.BufferAttribute).setXYZ(i,v.x,v.y,v.z);(g.attributes.color as T.BufferAttribute).setXYZW(i,h.r,h.g,h.b,alpha);if(n)(g.attributes.normal as T.BufferAttribute).setXYZ(i,n.x,n.y,n.z)
 }
 const flush=(x:T.Mesh,n:number)=>{const g=x.geometry;g.setDrawRange(0,n);for(const id of ['position','color','normal'])g.attributes[id].needsUpdate=true;x.visible=n>0}
 /** A band of `n` dashes round an axis; the first `full` of them are filled. */
 const u=new T.Vector3(),w=new T.Vector3(),ax=new T.Vector3()
 const band=(at:T.Vector3,axis:T.Vector3,r:number,n:number,full:number,hue:T.Color,start:number,wide=.022)=>{
  let i=0;ax.copy(axis).normalize();u.set(ax.y>.8?0:0,ax.y>.8?0:1,ax.y>.8?1:0).cross(ax).normalize();w.crossVectors(ax,u)
  for(let s=0;s<n;s++)for(let j=0;j<SEG;j++){
   const t0=start+(s+.1+.8*j/SEG)/n*Math.PI*2,t1=start+(s+.1+.8*(j+1)/SEG)/n*Math.PI*2,on=s<full,h=on?hue:CREAM,al=on?1:.42,t=on?wide*1.25:wide*.75
   const P=(v:T.Vector3,x:number,up:number)=>v.copy(at).addScaledVector(u,Math.cos(x)*r).addScaledVector(w,Math.sin(x)*r).addScaledVector(ax,up)
   for(const [x,up] of [[t0,-t],[t1,-t],[t1,t],[t0,-t],[t1,t],[t0,t]] as const)put(ring.geometry,i++,P(a,x,up),null,h,al)
  }
  flush(ring,i)
 }
 const skinAt=(f:{r:number,skin:Float32Array},x:number,y:number)=>{
  const i=Math.max(0,Math.min(COLS-1.001,(x+1)/2*(COLS-1))),j=Math.max(0,Math.min(ROWS-1.001,(y+1)/2*(ROWS-1))),i0=Math.floor(i),j0=Math.floor(j),s=f.skin,g=(p:number,r:number)=>s[r*COLS+p]
  return (g(i0,j0)*(1-i+i0)+g(i0+1,j0)*(i-i0))*(1-j+j0)+(g(i0,j0+1)*(1-i+i0)+g(i0+1,j0+1)*(i-i0))*(j-j0)
 }
 // The axe opens a notch, the saw a cut no wider than its chain.
 const carve=(f:NonNullable<typeof trunk>,part:number,saw=false)=>{
  if(part<=0){notch.visible=false;return}
  const wide=saw?.92:.42+.58*part,tall=saw?.075:.3+.7*part;let i=0
  const P=(v:T.Vector3,x:number,s:number)=>{const y=s*tall*(1-x*x)**.7,t=f.face+x*wide*SPAN,l=skinAt(f,x*wide,y)+(s?.012:.008);return v.set(f.x+Math.sin(t)*l,f.y+y*HALF,f.z+Math.cos(t)*l)}
  const n=new T.Vector3()
  for(let j=0;j+1<COLS;j++)for(const s of [1,-1]){
   const x0=j/(COLS-1)*2-1,x1=(j+1)/(COLS-1)*2-1,t=f.face+(x0+x1)/2*wide*SPAN,rim=s>0?SHADE:PALE,v=.94+.12*((j*7+(s>0?3:0))%5)/5
   // The upper face looks down into shade, the lower one up at the sky.
   n.set(Math.sin(t)*.7,-s*.75,Math.cos(t)*.7).normalize()
   const go=(x:number,e:number,h:T.Color)=>put(notch.geometry,i++,P(a,x,e*s),n,col.copy(h).multiplyScalar(v*1.35),1)
   // Wound to face outwards on both halves, or one of them is lit from behind.
   if(s>0){go(x0,0,CORE);go(x1,0,CORE);go(x1,1,rim);go(x0,0,CORE);go(x1,1,rim);go(x0,1,rim)}else{go(x1,0,CORE);go(x0,0,CORE);go(x1,1,rim);go(x1,1,rim);go(x0,0,CORE);go(x0,1,rim)}
  }
  flush(notch,i)
 }
 return {
  /** Where the eye should rest, or null. */
  aim:null as T.Vector3|null,
  /** The trunk being felled, as felt. */
  get trunk(){return trunk},
  update(dt:number,shot:boolean){
   const job=camp.work,f=game.walker?.feet()
   for(const s of camp.chips.splice(0))for(const side of [-1,1]){
    const y=s.yaw,vx=-Math.sin(y)*side,vz=-Math.cos(y)*side;if(bits.length>=8)bits.shift()
    bits.push({p:new T.Vector3(s.x+vx*.1,s.y,s.z+vz*.1),v:new T.Vector3(vx*(1.3+Math.random()*.6),1.5+Math.random()*.6,vz*(1.3+Math.random()*.6)),t:0,spin:side*(5+Math.random()*4),yaw:y})
   }
   wood.count=0
   for(let i=bits.length-1;i>=0;i--){
    const s=bits[i];s.t+=dt;s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt)
    const y=height(s.p.x,s.p.z)+.07;if(s.p.y<y){s.p.y=y;s.v.set(s.v.x*.3,Math.abs(s.v.y)>1?-s.v.y*.25:0,s.v.z*.3);s.spin*=.3}
    if(s.t>1.5||!f){bits.splice(i,1);continue}
    // It lies a moment and is picked up.
    const up=Math.max(0,(s.t-1.15)/.35);b.set(f.x,f.y+.9,f.z);c.copy(s.p).lerp(b,up*up)
    s.yaw+=dt*s.spin*.2;wood.setMatrixAt(wood.count++,m.compose(c,q.setFromEuler(e.set(s.t<.5?s.t*s.spin:0,s.yaw,0,'YXZ')),k.setScalar(1.1*(1-up*.7))))
   }
   wood.visible=wood.count>0&&!shot;if(wood.count)wood.instanceMatrix.needsUpdate=true
   if(job!==was||job&&job.site!==site){
    // The last stroke turns the whole ring; it goes when the tree does.
    if(!job&&was?.job==='fell'&&was.done>=was.need){after=.7;glow=0}
    was=job;site=job?.site??null;drawn=-1
    if(job)trunk=job.job==='fell'?feel(job.site):null
   }
   if(shot||!job&&after<=0){ring.visible=notch.visible=false;this.aim=null;return}
   if(!job){
    after-=dt;glow+=dt;if(trunk&&after>0)band(o.set(trunk.x,trunk.y,trunk.z).clone(),new T.Vector3(0,1,0),trunk.r+.09+glow*.25,8,8,DONE,trunk.face);else ring.visible=notch.visible=false
    if(glow>.25)notch.visible=false
    this.aim=null;return
   }
   if(!f)return
   const at=cutAt(job.site,f)
   if(job.job==='fell'&&!trunk){trunk=feel(job.site)}
   if(drawn!==job.done){
    drawn=job.done
    if(trunk){band(new T.Vector3(trunk.x,trunk.y,trunk.z),new T.Vector3(0,1,0),trunk.r+.09,job.need,job.done,CREAM,trunk.face+Math.PI/2);carve(trunk,job.done/job.need,job instanceof Saw)}
    else{
     const s=job.site,r=job.job==='limb'?.11:s.id==='fallen_log'?s.d/2+.045:0;notch.visible=false
     if(r)band(new T.Vector3(at.x,job.job==='limb'?at.y:s.y+s.h*.5+(at.y-s.y-s.h*.5),at.z),new T.Vector3(at.dx,at.dy,at.dz),r,RING,RING,CREAM,0,.012);else ring.visible=false
    }
   }
   this.aim=(this.aim??new T.Vector3()).set(trunk?.x??at.x,at.y,trunk?.z??at.z)
  },
  dispose(){for(const x of [ring,notch,wood])x.removeFromParent();bin.forEach(x=>x.dispose())}
 }
}
