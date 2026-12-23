import * as T from 'three'

// One draw call. The renderer reads solver transforms, never drives them.
export function axleHardware(car:T.Group,beams:T.Mesh[]){
 const parts=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),new T.MeshStandardMaterial({roughness:.69,metalness:.4}),320)
 parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parts.frustumCulled=false
 parts.receiveShadow=true
 car.add(parts)
 const up=new T.Vector3(0,1,0),dir=new T.Vector3(),mid=dir.clone(),scale=dir.clone()
 const q=new T.Quaternion(),m=new T.Matrix4(),ink=new T.Color()
 const start=new T.Vector3(),end=start.clone(),last=start.clone(),p=start.clone()
 let count=0,was:number[]=[]
 function rod(a:T.Vector3,b:T.Vector3,r:number,color:number){
  dir.subVectors(b,a)
  const len=dir.length()
  if(len<.0001)return
  mid.lerpVectors(a,b,.5)
  q.setFromUnitVectors(up,dir.normalize())
  parts.setMatrixAt(count,m.compose(mid,q,scale.set(r,len,r)))
  parts.setColorAt(count++,ink.setHex(color))
 }
 return (distance:number,angle:number)=>{
  parts.visible=distance<18&&beams.length===2
  if(!parts.visible)return
  // 283 rods follow the two axles: while those hold still (three hundredths of a millimetre), so does everything here.
  const pose=[angle,...beams.flatMap(b=>[...b.position.toArray(),b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w])]
  if(was.length&&pose.every((v,i)=>Math.abs(v-was[i])<3e-5))return
  was=pose
  const before=count
  count=0
  beams.forEach((axle,j)=>{
   const z=axle.position.z,d=j?1:-1
   const at=(x:number,y:number,dz:number)=>end.set(x,y,dz).applyQuaternion(axle.quaternion).add(axle.position)
   rod(start.set(0,-.19,-.28),at(0,.02,d*.12),.042,0x63676a)
   rod(start.set(.67,-.13,z),at(-.67,.09,0),.023,0x868a8a)
   rod(start.set(0,-.13,0).applyQuaternion(axle.quaternion).add(axle.position),at(0,.13,0),.135,0x41484b)
   if(!j)rod(start.set(-.68,.055,-.12).applyQuaternion(axle.quaternion).add(axle.position),at(.68,.055,-.12+.09*Math.sin(angle)),.021,0xb39868)
   for(const sign of [-1,1]){
    rod(start.set(.45*sign,-.24,z+d*.85),at(.45*sign,-.09,0),.027,0x65747c)
    rod(start.set(.32*sign,-.08,z+d*.68),at(.32*sign,.14,0),.023,0x567486)
    rod(start.set(.51*sign,-.1,z+d*.28),at(.62*sign,.10,d*.12),.015,0xa0a6a0)
    rod(start.set(.43*sign,-.12,z-.12),at(.43*sign,0,-.12),.012,0x423d37)
    rod(start.set(.43*sign,-.1,z+.12),p.set(.43*sign,-.20,z+.12),.039,0x8e5741)
    start.set(sign*.59,-.03,z+.04);at(sign*.59,.03,0)
    for(let n=0;n<=64;n++){
     const a=n*Math.PI/4
     p.lerpVectors(start,end,n/64);p.x+=.059*Math.cos(a);p.z+=.059*Math.sin(a)
     if(n)rod(last,p,.009,0xb29154)
     last.copy(p)
    }
   }
  })
  parts.count=count;parts.instanceMatrix.needsUpdate=true
  if(parts.instanceColor&&count!==before)parts.instanceColor.needsUpdate=true // the colours never change, only how many
 }
}
