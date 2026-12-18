export type Phase='OFF'|'CRANKING'|'CATCHING'|'RUNNING'|'STOPPING'|'FAILED'
export class Ignition{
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
   case 'CRANKING':if(this.elapsed>=.85){this.change(this.failNext?'FAILED':'CATCHING');this.failNext=false}break
   case 'CATCHING':if(this.elapsed>=.55)this.change('RUNNING');break
   case 'FAILED':if(this.elapsed>=1.6)this.change('OFF');break
  }
  return this.phase==='RUNNING'
 }
}
