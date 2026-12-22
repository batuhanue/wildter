import type {Game} from '../simulation/game.ts'
import type {AudioBus,Sound} from './audioBus.ts'
import {spatial,position} from './audioSpace.ts'
import {snowAt} from '../valley.ts'
import {surfaceAt} from '../world.ts'
import {config} from '../simulation/core.ts'
import {tireMix,spinMix,ambienceMix,follow,soundSurface,type WorldClip,type Weights} from './worldMix.ts'
import manifest from './world.json'

const clips=manifest.clips as WorldClip[]
// Levels against the engine bank (all loops are normalised by tools/ambience/build.mjs).
const LEVEL={tire:.55,spin:.5,ambience:.55}

// A set of looping recordings that follow a weight table. Each clip is one source with
// loop=true, so it repeats sample-accurately with no gap; clips fade in and out through
// their own gain and are released after a second of silence.
class Loops{
 live=new Map<string,{sound:Sound,quiet:number}>()
 constructor(private bus:AudioBus,private out:AudioNode,private load:(id:string)=>AudioBuffer|undefined){}
 apply(weights:Weights,scale:number,dt:number,tau=.08){
  for(const [id,v] of this.live)if(!weights[id]||weights[id].gain*scale<1e-3){
   v.sound.set(0,v.sound.source.playbackRate.value,tau)
   if((v.quiet+=dt)>1.2){v.sound.stop(.1);this.live.delete(id)}
  }
  for(const [id,{gain,rate}] of Object.entries(weights)){
   const g=gain*scale
   if(g<1e-3)continue
   const v=this.live.get(id)
   if(v){v.quiet=0;v.sound.set(g,rate,tau);continue}
   const buffer=this.load(id)
   if(!buffer)continue
   // A random start point: two wheels' worth of the same loop never line up audibly.
   const sound=this.bus.play(buffer,true,this.out,()=>{},Math.random()*buffer.duration)
   sound.source.playbackRate.value=rate
   sound.set(g,rate,tau)
   this.live.set(id,{sound,quiet:0})
  }
 }
 dispose(){for(const v of this.live.values())v.sound.stop(.05);this.live.clear()}
}

// Leaves brushing the body: thin noise in short gusts (godot/tools/sound.gd makes the same).
function rustle(c:BaseAudioContext){
 const n=c.sampleRate*2,over=Math.floor(c.sampleRate/5),x=new Float32Array(n+over),k=22050/c.sampleRate
 let a=0,b=0
 for(let i=0;i<x.length;i++){const t=i/c.sampleRate,w=Math.random()*2-1;a+=(w-a)*.55*k;b+=(w-b)*.16*k;x[i]=(a-b)*(.45+.3*Math.sin(t*Math.PI*11)+.25*Math.sin(t*Math.PI*17+1.3))*.7}
 const out=c.createBuffer(1,n,c.sampleRate),y=out.getChannelData(0)
 for(let i=0;i<n;i++)y[i]=i<over?x[i]*Math.sqrt(i/over)+x[n+i]*Math.sqrt(1-i/over):x[i]
 return out
}
export class WorldSound{
 private buffers=new Map<string,AudioBuffer>()
 private abort=new AbortController()
 private tyrePan:PannerNode
 private tyreTone:BiquadFilterNode
 private tyreLevel:GainNode
 private bedTone:BiquadFilterNode
 private bedLevel:GainNode
 private tyres:Loops
 private spin:Loops
 private bed:Loops
 private mix:Record<string,number>={}
 private slip=0
 private leaves=0
 constructor(private bus:AudioBus,report:(id:string)=>void,prefix='/audio/world/'){
  const c=bus.ctx
  this.tyrePan=spatial(bus)
  this.tyreTone=c.createBiquadFilter();this.tyreLevel=c.createGain()
  this.tyreTone.connect(this.tyreLevel).connect(this.tyrePan)
  this.bedTone=c.createBiquadFilter();this.bedLevel=c.createGain()
  this.bedTone.connect(this.bedLevel).connect(bus.master)
  const get=(id:string)=>this.buffers.get(id)
  this.buffers.set('rustle',rustle(c))
  this.tyres=new Loops(bus,this.tyreTone,get)
  this.spin=new Loops(bus,this.tyreTone,get)
  this.bed=new Loops(bus,this.bedTone,get)
  // Small enough to fetch up front, so a surface change never waits for the network.
  for(const clip of manifest.clips)
   fetch(prefix+clip.path,{signal:this.abort.signal})
    .then(r=>{if(!r.ok)throw Error(clip.id);return r.arrayBuffer()})
    .then(b=>c.decodeAudioData(b))
    .then(b=>{if(b.numberOfChannels!==clip.channels||Math.abs(b.duration-clip.duration_sec)>.02)throw Error(clip.id);this.buffers.set(clip.id,b)})
    .catch(()=>{if(!this.abort.signal.aborted)report(clip.id)})
 }
 update(game:Game,cabin:boolean,dt:number){
  const now=this.bus.ctx.currentTime,d=game.drive
  // Through the cab the tyres lose their hiss and the meadow is muffled behind glass.
  this.tyreTone.frequency.setTargetAtTime(cabin?2200:16000,now,.15)
  this.tyreLevel.gain.setTargetAtTime(cabin?.8:1,now,.15)
  this.bedTone.frequency.setTargetAtTime(cabin?1400:16000,now,.25)
  this.bedLevel.gain.setTargetAtTime(cabin?.4:1,now,.25)
  position(this.tyrePan,game.chassis.translation())
  // Which surfaces the tyres touch, as a share of the four wheels.
  const share:Record<string,number>={}
  let spin=0,spinOn='dirt'
  d.wheels.forEach(w=>{
   if(!w.contact)return
   const kind=w.terrain?.kind??surfaceAt(w.point.x,w.point.z)
   const s=soundSurface(kind,snowAt(w.point.x,w.point.z))
   share[s]=(share[s]??0)+.25
   const excess=Math.abs(w.omega*config.car.radius)-Math.abs(d.speed)
   if(excess>spin){spin=excess;spinOn=kind}
  })
  follow(this.mix,share,dt,.12)
  this.slip+=(spin-this.slip)*(1-Math.exp(-dt/(spin>this.slip?.06:.25)))
  const roll:Weights={}
  for(const [surface,weight] of Object.entries(this.mix))
   for(const [id,{gain,rate}] of Object.entries(tireMix(clips,surface,d.speed))){
    const prev=roll[id]
    // Equal power across surfaces: weights add as power.
    roll[id]={gain:Math.sqrt((prev?.gain??0)**2+(gain*Math.sqrt(weight))**2),rate}
   }
  this.tyres.apply(roll,LEVEL.tire,dt)
  this.leaves=Math.max(this.leaves*Math.exp(-dt/.22),game.brushed);game.brushed=0
  const loose=spinMix(clips,soundSurface(spinOn),this.slip)
  if(this.leaves>.002)loose.rustle={gain:Math.min(1.2,this.leaves*2),rate:.85+Math.min(.4,Math.abs(d.speed)*.02)}
  this.spin.apply(loose,LEVEL.spin,dt)
  const day=game.time.state()
  this.bed.apply(ambienceMix(clips,day.daylight,day.twilight),LEVEL.ambience,dt,.6)
 }
 dispose(){
  this.abort.abort()
  for(const l of [this.tyres,this.spin,this.bed])l.dispose()
  for(const n of [this.tyrePan,this.tyreTone,this.tyreLevel,this.bedTone,this.bedLevel])n.disconnect()
 }
}
