// A remade thing must stand where the old one stood. The game maps each model with a stated size into the box the old
// model filled (boxes.json), so a mast that moved inside that box moves in the world, away from its wall.
//  node tools/godot/art/boxcheck.mjs      lists every thing whose new box differs from the old one by more than 8 cm and 6 %
import fs from 'node:fs'
import {HAND} from './hand.ts'
const BOXES=JSON.parse(fs.readFileSync(new URL('./boxes.json',import.meta.url))),f=v=>v.map(x=>x.toFixed(2)).join(',')
let n=0,off=0
for(const [id,make] of Object.entries(HAND)){const D=make.dims,B=BOXES[id];if(!D||!B)continue;n++
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const g of make()[0]){const q=g.attributes.position.array;for(let i=0;i<q.length;i++){lo[i%3]=Math.min(lo[i%3],q[i]);hi[i%3]=Math.max(hi[i%3],q[i])}}
 const want=[B[0].map((v,i)=>v*D[i]),B[1].map((v,i)=>v*D[i])],d=[0,1,2].flatMap(i=>[lo[i]-want[0][i],hi[i]-want[1][i]])
 if(Math.max(...d.map(Math.abs))>.08&&Math.max(...d.map((v,k)=>Math.abs(v)/D[k>>1]))>.06){off++;console.log(id.padEnd(16),'new',f(lo),'..',f(hi),'| old',f(want[0]),'..',f(want[1]))}}
console.log(n,'things with a size and a forerunner,',off,'differ')
