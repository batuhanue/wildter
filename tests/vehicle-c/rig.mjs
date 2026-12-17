import {solveTire,tireConfig} from '../../src/simulation/tire.ts'
import assert from 'node:assert/strict'
const base={radius:.43,omega:0,vx:0,vy:0,load:3800,grip:1.6,dt:1/60,drag:0,driveNm:0,brakeNm:0,mass:390}
const test=patch=>solveTire({...base,...patch})
assert.equal(test({}).fx,0)
assert.equal(test({vx:0,omega:0,brakeNm:3000}).omega,0)
const rolling=test({vx:10,omega:10/.43})
assert(Math.abs(rolling.fx)<10)
const air=test({load:0,driveNm:560,vy:4,vx:9})
assert(air.omega>0&&air.fx===0&&air.fy===0&&air.slip===null)
const lock=test({vx:12,brakeNm:3000})
assert(lock.locked&&lock.fx<0&&lock.omega===0)
const power=test({driveNm:3200}),reverse=test({driveNm:-3200})
assert(power.fx>0&&power.fx===-reverse.fx&&power.omega===-reverse.omega)
assert(test({load:1900,driveNm:3200}).fx<power.fx)
assert(test({grip:.55,driveNm:3200}).fx<power.fx)
const corner=test({driveNm:3200,vy:10})
assert(corner.fy<0&&corner.fx<power.fx)
let n=0,peak=0
for(const vx of [-20,-1,-.01,0,.01,1,20])for(const vy of [-5,0,5])
for(const omega of [-60,0,60])for(const grip of [.36,1.6,2.8])
for(const brakeNm of [0,2400]){
 const r=test({vx,vy,omega,grip,brakeNm})
 const use=Math.hypot(r.fx/r.capX,r.fy/r.capY)
 assert(use<=1+1e-10&&r.peak<=1+1e-10)
 peak=Math.max(peak,use)
 const energy=(x,y,o)=>(base.mass*(x*x+y*y)+tireConfig.inertia*o*o)/2
 assert(energy(vx+r.ix/base.mass,vy+r.iy/base.mass,r.omega)<=energy(vx,vy,omega)+1e-6)
 n++
}
console.log('VCRIG',JSON.stringify({n,peak,forwardN:power.fx,cornerN:corner.fx,sideN:corner.fy,lockN:lock.fx}))
