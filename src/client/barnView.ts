import * as T from 'three'
import type {Site} from '../valley.ts'
import {inside,leafSite,type Barns} from '../simulation/barn.ts'

// The sliding doors of the barns. At rest the leaves are things of the valley like any other; only while they run are
// they drawn here. What stands in a barn is drawn while its doors are open or the eye is inside, and costs nothing else.
type Scenery={change(out:Site|null,into:Site|null):void,single(id:string,count?:number):T.InstancedMesh|null}
export function createBarnView(barns:Barns,scenery:Scenery){
 const shown=new Set<number>(),rest=barns.list.map(()=>0),m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),k=new T.Vector3(),Y=new T.Vector3(0,1,0)
 let leaves:T.InstancedMesh|null=null
 return {
  update(eye:{x:number,z:number}){
   let n=0
   barns.list.forEach((b,i)=>{
    const at=inside(b.site,eye.x,eye.z),open=b.open>0||b.to>0||Math.abs(at.x)<4.1&&Math.abs(at.z)<6.2
    if(open!==shown.has(i)){if(open){shown.add(i);scenery.change(null,b.hold)}else{shown.delete(i);scenery.change(b.hold,null)}}
    if(b.open!==b.to){
     // Under way: out of the valley's lists, drawn where they are now.
     leaves??=scenery.single('barn_door',4);if(!leaves)return
     if(rest[i]>=0){rest[i]=-1;for(const s of b.leaves)scenery.change(s,null)}
     if(n<4)b.leaves.forEach((_,j)=>{const s=leafSite(b.site,j,b.open);leaves!.setMatrixAt(n++,m.compose(p.set(s.x,s.y,s.z),q.setFromAxisAngle(Y,s.yaw),k.set(s.w,s.h,s.d)))})
    }else if(rest[i]!==b.open){
     if(rest[i]>=0)for(const s of b.leaves)scenery.change(s,null)
     rest[i]=b.open;b.leaves.forEach((s,j)=>{Object.assign(s,leafSite(b.site,j,b.open));scenery.change(null,s)})
    }
   })
   if(leaves){leaves.visible=n>0;leaves.count=n;leaves.castShadow=true;if(n)leaves.instanceMatrix.needsUpdate=true}
  }
 }
}
