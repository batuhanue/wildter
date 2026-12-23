import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {boughs,turnOf} from '../src/client/treeWind.ts'
import {AIR_GLSL,AIR_TURN,WIND_GLSL,WIND_TURN,windAt} from '../src/client/air.ts'

test('a bough moves as one piece, the stem stands still',()=>{
 const stem=new T.CylinderGeometry(.03,.03,1,6).translate(0,.5,0),arm=(yaw,y)=>new T.BoxGeometry(.36,.02,.1,6,1,2).translate(.24,y,0).rotateY(yaw)
 const list=[stem,arm(0,.3),arm(2,.5),arm(4,.7)],g=boughs(mergeGeometries(list)),b=g.getAttribute('aBough'),p=g.getAttribute('position')
 let from=0;const turns=[]
 for(const [k,q] of list.entries()){
  const n=q.getAttribute('position').count,all=new Set();for(let i=from;i<from+n;i++){all.add(b.getY(i));if(!k)assert.equal(b.getX(i),0);else assert.ok(Math.abs(b.getX(i)-Math.max(0,(Math.hypot(p.getX(i),p.getZ(i))-.035)/.465))<.003)}
  if(k){assert.equal(all.size,1,'dal tek parça');turns.push([...all][0])}from+=n
 }
 assert.equal(new Set(turns).size,3,'her dal kendi zamanında')
 assert.ok(Math.abs(turns[0]-turnOf(.24,.3,0))<.02)
})
test('winding the clock back moves no leaf',()=>{
 for(const [x,z,t] of [[0,0,3],[310,-740,511],[-900,412,77]])assert.ok(Math.abs(windAt(x,z,t)-windAt(x,z,t+WIND_TURN))<1e-9)
 // Every speed in the shaders is a multiple of 0.01 a second; the drift of the clouds times its waves fits the longer turn.
 const speeds=[...WIND_GLSL.matchAll(/\bt\*(\d*\.?\d+)/g)].map(m=>+m[1]);assert.ok(speeds.length>9)
 for(const v of speeds)assert.ok(Math.abs(v*100-Math.round(v*100))<1e-9,`hız ${v}`)
 const [,dx,dz]=AIR_GLSL.match(/p-=vec2\(([\d.]+),([\d.]+)\)\*t/).map(Number),waves=[[/p\.x\*(\.0\d+)/g,dx],[/p\.y\*(\.0\d+)/g,dz]],shade=AIR_GLSL.slice(0,AIR_GLSL.indexOf('Ground mist'))
 for(const [re,v] of waves)for(const m of shade.matchAll(re)){const turns=v*+m[1]*AIR_TURN/(2*Math.PI);assert.ok(Math.abs(turns-Math.round(turns))<1e-6,`bulut ${m[0]} ${turns}`)}
 for(const v of [.13,.05])assert.ok(Math.abs(v*AIR_TURN/(2*Math.PI)%1)<1e-6)
})
