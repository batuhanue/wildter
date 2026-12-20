import {Vector3,type PerspectiveCamera} from 'three'
import {Voice} from './audioVoice.ts'
import type {AudioBus} from './audioBus.ts'
type Point={x:number,y:number,z:number}
type Frame={id:string,epoch:string,generation:number,tick:number,p:number[],rpm:number,gear:string,ratio:number}
export function spatial(bus:AudioBus){
 const p=bus.ctx.createPanner()
 p.distanceModel='inverse';p.refDistance=5;p.maxDistance=80;p.panningModel='equalpower'
 p.connect(bus.engine)
 return p
}
export function position(p:PannerNode,x:Point){
 const t=p.context.currentTime
 p.positionX.setTargetAtTime(x.x,t,.04)
 p.positionY.setTargetAtTime(x.y,t,.04)
 p.positionZ.setTargetAtTime(x.z,t,.04)
}
const forward=new Vector3(),up=new Vector3()
export function listen(c:AudioContext,cam:PerspectiveCamera){
 const l=c.listener,p=cam.position
 cam.getWorldDirection(forward);up.set(0,1,0).applyQuaternion(cam.quaternion)
 l.setPosition(p.x,p.y,p.z)
 l.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z)
}
// M0 is a one-car lab. Attach only to its trusted snapshot stream, never to PCM.
export class RemoteEngines{
 cars=new Map<string,{voice:Voice,panner:PannerNode,tick:number,generation:number,seen:number}>()
 constructor(public bus:AudioBus,public self:string,public epoch:string,public onError:(id:string)=>void){}
 remove(id:string){
  const row=this.cars.get(id)
  row?.voice.dispose();row?.panner.disconnect();this.cars.delete(id)
 }
 receive(f:Frame,listener:Point,now:number){
  if(!f||f.id===this.self||f.epoch!==this.epoch||typeof f.id!=='string'||!Number.isSafeInteger(f.tick)||
     !Number.isSafeInteger(f.generation)||!Array.isArray(f.p)||f.p.length!==3||!f.p.every(Number.isFinite)||
     !Number.isFinite(f.rpm)||f.rpm<0||f.rpm>16000)return
  let row=this.cars.get(f.id)
  if(row&&(f.generation<row.generation||f.generation===row.generation&&f.tick<=row.tick))return
  const [x,y,z]=f.p,d=Math.hypot(x-listener.x,y-listener.y,z-listener.z)
  if(d>80){this.remove(f.id);return}
  if(!row){
   if(d>68||this.cars.size>=8)return
   const panner=spatial(this.bus)
   row={panner,voice:new Voice(this.bus,this.onError,panner),tick:0,generation:f.generation,seen:now}
   this.cars.set(f.id,row)
  }
  row.tick=f.tick;row.generation=f.generation
  position(row.panner,{x,y,z})
  // No ignition events or torque in v1. Do not guess load or replay starts: off-load layer only.
  const dt=Math.min(.25,Math.max(0,(now-row.seen)/1000))
  row.seen=now
  row.voice.update({phase:f.rpm>0?'RUNNING':'OFF',rpm:f.rpm,cabin:false,gear:f.gear==='R'?-1:f.gear==='D'?f.ratio:0,
   throttle:0,load:0,speed:0,brake:0,misfire:false},dt)
 }
 expire(now:number){for(const [id,row] of this.cars)if(now-row.seen>750)this.remove(id)}
 dispose(){for(const id of this.cars.keys())this.remove(id)}
}
