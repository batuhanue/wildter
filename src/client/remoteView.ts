// Other players in the valley: their trucks (the coarse level of the textured model, or a
// plain box until it loads), a person shape when they are on foot, and a name tag.
// They are drawn only: no collision with this player's truck in M1.
import * as T from 'three'
import type {Remote} from '../net/online.ts'

type Car={root:T.Group,truck:T.Object3D,person:T.Mesh,tag:T.Sprite,skinned:boolean,name:string}

function tag(name:string,color:number){
 const c=document.createElement('canvas');c.width=256;c.height=64
 const x=c.getContext('2d')!
 x.font='600 30px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle'
 const w=Math.min(250,x.measureText(name).width+40)
 x.fillStyle='rgba(16,20,18,.72)';x.beginPath();x.roundRect(128-w/2,8,w,48,24);x.fill()
 x.fillStyle='#'+color.toString(16).padStart(6,'0');x.beginPath();x.arc(128-w/2+20,32,7,0,7);x.fill()
 x.fillStyle='#f4f1e8';x.fillText(name,138,33)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 const s=new T.Sprite(new T.SpriteMaterial({map:t,depthWrite:false,transparent:true}))
 s.scale.set(2.4,.6,1);s.renderOrder=10
 return s
}

export function remoteView(scene:T.Scene,gl:unknown){
 const renderer=gl instanceof T.WebGLRenderer?gl:null
 const cars=new Map<string,Car>()
 let model:T.Object3D|undefined
 // The coarse level only: ~1/10 of the detailed triangles, and it is what a truck tens of
 // metres away shows anyway.
 // Loaded when the first other player shows up, not alongside this player's own truck.
 let loading=false
 const load=()=>{if(loading||!renderer)return;loading=true;void (async()=>{
  const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await Promise.all([
   import('three/addons/loaders/GLTFLoader.js'),import('three/addons/loaders/KTX2Loader.js'),import('three/addons/libs/meshopt_decoder.module.js')])
  const ktx=new KTX2Loader().setWorkerLimit(1).setTranscoderPath('/vehicle/').detectSupport(renderer)
  try{
   const gltf=await new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).loadAsync('/vehicle/offroad.glb')
   const lod=gltf.scene.getObjectByName('lod1')
   if(!lod)return
   gltf.scene.updateMatrixWorld(true)
   const root=new T.Group()
   root.attach(lod);lod.visible=true
   lod.traverse(o=>{o.layers.set(0);if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}})
   model=root
   for(const c of cars.values())skin(c)
  }catch(e){console.warn('Remote truck model unavailable',e)}
  finally{ktx.dispose()}
 })()}
 const plain=new T.MeshStandardMaterial({color:0x6b7a80,roughness:.8})
 const box=new T.BoxGeometry(1.8,1.5,3.7).translate(0,.5,0)
 const body=new T.CapsuleGeometry(.28,1.1,4,8).translate(0,.83,0)
 function skin(c:Car){
  if(!model||c.skinned)return
  c.root.remove(c.truck)
  if(c.truck instanceof T.Mesh)(c.truck.material as T.Material).dispose()
  c.truck=model.clone(true);c.root.add(c.truck);c.skinned=true
 }
 function add(r:Remote){
  load()
  const root=new T.Group()
  const truck=new T.Mesh(box,plain.clone());(truck.material as T.MeshStandardMaterial).color.setHex(r.color);truck.castShadow=true
  const person=new T.Mesh(body,new T.MeshStandardMaterial({color:r.color,roughness:.7}))
  person.castShadow=true;person.visible=false
  const label=tag(r.name,r.color)
  root.add(truck);scene.add(root,person,label)
  const c={root,truck,person,tag:label,skinned:false,name:r.name}
  skin(c);cars.set(r.id,c)
  return c
 }
 function remove(id:string){
  const c=cars.get(id);if(!c)return
  c.root.removeFromParent();c.person.removeFromParent();c.tag.removeFromParent()
  ;(c.person.material as T.Material).dispose();c.tag.material.map?.dispose();c.tag.material.dispose()
  if(!c.skinned)(c.truck as T.Mesh<T.BufferGeometry,T.Material>).material.dispose()
  cars.delete(id)
 }
 return {
  get count(){return cars.size},
  update(list:Remote[],cam:T.Camera){
   const seen=new Set<string>()
   for(const r of list){
    seen.add(r.id)
    const c=cars.get(r.id)??add(r)
    const s=r.state
    c.root.position.set(...s.p);c.root.quaternion.set(...s.q)
    const walking=!!s.walk
    c.person.visible=walking
    if(s.walk){c.person.position.set(s.walk[0],s.walk[1],s.walk[2]);c.person.rotation.y=s.walk[3]}
    const head=walking?c.person.position:c.root.position
    c.tag.position.set(head.x,head.y+(walking?2.15:2.6),head.z)
    // Constant size on screen up to ~60 m, then shrinking like the truck.
    const d=cam.position.distanceTo(c.tag.position),k=Math.max(1,Math.min(d,60)/14)
    c.tag.scale.set(2.4*k,.6*k,1)
    c.tag.visible=d<400
   }
   for(const id of [...cars.keys()])if(!seen.has(id))remove(id)
  },
  dispose(){
   for(const id of [...cars.keys()])remove(id)
   box.dispose();body.dispose();plain.dispose()
   model?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat()){for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();m.dispose()}}})
  }
 }
}
