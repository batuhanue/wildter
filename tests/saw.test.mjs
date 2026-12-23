import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Saw,SAW} from '../src/simulation/saw.ts'
import {ARC,Chop,strokes} from '../src/simulation/chop.ts'
import {CampSystem,GOODS,SHOP} from '../src/simulation/camp.ts'

const fir=(h=12)=>({id:'fir',x:0,y:0,z:0,yaw:0,w:3,h,d:3})
/** Holds the button as `hand` says until the work is done; what it took. */
const work=(s,hand,most=90)=>{let t=0,choked=0;const got=[];while(s.done<s.need&&t<most){s.down=s.running&&hand(s);const b=s.step(1/60);if(b)got.push(b);t+=1/60;choked+=s.heard.splice(0).filter(h=>h==='choke').length}return {t,choked,got}}
const feather=s=>s.down?s.rev>.46||s.bite<.4:s.rev>.62||s.rev<.3
const mash=()=>true

test('a feathered throttle cuts twice as fast as leaning on it, and never chokes',()=>{
 const a=work(new Saw(fir()),feather),b=work(new Saw(fir()),mash)
 assert.equal(a.choked,0);assert(b.choked>=3,'choked '+b.choked);assert(a.t<8&&b.t<20&&b.t>a.t*1.6,`${a.t} ${b.t}`)
 assert.equal(a.got.length,strokes(fir()));assert(a.got.every(x=>x.clean&&x.landed))
})
test('the engine has to be started, idles alone and stays on the arc',()=>{
 const s=new Saw(fir());s.down=true;for(let i=0;i<50;i++)assert.equal(s.step(1/60),null);assert.equal(s.done+s.deep,0,'nothing is cut while the cord is pulled')
 s.down=false;for(let i=0;i<300;i++)s.step(1/60)
 assert(Math.abs(s.rev-.26)<.01);assert.equal(s.done+s.deep,0);assert(Math.abs(s.needle)<=ARC.reach&&Math.abs(s.zone.at)+s.zone.wide/2<=ARC.reach);assert.equal(s.hit(),false)
 assert(s.burnt>0&&s.burnt<.02)
})
test('a tank does a few trees; one unit at a time is given on',()=>{
 let burnt=0,trees=0;while(burnt<1){const s=new Saw(fir(16));work(s,feather);burnt+=s.burnt;trees++}
 assert(trees>=8&&trees<=16,'trees '+trees)
 const s=new Saw(fir());work(s,feather);s.next({...fir(),id:'fallen_log',w:2.6,h:.5,d:.5});assert.equal(s.job,'split');assert.equal(s.done,0);assert(s.running,'it keeps running for the next cut')
})
const camp=()=>{const c=new CampSystem({castRay:()=>null},[],[],[fir()]);c.backpack.clear();return c}
test('with the saw in the bag trees fall to it, without fuel to the axe',()=>{
 const c=camp(),tree=c.things.all('tree')[0],t={kind:'chop',tree,label:''}
 assert.match(c.interact(t,0),/Baltan yok/);c.backpack.add('saw',1);c.interact(t,0);assert(c.work instanceof Saw)
 c.work=null;c.sawFuel=0;assert.match(c.interact(t,0),/yakıtı bitti/);assert.equal(c.work,null)
 c.backpack.add('axe',1);c.interact(t,0);assert(c.work instanceof Chop&&!(c.work instanceof Saw))
 c.work=null;c.backpack.add('mix',2);c.interact(t,0);assert(c.work instanceof Saw);assert.equal(c.sawFuel,1);assert.equal(c.backpack.count('mix'),1)
})
test('it is sold in the market, once, and its tank is kept in the save',()=>{
 assert(GOODS.includes('saw')&&GOODS.includes('mix')&&SHOP.saw>SHOP.axe*3);const c=camp();let money=1000;c.wallet={get:()=>money,spend:n=>money>=n&&(money-=n,true)}
 assert.match(c.buy('saw'),/satın alındı/);assert.match(c.buy('saw'),/zaten var/);assert.equal(money,1000-SHOP.saw)
 c.sawFuel=.4;const d=camp();d.restore(JSON.parse(JSON.stringify(c.snapshot())));assert.equal(d.sawFuel,.4);assert.equal(d.backpack.count('saw'),1)
})
