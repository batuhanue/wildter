// The big map is the valley itself, seen from above: the same ground, water, trees, houses and light as
// the game, drawn with a camera of its own. The game stands still while it is open, so the map gets the
// whole frame. Nothing the game keeps (instance lists, draw distances, camera) is touched for good.
import * as T from 'three'
import {SIZE} from '../world.ts'

/** Where the map looks: metres, CSS pixels a metre, turned by `turn` radians (0 has north up). */
export type Gaze={x:number,z:number,zoom:number,turn:number}
export type Parts={
 scene:T.Scene,renderer:T.WebGLRenderer,sun:T.DirectionalLight,camera:T.PerspectiveCamera
 height:(x:number,z:number)=>number
 /** Sky, sun and water for the map's hour; gives back the way to the light. */
 light:()=>T.Vector3
 /** Ground, roads and yards in one fineness: that of ground `away` metres off in the game. */
 ground:(away:number,zoom:number)=>void
 done:()=>void
 things:(group:T.Group,view:T.Frustum,slack:number,px:number,trees:boolean)=>void
 tick:(now:number)=>void
}
const FOV=22,HALF=Math.tan(FOV*Math.PI/360)
/** Trees a square metre and triangles a tree: full models are drawn while the view holds fewer than MOST triangles of them. */
const WOOD=.0057*750,MOST=2e6
// Things that belong to the player's own eyes, or would stand between the map and the ground.
const OWN=/^(grass|far-forest|sky-dome|clouds|rain|rain-crowns|downpipes|sunbeams|beams|far-mountains)$|-(\d+(-far)?|shadow)$/
export const steepness=(zoom:number)=>{const t=Math.min(1,Math.max(0,Math.log(2.6/zoom)/Math.log(2.6/.5)));return (38+16*t*t*(3-2*t))*Math.PI/180}

export function createOverview(o:Parts){
 const {scene,renderer,sun}=o,cam=new T.PerspectiveCamera(FOV,1,10,5000),group=new T.Group()
 group.name='map-things';group.visible=false;scene.add(group)
 let board:T.Mesh|undefined
 const hidden:T.Object3D[]=[],frustum=new T.Frustum(),m=new T.Matrix4(),v=new T.Vector3(),ray=new T.Ray()
 const right=new T.Vector3(),up=new T.Vector3(),at=new T.Vector3()
 let on=false,level=0,packed={x:1e9,z:0,zoom:1,turn:0},dir=new T.Vector3(0,1,0)
 const kept={fog:0,left:0,far:0,normal:0,auto:true}
 const w=()=>renderer.domElement.clientWidth||innerWidth,h=()=>renderer.domElement.clientHeight||innerHeight
 const full=(g:Gaze)=>w()*h()/g.zoom**2/Math.sin(steepness(g.zoom))*WOOD<MOST
 let wood=true
 function aim(g:Gaze){
  const pitch=steepness(g.zoom),far=h()/(2*HALF*g.zoom)
  cam.aspect=w()/h();cam.near=far*.35;cam.far=far*3+900
  cam.position.set(g.x-Math.sin(g.turn)*Math.cos(pitch)*far,level+Math.sin(pitch)*far,g.z-Math.cos(g.turn)*Math.cos(pitch)*far)
  cam.lookAt(at.set(g.x,level,g.z));cam.updateProjectionMatrix();cam.updateMatrixWorld()
  return far
 }
 /** Lists, shadows and fineness again, wide enough that the view can slide a good way before the next time. */
 function pack(g:Gaze){
  packed={...g}
  const wide=w()/g.zoom,deep=h()/g.zoom/Math.sin(steepness(g.zoom)),slack=.16*Math.min(wide,deep)
  o.ground(.816*h()/g.zoom,g.zoom)
  frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const trees=full(g)
  o.things(group,frustum,slack,g.zoom,wood=trees)
  // One shadow map over all that is seen, drawn when this changes and not every frame.
  const r=Math.min(SIZE*.72,Math.hypot(wide,deep)*.5*1.12+slack),s=sun.shadow.camera,texel=2*r/sun.shadow.mapSize.x
  right.crossVectors(v.set(0,1,0),dir).normalize();up.crossVectors(dir,right).normalize()
  at.set(g.x,level,g.z)
  const a=at.dot(right),b=at.dot(up)
  at.addScaledVector(right,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b)
  s.left=s.bottom=-r;s.right=s.top=r;s.far=r*3+400;s.updateProjectionMatrix()
  sun.target.position.copy(at);sun.position.copy(at).addScaledVector(dir,r*1.5+200);sun.shadow.normalBias=texel*.9
  sun.updateMatrixWorld();sun.target.updateMatrixWorld()
  renderer.shadowMap.needsUpdate=true
 }
 const ndc=new T.Vector3()
 return {
  open(g:Gaze){
   if(on)return
   on=true;level=o.height(g.x,g.z)
   for(const c of scene.children)if(c.visible&&c!==group&&(c===o.camera||OWN.test(c.name)||c instanceof T.Points||c.name==='')&&!lit(c)){c.visible=false;hidden.push(c)}
   const s=sun.shadow
   kept.fog=(scene.fog as T.FogExp2).density;kept.left=s.camera.right;kept.far=s.camera.far;kept.normal=s.normalBias
   kept.auto=renderer.shadowMap.autoUpdate
   renderer.shadowMap.autoUpdate=false;group.visible=true
   if(!board)group.add(board=slab(o.height))
   // Light from behind the eye's left or right shoulder, as on any painted map, at the hour's own height.
   dir.copy(o.light());dir.z=-Math.max(.32,Math.abs(dir.z)*.7);if(Math.abs(dir.x)<.35)dir.x=.35*Math.sign(dir.x||1);dir.y=Math.max(dir.y,.62);dir.normalize()
   ;(scene.background as T.Color).set(0x2f362b);packed.x=1e9;aim(g)
  },
  close(){
   if(!on)return
   on=false;group.visible=false
   for(const c of hidden)c.visible=true
   hidden.length=0
   const s=sun.shadow,c=s.camera
   c.left=c.bottom=-kept.left;c.right=c.top=kept.left;c.far=kept.far;c.updateProjectionMatrix();s.normalBias=kept.normal
   ;(scene.fog as T.FogExp2).density=kept.fog
   renderer.shadowMap.autoUpdate=kept.auto;renderer.shadowMap.needsUpdate=true
   o.done()
  },
  /** Turns the eye without drawing, for finding places on the screen it will show. */
  look:aim,
  draw(g:Gaze,now:number){
   // The eye keeps its height over the land as the map slides, instead of riding every bump.
   level+=(o.height(g.x,g.z)-level)*.12
   const far=aim(g),r=g.zoom/packed.zoom,slack=.13*Math.min(w(),h())/packed.zoom
   ;(scene.fog as T.FogExp2).density=(.05+.12*Math.min(1,g.zoom/2))/far
   if(Math.hypot(g.x-packed.x,g.z-packed.z)>slack||r<.93||r>1.18||Math.abs(g.turn-packed.turn)>.05||full(g)!==wood)pack(g)
   o.tick(now)
   renderer.render(scene,cam)
  },
  /** A place on the ground in CSS pixels. */
  project(x:number,z:number,y=o.height(x,z)):[number,number]{
   ndc.set(x,y,z).project(cam)
   return ndc.z>1?[-1e4,-1e4]:[(ndc.x*.5+.5)*w(),(.5-ndc.y*.5)*h()]
  },
  /** The ground under a point of the screen; `flat` asks the level plane the map slides on. */
  pick(px:number,py:number,flat=false):{x:number,z:number}{
   ray.origin.copy(cam.position);ray.direction.set(px/w()*2-1,1-py/h()*2,.5).unproject(cam).sub(cam.position).normalize()
   const d=ray.direction
   if(d.y>-.05)d.setY(-.05).normalize()
   const t=(ray.origin.y-level)/-d.y
   if(!flat){
    // Down the ray from the highest a hill can be, then halve in on the ground.
    let a=Math.max(0,(ray.origin.y-level-420)/-d.y),b=a;const step=Math.max(2,t/500)
    const over=(s:number)=>ray.origin.y+d.y*s-o.height(ray.origin.x+d.x*s,ray.origin.z+d.z*s)
    while(b<t*1.6&&over(b)>0){a=b;b+=step}
    for(let i=0;i<14;i++){const c=(a+b)/2;if(over(c)>0)a=c;else b=c}
    return {x:ray.origin.x+d.x*b,z:ray.origin.z+d.z*b}
   }
   return {x:ray.origin.x+d.x*t,z:ray.origin.z+d.z*t}
  },
  height:o.height
 }
}
/** The cut sides of the land where the map ends: turf, earth and rock in layers, like a model on a table. */
function slab(height:(x:number,z:number)=>number){
 const pos:number[]=[],nor:number[]=[],col:number[]=[],idx:number[]=[],half=SIZE/2+.25,N=SIZE/10,floor=-78,c=new T.Color()
 const bands:[number,number][]=[[0,0x5f6636],[1.6,0x6d5436],[7,0x7d6140],[16,0x6a5640],[27,0x77716a],[44,0x666461],[1e3,0x575654]]
 for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const base=pos.length/3
  for(let i=0;i<=N;i++){
   const t=(i/N-.5)*SIZE*(nx-nz||1),x=nx?nx*half:t,z=nz?nz*half:t,top=height(Math.max(-SIZE/2,Math.min(SIZE/2,x)),Math.max(-SIZE/2,Math.min(SIZE/2,z)))
   for(const [d,hex] of bands){pos.push(x,Math.max(floor,top-d-(d>0&&d<1e3?1.4*Math.sin(i*.37+d)+.9*Math.sin(i*1.3+d*2):0)),z);nor.push(nx,.25,nz);c.set(hex);col.push(c.r,c.g,c.b)}
   if(i)for(let k=0;k<bands.length-1;k++){const a=base+(i-1)*bands.length+k,b=a+bands.length;idx.push(a,a+1,b,b,a+1,b+1)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
 const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));m.name='map-slab';m.matrixAutoUpdate=false
 return m
}
/** Lamps stay switched on: a changed number of lights compiles every shader anew. */
function lit(c:T.Object3D){let l=false;c.traverse(x=>{if((x as T.Light).isLight)l=true});return l}
export type Overview=ReturnType<typeof createOverview>
