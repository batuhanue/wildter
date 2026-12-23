import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Chop,ARC,SWING,strokes} from '../src/simulation/chop.ts'

const spruce=(h=16)=>({id:'spruce',x:0,y:0,z:0,yaw:0,w:4,h,d:4})
const run=(c,s)=>{const got=[];for(let i=0;i<s*60;i++){const b=c.step(1/60);if(b)got.push(b)}return got}
const on=(c,part=0)=>{c.phase=Math.asin((c.zone.at+c.zone.wide*part)/ARC.reach);return c.hit()}

test('the needle sweeps the whole arc and the painted part is always inside it',()=>{
 const c=new Chop(spruce(),7);let lo=0,hi=0
 for(let i=0;i<60*ARC.period;i++){c.step(1/60);lo=Math.min(lo,c.needle);hi=Math.max(hi,c.needle)}
 assert(lo<-ARC.reach*.98&&hi>ARC.reach*.98)
 for(let i=0;i<200;i++){const was=c.zone.at;c.time=1;on(c,.9);run(c,1.2);assert(Math.abs(c.zone.at)+c.zone.wide/2<=ARC.reach+12,'zone '+c.zone.at);assert(Math.abs(c.zone.at-was)>=17,'it moves')}
})
test('a clean stroke bites once, the middle bites twice, beside it nothing does',()=>{
 const c=new Chop(spruce(16),3);assert.equal(c.need,8);run(c,.5)
 assert(on(c,.3));assert(!c.hit(),'one at a time');assert.equal(run(c,SWING.time+.05).length,1);assert.equal(c.done,1)
 assert(on(c));run(c,1);assert.equal(c.done,3);assert.equal(c.streak,2)
 assert(on(c,.8));const b=run(c,1.2);assert.equal(b[0].clean,false);assert.equal(c.done,3);assert.equal(c.streak,0)
})
test('thick trees take more strokes; tired arms get a narrower mark',()=>{
 assert(strokes(spruce(8))===4&&strokes(spruce(12))===6&&strokes(spruce(30))===8)
 const c=new Chop(spruce(),5);c.tired=true;run(c,.5);on(c);run(c,1);assert.equal(c.zone.wide,ARC.fell*.8)
})
test('a player with an ordinary eye fells a tree in well under a minute',()=>{
 // Presses 60 ms late with 35 ms of scatter: a hand, not a machine.
 let clean=0,all=0,time=0
 for(let n=0;n<20;n++){
  const c=new Chop(spruce(14),n*31+5);let wait=-1,t=0
  for(;t<90&&c.done<c.need;t+=1/60){
   if(wait>0){wait-=1/60;if(wait<=0){c.hit();wait=-1}}else if(!c.stroke&&c.time>.4&&Math.abs(c.needle-c.zone.at)<4)wait=.06+Math.sin(n*7+t*13)*.035
   const b=c.step(1/60);if(b){all++;if(b.clean)clean++}
  }
  assert(t<60,'took '+t);time+=t
 }
 assert(clean/all>.6,'clean '+clean/all);assert(time/20>6&&time/20<35,'mean '+time/20)
})
