import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SoftTyres,bearing,flatOf,hotPsi,squashOf} from '../src/simulation/softTyre.ts'
const N0=1800*9.81/4,four=o=>[0,1,2,3].map(i=>({load:N0,contact:true,speed:0,slipW:0,kind:'asphalt',...(typeof o==='function'?o(i):o)}))
const run=(s,psi,o,seconds)=>{for(let i=0;i<seconds*60;i++){for(let k=0;k<4;k++)s.squeeze(k,1/60,true,()=>four(o)[k].load);s.step(1/60,Array(4).fill(psi),four(o))}return s}
test('squash follows load and air',()=>{
 assert.ok(Math.abs(squashOf(N0,14)-.0334)<.0005)
 assert.ok(squashOf(N0,8)>squashOf(N0,14)&&squashOf(N0,14)>squashOf(N0,30))
 assert.ok(squashOf(14400,10)>.12&&squashOf(14400,10)<.14,'14.4 kN at 10 psi');assert.ok(squashOf(60000,14)<=.16)
})
test('a warm tyre holds more pressure and squashes less',()=>{
 assert.ok(Math.abs(hotPsi(14,20)-14)<1e-9&&hotPsi(14,50)>16.5&&hotPsi(14,50)<17.5)
 const s=run(new SoftTyres(),14,{speed:25},600);assert.ok(s.heat[0]>38&&s.heat[0]<60,`${s.heat[0]}`);assert.ok(s.squash[0]<.0325)
 const spin=run(new SoftTyres(),14,{slipW:20000},20);assert.ok(spin.heat[0]>35);const wet=run(spin,14,{speed:5,kind:'water'},400);assert.ok(wet.heat[0]<29,`${wet.heat[0]}`)
})
test('soft ground carries the wheel on its patches: deeper with load, shallower aired down',()=>{
 const sink=(psi,load,kind)=>run(new SoftTyres(),psi,{load,kind},3).sink[0]
 assert.ok(Math.abs(sink(14,N0,'mud')-.085)<.001);assert.ok(sink(14,N0*2,'mud')>.105);assert.ok(sink(8,N0,'mud')<sink(14,N0,'mud')&&sink(30,N0,'mud')>sink(14,N0,'mud'));assert.equal(sink(14,N0,'rock'),0)
 const [a]=bearing(.05,flatOf(N0,14)),[b]=bearing(.1,flatOf(N0,14));assert.ok(b>2*a,'the rising front joins in')
})
test('a tyre pressed by a strut settles without pumping it',()=>{
 const s=new SoftTyres();let x=0,v=-6,top=0,last=0 // 450 kg falling at 6 m/s on spring, shock and tyre
 for(let i=0;i<240;i++){const d=s.squeeze(0,1/60,true,d=>Math.max(0,37000*(.12-x-d)-3000*v)),f=Math.max(0,37000*(.12-x-d)-3000*v);v+=(f/450-9.81)/60;x+=v/60;top=Math.max(top,d);if(i>30)last=Math.max(last,v)}
 assert.ok(top>.06&&top<.16,`${top}`);assert.ok(last<1.5&&Math.abs(v)<.01,`${last} ${v}`)
})
test('diagonal loads twist the frame, level ones do not',()=>{
 assert.equal(run(new SoftTyres(),14,{},1).twist,0);const s=run(new SoftTyres(),14,i=>({load:i===1||i===2?8800:0}),1);assert.ok(s.twist>.03&&s.twist<=.05&&s.flex(1)>.01&&s.flex(0)<0&&s.flex(2)>.01)
})
