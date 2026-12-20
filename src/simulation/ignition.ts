export type Phase='OFF'|'CRANKING'|'CATCHING'|'RUNNING'|'STOPPING'|'FAILED'
export class Ignition{
 // Matches the cranking length of the start recording (tools/engine-sim/render.mjs).
 static crankSeconds=1.35
 phase:Phase='RUNNING'
 elapsed=0
 pending=false
 failNext=false
 change(next:Phase){this.phase=next;this.elapsed=0}
 step(dt:number){
  if(this.pending){
   this.pending=false
   if(this.phase==='RUNNING')this.change('STOPPING')
   else if(this.phase==='OFF')this.change('CRANKING')
  }
  this.elapsed+=dt
  switch(this.phase){
   case 'STOPPING':if(this.elapsed>=.32)this.change('OFF');break
   case 'CRANKING':if(this.elapsed>=Ignition.crankSeconds){this.change(this.failNext?'FAILED':'CATCHING');this.failNext=false}break
   case 'CATCHING':if(this.elapsed>=.55)this.change('RUNNING');break
   case 'FAILED':if(this.elapsed>=1.6)this.change('OFF');break
  }
  return this.phase==='RUNNING'
 }
}
