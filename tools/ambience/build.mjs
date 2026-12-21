// Turns the generated surface and ambience recordings in assets/ambience-src into seamless
// game loops in public/audio/world plus the manifest src/client/world.json.
//
// Generated "rolling" clips swell and fade like a pass-by. Looped as they are, they breathe
// every few seconds. Each clip is therefore:
//  1. decoded (ffmpeg), tyre layers folded to mono, DC removed;
//  2. trimmed of the generator's fade-in/out, and of a pass-by's quiet approach and exit;
//  3. levelled: a slow (1-3 s) gain rider removes the swell but keeps the crunch transients;
//  4. closed into a loop with an equal-power crossfade of its tail into its head, so the
//     last sample runs straight into the first with no gap, click or doubled hit;
//  5. normalised to a per-family loudness and checked across the seam.
// Usage: node tools/ambience/build.mjs
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs'

const SRC='assets/ambience-src',OUT='public/audio/world'
// speed: m/s at which the recording was made (slow ~11 km/h, mid ~32, fast ~72).
const clips={
 tire_asphalt_slow:{family:'tire',surface:'asphalt',speed:3},
 tire_asphalt_mid:{family:'tire',surface:'asphalt',speed:9},
 tire_asphalt_fast:{family:'tire',surface:'asphalt',speed:20},
 tire_gravel_slow:{family:'tire',surface:'gravel',speed:3},
 tire_gravel_mid:{family:'tire',surface:'gravel',speed:9},
 tire_dirt_slow:{family:'tire',surface:'dirt',speed:3},
 tire_grass_slow:{family:'tire',surface:'grass',speed:3},
 tire_mud_slow:{family:'tire',surface:'mud',speed:3},
 tire_rock_mid:{family:'tire',surface:'rock',speed:6},
 tire_snow_slow:{family:'tire',surface:'snow',speed:3},
 spin_mud:{family:'spin',surface:'mud'},
 amb_meadow_day:{family:'ambience',time:'day'},
 amb_dusk_meadow:{family:'ambience',time:'dusk'},
}
const FAMILY={
 tire:{rate:32000,channels:1,ride:1,fade:.8,max:9,target:-21,trim:.35},
 spin:{rate:32000,channels:1,max:9,ride:.6,fade:.8,target:-20,trim:.3},
 ambience:{rate:24000,channels:2,max:30,ride:3,fade:3,target:-27,trim:.5},
}
const db=x=>20*Math.log10(x+1e-12)

function decode(file,rate,channels){
 const raw=execFileSync('ffmpeg',['-loglevel','error','-i',file,'-f','f32le','-ac',String(channels),'-ar',String(rate),'-'],{maxBuffer:1<<28})
 const all=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4),n=all.length/channels
 return Array.from({length:channels},(_,c)=>Float32Array.from({length:n},(_,i)=>all[i*channels+c]))
}
// One-pole high-pass at ~20 Hz: removes DC and sub-rumble the generators leave behind.
function highpass(x,rate){
 const a=Math.exp(-2*Math.PI*20/rate),y=new Float32Array(x.length)
 let px=0,py=0
 for(let i=0;i<x.length;i++){py=a*(py+x[i]-px);px=x[i];y[i]=py}
 return y
}
// Centered moving RMS over all channels (prefix sums keep it O(n)).
function envelope(ch,win){
 const n=ch[0].length,sum=new Float64Array(n+1)
 for(let i=0;i<n;i++){let s=0;for(const c of ch)s+=c[i]*c[i];sum[i+1]=sum[i]+s/ch.length}
 const h=win>>1,env=new Float32Array(n)
 for(let i=0;i<n;i++){const a=Math.max(0,i-h),b=Math.min(n,i+h);env[i]=Math.sqrt((sum[b]-sum[a])/(b-a))}
 return env
}
const rmsOf=ch=>{let s=0,n=0;for(const c of ch)for(const v of c){s+=v*v;n++}return Math.sqrt(s/n)}

function build(id,meta){
 const f=FAMILY[meta.family]
 let ch=decode(`${SRC}/${id}.flac`,f.rate,f.channels).map(c=>highpass(c,f.rate))
 const trim=Math.round(f.trim*f.rate)
 ch=ch.map(c=>c.slice(trim,c.length-trim))
 // Pass-bys: keep the longest stretch that stays within 18 dB of the clip's loudest second,
 // so the rider below never has to pump a near-silent approach up into hiss.
 {
  const n=ch[0].length,hop=Math.round(f.rate/4),lv=[]
  for(let k=0;k+hop<=n;k+=hop)lv.push(db(rmsOf(ch.map(c=>c.slice(k,Math.min(n,k+4*hop))))))
  const top=Math.max(...lv)
  let best=[0,0],start=-1
  lv.forEach((v,i)=>{
   if(v>top-18){if(start<0)start=i;if(i+1-start>best[1]-best[0])best=[start,i+1]}
   else start=-1
  })
  let a=best[0]*hop,b=Math.min(n,(best[1]+3)*hop)
  // Longer than needed: keep the middle, the steadiest part of a pass-by.
  const keep=Math.round((f.max+f.fade)*f.rate)
  if(b-a>keep){a+=(b-a-keep)>>1;b=a+keep}
  if((b-a)/f.rate<2*f.fade+1.5)throw Error(id+' has no steady stretch')
  ch=ch.map(c=>c.slice(a,b))
 }
 // Gain rider: flatten the slow swell; clamp so near-silence is not pumped up into hiss.
 const env=envelope(ch,Math.round(f.ride*f.rate)),mean=rmsOf(ch)
 ch=ch.map(c=>c.map((v,i)=>v*Math.min(5,Math.max(.25,mean/Math.max(env[i],1e-6)))))
 // Loop: out[i] = head·sin + tail·cos over the first F samples, then the body untouched.
 // out[L-1] is in[L-1] and out[0] is mostly in[L], so the wrap is continuous.
 // The wrap plays in[L-1] then in[L]: pick L (up to 1.5 s early) where the recording
 // itself is steadiest, so no crunch onset lands right on the seam.
 const F=Math.round(f.fade*f.rate),W=Math.round(.25*f.rate),level=(a,b)=>db(rmsOf(ch.map(c=>c.slice(a,b))))
 let L=ch[0].length-F,calm=Infinity
 for(let l=ch[0].length-F;l>=Math.max(F+W,ch[0].length-F-Math.round(1.5*f.rate));l-=Math.round(f.rate/50)){
  const jump=Math.abs(level(l-W,l)-level(l,l+W))
  if(jump<calm){calm=jump;L=l}
 }
 ch=ch.map(c=>{
  const o=c.slice(0,L)
  for(let i=0;i<F;i++){const t=(i+.5)/F;o[i]=c[i]*Math.sin(t*Math.PI/2)+c[L+i]*Math.cos(t*Math.PI/2)}
  return o
 })
 // Loudness, then a soft ceiling at -1 dBFS for the odd stone hit.
 const g=10**(f.target/20)/rmsOf(ch),ceil=10**(-1/20)
 ch=ch.map(c=>c.map(v=>{const y=v*g;return Math.abs(y)<.7*ceil?y:Math.sign(y)*(.7*ceil+.3*ceil*Math.tanh((Math.abs(y)-.7*ceil)/(.3*ceil)))}))
 // Seam check. Click: the wrap's sample step must be ordinary for this recording (below its
 // 99.9th-percentile step). Level: 250 ms either side of the wrap within the loop's own
 // window-to-window spread (sparse crunches vary a lot; a stone may land on the seam).
 const w=Math.round(.25*f.rate),seg=(a,b)=>rmsOf(ch.map(c=>c.slice(a,b)))
 const across=Math.abs(db(seg(L-w,L))-db(seg(0,w)))
 const step=Math.max(...ch.map(c=>Math.abs(c[L-1]-c[0])))
 const steps=Float32Array.from({length:L-1},(_,i)=>Math.abs(ch[0][i+1]-ch[0][i])).sort()
 const usual=steps[Math.floor(steps.length*.999)]
 if(step>usual)throw Error(id+' clicks at the seam '+step.toFixed(4)+' > '+usual.toFixed(4))
 let spread=0
 for(let k=w;k+w<L;k+=w)spread=Math.max(spread,Math.abs(db(seg(k-w,k))-db(seg(k,k+w))))
 if(across>spread+.5)throw Error(id+' seam jump '+across.toFixed(2)+' dB vs '+spread.toFixed(2))
 // Pass-by check: 1 s windows across the loop stay within 4 dB.
 const sec=[];for(let k=0;k+f.rate<=L;k+=f.rate)sec.push(db(seg(k,k+f.rate)))
 const swing=Math.max(...sec)-Math.min(...sec)
 if(swing>4)throw Error(id+' swells '+swing.toFixed(1)+' dB')
 // 16-bit PCM WAV.
 const data=Buffer.alloc(L*f.channels*2)
 for(let i=0;i<L;i++)for(let c=0;c<f.channels;c++)data.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(ch[c][i]*32767))),(i*f.channels+c)*2)
 const head=Buffer.alloc(44)
 head.write('RIFF',0);head.writeUInt32LE(36+data.length,4);head.write('WAVE',8);head.write('fmt ',12)
 head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(f.channels,22);head.writeUInt32LE(f.rate,24)
 head.writeUInt32LE(f.rate*f.channels*2,28);head.writeUInt16LE(f.channels*2,32);head.writeUInt16LE(16,34)
 head.write('data',36);head.writeUInt32LE(data.length,40)
 const bytes=Buffer.concat([head,data])
 fs.writeFileSync(`${OUT}/${id}.wav`,bytes)
 let peak=0;for(const c of ch)for(const v of c)peak=Math.max(peak,Math.abs(v))
 console.log(id.padEnd(20),(L/f.rate).toFixed(2)+' s','seam '+across.toFixed(2)+'/'+spread.toFixed(2)+' dB','step '+step.toFixed(3),'swing '+swing.toFixed(1)+' dB','peak '+db(peak).toFixed(1))
 return {id,path:id+'.wav',...meta,channels:f.channels,sampleRate:f.rate,samples:L,duration_sec:+(L/f.rate).toFixed(4),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
fs.mkdirSync(OUT,{recursive:true})
for(const f of fs.readdirSync(OUT))fs.rmSync(`${OUT}/${f}`)
const manifest={clips:Object.entries(clips).map(([id,meta])=>build(id,meta))}
fs.writeFileSync('src/client/world.json',JSON.stringify(manifest,null,1)+'\n')
