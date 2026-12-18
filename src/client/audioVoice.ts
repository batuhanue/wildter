import {mix,pitch,type State} from './audioMix.ts'
import type {AudioBus} from './audioBus.ts'
type Sound=ReturnType<AudioBus['play']>
export class Voice{
 loops=new Map<string,Sound>()
 waiting=new Set<string>()
 failed=new Set<string>()
 filter:BiquadFilterNode
 level:GainNode
 disposed=false
 wanted:Record<string,number>={}
 constructor(public bus:AudioBus,public report:(id:string)=>void,output:AudioNode=bus.engine){
  const c=bus.ctx
  this.filter=c.createBiquadFilter()
  this.level=c.createGain()
  this.filter.connect(this.level).connect(output)
 }
 update(s:State,ok:Set<string>,silent=false){
  const c=this.bus.ctx,now=c.currentTime
  const weights=this.wanted=silent?{}:mix(s,ok)
  const cabin=s.cabin&&!weights.engine_drive_interior
  this.filter.frequency.setTargetAtTime(cabin?1300:19000,now,.16)
  this.level.gain.setTargetAtTime(cabin?.68:1,now,.16)
  for(const [id,v] of this.loops)if(!weights[id]){
   v.stop(.24);this.loops.delete(id)
  }
  for(const [id,gain] of Object.entries(weights)){
   const voice=this.loops.get(id)
   if(voice){voice.set(gain,pitch(id,s),s.cabin?.16:.1);continue}
   if(this.waiting.has(id)||this.failed.has(id))continue
   this.waiting.add(id)
   this.bus.decode(id).then(buf=>{
    if(this.disposed||!this.wanted[id])return
    const node=this.bus.play(buf,true,id==='road_gravel'?this.bus.world:id==='engine_drive_interior'?this.bus.engine:this.filter)
    node.set(this.wanted[id],pitch(id,s),.15)
    this.loops.set(id,node)
   }).catch(()=>{this.failed.add(id);this.report(id)}).finally(()=>this.waiting.delete(id))
  }
 }
 dispose(){
  this.disposed=true
  for(const v of this.loops.values())v.stop()
  this.loops.clear();this.level.disconnect();this.filter.disconnect()
 }
}
