import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {useValley} from '../src/valley.ts'
import {Game} from '../src/simulation/game.ts'
import {angles} from '../src/simulation/drive.ts'
import {height} from '../src/world.ts'
await R.init();useValley(true)
const g=new Game(),b=g.chassis
/** Puts the truck down, lets it settle and throws it: the most it leaned, and its speed at the end. */
function fly([x,z,yaw,up,fwd],n=130,input={throttle:.2},each=()=>{}){
 g.reset({x,y:height(x,z)+1.35,z});g.turn(yaw);for(let i=0;i<90;i++)g.step({})
 for(const e of [b,...g.drive.axles.map(a=>a.body)])e.setLinvel({x:Math.sin(yaw)*fwd,y:up,z:Math.cos(yaw)*fwd},true)
 g.drive.wheels.forEach((w,i)=>{w.omega=fwd/.43;g.drive.lab.w[i^1]=w.omega});let most=0,rise=0
 for(let i=0;i<n;i++){g.step(input);const a=angles(b);most=Math.max(most,Math.abs(a.roll));if(g.impact.hits&&g.impact.air===0&&i>30)rise=Math.max(rise,b.linvel().y);each(i,a)}
 return {most,rise,force:g.impact.force,flight:{...g.impact.flight}}
}
test('a level road does not roll the truck over on landing',()=>{
 // A tyre used to catch on the unseen edge between two ground triangles: 107 and 178 degrees here.
 for(const at of [[-17.3,-93,0,7,20],[-17.3,-60,Math.PI,7,20]]){const r=fly(at);assert.ok(r.most<15,`${r.most}`);assert.ok(r.force>4&&r.force<9,`${r.force}`);assert.ok(r.flight.metres>18&&r.flight.metres<40);assert.ok(r.rise<2.6,`bounces at ${r.rise} m/s`)}
})
test('in the air the throttle lifts the nose and the brake drops it',()=>{
 const nose=input=>{let p=0;fly([-17.3,-93,0,8,20],60,input,(i,a)=>{if(i===59)p=a.pitch});return p},gas=nose({throttle:1}),brake=nose({brake:1});assert.ok(gas>brake+2.5,`${gas} ${brake}`)
})
test('the truck weighs what the lab truck does and settling after a reset is no crash',()=>{
 assert.ok(Math.abs(g.telemetry().mass-1800)<.1);const n=g.impact.hits;g.reset();for(let i=0;i<120;i++)g.step({});assert.equal(g.impact.hits,n)
})
test('a wall stops it and says how',()=>{
 g.reset({x:-17.3,y:height(-17.3,-93)+1.35,z:-93});for(let i=0;i<90;i++)g.step({})
 const p=b.translation(),wall=g.world.createCollider(R.ColliderDesc.cuboid(4,1.5,.3).setTranslation(p.x,p.y+.8,p.z+12)),n=g.impact.hits
 for(const e of [b,...g.drive.axles.map(a=>a.body)])e.setLinvel({x:0,y:0,z:16},true)
 for(let i=0;i<90;i++)g.step({});g.world.removeCollider(wall,true);const c=g.impact.crash
 assert.ok(g.impact.hits>n&&c.dv>9&&c.closing>9&&c.from.z>.8,JSON.stringify(c));assert.ok(Math.abs(c.impulse/1800-c.dv)<8,JSON.stringify(c))
})
