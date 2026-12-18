// C1: wheel inertia plus a regularized, friction-limited contact patch.
// SI units. +x is rolling direction, +y is the transverse contact tangent.
export type TireModel='legacy-raycast'|'experimental-tire'
export const tireConfig=Object.freeze({version:1,inertia:2.8,substeps:8,lowSpeed:1.5,
 longitudinal:11,cornering:9,muX:.45,muY:.42,bearingDrag:.12,maxOmega:165})
export type TireInput={omega:number,vx:number,vy:number,load:number,grip:number,
 radius:number,driveNm:number,brakeNm:number,drag:number,mass:number,dt:number}
const clip=(x:number,n:number)=>Math.max(-n,Math.min(n,x))

export function solveTire(input:TireInput){
 const {load,grip,radius:r,driveNm,brakeNm,mass,dt,drag}=input
 const c=tireConfig,h=dt/c.substeps,I=c.inertia
 const capX=load*grip*c.muX,capY=load*grip*c.muY
 let {omega,vx,vy}=input
 let ix=0,iy=0,angle=0,braking=0,peak=0
 for(let i=0;i<c.substeps;i++){
  // Brake impulse is shared across spin-down and holding against road torque.
  const budget=brakeNm*h
  let momentum=I*omega+(driveNm-omega*c.bearingDrag)*h
  const first=clip(momentum,budget)
  momentum-=first
  if(capX>0&&capY>0){
   const speed=momentum*r/I
   const scale=Math.max(c.lowSpeed,Math.abs(vx),Math.abs(speed))
   const kx=capX*c.longitudinal*h,ky=capY*c.cornering*h
   // Backward Euler compliance prevents overshoot around zero speed.
   const patch=(speed-vx)*kx/(scale+kx*(1/mass+r*r/I))
   const rolling=-vx*mass*drag*h/(1+drag*h)
   const side=-vy*ky/(Math.max(c.lowSpeed,Math.abs(vx))+ky/mass)
   const demand=Math.hypot((patch+rolling)/(capX*h),side/(capY*h))
   const factor=1/Math.max(1,demand)
   peak=Math.max(peak,demand*factor)
   const jx=(patch+rolling)*factor,jy=side*factor
   momentum-=patch*factor*r
   vx+=jx/mass;vy+=jy/mass
   ix+=jx;iy+=jy
  }
  const hold=clip(momentum,Math.max(0,budget-Math.abs(first)))
  braking+=Math.abs(first)+Math.abs(hold)
  omega=clip((momentum-hold)/I,c.maxOmega)
  angle+=omega*h
 }
 const slip=(r*omega-vx)/Math.max(c.lowSpeed,Math.abs(r*omega),Math.abs(vx))
 return {omega,angle,fx:ix/dt,fy:iy/dt,ix,iy,capX,capY,peak,brakeNm:braking/dt,
  slip:load>0?slip:null,slipAngle:load>0?Math.atan2(vy,Math.max(c.lowSpeed,Math.abs(vx))):null,
  locked:load>0&&brakeNm>0&&Math.abs(vx)>c.lowSpeed&&Math.abs(omega)<.01}
}
