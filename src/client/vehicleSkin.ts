import {shadowLod} from './shadowLod.ts'
import {retry} from './retry.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {sharpen} from './quality.ts'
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

// offroad.glb ships the whole rear tub (quarter walls, cargo floor, jump seats, roof cap)
// inside tailgate_0, so rotating trunk_lid swung the entire back of the truck open.
// Split it at load: only the thin door slab (and what bolts to it) keeps moving with
// the hinge, every other triangle is re-parented to the body at its rest pose.
function splitTailgate(lid:T.Object3D){
 lid.updateMatrixWorld(true)
 const toLid=new T.Matrix4().copy(lid.matrixWorld).invert()
 const v=new T.Vector3(),c=new T.Vector3()
 const door=(x:T.Vector3)=>x.z<.1+.25*Math.max(x.y,0)
 for(const mesh of [...lid.children]){
  if(!(mesh instanceof T.Mesh)||!mesh.geometry.index||mesh.name==='back_glass'||mesh.name.startsWith('wheel'))continue
  const g=mesh.geometry as T.BufferGeometry,P=g.attributes.position,I=g.index!.array
  const m=new T.Matrix4().multiplyMatrices(toLid,mesh.matrixWorld)
  const local=new Float32Array(P.count*3)
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);v.toArray(local,i*3)}
  // Group triangles into connected pieces (by welded position); small pieces move as a
  // whole so lamps and handles never tear, the big shell is cut per triangle.
  const key=(i:number)=>Math.round(local[i*3]*1e3)+','+Math.round(local[i*3+1]*1e3)+','+Math.round(local[i*3+2]*1e3)
  const parent=new Map<string,string>()
  const find=(k:string):string=>{let r=k;while(parent.get(r)!==r)r=parent.get(r)!;parent.set(k,r);return r}
  const keys:string[]=[]
  for(let i=0;i<P.count;i++){const k=key(i);keys.push(k);if(!parent.has(k))parent.set(k,k)}
  for(let t=0;t<I.length;t+=3){const a=find(keys[I[t]]);for(const j of [I[t+1],I[t+2]]){const b=find(keys[j]);if(a!==b)parent.set(b,a)}}
  const pieces=new Map<string,{n:number,sum:T.Vector3}>()
  for(let t=0;t<I.length;t+=3){
   const r=find(keys[I[t]]);let e=pieces.get(r);if(!e)pieces.set(r,e={n:0,sum:new T.Vector3()})
   for(const j of [I[t],I[t+1],I[t+2]])e.sum.add(v.fromArray(local,j*3))
   e.n++
  }
  let shell='',most=0
  for(const [r,e] of pieces)if(e.n>most){most=e.n;shell=r}
  const moving:number[]=[],still:number[]=[]
  for(let t=0;t<I.length;t+=3){
   const r=find(keys[I[t]])
   if(r===shell){c.set(0,0,0);for(const j of [I[t],I[t+1],I[t+2]])c.add(v.fromArray(local,j*3));c.multiplyScalar(1/3)}
   else{const e=pieces.get(r)!;c.copy(e.sum).multiplyScalar(1/(e.n*3))}
   ;(door(c)?moving:still).push(I[t],I[t+1],I[t+2])
  }
  if(!still.length)continue
  const make=(idx:number[])=>{const n=g.clone();n.setIndex(idx);n.clearGroups();return n}
  const body=new T.Mesh(make(still),mesh.material)
  body.name=mesh.name+'_body'
  mesh.geometry=make(moving)
  g.dispose()
  mesh.add(body)
  lid.parent!.attach(body)
 }
}



// The front doors' panes are painted pale into the door's own texture. Cut them out as real glass,
// so the cab shows through from outside and the glass takes the sky like the other windows.
function glazeDoors(root:T.Object3D,glass:T.Material){
 root.updateMatrixWorld(true)
 const inv=new T.Matrix4().copy(root.matrixWorld).invert(),q=[0,1,2].map(()=>new T.Vector3()),c=new T.Vector3(),n=new T.Vector3(),e=new T.Vector3(),found:T.Mesh[]=[]
 root.traverse(o=>{if(o instanceof T.Mesh&&o.material.name==='front')found.push(o)})
 for(const mesh of found){
  const g=mesh.geometry as T.BufferGeometry,I=g.index!.array,P=g.attributes.position,m=new T.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),pane:number[]=[],rest:number[]=[]
  for(let t=0;t<I.length;t+=3){
   for(let k=0;k<3;k++)q[k].fromBufferAttribute(P,I[t+k]).applyMatrix4(m)
   c.copy(q[0]).add(q[1]).add(q[2]).multiplyScalar(1/3);n.crossVectors(e.copy(q[1]).sub(q[0]),q[2].clone().sub(q[0])).normalize()
   const flat=q.every(v=>Math.abs(v.x)>.7215&&Math.abs(v.x)<.7315)&&Math.abs(n.x)>.98
   ;(flat&&c.y>.56&&c.y<1&&c.z>-.05&&c.z<.56?pane:rest).push(I[t],I[t+1],I[t+2])
  }
  if(!pane.length)continue
  const make=(idx:number[])=>{const k=g.clone();k.setIndex(idx);k.clearGroups();return k},window=new T.Mesh(make(pane),glass)
  window.name='door_glass';mesh.geometry=make(rest);g.dispose();mesh.add(window)
 }
}

export async function loadSkin(renderer:T.WebGLRenderer){
 const ktx=new KTX2Loader().setWorkerLimit(2).setTranscoderPath('/vehicle/').detectSupport(renderer)
 const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await retry(()=>loader.loadAsync('/vehicle/offroad.glb')).finally(()=>ktx.dispose())
 sharpen(scene)
 try{
  const find=(name:string)=>{
   const node=scene.getObjectByName(name)
   if(!node)throw Error('Missing '+name)
   return node
  }
  const levels=[0,1].map(i=>{
   const root=find('lod'+i)
   const lid=root.getObjectByName('trunk_lid')
   if(lid)splitTailgate(lid)
   return {
    root, steering:find('steering'+i),
    door:root.getObjectByName('left')?.getObjectByName('door_front'),
    trunk:root.getObjectByName('trunk_lid'),
    hubs:[0,1,2,3].map(j=>find('hub'+i+'_'+j))
   }
  })
  // The fifth wheel hangs on the tailgate until somebody takes it off.
  scene.updateMatrixWorld(true)
  const spares=levels.map(l=>{
   const mesh=l.trunk?.children.find(o=>o instanceof T.Mesh&&o.material.name==='wheel')
   if(!mesh)return null
   const c=new T.Box3().setFromObject(mesh).getCenter(new T.Vector3())
   return {mesh,home:mesh.parent!,root:l.root,local:mesh.matrix.clone(),rest:new T.Matrix4().makeTranslation(-c.x,-c.y,-c.z).multiply(mesh.matrixWorld)}
  })
  const glasses=new Set<T.MeshStandardMaterial>()
  let tint:T.Material|undefined;scene.traverse(o=>{if(o instanceof T.Mesh&&o.material.name==='tinted_glass')tint=o.material})
  if(tint)for(const l of levels)glazeDoors(l.root,tint)
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material
   if(m.name==='tinted_glass'){m.forceSinglePass=true;glasses.add(m);return}
   if(!m.map||!m.normalMap||!m.roughnessMap||!m.metalnessMap)throw Error('Incomplete PBR '+o.name)
   o.receiveShadow=true
  })
  const select=shadowLod(levels[0].root,levels[1].root)
  return {
   scene,
   sync(distance:number,wheels:T.Group[],inside=false,door=0,trunk=0,handwheelRad=0,spare?:T.Matrix4|null){
    select(distance,inside)
    for(const g of glasses)g.opacity=inside?.1:.4
    for(const s of spares)if(s){
     if(spare){if(s.mesh.parent!==s.root)s.root.add(s.mesh);s.mesh.matrixAutoUpdate=false;s.mesh.matrix.multiplyMatrices(spare,s.rest);s.mesh.matrixWorldNeedsUpdate=true}
     else if(s.mesh.parent!==s.home){s.home.add(s.mesh);s.local.decompose(s.mesh.position,s.mesh.quaternion,s.mesh.scale);s.mesh.matrixAutoUpdate=true}
    }
    for(const active of levels){
     if(active.door)active.door.rotation.y=-door
     if(active.trunk)active.trunk.rotation.y=-trunk
     active.steering.rotation.z=-handwheelRad
     active.hubs.forEach((hub,i)=>{
      const pivot=wheels[i]
      hub.position.copy(pivot.position)
      hub.quaternion.copy(pivot.quaternion).multiply(pivot.children[0].quaternion)
     })
    }
   },
   dispose(){scene.removeFromParent();release(scene)}
  }
 }catch(error){release(scene);throw error}
}
