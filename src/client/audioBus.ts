export type Clip={id:string,path:string,kind:'loop'|'event',duration_sec:number,channels:number,rpm?:number,layer?:string}
export type Bank={anchors:number[],clips:Clip[]}
export type Sound=ReturnType<AudioBus['play']>
export class AudioBus{
 ctx=new AudioContext()
 master=this.ctx.createGain()
 engine=this.ctx.createGain()
 world=this.ctx.createGain()
 cache=new Map<string,Promise<AudioBuffer>>()
 ready=new Map<string,AudioBuffer>()
 live=new Set<AudioBufferSourceNode>()
 abort=new AbortController()
 muted=false
 volume=.7
 constructor(public bank:Bank,public prefix='/audio/engine/'){
  this.engine.connect(this.master);this.world.connect(this.master)
  const limiter=this.ctx.createDynamicsCompressor()
  limiter.threshold.value=-5;limiter.ratio.value=16;limiter.knee.value=1
  limiter.attack.value=.002;limiter.release.value=.14
  this.master.connect(limiter).connect(this.ctx.destination)
  this.master.gain.value=this.volume
  this.engine.gain.value=1;this.world.gain.value=.42
 }
 get clips(){return this.bank.clips}
 setMaster(){
  this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.015)
 }
 decode(id:string){
  const clip=this.clips.find(a=>a.id===id)
  if(!clip)throw Error('Bilinmeyen kayıt '+id)
  let job=this.cache.get(id)
  if(!job){
   job=fetch(this.prefix+clip.path,{signal:this.abort.signal}).then(async r=>{
    if(!r.ok)throw Error(id+' okunamadı')
    const b=await this.ctx.decodeAudioData(await r.arrayBuffer())
    if(b.numberOfChannels!==clip.channels||Math.abs(b.duration-clip.duration_sec)>.02)throw Error('Kayıt biçimi '+id)
    this.ready.set(id,b)
    return b
   })
   this.cache.set(id,job)
  }
  return job
 }
 // Loops are fetched up front: a rev sweep must never wait for the network.
 preload(report:(id:string)=>void){
  return Promise.all(this.clips.map(c=>this.decode(c.id).catch(()=>report(c.id))))
 }
 play(buffer:AudioBuffer,loop:boolean,out:AudioNode,done=()=>{},offset=0){
  const c=this.ctx,s=c.createBufferSource(),g=c.createGain()
  s.buffer=buffer;s.loop=loop
  g.gain.value=0;s.connect(g);g.connect(out)
  this.live.add(s)
  s.onended=()=>{s.disconnect();g.disconnect();this.live.delete(s);done()}
  s.start(0,loop?offset%buffer.duration:Math.min(offset,buffer.duration))
  let stopped=false
  return {
   source:s,
   set:(gain:number,rate=1,t=.05)=>{
    if(stopped)return
    g.gain.setTargetAtTime(gain,c.currentTime,t)
    s.playbackRate.setTargetAtTime(rate,c.currentTime,t)
   },
   stop:(fade=.08)=>{
    if(stopped)return
    stopped=true
    g.gain.setTargetAtTime(0,c.currentTime,fade/5)
    s.stop(c.currentTime+fade)
   }
  }
 }
 close(){
  this.abort.abort()
  for(const s of this.live){s.onended=null;s.stop();s.disconnect()}
  this.live.clear();this.cache.clear();this.ready.clear()
  this.master.disconnect();this.engine.disconnect();this.world.disconnect()
  void this.ctx.close()
 }
}
