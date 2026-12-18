import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const list=JSON.parse(readFileSync('src/client/i6.json'))
const root='public/audio/i6/'
assert.equal(list.length,12)
assert.equal(new Set(list.map(x=>x.id)).size,12)
assert.equal(readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).length,12)
for(const clip of list){
 assert.match(clip.id,/^[a-z_]+$/)
 assert(!clip.id.includes('sweep'))
 assert(['loop','event'].includes(clip.kind))
 assert.equal(clip.path,'runtime/'+clip.kind+'s/'+clip.id+(clip.kind==='loop'?'.wav':'.m4a'))
 const data=readFileSync(root+clip.path)
 assert.equal(data.length,clip.output.bytes)
 assert.equal(createHash('sha256').update(data).digest('hex'),clip.output.sha256)
}
console.log('Verified 12 approved vehicle clips')
