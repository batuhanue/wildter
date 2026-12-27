// The voices of the fifty: a bank of engine recordings for each family of engines, made with Engine Simulator
// (tools/engine-sim/build.sh first) from descriptions written here. Per family: loops off and on the throttle at a row
// of speeds, starting, giving up and stopping. Diesels get their knock here, turbos their whistle in the game (sound.gd).
// node tools/godot/art/cars/voices.mjs [families] -> .cache/godot-bake/voices/<family>/{*.wav,bank.json}
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import {join,resolve} from 'node:path'
import {crank} from '../../../engine-sim/starter.mjs'
const Rate=44100,SRC=resolve('.cache/engine-sim/exporter'),BIN=join(SRC,'build/wildter-engine-export'),OUT=resolve('.cache/godot-bake/voices'),LOOP=1.5,CRANK=1.35,LAG=.27

const ORDER={3:[1,3,2],4:[1,3,4,2],5:[1,2,4,5,3],6:[1,5,3,6,2,4]}
/** An engine of n cylinders in a row; `pipes` 2 leads them out in turn through two pipes, as a flat six does. */
function inline({name,n,bore,stroke,red,plate=.994,duration=210,lift=9.4,ir='mild_exhaust_0',noise=1,hf=.01,jitter=.25,pipes=1,tube=12,muffle=50,flow=.9,flywheel=7}){
 const o=ORDER[n],step=o.map((c,k)=>[c-1,k]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]),vol=bore*bore*Math.PI/4*stroke/1000,cham=vol/8.4,scale=vol/466
 return `import "engine_sim.mr"
units units()
constants constants()
impulse_response_library ir_lib()
private node wires { ${step.map((_,i)=>`output wire${i}: ignition_wire();`).join(' ')} }
label cycle(2 * 360 * units.deg)
private node ign { input wires; input timing_curve; alias output __out: ignition_module(timing_curve: timing_curve, rev_limit: ${red+900} * units.rpm, limiter_duration: 0.1)${step.map((k,i)=>`.connect_wire(wires.wire${i}, (${k}.0 / ${n}.0) * cycle)`).join('')}; }
private node head_ {
 input intake_camshaft; input exhaust_camshaft; alias output __out: head;
 function i_(50 * units.thou)
 i_${[0,58,103,156,214,249,268,280,280,281].map((v,k)=>`.add_flow_sample(${k*50}, ${(v*flow*scale).toFixed(2)})`).join('')}
 function e_(50 * units.thou)
 e_${[0,37,72,113,160,196,222,235,245,246].map((v,k)=>`.add_flow_sample(${k*50}, ${(v*flow*scale).toFixed(2)})`).join('')}
 generic_cylinder_head head(chamber_volume: ${cham.toFixed(1)} * units.cc, intake_runner_volume: 149.6 * units.cc, intake_runner_cross_section_area: 1.9 * units.inch * 1.9 * units.inch, exhaust_runner_volume: 50.0 * units.cc, exhaust_runner_cross_section_area: 1.25 * units.inch * 1.25 * units.inch, intake_port_flow: i_, exhaust_port_flow: e_, valvetrain: standard_valvetrain(intake_camshaft: intake_camshaft, exhaust_camshaft: exhaust_camshaft), flip_display: false)
}
private node engine_ {
 alias output __out: engine;
 wires wires()
 engine engine(name: "${name}", starter_torque: 200 * units.lb_ft, redline: ${red} * units.rpm, fuel: fuel(max_turbulence_effect: 2.5, max_burning_efficiency: 0.75), throttle_gamma: 2.0, hf_gain: ${hf}, noise: ${noise.toFixed(2)}, jitter: ${jitter}, simulation_frequency: 14000)
 label stroke(${stroke} * units.mm)
 label bore(${bore} * units.mm)
 label rod(${(stroke*1.68).toFixed(1)} * units.mm)
 label ch(33.0 * units.mm)
 crankshaft c0(throw: stroke / 2, flywheel_mass: ${flywheel} * units.kg, mass: 10 * units.kg, friction_torque: 5.0 * units.lb_ft, moment_of_inertia: disk_moment_of_inertia(mass: 10 * units.kg, radius: stroke / 2) + disk_moment_of_inertia(mass: ${flywheel} * units.kg, radius: 6 * units.inch) + disk_moment_of_inertia(mass: 20 * units.kg, radius: 8.0 * units.cm), position_x: 0.0, position_y: 0.0, tdc: constants.pi / 2)
 ${step.map((k,i)=>`rod_journal rj${i}(angle: ${(k*720/n%360).toFixed(3)} * units.deg)`).join('\n ')}
 c0${step.map((_,i)=>`.add_rod_journal(rj${i})`).join('')}
 piston_parameters pp(mass: ${(566*scale).toFixed(0)} * units.g, blowby: 0, compression_height: ch, wrist_pin_position: 0 * units.mm, displacement: 0.0)
 connecting_rod_parameters cr(mass: 535 * units.g, moment_of_inertia: rod_moment_of_inertia(mass: 535 * units.g, length: rod), center_of_mass: 0.0, length: rod)
 cylinder_bank_parameters bp(bore: bore, deck_height: stroke / 2 + rod + ch)
 intake intake(plenum_volume: 1.0 * units.L, plenum_cross_section_area: 10.0 * units.cm2, intake_flow_rate: k_carb(${(350*scale*n/5).toFixed(0)}.0), runner_flow_rate: k_carb(${(175*scale).toFixed(0)}.0), runner_length: 5.0 * units.inch, idle_flow_rate: k_carb(0.0), idle_throttle_plate_position: ${plate})
 exhaust_system_parameters es(outlet_flow_rate: k_carb(${(500*scale*n/5).toFixed(0)}.0), primary_tube_length: ${tube}.0 * units.inch, primary_flow_rate: k_carb(${(100*scale).toFixed(0)}.0), velocity_decay: 1.0, volume: ${muffle}.0 * units.L)
 exhaust_system ex0(es, audio_volume: 1.0, impulse_response: ir_lib.${ir})
 ${pipes>1?`exhaust_system ex1(es, audio_volume: 0.82, impulse_response: ir_lib.${ir})`:''}
 cylinder_bank b0(bp, angle: 0)
 b0${step.map((k,i)=>`.add_cylinder(piston: piston(pp, blowby: k_28inH2O(${[.2,.6,.5,.4,.3,.5][i]})), connecting_rod: connecting_rod(cr), rod_journal: rj${i}, intake: intake, exhaust_system: ex${pipes>1?k%2:0}, ignition_wire: wires.wire${i}, sound_attenuation: ${[.9,.82,.94,1,1.08,.88][i]})`).join('')}
 engine.add_cylinder_bank(b0)
 engine.add_crankshaft(c0)
 harmonic_cam_lobe il(duration_at_50_thou: ${duration} * units.deg, gamma: 2.0, lift: ${lift} * units.mm, steps: 100)
 harmonic_cam_lobe el(duration_at_50_thou: ${duration+5} * units.deg, gamma: 2.0, lift: ${lift} * units.mm, steps: 100)
 camshaft_parameters cp(advance: 0.0 * units.deg, base_radius: 17.0 * units.mm)
 camshaft ic(cp, lobe_profile: il)
 camshaft ec(cp, lobe_profile: el)
 ec${step.map(k=>`.add_lobe((360 - 116 + ${(k*720/n).toFixed(3)}) * units.deg)`).join('')}
 ic${step.map(k=>`.add_lobe((360 + 116 + ${(k*720/n).toFixed(3)}) * units.deg)`).join('')}
 b0.set_cylinder_head(head_(intake_camshaft: ic, exhaust_camshaft: ec))
 function tc(1000 * units.rpm)
 tc${[12,12,20,26,30,34,38,38,38,38].map((d,k)=>`.add_sample(${k*1000} * units.rpm, ${d} * units.deg)`).join('')}
 engine.add_ignition_module(ign(wires: wires, timing_curve: tc))
}
private node v_ { alias output __out: vehicle(mass: 1500 * units.kg, drag_coefficient: 0.4, cross_sectional_area: 2.2 * units.m * 1.0 * units.m, diff_ratio: 3.9, tire_radius: 12 * units.inch, rolling_resistance: 300 * units.N); }
private node t_ { alias output __out: transmission(max_clutch_torque: 400 * units.lb_ft).add_gear(3.5).add_gear(2.1).add_gear(1.4).add_gear(1.0); }
set_engine(engine_())
set_vehicle(v_())
set_transmission(t_())
`}
const stock=f=>`import "engine_sim.mr"\nimport "${f}"\nmain()\n`
// from, to: the speeds the bank covers; knock: how much of a diesel it is; dull: the highest tone its silencer lets by.
const FAMILY={
 i3:{n:3,from:850,to:6400,mr:inline({name:'three',n:3,bore:72,stroke:72,red:6300,duration:206,lift:8.2,tube:14,flywheel:5,plate:.9935})},
 i4:{n:4,from:800,to:6700,mr:inline({name:'small four',n:4,bore:79,stroke:78,red:6500,duration:210,tube:16})},
 i4s:{n:4,from:880,to:7300,mr:inline({name:'sport four',n:4,bore:81,stroke:77,red:7200,duration:236,lift:11,tube:22,ir:'minimal_muffling_02',flow:1.1,plate:.9925,flywheel:5})},
 i4b:{n:4,from:720,to:6100,dull:5200,mr:inline({name:'big four',n:4,bore:93,stroke:89,red:5900,duration:204,tube:10,muffle:70,flywheel:9})},
 i5:{n:5,from:820,to:6900,mr:inline({name:'five',n:5,bore:81,stroke:86,red:6800,duration:222,lift:10.4,tube:12,ir:'minimal_muffling_02',flywheel:7})},
 i6:{n:6,from:730,to:7000,mr:stock('engines/bmw/M52B28.mr').replace('main()\n',`units units()
private node v_ { alias output __out: vehicle(mass: 1500 * units.kg, drag_coefficient: 0.4, cross_sectional_area: 2.2 * units.m * 1.0 * units.m, diff_ratio: 3.9, tire_radius: 12 * units.inch, rolling_resistance: 300 * units.N); }
private node t_ { alias output __out: transmission(max_clutch_torque: 400 * units.lb_ft).add_gear(3.5).add_gear(2.1).add_gear(1.4).add_gear(1.0); }
set_engine(M52B28())
set_vehicle(v_())
set_transmission(t_())
`)},
 i6b:{n:6,from:640,to:5400,dull:4600,mr:inline({name:'big six',n:6,bore:98,stroke:88,red:5300,duration:200,tube:9,muffle:80,pipes:1,flywheel:12})},
 h4:{n:4,from:680,to:6500,mr:stock('engines/atg-video-2/02_subaru_ej25_uh.mr')},
 h4e:{n:4,from:820,to:5600,dull:3800,mr:stock('engines/atg-video-2/01_subaru_ej25_eh.mr')},
 h6:{n:6,from:690,to:7000,mr:inline({name:'flat six',n:6,bore:89,stroke:80,red:7000,duration:220,lift:10.4,tube:16,pipes:2,ir:'mild_exhaust_0_reverb',flywheel:6})},
 v6:{n:6,from:690,to:6500,mr:()=>fs.readFileSync(join(SRC,'assets/engines/atg-video-2/04_60_degree_v6.mr'),'utf8').replace(/rev_limit: \d+/,'rev_limit: 7400').replace(/redline: \d+/,'redline: 6600')+'\nmain()\n'},
 d4:{n:4,from:720,to:5000,knock:1,dull:3600,mr:inline({name:'diesel four',n:4,bore:91,stroke:95,red:4700,duration:196,tube:9,muffle:90,flywheel:14})},
 d5:{n:5,from:730,to:4600,knock:.8,dull:3600,mr:inline({name:'diesel five',n:5,bore:89,stroke:97,red:4500,duration:196,tube:9,muffle:90,flywheel:14})},
 d6:{n:6,from:640,to:4900,knock:.75,dull:3400,mr:inline({name:'diesel six',n:6,bore:94,stroke:96,red:4800,duration:196,tube:9,muffle:90,flywheel:16})},
 d6b:{n:6,from:570,to:3300,knock:1.15,dull:2800,mr:inline({name:'lorry six',n:6,bore:108,stroke:124,red:3200,duration:194,tube:8,muffle:120,flywheel:30})}}
const N=7
const run=(script,args)=>new Promise((ok,no)=>{const p=spawn(BIN,['--script',script,...args],{cwd:SRC});let t='',e='';p.stdout.on('data',d=>t+=d);p.stderr.on('data',d=>e+=d);p.on('close',c=>c?no(Error(script+' '+args.join(' ')+': '+e+t.slice(0,300))):ok(JSON.parse(t.trim().split('\n').pop())))})
async function pool(list,k,fn){const out=[];let i=0;await Promise.all(Array.from({length:k},async()=>{while(i<list.length){const j=i++;out[j]=await fn(list[j])}}));return out}
const read=p=>{const b=fs.readFileSync(p),d=b.indexOf('data'),n=b.readUInt32LE(d+4)/2,x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=b.readInt16LE(d+8+i*2)/32768;return x}
function wav(x){const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(Rate,24);b.writeUInt32LE(Rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);for(let i=0;i<x.length;i++)b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x[i]*32767))),44+i*2);return b}
const biquad=(x,[b0,b1,b2,a1,a2])=>{const y=new Float64Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y}
const pass=(type,f,q)=>{const w=2*Math.PI*f/Rate,c=Math.cos(w),a=Math.sin(w)/(2*q),z=1+a;return type==='hp'?[(1+c)/2/z,-(1+c)/z,(1+c)/2/z,-2*c/z,(1-a)/z]:type==='lp'?[(1-c)/2/z,(1-c)/z,(1-c)/2/z,-2*c/z,(1-a)/z]:[a/z,0,-a/z,-2*c/z,(1-a)/z]}
const shelf=()=>{const g=4,q=Math.SQRT1_2,A=10**(g/40),w=2*Math.PI*1500/Rate,c=Math.cos(w),a=Math.sin(w)/(2*q),s=2*Math.sqrt(A)*a,z=(A+1)-(A-1)*c+s;return [A*((A+1)+(A-1)*c+s)/z,-2*A*((A-1)+(A+1)*c)/z,A*((A+1)+(A-1)*c-s)/z,2*((A-1)-(A+1)*c)/z,((A+1)-(A-1)*c-s)/z]}
const loud=(x,a=0,b=x.length)=>{const k=biquad(biquad(x,shelf()),pass('hp',38,.5));let s=0;for(let i=a;i<b;i++)s+=k[i]*k[i];return 10*Math.log10(Math.max(s/(b-a),1e-20))}
const peak=x=>x.reduce((m,v)=>Math.max(m,Math.abs(v)),0),gain=(x,g)=>x.map(v=>v*g),at=s=>Math.round(s*Rate),rms=(x,a,b)=>{let q=0;for(let i=a;i<b;i++)q+=x[i]*x[i];return Math.sqrt(q/(b-a))}
/** Loops are filtered as loops: run round twice, so the seam stays a seam nobody hears. */
const round=(x,f)=>{const n=x.length,y=new Float64Array(n*2);y.set(x);y.set(x,n);return biquad(y,f).slice(n)}
/** What the silencer leaves, and for a diesel the knock of each injection, every cylinder a little its own. */
function temper(x,F,cycles,on,k,ring=true){
 const go=(y,f)=>ring?round(y,f):biquad(y,f);let y=x;if(F.dull)y=go(go(y,pass('lp',F.dull*(on?1.25:1),.62)),pass('hp',30,.7));if(!F.knock||!cycles)return y
 const n=x.length,m=cycles*F.n,gap=n/m,env=new Float64Array(n);let e=0;for(let r=0;r<2;r++)for(let i=0;i<n;i++){e+=(Math.abs(y[i])-e)/(Rate*.002);env[i]=e}
 let best=0,shift=0;for(let s=0;s<gap;s+=16){let q=0;for(let j=0;j<m;j++)q+=env[Math.round(s+j*gap)%n];if(q>best){best=q;shift=s}}
 let seed=99;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),own=[1,.78,.93,.7,.86,.98],t=new Float64Array(n)
 for(let j=0;j<m;j++){const i0=Math.round(shift+j*gap-Rate*.0025+(rnd()-.5)*Rate*.0004+n)%n,a=own[j%F.n]*(.82+.36*rnd()),p=rnd()*6
  for(let i=0;i<Rate*.011;i++){const u=i/Rate,d=Math.min(1,i/14);t[(i0+i)%n]+=a*d*(Math.sin(2*Math.PI*1180*u+p)*Math.exp(-u/.0021)+.8*Math.sin(2*Math.PI*1960*u+p*2)*Math.exp(-u/.0015)+.55*Math.sin(2*Math.PI*3050*u)*Math.exp(-u/.0010)+.35*(rnd()*2-1)*Math.exp(-u/.0014)+.7*Math.sin(2*Math.PI*410*u)*Math.exp(-u/.0040))}}
 const level=rms(y,0,n)*F.knock*(on?.62:.95)*(1-.45*k)/rms(t,0,n);return y.map((v,i)=>v+t[i]*level)}

async function family(id,jobs){
 const F=FAMILY[id],work=fs.mkdtempSync(join(os.tmpdir(),'voice-')),script='assets/fifty_'+id+'.mr',dir=join(OUT,id);fs.writeFileSync(join(SRC,script),typeof F.mr==='function'?F.mr():F.mr)
 const speeds=Array.from({length:N},(_,k)=>Math.round(F.from*(F.to/F.from)**(k/(N-1))/10)*10)
 const take=async(name,args)=>{let g=.004;for(;;){const f=join(work,name+'.wav'),r=await run(script,[...args,'--gain',String(g),'--out',f]);if(!r.clipped){if(r.peak<2500&&g<4){g*=Math.min(40,16000/Math.max(r.peak,1));continue}return {...r,x:read(f)}}g/=2.6}}
 const loops=await pool(speeds.flatMap((rpm,k)=>[['off',0],['on',1]].map(([l,t])=>({l,t,rpm,k:k/(N-1)}))),jobs,async j=>{
  const name=j.l+'_'+String(j.rpm).padStart(4,'0'),r=await take(name,['--mode','loop','--rpm',j.rpm,'--throttle',j.t,'--seconds',LOOP+.4,'--warmup',2].map(String)),period=120/j.rpm,cycles=Math.round(LOOP/period),n=Math.round(cycles*period*Rate),fade=Math.round(Math.min(.08,period)*Rate)
  if(Math.abs(r.rpm-j.rpm)>j.rpm*.01)console.log(id,name,'tutmadi',Math.round(r.rpm))
  let y=r.x.slice(0,n);for(let i=0;i<fade;i++){const t=i/fade;y[i]=r.x[i]*t+r.x[n+i]*(1-t)}
  y=temper(y,F,cycles,j.t,j.k);const want=j.t?-9+9*j.k:-18+8*j.k;return {...j,name,y:gain(y,10**((want-loud(y))/20)),nm:r.dyno_nm}})
 const all=Math.min(.89/Math.max(...loops.map(l=>peak(l.y))),1.4);for(const l of loops)l.y=gain(l.y,all)
 // Starting and stopping: cranked from its own idle, as tools/engine-sim/render.mjs does for the Wildter.
 const idle=loops.find(l=>l.name==='off_'+String(speeds[0]).padStart(4,'0')),level=loud(idle.y),line=async(name,keys)=>{const f=join(work,name+'.txt'),tr=join(work,name+'.json');fs.writeFileSync(f,keys.map(k=>k.join(' ')).join('\n')+'\n');const r=await take(name,['--mode','timeline','--timeline',f,'--trace',tr]);return {x:r.x,rpm:JSON.parse(fs.readFileSync(tr)).rpm}}
 const hold=speeds[0],[a,b]=await Promise.all([line('start',[[0,0,0,1,0,0],[.83,0,0,1,0,0],[.85,.14,1,1,0,0],[1.13,.14,1,1,0,0],[1.15,0,1,0,hold,45],[4.6,0,1,0,hold,45]]),line('shutdown',[[0,.1,1,1,0,0],[1,.1,1,1,0,0],[1.02,0,1,0,hold,45],[3.4,0,1,0,hold,45],[3.42,0,0,0,0,0],[5.4,0,0,0,0,0]])])
 const raw=temper(a.x,F,0,0,0,false),still=rms(raw,at(2.6),at(4.4));let fire=at(.9);while(fire<raw.length-at(.1)&&rms(raw,fire,fire+at(.01))<still*.25)fire+=at(.01);fire=Math.max(at(.9),fire-at(.02))
 const source=Float32Array.from(raw.slice(at(2.6),at(4.4))),tr=a.rpm.slice(230,410),sourceRpm=tr.reduce((p,q)=>p+q)/tr.length,release=CRANK+Math.max(.1,1.15+LAG-fire/Rate),turn=F.knock?165:190
 const cr=o=>crank({source,sourceRpm,cylinders:F.n,crank:turn,...o}),s1=cr({seconds:release+.3,engage:release,handoff:CRANK}),cg=still*.8/rms(s1,at(.3),at(CRANK)),start=new Float64Array(at(CRANK)+Math.min(raw.length-fire,at(2.3)))
 for(let i=0;i<start.length;i++){const r=i-at(CRANK)+fire,q=r<fire?0:Math.sin(Math.min(1,(r-fire)/at(.05))*Math.PI/2);start[i]=(r>=0&&r<raw.length?raw[r]*q:0)+(i<s1.length?s1[i]*cg:0)}
 const failed=Float64Array.from(cr({seconds:CRANK+1.6,engage:CRANK+1.5,handoff:99,seed:455}),v=>v*cg),stop=temper(b.x,F,0,0,0,false).slice(at(3.0),at(5.2))
 const trim=(x,i,o)=>{const p=at(i),q=at(o);for(let k=0;k<p;k++)x[k]*=Math.sin(Math.PI/2*k/p)**2;for(let k=0;k<q;k++)x[x.length-1-k]*=Math.sin(Math.PI/2*k/q)**2;return x},cap=x=>{const look=at(.005),g=new Float64Array(x.length).fill(1);for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(v>.89){const w=.89/v;for(let j=Math.max(0,i-look);j<=i;j++)g[j]=Math.min(g[j],w+(1-w)*(i-j)/look)}}let e=1;const k=1-Math.exp(-1/(.2*Rate));return x.map((v,i)=>{e=g[i]<e?g[i]:e+(g[i]-e)*k;return v*Math.min(e,g[i])})}
 const k1=10**((level-loud(start,start.length-at(1.1),start.length-at(.3)))/20),ev={start:trim(cap(gain(start,k1)),.005,.6),failed:trim(cap(gain(failed,k1)),.005,.12),shutdown:trim(cap(gain(stop,10**((level-loud(stop,0,at(.35)))/20))),.03,.15)}
 fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});for(const l of loops)fs.writeFileSync(join(dir,l.name+'.wav'),wav(l.y));for(const k in ev)fs.writeFileSync(join(dir,k+'.wav'),wav(ev[k]))
 fs.writeFileSync(join(dir,'bank.json'),JSON.stringify({anchors:speeds}));fs.rmSync(work,{recursive:true,force:true})
 console.log(id,speeds.join(' '),'| Nm',loops.filter(l=>l.t).map(l=>Math.round(l.nm)).join(' '),'| yakma',(fire/Rate).toFixed(2),'rölanti',Math.round(sourceRpm))
}
const want=process.argv.slice(2);for(const id of want.length?want:Object.keys(FAMILY))await family(id,+process.env.JOBS||3).catch(e=>console.log(id,'HATA',e.message.slice(0,600)))
