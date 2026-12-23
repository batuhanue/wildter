import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {Campsite,PART,PARTS,SIGN,type Part} from '../simulation/campsite.ts'
import {height} from '../world.ts'

// The player's camp while it is being built: the plan of every piece that is due, seen through like
// glass, and the piece under way, board by board. A finished piece is drawn by the scenery with all its
// likes, so a camp that stands costs nothing here. Two draw calls for each open piece within 45 m.
type Loose=(id:string,count?:number)=>T.InstancedMesh|null
const SEEN=45
export function createCampsiteView(scene:T.Scene,game:Game,loose:Loose){
 const c=game.camp.campsite,glass=new T.MeshBasicMaterial({color:0xf4ecd2,transparent:true,opacity:.26,fog:false}),cream=new T.Color(0xf4ecd2),red=new T.Color(0xc65a48)
 const bin:{dispose():void}[]=[glass]
 type Node={plan:T.Mesh,solid:T.Mesh,all:number}
 const nodes=new Map<string,Node>(),wanted=new Map<string,T.InstancedMesh>()
 // Packed models hold their triangles in any order: lowest first, so they grow from the ground up.
 const sorted=(g:T.BufferGeometry)=>{
  const q=g.index?g.toNonIndexed():g.clone(),p=q.attributes.position,n=p.count/3,order=Array.from({length:n},(_,i)=>i).sort((a,b)=>p.getY(a*3)+p.getY(a*3+1)+p.getY(a*3+2)-p.getY(b*3)-p.getY(b*3+1)-p.getY(b*3+2))
  for(const k of Object.keys(q.attributes)){const a=q.attributes[k] as T.BufferAttribute,s=a.itemSize*3,from=a.array.slice();for(let i=0;i<n;i++)for(let j=0;j<s;j++)a.array[i*s+j]=from[order[i]*s+j]}
  return q
 }
 const node=(thing:string)=>{
  let n=nodes.get(thing);if(n)return n
  const src=wanted.get(thing)??loose(thing);if(!src)return null
  const g=/^wood_rack/.test(thing)?sorted(src.geometry):src.geometry.clone()
  const all=g.index?g.index.count:g.attributes.position.count
  const solid=new T.Mesh(g,src.material),plan=new T.Mesh(src.geometry,glass);src.removeFromParent();src.dispose()
  solid.customDepthMaterial=src.customDepthMaterial;solid.castShadow=solid.receiveShadow=true;solid.visible=plan.visible=false;plan.renderOrder=3
  scene.add(solid,plan);bin.push(g);n={plan,solid,all};nodes.set(thing,n);return n
 }
 const stand=(m:T.Mesh,o:{x:number,y:number,z:number,yaw:number,w:number,h:number,d:number})=>{m.position.set(o.x,o.y,o.z);m.rotation.set(0,o.yaw,0);m.scale.set(o.w,o.h,o.d);m.visible=true}
 return {
  update(cam:T.PerspectiveCamera,time:number,shot:boolean){
   for(const n of nodes.values())n.plan.visible=n.solid.visible=false
   const s=c.at??c.ghost
   if(!s||Math.hypot(s.x-cam.position.x,s.z-cam.position.z)>SEEN)return
   const at=!c.at,list:(Part|typeof SIGN)[]=at?[...PARTS,SIGN]:c.open
   glass.color.copy(at&&!c.ghost!.ok?red:cream);glass.opacity=at?.3:.2+.06*Math.sin(time*2.4)
   for(const p of list){
    const n=node(p.thing);if(!n)continue
    const o=c.site(p,s),done='id' in p&&!at?c.part(p):0
    if(!shot)stand(n.plan,o)
    if(done<=0)continue
    stand(n.solid,o)
    // Canvas goes up as a whole; everything else is added to.
    if('how' in p&&p.how==='raise'){n.solid.scale.y*=.06+.94*done*done*(3-2*done);n.solid.geometry.setDrawRange(0,n.all)}
    else n.solid.geometry.setDrawRange(0,Math.floor(n.all*done/3)*3)
   }
  },
  dispose(){for(const n of nodes.values()){n.plan.removeFromParent();n.solid.removeFromParent()};bin.forEach(b=>b.dispose())}
 }
}
