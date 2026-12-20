import * as T from 'three'
import type {Freight} from '../simulation/freight.ts'
import * as kit from './kit.ts'
import {height} from '../world.ts'
import type {Stop} from '../valleyProps.ts'

// Freight visuals: logs strapped to the roof rack (one per log loaded), and a light column
// with reflective stakes round the next stop: amber for the logging yard, green for the sawmill.
export function createFreightView(scene:T.Scene,car:T.Group,freight:Freight){
 const rack=kit.roofLogs()
 rack.group.position.set(0,1.22,-.45)
 rack.group.visible=false
 car.add(rack.group)
 const marker=kit.stopMarker()
 marker.group.visible=false
 scene.add(marker.group)
 marker.stakes.visible=false
 scene.add(marker.stakes)
 let placed:Stop|undefined
 const m4=new T.Matrix4()
 const plant=(stop:Stop)=>{
  for(let i=0;i<kit.STAKES;i++){
   const a=i/kit.STAKES*Math.PI*2,x=stop.x+Math.cos(a)*stop.radius,z=stop.z+Math.sin(a)*stop.radius
   m4.makeTranslation(x,height(x,z)-.05,z);marker.stakes.setMatrixAt(i,m4)
  }
  marker.stakes.instanceMatrix.needsUpdate=true
  marker.stakes.computeBoundingSphere()
  placed=stop
 }
 const amber=new T.Color(0xffc35a),green=new T.Color(0x8fe08a)
 const tmp=new T.Vector3()
 return {
  update(cam:T.Camera,time:number){
   const logs=freight.cargo?.logs??0
   rack.group.visible=logs>0
   rack.logs.forEach((m,i)=>m.visible=i<logs)
   const stop=freight.target
   marker.group.visible=marker.stakes.visible=!!stop
   if(!stop)return
   if(stop!==placed)plant(stop)
   const color=freight.cargo?green:amber
   marker.beam.uniforms.uColor.value.copy(color)
   marker.stakeMat.emissive.copy(color)
   marker.group.position.set(stop.x,stop.y,stop.z)
   marker.beam.uniforms.uTime.value=time
   // The column fades out as the truck arrives so it does not wash out the stop itself.
   const d=tmp.set(stop.x,stop.y,stop.z).distanceTo(cam.position)
   marker.beam.uniforms.uFade.value=Math.min(1,Math.max(.12,(d-stop.radius)/60))
   // Stakes glow softly at night and pulse while loading or unloading.
   marker.stakeMat.emissiveIntensity=freight.progress>0?.5+.4*Math.sin(time*8):.25
  },
  dispose(){
   car.remove(rack.group);scene.remove(marker.group,marker.stakes)
   marker.stakes.geometry.dispose();marker.stakeMat.dispose()
   marker.group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose()}})
  }
 }
}
