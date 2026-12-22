import type * as T from 'three'

// Splits frame cost into CPU submit time and GPU time, so the governor can tell which side is
// late. GPU time comes from timer queries, polled a few frames later and never waited on;
// where the browser does not offer them it stays null.
type TimerExt={TIME_ELAPSED_EXT:number,GPU_DISJOINT_EXT:number}

export class Profiler {
 cpu=0
 gpu:number|null=null
 calls=0
 triangles=0
 private gl:WebGL2RenderingContext|null=null
 private ext:TimerExt|null=null
 private pending:WebGLQuery[]=[]
 private free:WebGLQuery[]=[]
 private open=false
 private t0=0
 constructor(private renderer:T.WebGLRenderer|null){
  const gl=renderer?.getContext()
  if(typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext){
   this.gl=gl
   this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt|null
  }
 }
 begin(){
  this.t0=performance.now()
  const {gl,ext}=this
  if(!gl||!ext||gl.isContextLost())return
  const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
  while(this.pending.length){
   const q=this.pending[0]
   if(!disjoint&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break
   if(!disjoint){
    const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    this.gpu=this.gpu===null?ms:this.gpu+(ms-this.gpu)*.1
   }
   this.free.push(this.pending.shift()!)
  }
  if(this.pending.length<4){
   const q=this.free.pop()??gl.createQuery()
   if(q){gl.beginQuery(ext.TIME_ELAPSED_EXT,q);this.pending.push(q);this.open=true}
  }
 }
 end(){
  if(this.open&&this.gl&&this.ext){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.open=false}
  this.cpu+=(performance.now()-this.t0-this.cpu)*.1
  if(this.renderer){const r=this.renderer.info.render;this.calls=r.calls;this.triangles=r.triangles}
 }
 text(){
  return `çizim · işlemci ${this.cpu.toFixed(1)} ms · ekran kartı ${this.gpu===null?'ölçülemiyor':this.gpu.toFixed(1)+' ms'} · ${this.calls} çağrı · ${Math.round(this.triangles/1000)}k üçgen`
 }
}
