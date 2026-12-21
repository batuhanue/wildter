import type {Object3D} from 'three'

// Only the visible LOD enters the colour and shadow passes.
export function shadowLod(near:Object3D,far:Object3D){
 for(const root of [near,far])root.traverse(o=>{
  const mesh=o as import('three').Mesh
  if(!mesh.isMesh)return
  const materials=[mesh.material].flat()
  mesh.castShadow=materials.every(m=>m.name!=='tinted_glass')
 })
 let detailed=true
 return (distance:number,cabin:boolean)=>{
  detailed=cabin||distance<12||(distance<=14&&detailed)
  near.visible=detailed
  far.visible=!detailed
 }
}
