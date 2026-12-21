import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tireMix,spinMix,ambienceMix,follow,soundSurface} from '../src/client/worldMix.ts'
const {clips}=JSON.parse(readFileSync('src/client/world.json'))
const power=w=>Object.values(w).reduce((a,v)=>a+v.gain**2,0)

test('every game surface has a tyre recording',()=>{
 for(const kind of ['asphalt','gravel','dirt','mud','rock','grass','water']){
  const s=soundSurface(kind)
  assert(clips.some(c=>c.family==='tire'&&c.surface===s),kind)
 }
 assert.equal(soundSurface('grass',.9),'snow')
 assert.equal(soundSurface('asphalt',.9),'asphalt')
})

test('tyre roll is silent at rest and changes smoothly with speed, no jumps between recordings',()=>{
 for(const surface of new Set(clips.filter(c=>c.family==='tire').map(c=>c.surface))){
  assert.deepEqual(tireMix(clips,surface,0),{})
  let prev=0,prevRate=null
  for(let v=.2;v<=35;v+=.05){
   const w=tireMix(clips,surface,v),p=Math.sqrt(power(w))
   assert(Object.keys(w).length>=1&&Object.keys(w).length<=2,surface+' '+v)
   assert(Math.abs(p-prev)<.05,surface+' level jump at '+v.toFixed(2)+': '+prev+' -> '+p)
   for(const {rate} of Object.values(w))assert(rate>=.78&&rate<=1.3,surface+' rate '+rate)
   prev=p
  }
  // Between two recording speeds both clips play at equal power.
  const set=clips.filter(c=>c.family==='tire'&&c.surface===surface).sort((a,b)=>a.speed-b.speed)
  for(let i=0;i+1<set.length;i++){
   const v=Math.sqrt(set[i].speed*set[i+1].speed)
   assert(Math.abs(power(tireMix(clips,surface,v))-1)<1e-6)
  }
 }
})

test('spin only on soft ground and only when the tread outruns the ground',()=>{
 assert.deepEqual(spinMix(clips,'mud',.3),{})
 assert.deepEqual(spinMix(clips,'asphalt',8),{})
 assert(spinMix(clips,'mud',6).spin_mud.gain>spinMix(clips,'grass',6).spin_mud.gain)
})

test('meadow bed crossfades day to dusk at equal power',()=>{
 for(let d=0;d<=1;d+=.05)for(const t of [0,.4,1])assert(Math.abs(power(ambienceMix(clips,d,t))-1)<1e-6)
 assert.deepEqual(Object.keys(ambienceMix(clips,1,0)),['amb_meadow_day'])
 assert.deepEqual(Object.keys(ambienceMix(clips,0,0)),['amb_dusk_meadow'])
})

test('surface share follows without flipping',()=>{
 const level={}
 follow(level,{asphalt:1},1/60,.12)
 assert(level.asphalt>0&&level.asphalt<.2)
 for(let i=0;i<120;i++)follow(level,{grass:1},1/60,.12)
 assert(level.grass>.99&&!('asphalt' in level))
})

test('loops ship as built: exact length, no click at the wrap',()=>{
 for(const c of clips){
  const b=readFileSync('public/audio/world/'+c.path)
  assert.equal(b.length,c.bytes,c.id)
  assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256,c.id)
  assert.equal(b.readUInt16LE(22),c.channels)
  assert.equal(b.readUInt32LE(24),c.sampleRate)
  const n=b.readUInt32LE(40)/2/c.channels
  assert.equal(n,c.samples)
  // Wrap step against the clip's own typical sample-to-sample step.
  const at=(i,ch)=>b.readInt16LE(44+(i*c.channels+ch)*2)
  const steps=[];for(let i=0;i+1<n;i+=7)steps.push(Math.abs(at(i+1,0)-at(i,0)))
  steps.sort((x,y)=>x-y)
  const wrap=Math.abs(at(0,0)-at(n-1,0))
  assert(wrap<=steps[Math.floor(steps.length*.999)],c.id+' wrap '+wrap)
 }
})
