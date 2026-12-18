// Renders the vehicle audio bank with Engine Simulator and writes:
//   public/audio/engine/{loops,events}/*.wav, src/client/engine.json, reports/engine-audio.json
// Run tools/engine-sim/build.sh first. Usage: node tools/engine-sim/render.mjs [--jobs N]
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,rmSync,writeFileSync,mkdtempSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const Rate=44100
const src=resolve(process.env.ENGINE_SIM_WORK||'.cache/engine-sim','exporter')
const bin=join(src,'build/wildter-engine-export'),script='assets/wildter_i6.mr'
const jobs=Number(process.argv[process.argv.indexOf('--jobs')+1])||cpus().length
const out='public/audio/engine',work=mkdtempSync(join(tmpdir(),'wildter-engine-'))
// Geometric spacing: neighbours differ by at most ~18 %; where two anchors share the
// weight equally each is pitched by under 9 %.
export const anchors=[850,1000,1180,1390,1640,1930,2270,2670,3140,3700,4350,5100,6000]
const layers={off:0,on:1}
const loopSeconds=2,events={
 starter:{args:['--mode','starter','--seconds','1.4']},
 start:{args:['--mode','start','--throttle','.15','--flare','950','--hold-nm','40','--rpm','850','--seconds','2.6']},
 failed:{args:['--mode','failed','--seconds','1.6']},
 shutdown:{args:['--mode','shutdown','--rpm','850','--hold-nm','40','--warmup','2.5','--seconds','1.3']}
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
console.log('Rendering',loopJobs.length,'loops and',Object.keys(events).length,'events with',jobs,'jobs')
const loops=await pool(loopJobs,async j=>{
 const id=j.layer+'_'+String(j.rpm).padStart(4,'0')
 const r=await render(id,['--mode','loop','--rpm',String(j.rpm),'--throttle',String(j.throttle),'--seconds',String(loopSeconds+.4),'--warmup','3'])
 if(Math.abs(r.rpm-j.rpm)>1||r.rpm_sd>1)throw Error(id+' did not hold '+j.rpm+' rpm: '+r.rpm)
 const {y,cycles}=seam(r.x,r.rpm)
 const raw=loudness(y)-db(r.gain*r.gain)
 const want=target(j.layer,j.rpm)
 console.log(id,'cycles',cycles,'dyno',Math.round(r.dyno_nm),'Nm')
 return {...j,id,cycles,y:scale(y,10**((want-loudness(y))/20)),sim:{rpm:r.rpm,rpm_sd:r.rpm_sd,dyno_nm:r.dyno_nm,gain:r.gain,probe_peak:r.probe_peak,raw_loudness_db:raw,target_db:want}}
})
// One gain for the whole bank keeps the designed level steps intact.
const bank=.89/Math.max(...loops.map(l=>peak(l.y)))
for(const l of loops)l.y=scale(l.y,bank)
const idle=loops.find(l=>l.id==='off_0850'),idleLevel=loudness(idle.y)

// Events share one synth gain, so cranking, catching and spin-down keep their real balance.
const probes=await pool(Object.entries(events),async([name,e])=>[name,await exporter([...e.args,'--gain','.01','--out',join(work,name+'-probe.wav')])])
const shared=.01*.5*32767/Math.max(...probes.map(([,p])=>p.peak))
const rendered=Object.fromEntries(await pool(Object.entries(events),async([name,e])=>{
 const r=await exporter([...e.args,'--gain',String(shared),'--out',join(work,name+'.wav')])
 if(r.clipped)throw Error(name+' clipped')
 return [name,{...r,x:readWav(join(work,name+'.wav'))}]
}))
const start=rendered.start.x
const levels={rawCrank:loudness(rendered.starter.x),crank:idleLevel-3,rawIdle:loudness(start,start.length-Math.round(.4*Rate)),idle:idleLevel}
const eventClips=Object.entries(rendered).map(([name,r])=>{
 const y=fades(levelMap(r.x,levels),.005,{start:.6,starter:.2,failed:.12,shutdown:.15}[name])
 return {id:name,y,sim:{rpm:r.rpm,rpm_min:r.rpm_min,rpm_max:r.rpm_max,trace_10hz:r.trace.filter((_,i)=>i%2===0),gain:shared}}
})
const loudest=Math.max(...eventClips.map(e=>peak(e.y)))
if(loudest>.95)throw Error('events peak at '+loudest)

rmSync(out,{recursive:true,force:true})
mkdirSync(out+'/loops',{recursive:true});mkdirSync(out+'/events',{recursive:true})
const clips=[],report={engine:'2JZ [I6]',bank_gain:bank,idle_loudness_db:idleLevel,event_levels:levels,clips:{}}
for(const c of [...loops.map(l=>({...l,kind:'loop'})),...eventClips.map(e=>({...e,kind:'event'}))]){
 const path=(c.kind==='loop'?'loops/':'events/')+c.id+'.wav',data=wav(c.y)
 writeFileSync(join(out,path),data)
 const row={id:c.id,kind:c.kind,path,channels:1,samples:c.y.length,duration_sec:+(c.y.length/Rate).toFixed(5)}
 if(c.kind==='loop')Object.assign(row,{layer:c.layer,rpm:c.rpm,throttle:c.throttle,cycles:c.cycles})
 Object.assign(row,{bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),
  peak_dbfs:+(20*Math.log10(peak(c.y))).toFixed(2),loudness_db:+loudness(c.y).toFixed(2)})
 clips.push(row);report.clips[c.id]={...row,...c.sim}
}
const manifest={version:1,sampleRate:Rate,anchors,layers,
 source:{engine:'2JZ [I6]',script:'assets/engines/atg-video-2/03_2jz.mr',simulator:'Engine Simulator (AngeTheGreat), MIT',
  exporter:'https://github.com/Talhasarac/engine-sim-sound-exporter@a548360'},clips}
writeFileSync('src/client/engine.json',JSON.stringify(manifest,null,1)+'\n')
writeFileSync('reports/engine-audio.json',JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(4):v,1)+'\n')
rmSync(work,{recursive:true,force:true})
console.log('Wrote',clips.length,'clips,',clips.reduce((a,c)=>a+c.bytes,0),'bytes')
