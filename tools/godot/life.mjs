// Writes the synthesised voices of src/client/audioLife.ts as 16 bit sound for the Android game.
import fs from 'node:fs'
import {LIFE} from '../../src/client/audioLife.ts'
const out=(process.argv[2]??'.cache/godot-bake')+'/life';fs.mkdirSync(out,{recursive:true})
for(const id in LIFE){const x=LIFE[id](22050);fs.writeFileSync(out+'/'+id+'.s16',Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32000))}
console.log(Object.keys(LIFE).length+' voices')
