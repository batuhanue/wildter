// Writes the synthesised voices of src/client/audioLife.ts as 16 bit sound for the Android game.
import fs from 'node:fs'
import {LIFE} from '../../src/client/audioLife.ts'
import {plop,whip,ratchet,twang} from '../../src/client/audioBody.ts'
const out=(process.argv[2]??'.cache/godot-bake')+'/life';fs.mkdirSync(out,{recursive:true})
// The rod, the reel and the water (audioBody.ts).
Object.assign(LIFE,{plop:r=>plop(r,.1),gulp:r=>plop(r,.35),splash:r=>plop(r,1),whip,run:r=>ratchet(r,true),reel:r=>ratchet(r,false),twang})
for(const id in LIFE){const x=LIFE[id](22050);fs.writeFileSync(out+'/'+id+'.s16',Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32000))}
console.log(Object.keys(LIFE).length+' voices')
