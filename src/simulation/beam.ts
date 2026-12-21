import {FIXED_DT} from './core.ts'

// Reduced solid axle: road-driven motion about the loaded equilibrium.
// Rapier includes all mass and the quasi-static wheel rate already. Only
// transfer the transient suspension reaction relative to that solution.
const halfTrack=.81
const clamp=(v:number,n:number)=>Math.max(-n,Math.min(n,v))
export class Beam {
 heave=0
 roll=0
 vz=0
 omega=0
 private right:number|null=null
 private left:number|null=null
 mass:number
 inertia:number
 constructor(rear=false){
  // Two 36 kg hubs/tyres and a uniformly distributed axle housing.
  const housing=rear?66:54
  this.mass=72+housing
  this.inertia=(72+housing/3)*halfTrack**2
 }
 step(r:number|null,l:number|null){
  const dr=r===null||this.right===null?0:clamp(r-this.right,.12)
  const dl=l===null||this.left===null?0:clamp(l-this.left,.12)
  this.right=r;this.left=l
  const dt=FIXED_DT/8
  for(let j=0;j<8;j++){
   // Offset is hub height minus road height, positive on unloading.
   this.heave-=(dr+dl)/16
   this.roll-=(dl-dr)/(16*halfTrack)
   const right=this.force(-1,r!==null,dr/FIXED_DT)
   const left=this.force(1,l!==null,dl/FIXED_DT)
   this.vz+=dt*(right+left)/this.mass
   this.omega+=dt*(left-right)*halfTrack/this.inertia
   this.heave+=dt*this.vz
   this.roll+=dt*this.omega
  }
 }
 offset(side:number){return this.heave+side*halfTrack*this.roll}
 velocity(side:number){return this.vz+side*halfTrack*this.omega}
 private force(side:number,contact:boolean,roadSpeed:number){
  const h=this.offset(side),v=this.velocity(side)
  const tyre=contact?Math.max(-3800,-245000*h-1550*(v-roadSpeed)):0
  return tyre-37200*h-3500*v
 }
 reaction(side:number){
  return clamp(37200*this.offset(side)+3500*this.velocity(side),2200)
 }
}
