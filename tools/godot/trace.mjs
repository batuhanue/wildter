// Golden trace of the web game's drivetrain and tyres: node tools/godot/trace.mjs out.json
import fs from 'node:fs'
import {advance,defaults,fresh} from '../../src/simulation/dynamics.mjs'
let seed=7;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const kinds=['asphalt','gravel','rock','wet','mud','sand','ice','air'],cases=[]
for(let n=0;n<72;n++){
 const c={...defaults(),psi:14,clutch:'auto',autoBox:true,gear:[1,2,3,5,-1,0][n%6],range:n%5===4?'low':'high',drive:n%4===3?'rwd':n%7===5?'4lsd':'4lock',
  front:n%9===2?'lock':n%11===3?'lsd':'open',rear:n%3===1?'lock':n%5===2?'lsd':'open',gas:n%8===7?0:100*rnd(),brake:n%8===7?100*rnd():0,tcs:n%10!==9,park:n%13===12}
 if(n%6===0)c.gas=100
 if(n>=48){c.autoBox=n%4>1;c.clutch=n%3?'auto':'manual';c.engage=60;c.drive=['fwd','4open','4lsd','rwd'][n%4]} // a manual box and the other drives
 const s=fresh(c),v0=(n%4)*5*(c.gear<0?-1:1),steps=[];for(let i=0;i<4;i++)s.w[i]=v0/.43
 for(let t=0;t<40;t++){
  const inputs=Array.from({length:4},(_,i)=>{const x=i%2?-.81:.81,z=i<2?1.25:-1.25,kind=kinds[(n+(n%3===0?i:0))%8],k=1+.4*Math.sin(t*.3+i+n)
   return {kind,psi:14+n%5*2+i*.3,roll:1-.02*(n%5),rut:kind==='mud'?.04:0,normal:kind==='air'?0:4500*k,scale:.8+.2*(i%2),power:0,steer:i<2?.3*Math.sin(t*.1+n):0,du:v0+t*.03,dv:.6*Math.sin(t*.2+i),ct:{w:[z,x,0],p:[z,x,0],n:[0,0,1]},ix:0,iy:0,limit:0,drive:0,brake:0,slip:0,Fx:0,Fy:0,RR:0}})
  advance(s,c,inputs)
  steps.push({in:inputs.map(o=>[o.kind,o.rut,o.normal,o.scale,o.steer,o.du,o.dv,o.psi,o.roll]),out:[s.e,...s.w,...s.angle,...inputs.map(o=>o.ix),...inputs.map(o=>o.iy),...inputs.map(o=>o.slip),s.ct,s.cut]})
 }
 cases.push({c,v0,steps})
}
fs.writeFileSync(process.argv[2],JSON.stringify(cases))
