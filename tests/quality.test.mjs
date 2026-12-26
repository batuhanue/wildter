// The quality contract (docs/performance/QUALITY_CONTRACT.json): the numbers behind the picture may go
// up, never down, and nothing in either game may lower the resolution by itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {FrameGate,FixedClock,FIXED_DT,config} from '../src/simulation/core.ts'
import {presets,frameCap,gpu} from '../src/client/quality.ts'

const read=f=>readFileSync(f,'utf8'),contract=JSON.parse(read('docs/performance/QUALITY_CONTRACT.json'))
const walk=(dir,end)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name),end):end.test(e.name)?[join(dir,e.name)]:[])
// Fog hides distance, so there less is more; everything else must not shrink.
const holds=(now,floor,at)=>{for(const [k,v] of Object.entries(floor)){
 assert.notEqual(now[k],undefined,at+'.'+k+' yok')
 if(typeof v==='boolean')assert(now[k]===v||now[k]===true,at+'.'+k)
 else if(k==='fog')assert(now[k]<=v,`${at}.fog ${now[k]} > ${v}`)
 else assert(now[k]>=v,`${at}.${k} ${now[k]} < ${v}`)
}}
const nums=(file,re)=>{const m=read(file).match(re);assert(m,file+' '+re);return m[1].split(',').map(Number)}
const atLeast=(a,b,at)=>{assert.equal(a.length,b.length,at);a.forEach((v,i)=>assert(v>=b[i],`${at}[${i}] ${v} < ${b[i]}`))}

test('contract: web presets, distances and densities never drop below the locked look',()=>{
 const w=contract.web
 for(const [k,p] of Object.entries(w.presets))holds(presets[k],p,'web.'+k)
 const land=read('src/client/landscape.ts'),base=land.match(/reachBase=\{([^}]+)\}/)[1]
 holds(Object.fromEntries(base.split(',').map(s=>[s.split(':')[0],Number(s.split(':')[1])])),w.reachBase,'reachBase')
 atLeast(nums('src/client/landscape.ts',/coverReach=Math\.min\((\d+),reach\.small\)/),[w.undergrowthReach],'undergrowth')
 const m=Object.fromEntries(read('src/client/grass.ts').match(/meadow=\{([^}]+)\}/)[1].split(',').map(s=>[s.split(':')[0],Number(s.split(':')[1])]))
 assert(m.spacing<=w.meadow.spacing);for(const k of ['radius','fadeFrom','blades'])assert(m[k]>=w.meadow[k],'meadow.'+k)
 atLeast(nums('src/client/bigTerrain.ts',/RANGES=\[([\d,]+)\]/),w.terrainRanges,'terrain')
 atLeast(nums('src/client/bigTerrain.ts',/ROAD_LODS=\[([\d,]+)\]/),w.roadRanges,'road')
 atLeast(nums('src/client/terrainMaterial.ts',/RUT_PX=(\d+)/),[w.rutTexture],'ruts')
 const card=read('src/client/impostors.ts'),[,col,row]=card.match(/COL=(\d+),ROW=(\d+)/)
 atLeast([Number(col),Number(row)],[w.forestCard.width,w.forestCard.height],'forest card')
 assert.equal(Number(card.match(/map:rt\.texture,alphaTest:([\d.]+)/)[1]),w.forestCard.alphaTest)
 assert.equal(card.match(/SPECIES=\[([^\]]+)\]/)[1].split(',').length,w.forestCard.species)
 assert(gpu.anisotropy>=w.anisotropy)
})
test('contract: Android presets match the locked look',()=>{
 const a=contract.android,src=read('godot/scripts/quality.gd')
 for(const [k,p] of Object.entries(a.presets)){
  const row=src.match(new RegExp('^\\t'+k+' = \\{(.+)\\}','m'))[1]
  const now=Object.fromEntries(row.split(', ').map(s=>{const [n,v]=s.split(' = ');return [n,v==='true'?true:v==='false'?false:Number(v)]}))
  holds(now,p,'android.'+k)
 }
 atLeast(nums('godot/scripts/land.gd',/RANGES := \[([\d., ]+)\]/),a.terrainRanges,'terrain')
 atLeast(nums('godot/scripts/land.gd',/RUT_PX := (\d+)/),[a.rutTexture],'ruts')
 atLeast(nums('godot/scripts/cover.gd',/REACH := ([\d.]+)/),[a.undergrowthReach],'undergrowth')
 assert.equal(nums('godot/shaders/forest.gdshader',/t\.a < ([\d.]+)/)[0],a.forestCardAlphaTest)
})
test('contract: nothing caps, scales or upscales the resolution by itself',()=>{
 for(const f of walk('src',/\.ts$/)){
  const s=read(f)
  assert(!/Math\.min\([^()]*devicePixelRatio/.test(s),f+' çözünürlüğe sınır koyuyor')
  for(const [,arg] of s.matchAll(/setPixelRatio\((.*?)\)(?:\n|;|\{)/g))assert(/^(pixelRatio\(|_:number)/.test(arg),f+' setPixelRatio('+arg)
 }
 assert(/const pixelRatio=\(\)=>Math\.max\(devicePixelRatio,/.test(read('src/client/view.ts')))
 assert(!/scaling_3d|fsr|sgsr|screen_scale/i.test(read('godot/project.godot')),'godot/project.godot iç çözünürlüğü değiştiriyor')
 for(const f of walk('godot/scripts',/\.gd$/)){
  const s=read(f)
  assert(!/fsr|sgsr|screen_scale|scaling_3d_mode/i.test(s),f+' ölçekleyici kullanıyor')
  if(f==='godot/scripts/main.gd'){
   for(const [,rhs] of s.matchAll(/scaling_3d_scale\s*=\s*([^\n;]+)/g))assert(/^(1\.0 if shot else Quality\.scale_3d\(\)|Quality\.scale_3d\(\))$/.test(rhs.trim()),f+' scaling_3d_scale='+rhs)
  }else if(f==='godot/scripts/rain.gd'){
   assert(!/scaling_3d_scale\s*=/.test(s),f+' iç çözünürlüğü yazıyor')
  }else assert(!/scaling_3d/i.test(s),f+' iç çözünürlüğü değiştiriyor')
 }
 assert(/^var lines := 0$/m.test(read('godot/scripts/quality.gd')),'varsayılan çözünürlük tam ekran olmalı')
})
test('contract: the game asks for 60 frames unless the player says otherwise',()=>{
 assert.equal(frameCap.fps,60)
 assert(/^var fps := 60$/m.test(read('godot/scripts/quality.gd')))
 assert.equal(1/FIXED_DT,contract.simulation.hz);assert(config.maxFrame>=contract.simulation.catchUpSeconds)
})

// Twenty seconds of refreshes with jitter; a fixed seed so a failure repeats.
function drive(hz,fps,jitter=.6,skip=()=>false){
 let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647-.5
 const gate=new FrameGate(),drawn=[],n=Math.round(hz*20)
 for(let i=0;i<n;i++){if(skip(i))continue;const t=1000+i*1000/hz+rnd()*jitter;if(gate.due(t,fps))drawn.push(t)}
 // The first fifteen refreshes teach the gate the screen's rate.
 const l=drawn.filter(t=>t>1400),gaps=l.slice(1).map((t,i)=>t-l[i])
 return {fps:gaps.length/(l.at(-1)-l[0])*1000,min:Math.min(...gaps),max:Math.max(...gaps)}
}
test('frame gate: the chosen rate holds on every common screen',()=>{
 for(const fps of [30,60])for(const hz of [59.94,60,60.5,90,119.88,120,144,165,240]){
  const r=drive(hz,fps),want=Math.min(fps,hz),beat=1000/hz
  assert(Math.abs(r.fps-want)<want*.01,`${fps} @ ${hz} Hz: ${r.fps.toFixed(2)}`)
  // No gap is longer or shorter than the screen's own steps make it.
  assert(r.max<1000/want+beat*.8+1&&r.min>1000/want-beat*.8-1,`${fps} @ ${hz} Hz: ${r.min.toFixed(1)}–${r.max.toFixed(1)}`)
  // Where the rate divides the refresh rate, every frame stands equally long.
  if(Math.abs(hz/fps-Math.round(hz/fps))<.02)assert(r.max-r.min<1.6,`${fps} @ ${hz} Hz: ${r.min.toFixed(1)}–${r.max.toFixed(1)}`)
 }
})
test('frame gate: a missed refresh costs one frame, not the calendar',()=>{
 const r=drive(120,60,.6,i=>i%97===0)
 assert(r.fps>59,r.fps);assert(r.max<26,r.max)
 const gate=new FrameGate();for(let i=0;i<60;i++)gate.due(i*1000/120,60)
 gate.reset();assert(gate.due(9e4,60));assert(!gate.due(9e4+8.3,60));assert(gate.due(9e4+16.7,60))
})
test('clock: a stall is caught up over the next frames, not thrown away',()=>{
 const clock=new FixedClock();let steps=0
 clock.advance(.15,()=>steps++);assert.equal(steps,config.budget);assert.equal(clock.dropped,0)
 for(let i=0;i<4;i++)clock.advance(FIXED_DT,()=>steps++)
 assert.equal(steps,13);assert.equal(clock.dropped,0)
 clock.advance(1,()=>{});assert(clock.dropped>.8)
})
