import {engineLoad,engineRpm,mix,Smooth,valid,type State} from './audioMix.ts'
import type {AudioBus,Sound} from './audioBus.ts'
// One engine: up to four looping recordings (two anchors × two load layers) at a time.
export class Voice{
 loops=new Map<string,{sound:Sound,quiet:number}>()
 filter:BiquadFilterNode
 level:GainNode
 smooth=new Smooth()
 disposed=false
 constructor(public bus:AudioBus,public report:(id:string)=>void,output:AudioNode=bus.engine){
  const c=bus.ctx
  this.filter=c.createBiquadFilter()
  this.level=c.createGain()
  this.filter.connect(this.level).connect(output)
 }
 // warm scales the whole engine, e.g. while the start recording settles into idle.
 update(s:State,dt:number,silent=false,warm=1){
  if(this.disposed)return
  const c=this.bus.ctx,now=c.currentTime,anchors=this.bus.bank.anchors
  const running=!silent&&s.phase==='RUNNING'&&valid(s)
  const {rpm,load}=running?this.smooth.step(engineRpm(s,anchors),engineLoad(s),dt):this.smooth
  if(!running)this.smooth.rpm=0
  const weights=running?mix(rpm,load,anchors):{}
  // No interior recording: the cabin hears the same engine through the firewall.
  this.filter.frequency.setTargetAtTime(s.cabin?1100:19000,now,.16)
  this.level.gain.setTargetAtTime(s.cabin?.72:1,now,.16)
  for(const [id,v] of this.loops)if(!weights[id]){
   v.sound.set(0,v.sound.source.playbackRate.value,.04)
   if((v.quiet+=dt)>.4||!running){v.sound.stop(.2);this.loops.delete(id)}
  }
  for(const [id,{gain,rate}] of Object.entries(weights)){
   const v=this.loops.get(id)
   if(v){v.quiet=0;v.sound.set(gain*warm,rate,.03);continue}
   const buffer=this.bus.ready.get(id)
   if(!buffer){this.bus.decode(id).catch(()=>this.report(id));continue}
   // Random start points keep neighbouring anchors from phasing against each other.
   const sound=this.bus.play(buffer,true,this.filter,()=>{},Math.random()*buffer.duration)
   sound.source.playbackRate.value=rate
   sound.set(gain*warm,rate,.03)
   this.loops.set(id,{sound,quiet:0})
  }
 }
 dispose(){
  this.disposed=true
  for(const v of this.loops.values())v.sound.stop()
  this.loops.clear();this.level.disconnect();this.filter.disconnect()
 }
}
