import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

function release(root:T.Object3D){
 const resources=new Set<{dispose():void}>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  resources.add(o.geometry)
  for(const material of [o.material].flat()){
   resources.add(material)
   for(const prop of Object.values(material))if(prop instanceof T.Texture)resources.add(prop)
  }
 })
 resources.forEach(r=>r.dispose())
}

export async function loadSkin(renderer:T.WebGLRenderer){
 const ktx=new KTX2Loader().setWorkerLimit(2).setTranscoderPath('/vehicle/').detectSupport(renderer)
 const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.loadAsync('/vehicle/offroad.glb').finally(()=>ktx.dispose())
 try{
  const find=(name:string)=>{
   const node=scene.getObjectByName(name)
   if(!node)throw Error('Missing '+name)
   return node
  }
  const levels=[0,1].map(i=>{
   const root=find('lod'+i)
   return {
    root, steering:find('steering'+i),
    door:root.getObjectByName('left')?.getObjectByName('door_front'),
    trunk:root.getObjectByName('trunk_lid'),
    hubs:[0,1,2,3].map(j=>find('hub'+i+'_'+j))
   }
  })
  const glasses=new Set<T.MeshStandardMaterial>()
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material
   if(m.name==='tinted_glass'){m.forceSinglePass=true;glasses.add(m);return}
   if(!m.map||!m.normalMap||!m.roughnessMap||!m.metalnessMap)throw Error('Incomplete PBR '+o.name)
   o.receiveShadow=true
   o.castShadow=levels[0].root.getObjectById(o.id)!==undefined
  })
  let level=0
  return {
   scene,
   sync(distance:number,wheels:T.Group[],inside=false,door=0,trunk=0){
    level=inside?0:distance>14?1:distance<12?0:level
    levels[0].root.visible=level===0
    levels[1].root.visible=level===1
    for(const g of glasses)g.opacity=inside?.1:.4
    const active=levels[level]
    if(active.door)active.door.rotation.y=-door
    if(active.trunk)active.trunk.rotation.y=-trunk
    active.steering.rotation.z=-wheels[0].rotation.y*8
    active.hubs.forEach((hub,i)=>{
     const pivot=wheels[i]
     hub.position.copy(pivot.position)
     hub.quaternion.copy(pivot.quaternion).multiply(pivot.children[0].quaternion)
    })
   },
   dispose(){scene.removeFromParent();release(scene)}
  }
 }catch(error){release(scene);throw error}
}
