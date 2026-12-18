import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export const root=resolve(process.env.WILDTER_AUDIO_DIR||'../private-i6')
const read=p=>readFileSync(resolve(root,p))
export const assets=JSON.parse(read('manifest.json')).assets
const groups={loop:'engine_idle engine_drive_exterior engine_drive_interior engine_heavy_load engine_reverse road_gravel',event:'starter_motor engine_start_to_idle engine_failed_start engine_rev engine_deceleration vehicle_brake_stop',reference:'engine_full_rpm_sweep'}
assert.equal(new Set(assets.map(a=>a.id)).size,13)
assert.equal(assets.length,13)
let bytes=0
for(const a of assets){
 const loop=a.kind==='loop',ref=a.kind==='reference'
 assert(groups[a.kind].split(' ').includes(a.id))
 assert.equal(a.path,(ref?'reference/':'runtime/'+a.kind+'s/')+a.id+(loop?'.wav':'.m4a'))
 const b=read(a.path)
 assert.equal(b.length,a.output.bytes)
 assert.equal(createHash('sha256').update(b).digest('hex'),a.output.sha256)
 assert.equal(a.sample_rate_hz,48000)
 assert.equal(a.channels,['road_gravel','engine_drive_interior'].includes(a.id)?2:1)
 if(loop){
  assert.equal(b.toString('ascii',0,4),'RIFF')
  assert.equal(b.toString('ascii',8,12),'WAVE')
  assert.equal(b.readUInt16LE(20),1)
  assert.equal(b.readUInt16LE(22),a.channels)
  assert.equal(b.readUInt32LE(24),48000)
  assert.equal(b.readUInt16LE(34),16)
  assert.equal(b.readUInt32LE(b.indexOf('data')+4),8*48000*2*a.channels)
  assert.equal(a.duration_sec,8)
 }else{
  assert.equal(b.toString('ascii',4,8),'ftyp')
  const m=b.indexOf('mdhd'),p=b.indexOf('mp4a')
  assert(m>0&&p>0&&b.indexOf('esds')>0)
  assert.equal(b.readUInt32BE(m+16),48000)
  assert(Math.abs(b.readUInt32BE(m+20)/48000-a.duration_sec)<.05)
 }
 if(!ref)bytes+=b.length
}
console.log('Verified 13 hashes, 12 runtime clips, bytes',bytes)
