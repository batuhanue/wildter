import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Group,MeshBasicMaterial,BoxGeometry} from 'three'
import {shadowLod} from '../src/client/shadowLod.ts'
import {Beam} from '../src/simulation/beam.ts'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/simulation/game.ts'
import {useValley} from '../src/valley.ts'
import {height} from '../src/world.ts'

test('symmetric rise, articulation, rebound and loss of contact',()=>{
 const a=new Beam()
 a.step(0,0);a.step(.08,.08)
 assert.ok(a.vz>0&&Math.abs(a.roll)<1e-9)
 assert.equal(a.reaction(1),2200)
 for(let i=0;i<120;i++)a.step(.08,.08)
 a.step(.08,.16)
 assert.ok(Math.abs(a.roll)>.001&&a.reaction(1)!==a.reaction(-1))
 for(let i=0;i<120;i++)a.step(.08,.16)
 assert.ok(Math.abs(a.reaction(1))<.01)
 a.step(null,null);a.step(200,200)
 assert.ok(Math.abs(a.reaction(-1))<.01)
})
test('a single visible shadow caster across cabin, near and far transitions',()=>{
 const levels=[new Group(),new Group()]
 for(const g of levels)for(const name of ['body','tinted_glass']){
  const m=new MeshBasicMaterial();m.name=name;g.add(new Mesh(new BoxGeometry(),m))
 }
 const select=shadowLod(...levels)
 for(const [distance,cabin,index] of [[5,false,0],[15,false,1],[13,false,1],[20,true,0],[11,false,0]]){
  select(distance,cabin)
  const casters=[]
  for(const root of levels)root.traverseVisible(o=>{if(o.castShadow&&o.layers.isEnabled(0))casters.push(o)})
  assert.deepEqual(casters,[levels[index].children[0]])
 }
})
test('valley road payload and beam response',async()=>{
 await R.init();useValley(true)
 const g=new Game()
 try{
  g.reset({x:0,y:height(0,-93)+1.35,z:-93})
  const mean=()=>{
   let sum=0
   for(let i=0;i<300;i++){
    g.step({brake:1})
    if(i>=180)for(const w of g.drive.wheels)sum+=w.length/480
   }
   return sum
  }
  const empty=mean()
  g.setLoad(true)
  const loaded=mean()
  console.log('ROAD sag mm',(empty-loaded)*1000)
  assert.ok(Math.abs(empty-loaded-.00791)<.001)
  let peak=0
  for(let i=0;i<300;i++){
   g.step({throttle:.65,steer:i<90?.25:0})
   for(const w of g.drive.wheels){
    assert.ok(w.load>=0&&Number.isFinite(w.axleRoll))
    peak=Math.max(peak,Math.abs(w.axleN))
   }
  }
  console.log('ROAD peak',peak)
  assert.ok(peak>0&&peak<=2200)
 }finally{g.dispose();useValley(false)}
})
