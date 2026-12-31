// The breath of every engine: the bare pressure in the exhaust of each vehicle, simulated cylinder by cylinder with
// Engine Simulator (tools/engine-sim/build.sh first) from the descriptions written here, off and on the throttle at a row
// of speeds. tools/godot/sounds/engine.py turns it into what is heard.
// node tools/godot/art/cars/voices.mjs [ids] -> .cache/godot-bake/dry/<id>/{*.wav,dry.json}
import {spawn} from 'node:child_process';import fs from 'node:fs';import {join,resolve} from 'node:path'
const SRC=resolve('.cache/engine-sim/exporter'),BIN=join(SRC,'build/wildter-engine-export'),OUT=resolve('.cache/godot-bake/dry')

const ORDER={3:[1,3,2],4:[1,3,4,2],5:[1,2,4,5,3],6:[1,5,3,6,2,4],8:[1,8,4,3,6,5,7,2]}
/** An engine of n cylinders. `side`: which of two pipes each stroke in turn leaves by; a crossplane V8 and a flat four breathe
    unevenly on each side, and that is their beat. `uneven`: how much longer the second pipe is. */
function inline({name,n,bore,stroke,red,plate=.994,duration=210,lift=9.4,ir='dry',noise=0,hf=0,jitter=0,side=null,uneven=1.5,tube=12,muffle=50,flow=.9,flywheel=7}){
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
 ${side?`exhaust_system ex1(es, audio_volume: 0.86, length: ${uneven} * 40.0 * units.inch, impulse_response: ir_lib.${ir})`:''}
 cylinder_bank b0(bp, angle: 0)
 b0${step.map((k,i)=>`.add_cylinder(piston: piston(pp, blowby: k_28inH2O(${[.2,.6,.5,.4,.3,.5,.4,.6][i]})), connecting_rod: connecting_rod(cr), rod_journal: rj${i}, intake: intake, exhaust_system: ex${side?side[k]:0}, ignition_wire: wires.wire${i}, sound_attenuation: ${[.9,.82,.94,1,1.08,.88,.97,.86][i]})`).join('')}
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
// What a car's own numbers (godot/data/cars.json) say about its engine: size from its pull, cam and bore from its red line,
// pipe from where the engine sits to where the tailpipe ends.
const CARS=JSON.parse(fs.readFileSync('godot/data/cars.json','utf8')),SPORT=['23','39','43','48'],VAN=['05','10','20','25','30','35','40','45','50','36']
CARS.wildter={sound:['V',8,''],idle:850,red:5400,peak:560,kg:2250,spots:{ends:[2.06,-2.40],tip:[-.58,-.336,-2.21]}}
const lerp=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t))
function describe(id){
 const c=CARS[id],[row,n,how]=c.sound,d=how.includes('d'),t=how.includes('t'),red=c.red,litres=c.peak/(d?(t?150:68):t?142:84),one=litres/n*1000,fast=(red-4400)/2800,sport=SPORT.includes(id),van=VAN.includes(id)
 const ratio=d?lerp(.86,.96,fast):lerp(.90,1.14,fast),bore=(one*4/Math.PI*ratio)**(1/3)*10,stroke=bore/ratio,seed=id==='wildter'?51:+id,own=k=>((Math.sin(seed*12.9898+k*78.233)*43758.5453)%1+1)%1
 const side=row==='V'&&n===8?[0,1,1,0,1,0,0,1]:row==='V'||row==='H'&&n===6?[0,1,0,1,0,1]:row==='H'?[0,0,1,1]:null
 const front=c.aft?c.spots.tip[2]+1.3:c.spots.ends[0]-.8,pipe=+(front-c.spots.tip[2]+.5).toFixed(2)
 return {n,row,diesel:d,turbo:t,litres:+litres.toFixed(2),pipe,sport,van,kg:c.kg,seed,idle:c.idle,red,
  mr:inline({name:'car '+id,n,bore:+bore.toFixed(1),stroke:+stroke.toFixed(1),red,duration:Math.round((d?195:lerp(198,226,fast)+(sport?10:0))+own(1)*5),lift:+(lerp(8.6,10.6,fast)).toFixed(1),tube:Math.round((sport?19:van?8:12)+own(2)*6),muffle:Math.round(sport?30:van?80:45+own(3)*25),
   flow:sport?1.08:.9,flywheel:Math.round(lerp(5,14,(c.kg-700)/2000)+(d?4:0)),side,uneven:row==='H'?1.9+own(4)*.4:row==='V'&&n===8?1.35+own(4)*.25:1.12})}}
const N=8
// No recorded room: an answer of one sample, which also makes the simulation quicker.
const LIB=join(SRC,'es/sound-library/impulse_responses.mr'),lib=fs.readFileSync(LIB,'utf8'),tick=Buffer.alloc(44+128);tick.write('RIFF',0);tick.writeUInt32LE(164,4);tick.write('WAVEfmt ',8);tick.writeUInt32LE(16,16);tick.writeUInt16LE(1,20);tick.writeUInt16LE(1,22);tick.writeUInt32LE(44100,24);tick.writeUInt32LE(88200,28);tick.writeUInt16LE(2,32);tick.writeUInt16LE(16,34);tick.write('data',36);tick.writeUInt32LE(128,40);tick.writeInt16LE(32735,44)
fs.writeFileSync(join(SRC,'es/sound-library/new/dry.wav'),tick);if(!lib.includes('output dry'))fs.writeFileSync(LIB,lib.replace('    output default_0:','    output dry: impulse_response(filename: "new/dry.wav", volume: 1.0);\n    output default_0:'))
const run=(script,args)=>new Promise((ok,no)=>{const p=spawn(BIN,['--script',script,...args],{cwd:SRC});let t='',e='';p.stdout.on('data',d=>t+=d);p.stderr.on('data',d=>e+=d);p.on('close',c=>c?no(Error(script+' '+args.join(' ')+': '+e+t.slice(0,300))):ok(JSON.parse(t.trim().split('\n').pop())))})
async function pool(list,k,fn){let i=0;await Promise.all(Array.from({length:k},async()=>{while(i<list.length)await fn(list[i++])}))}

const want=process.argv.slice(2),jobs=[]
for(const id of want.length?want:Object.keys(CARS)){
 const {mr,...F}=describe(id),dir=join(OUT,id),script='assets/car_'+id+'.mr';fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(join(SRC,script),mr)
 const from=F.idle*.86,to=F.red*1.05,speeds=Array.from({length:N},(_,k)=>Math.round(from*(to/from)**(k/(N-1))/10)*10)
 fs.writeFileSync(join(dir,'dry.json'),JSON.stringify({...F,speeds}))
 for(const [l,t] of [['off',0],['on',1]])jobs.push({id,dir,script,speeds,l,t})}
// Ten turns of the cycle; the gain is found by trying, since the pressures span a factor of a thousand, and carried on to the next speed.
await pool(jobs,+process.env.JOBS||4,async j=>{let g=j.t?.0012:.006;for(const rpm of j.speeds){const f=join(j.dir,`${j.l}_${String(rpm).padStart(4,'0')}.wav`);let k=0
 for(;k<9;k++){const r=await run(j.script,['--mode','loop','--dry',1,'--rpm',rpm,'--throttle',j.t,'--seconds',10*120/rpm+.03,'--warmup',.9,'--gain',g,'--out',f].map(String))
  if(r.clipped){g/=5;continue}
  if(r.peak<3000&&k<7){g*=Math.min(60,16000/Math.max(r.peak,1));continue}
  if(Math.abs(r.rpm-rpm)>rpm*.01)console.log(j.id,j.l,rpm,'tutmadi',Math.round(r.rpm));g*=Math.min(1,14000/r.peak);break}
 if(k>8)console.log(j.id,j.l,rpm,'seviye bulunamadi')}
 console.log(j.id,j.l)})
