// Golden trace of the soft tyres: node tools/godot/tyretrace.mjs out.json, then tests/tyre_test.gd reads it.
import fs from 'node:fs'
import {SoftTyres} from '../../src/simulation/softTyre.ts'
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const kinds=['asphalt','gravel','dirt','mud','rock','grass','water','sand','snow'],s=new SoftTyres(),steps=[]
for(let t=0;t<900;t++){
 const cold=8+Math.floor(t/150)*5,wheels=[0,1,2,3].map(i=>({load:rnd()<.05?0:4400*(.2+2.6*rnd()),contact:rnd()>.1,speed:25*Math.sin(t*.01+i),slipW:9000*rnd(),kind:kinds[(Math.floor(t/40)+i)%9]}))
 for(let i=0;i<4;i++)s.squeeze(i,1/60,wheels[i].contact,d=>wheels[i].load-37000*d)
 s.step(1/60,Array(4).fill(cold).map((c,i)=>i===2&&t>600?Math.max(0,c-(t-600)*.1):c),wheels)
 steps.push({cold:Array(4).fill(cold).map((c,i)=>i===2&&t>600?Math.max(0,c-(t-600)*.1):c),in:wheels.map(w=>[w.load,w.contact,w.speed,w.slipW,kinds.indexOf(w.kind)]),out:[...s.heat,...s.psi,...s.squash,...s.sink,...s.press,...s.grip,...s.plough,...s.roll,s.twist,s.flex(1)]})
}
fs.writeFileSync(process.argv[2],JSON.stringify(steps))
