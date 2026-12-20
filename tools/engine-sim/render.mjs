// Renders the vehicle audio bank with Engine Simulator and writes:
//   public/audio/engine/{loops,events}/*.wav, src/client/engine.json, reports/engine-audio.json
// Run tools/engine-sim/build.sh first. Usage: node tools/engine-sim/render.mjs [--jobs N]
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,rmSync,writeFileSync,mkdtempSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {crank} from './starter.mjs'

const Rate=44100
const src=resolve(process.env.ENGINE_SIM_WORK||'.cache/engine-sim','exporter')
const bin=join(src,'build/wildter-engine-export'),script='assets/wildter_v8.mr'
const jobs=Number(process.argv[process.argv.indexOf('--jobs')+1])||cpus().length
const out='public/audio/engine',work=mkdtempSync(join(tmpdir(),'wildter-engine-'))
// Geometric spacing: neighbours differ by at most ~18 %; where two anchors share the
// weight equally each is pitched by under 9 %.
export const anchors=[850,1000,1180,1390,1640,1930,2270,2670,3140,3700,4350,5100,6000]
// The game's drivetrain revs 850–6000; the 454 V8 idles at ~670 and runs out of breath
// past 5000. Anchors keep the game's rpm and are recorded at the matching engine speed.
const simIdle=670,simTop=5000
export const simRpm=rpm=>Math.round(simIdle+(rpm-anchors[0])*(simTop-simIdle)/(anchors.at(-1)-anchors[0]))
const layers={off:0,on:1}
const loopSeconds=2
// Game ignition timing (src/simulation/ignition.ts): cranking lasts `crankSeconds`, a
// failed start cranks on for 1.6 s more.
export const crankSeconds=1.35
// Engine Simulator's audio trails its crank state by this much (exhaust and buffering).
const lag=.27
// Timelines: t throttle ignition starter holdRpm holdNm.
const timelines={
 start:[[0,0,0,1],[.83,0,0,1],[.85,.12,1,1],[1.13,.12,1,1],[1.15,0,1,0],[6,0,1,0]],
 shutdown:[[0,.1,1,1],[1,.1,1,1],[1.02,0,1,0],[4,0,1,0],[4.02,0,0,0],[6.5,0,0,0]]
}

function exporter(args){
 return new Promise((ok,fail)=>{
  const p=spawn(bin,['--script',script,...args],{cwd:src})
  let text='',err=''
  p.stdout.on('data',d=>text+=d);p.stderr.on('data',d=>err+=d)
  p.on('close',code=>code?fail(Error(args.join(' ')+': '+err)):ok(JSON.parse(text.trim().split('\n').pop())))
 })
}
async function pool(list,fn){
 const results=new Array(list.length);let next=0
 await Promise.all(Array.from({length:jobs},async()=>{while(next<list.length){const i=next++;results[i]=await fn(list[i])}}))
 return results
}
function readWav(path){
 const b=readFileSync(path),d=b.indexOf('data'),n=b.readUInt32LE(d+4)/2,x=new Float64Array(n)
 for(let i=0;i<n;i++)x[i]=b.readInt16LE(d+8+i*2)/32768
 return x
}
function wav(x){
 const b=Buffer.alloc(44+x.length*2)
 b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(Rate,24)
 b.writeUInt32LE(Rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40)
 let seed=7
 const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 // TPDF dither before 16-bit quantisation.
 for(let i=0;i<x.length;i++)b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x[i]*32767+rnd()-rnd()))),44+i*2)
 return b
}
// ITU-R BS.1770 style K-weighting (shelf + high-pass), ungated mean square in dB.
function biquad(x,[b0,b1,b2,a1,a2]){
 const y=new Float64Array(x.length);let x1=0,x2=0,y1=0,y2=0
 for(let i=0;i<x.length;i++){const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}
 return y
}
function shelf(f,g,q){
 const A=10**(g/40),w=2*Math.PI*f/Rate,c=Math.cos(w),a=Math.sin(w)/(2*q),s=2*Math.sqrt(A)*a
 const a0=(A+1)-(A-1)*c+s
 return [A*((A+1)+(A-1)*c+s)/a0,-2*A*((A-1)+(A+1)*c)/a0,A*((A+1)+(A-1)*c-s)/a0,2*((A-1)-(A+1)*c)/a0,((A+1)-(A-1)*c-s)/a0]
}
function highpass(f,q){
 const w=2*Math.PI*f/Rate,c=Math.cos(w),a=Math.sin(w)/(2*q),a0=1+a
 return [(1+c)/2/a0,-(1+c)/a0,(1+c)/2/a0,-2*c/a0,(1-a)/a0]
}
const kweight=x=>biquad(biquad(x,shelf(1500,4,Math.SQRT1_2)),highpass(38,.5))
const db=v=>10*Math.log10(Math.max(v,1e-20))
function loudness(x,from=0,to=x.length){
 const k=kweight(x);let s=0
 for(let i=from;i<to;i++)s+=k[i]*k[i]
 return db(s/(to-from))
}
const peak=x=>x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
const scale=(x,g)=>x.map(v=>v*g)
// Designed loudness in dB: full load rises 9 dB over the rev range, idle sits 9 dB under it.
const position=rpm=>Math.log(rpm/anchors[0])/Math.log(anchors.at(-1)/anchors[0])
export const target=(layer,rpm)=>layer==='on'?-9+9*position(rpm):-18+8*position(rpm)

// The loop length is a whole number of 720° engine cycles, and its tail is crossfaded
// with the continuation that follows it, so the wrap lands on the same crank phase.
function seam(x,rpm){
 const period=120/rpm,cycles=Math.round(loopSeconds/period)
 const n=Math.round(cycles*period*Rate),fade=Math.round(Math.min(.08,period)*Rate)
 if(x.length<n+fade)throw Error('short capture '+rpm)
 const y=x.slice(0,n)
 for(let i=0;i<fade;i++){const t=i/fade;y[i]=x[i]*t+x[n+i]*(1-t)}
 return {y,cycles}
}
// Offline level map for the events, driven by a centred 150 ms K-weighted detector. Engine
// Simulator has no starter whine, so bare cranking is ~20 dB under idle: quiet parts are
// lifted towards `crank`, idle stays at `idle` and the start flare rises at 1/ratio.
function levelMap(x,{rawCrank,crank,rawIdle,idle,ratio=3.5}){
 const half=Math.round(.075*Rate),k=kweight(x),sum=new Float64Array(x.length+1),y=new Float64Array(x.length)
 for(let i=0;i<x.length;i++)sum[i+1]=sum[i]+k[i]*k[i]
 const map=L=>L<=rawCrank?L+crank-rawCrank:
  L<=rawIdle?crank+(L-rawCrank)*(idle-crank)/(rawIdle-rawCrank):
  idle+(L-rawIdle)/ratio
 let g=null
 for(let i=0;i<x.length;i++){
  // Centred window: the first and last samples see a full detector, not a single sample.
  const a=Math.max(0,i-half),b=Math.min(x.length,i+half)
  const L=db((sum[b]-sum[a])/(b-a)),want=map(L)-L
  g=g===null?want:g+(want-g)*(1-Math.exp(-1/((want<g?.01:.15)*Rate)))
  y[i]=x[i]*10**(g/20)
 }
 return y
}
function fades(x,inSec,outSec){
 const a=Math.round(inSec*Rate),b=Math.round(outSec*Rate)
 for(let i=0;i<a;i++)x[i]*=Math.sin(Math.PI/2*i/a)**2
 for(let i=0;i<b;i++)x[x.length-1-i]*=Math.sin(Math.PI/2*i/b)**2
 return x
}

async function render(name,args){
 const probe=await exporter([...args,'--gain','.01','--out',join(work,name+'-probe.wav')])
 let gain=.01*.5*32767/Math.max(probe.peak,1)
 for(;;){
  const r=await exporter([...args,'--gain',String(gain),'--out',join(work,name+'.wav')])
  if(!r.clipped)return {...r,gain,probe_peak:probe.peak,x:readWav(join(work,name+'.wav'))}
  gain/=2
 }
}

const loopJobs=anchors.flatMap(rpm=>Object.entries(layers).map(([layer,throttle])=>({layer,rpm,throttle})))
console.log('Rendering',loopJobs.length,'loops and',3,'events with',jobs,'jobs')
const loops=await pool(loopJobs,async j=>{
 const id=j.layer+'_'+String(j.rpm).padStart(4,'0')
 const sim=simRpm(j.rpm)
 const r=await render(id,['--mode','loop','--rpm',String(sim),'--throttle',String(j.throttle),'--seconds',String(loopSeconds+.4),'--warmup','3'])
 if(Math.abs(r.rpm-sim)>1||r.rpm_sd>1)throw Error(id+' did not hold '+sim+' rpm: '+r.rpm)
 const {y,cycles}=seam(r.x,sim)
 const raw=loudness(y)-db(r.gain*r.gain)
 const want=target(j.layer,j.rpm)
 console.log(id,'cycles',cycles,'dyno',Math.round(r.dyno_nm),'Nm')
 return {...j,sim_rpm:sim,id,cycles,y:scale(y,10**((want-loudness(y))/20)),sim:{rpm:r.rpm,rpm_sd:r.rpm_sd,dyno_nm:r.dyno_nm,gain:r.gain,probe_peak:r.probe_peak,raw_loudness_db:raw,target_db:want}}
})
// One gain for the whole bank keeps the designed level steps intact.
const bank=.89/Math.max(...loops.map(l=>peak(l.y)))
for(const l of loops)l.y=scale(l.y,bank)
const idle=loops.find(l=>l.id==='off_0850'),idleLevel=loudness(idle.y)

// Events. The simulator's own starter is a flat 200 rpm hiss, so cranking is built by
// starter.mjs from this engine's idle recording and handed to the simulator at the first
// audible firing. Every event is levelled so its idle matches the idle loop.
async function timeline(name,keys){
 const file=join(work,name+'.txt'),trace=join(work,name+'.json')
 writeFileSync(file,keys.map(k=>[...k,0,0,0,0].slice(0,6).join(' ')).join('\n')+'\n')
 for(let gain=.004;;gain/=2){
  const r=await exporter(['--mode','timeline','--timeline',file,'--trace',trace,'--gain',String(gain),'--out',join(work,name+'.wav')])
  if(!r.clipped)return {x:readWav(join(work,name+'.wav')),rpm:JSON.parse(readFileSync(trace)).rpm,gain}
 }
}
const rms=(x,a,b)=>{let q=0;for(let i=a;i<b;i++)q+=x[i]*x[i];return Math.sqrt(q/(b-a))}
const at=s=>Math.round(s*Rate)
const [startRaw,stopRaw]=await Promise.all([timeline('start',timelines.start),timeline('shutdown',timelines.shutdown)])
const raw=startRaw.x,idleRms=rms(raw,at(3),at(5.5))
// First audible firing: the 10 ms level crosses a quarter of idle.
let fire=at(.9)
while(fire<raw.length&&rms(raw,fire,fire+at(.01))<idleRms*.25)fire+=at(.01)
fire=Math.max(at(.9),fire-at(.02))
const source=Float32Array.from(raw.slice(at(3),at(5.5)))
const sourceTrace=startRaw.rpm.slice(Math.round((3-lag)*100),Math.round((5.5-lag)*100))
const sourceRpm=sourceTrace.reduce((a,b)=>a+b)/sourceTrace.length
const handoff=crankSeconds,release=handoff+(1.15+lag-fire/Rate)
const cranked=o=>crank({source,sourceRpm,...o})
const synth=cranked({seconds:release+.3,engage:release,handoff})
const crankGain=idleRms*.8/rms(synth,at(.3),at(handoff))
const startClip=new Float64Array(at(handoff)+raw.length-fire)
for(let i=0;i<startClip.length;i++){
 const r=i-at(handoff)+fire,x=r<fire?0:Math.sin(Math.min(1,(r-fire)/at(.05))*Math.PI/2)
 startClip[i]=(r>=0&&r<raw.length?raw[r]*x:0)+(i<synth.length?synth[i]*crankGain:0)
}
const failSynth=cranked({seconds:crankSeconds+1.6,engage:crankSeconds+1.5,handoff:99,seed:455})
const failedClip=Float64Array.from(failSynth,v=>v*crankGain)
const stopClip=Float64Array.from(stopRaw.x.slice(at(3.6)))
const levelTo=(x,from,to)=>scale(x,10**((idleLevel-loudness(x,from,to))/20))
const tail=startClip.length-at(1.3)
const startScale=10**((idleLevel-loudness(startClip,tail,tail+at(1)))/20)
// Look-ahead peak limiter for the start flare: 5 ms attack, 200 ms release.
function limit(x,ceiling=.89){
 const look=at(.005),g=new Float64Array(x.length).fill(1)
 for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>ceiling){const w=ceiling/a;for(let j=Math.max(0,i-look);j<=i;j++)g[j]=Math.min(g[j],w+(1-w)*(i-j)/look)}}
 const k=1-Math.exp(-1/(.2*Rate)),y=new Float64Array(x.length);let e=1
 for(let i=0;i<x.length;i++){e=g[i]<e?g[i]:e+(g[i]-e)*k;y[i]=x[i]*Math.min(e,g[i])}
 return y
}
const eventClips=[
 {id:'start',y:fades(limit(scale(startClip,startScale)),.005,.6),sim:{fire_sec:fire/Rate,source_rpm:sourceRpm,crank_gain:crankGain,gain:startRaw.gain}},
 {id:'failed',y:fades(scale(failedClip,startScale),.005,.12),sim:{gain:startRaw.gain}},
 {id:'shutdown',y:fades(levelTo(stopClip,0,at(.5)),.03,.15),sim:{gain:stopRaw.gain}}
]
for(const e of eventClips)console.log(e.id,'peak',peak(e.y).toFixed(3),'seconds',(e.y.length/Rate).toFixed(2))
const loudest=Math.max(...eventClips.map(e=>peak(e.y)))
if(loudest>.95)throw Error('events peak at '+loudest)
const levels={idle:idleLevel,crank_rms_vs_idle:.8}

rmSync(out,{recursive:true,force:true})
mkdirSync(out+'/loops',{recursive:true});mkdirSync(out+'/events',{recursive:true})
const clips=[],report={engine:'Chevrolet 454 [V8]',bank_gain:bank,idle_loudness_db:idleLevel,event_levels:levels,clips:{}}
for(const c of [...loops.map(l=>({...l,kind:'loop'})),...eventClips.map(e=>({...e,kind:'event'}))]){
 const path=(c.kind==='loop'?'loops/':'events/')+c.id+'.wav',data=wav(c.y)
 writeFileSync(join(out,path),data)
 const row={id:c.id,kind:c.kind,path,channels:1,samples:c.y.length,duration_sec:+(c.y.length/Rate).toFixed(5)}
 if(c.kind==='loop')Object.assign(row,{layer:c.layer,rpm:c.rpm,sim_rpm:c.sim_rpm,throttle:c.throttle,cycles:c.cycles})
 Object.assign(row,{bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),
  peak_dbfs:+(20*Math.log10(peak(c.y))).toFixed(2),loudness_db:+loudness(c.y).toFixed(2)})
 clips.push(row);report.clips[c.id]={...row,...c.sim}
}
const manifest={version:1,sampleRate:Rate,anchors,layers,
 source:{engine:'Chevrolet 454 [V8]',script:'assets/engines/chevrolet/chev_truck_454.mr (idle plate 0.9935)',cranking:'tools/engine-sim/starter.mjs',simulator:'Engine Simulator (AngeTheGreat), MIT',
  exporter:'https://github.com/Talhasarac/engine-sim-sound-exporter@a548360'},clips}
writeFileSync('src/client/engine.json',JSON.stringify(manifest,null,1)+'\n')
writeFileSync('reports/engine-audio.json',JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(4):v,1)+'\n')
rmSync(work,{recursive:true,force:true})
console.log('Wrote',clips.length,'clips,',clips.reduce((a,c)=>a+c.bytes,0),'bytes')
