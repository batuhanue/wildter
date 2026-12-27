// One car as plain arrays for Blender: node tools/godot/art/blender/dump.mjs 07 out.bin [body,inside,under,wheels]
// First a line of JSON that says where each array lies, then the arrays. Axes stay the game's: y up, z ahead.
import fs from 'node:fs'
import {Kit,finish} from '../wildter/kit.mjs'
import {build} from '../cars/car.mjs'
const [id,out,parts='body,inside,under,wheels']=process.argv.slice(2),k=new Kit(false);build(k,(await import(`../cars/w${id}.mjs`)).default,parts.split(','))
const g=finish(k,{rays:1}),L={pos:Float32Array.from(g.pos),nor:Float32Array.from(g.nor),col:Uint8Array.from(g.col),dat:Uint8Array.from(g.dat),idx:Uint32Array.from(g.idx)},head={id};let at=0
for(const [n,a] of Object.entries(L)){head[n]=[at,a.length];at+=a.byteLength}
fs.writeFileSync(out,Buffer.concat([Buffer.from(JSON.stringify(head)+'\n'),...Object.values(L).map(a=>Buffer.from(a.buffer))]));console.log(id,g.idx.length/3,'tris')
