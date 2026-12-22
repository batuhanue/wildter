import R from '@dimforge/rapier3d-compat'
import {Quaternion,Vector3} from 'three'
import type {Game} from '../simulation/game.ts'
import {rockHull} from '../simulation/rockHull.ts'
import type {Site} from '../valley.ts'

// What the truck touches in the undergrowth: loose boulders are solid under the tyres and the belly,
// bushes and flowers brush the body, drag a little and shed leaves. Same rules as godot/scripts/brush.gd.
export const LEAF:Record<string,number[]>={
 heather:[0x8a7291,0x6d6f4a],berry_bush:[0x59683c,0x6f7d46],fern_plant:[0x66793f,0x7d8a4b],tall_grass:[0x9a9a5c,0xb3aa6e],
 bell_spikes:[0x8d7ba0,0x6f7a48],daisies:[0xddd8c2,0x7c8848],arnica:[0xcba24a,0x7c8848],sapling:[0x5a6938,0x8a964e],grass_clump:[0x8d9457,0xa3a262]
}
const REACH=14
export function brush(game:Game,near:(x:number,z:number,r:number)=>Site[],leaves:(s:Site,colors:number[],v:R.Vector)=>void){
 const stones=new Map<Site,R.Collider>(),hit=new Set<Site>(),at=new Vector3(),q=new Quaternion()
 let around:Site[]=[],beat=0,resets=game.resets
 return {
  update(){
   const p=game.chassis.translation(),v=game.chassis.linvel(),speed=Math.hypot(v.x,v.y,v.z)
   if(beat++%8===0||resets!==game.resets){
    resets=game.resets
    around=near(p.x+v.x*.4,p.z+v.z*.4,REACH)
    const keep=new Set(around)
    for(const [s,c] of stones)if(!keep.has(s)){game.world.removeCollider(c,false);stones.delete(s)}
    for(const s of hit)if(!keep.has(s))hit.delete(s)
    for(const s of around)if(s.id==='boulder'&&s.h>=.2&&!stones.has(s)){
     const desc=R.ColliderDesc.convexHull(rockHull(s.w,s.h,s.d))
     if(desc)stones.set(s,game.world.createCollider(desc.setTranslation(s.x,s.y,s.z).setRotation({x:0,y:Math.sin(s.yaw/2),z:0,w:Math.cos(s.yaw/2)})))
    }
   }
   if(game.walker||speed<.5)return
   const r=game.chassis.rotation();q.set(r.x,r.y,r.z,r.w).invert()
   let slow=0
   for(const s of around){
    const tint=LEAF[s.id]
    if(!tint||s.h<.2||hit.has(s))continue
    at.set(s.x-p.x,s.y-p.y,s.z-p.z).applyQuaternion(q)
    if(Math.abs(at.x)>1.12||Math.abs(at.z)>2.2||at.y<-1.3||at.y>.2)continue
    hit.add(s);slow+=s.h
    game.brushed=Math.min(.7,game.brushed+s.h*Math.min(1,speed/8)*.5)
    leaves(s,tint,v)
   }
   if(slow){const k=-game.chassis.mass()*Math.min(.05,slow*.008);game.chassis.applyImpulse({x:v.x*k,y:v.y*k,z:v.z*k},true)}
  }
 }
}
