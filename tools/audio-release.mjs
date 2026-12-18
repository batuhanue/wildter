import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
// Release gate for the Engine Simulator bank written by tools/engine-sim/render.mjs.
const bank=JSON.parse(readFileSync('src/client/engine.json'))
const root='public/audio/engine/'
const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
assert.equal(files.length,bank.clips.length)
assert.equal(new Set(bank.clips.map(x=>x.id)).size,bank.clips.length)
assert(bank.anchors.every((r,i)=>i===0||r>bank.anchors[i-1]))
for(const rpm of bank.anchors)for(const layer of Object.keys(bank.layers))
 assert(bank.clips.some(c=>c.kind==='loop'&&c.rpm===rpm&&c.layer===layer),layer+' '+rpm)
for(const id of ['starter','start','failed','shutdown'])assert(bank.clips.some(c=>c.kind==='event'&&c.id===id),id)
for(const clip of bank.clips){
 assert.match(clip.id,/^[a-z0-9_]+$/)
 assert.equal(clip.path,clip.kind+'s/'+clip.id+'.wav')
 const data=readFileSync(root+clip.path)
 assert.equal(data.length,clip.bytes)
 assert.equal(createHash('sha256').update(data).digest('hex'),clip.sha256)
 assert.equal(data.toString('ascii',0,4),'RIFF')
 assert.equal(data.readUInt16LE(22),1)
 assert.equal(data.readUInt32LE(24),bank.sampleRate)
 assert.equal(data.readUInt32LE(40),clip.samples*2)
 assert(clip.peak_dbfs<-.5,clip.id+' peak')
 // A loop is a whole number of 720° cycles at its anchor speed.
 if(clip.kind==='loop')assert(Math.abs(clip.samples-clip.cycles*120/clip.rpm*bank.sampleRate)<=1,clip.id)
}
console.log('Verified',bank.clips.length,'Engine Simulator clips')
