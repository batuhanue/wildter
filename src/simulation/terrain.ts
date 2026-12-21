import {valley,waterLevel} from '../valley.ts'
import {height,SIZE,GRID,surfaceAt,surfaces,type Surface} from '../world.ts'
import {config} from './core.ts'

export const terrainVersion=1
export const scenarios={dry:0,damp:.5,wet:1} as const
export type Scenario=keyof typeof scenarios
type Vec={x:number,y:number,z:number}

// T1 calibration candidates only. No extra force is applied by the sampler.
function material(kind:Surface,wetGrip:number,softness:number,sinkResistance:number,
 roughness:number,waterRetention:number){
 const {grip:dryGrip,drag:rollingResistance}=surfaces[kind]
 return Object.freeze({kind,dryGrip,wetGrip,rollingResistance,softness,sinkResistance,
  roughness,waterRetention})
}
export const materials=Object.freeze({
 asphalt:material('asphalt',2.10,0,1,.08,.12),
 gravel:material('gravel',1.40,.15,.84,.55,.32),
 dirt:material('dirt',.96,.4,.6,.38,.68),
 mud:material('mud',.36,.9,.12,.5,.95),
 rock:material('rock',1.02,0,1,.78,.08),
 grass:material('grass',.78,.32,.68,.33,.55),
 water:material('water',.6,.45,.5,.18,1)
})

function unit(x:number,y:number,z:number){
 const length=Math.hypot(x,y,z)
 if(!Number.isFinite(length)||length===0)throw RangeError('Invalid terrain normal')
 return {x:x/length,y:y/length,z:z/length}
}

// Match buildWorld's diagonal (a,c,b) / (b,c,d) between grid vertices.
// When Rapier reports a hit its own normal and height take precedence.
function triangle(x:number,z:number){
 const n=GRID
 const cell=(v:number)=>Math.max(0,Math.min(n-1,Math.floor((v/SIZE+.5)*n)))
 const axis=(i:number)=>Math.fround((i/n-.5)*SIZE)
 const i=cell(x),j=cell(z)
 const x0=axis(i),x1=axis(i+1),z0=axis(j),z1=axis(j+1)
 const vertex=(u:number,v:number)=>Math.fround(height((u/n-.5)*SIZE,(v/n-.5)*SIZE))
 const u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0)
 const b=vertex(i+1,j),c=vertex(i,j+1)
 const lower=u+v<=1
 const origin=lower?vertex(i,j):vertex(i+1,j+1)
 const dx=lower?b-origin:origin-c,dz=lower?c-origin:origin-b
 return {y:origin+dx*(lower?u:u-1)+dz*(lower?v:v-1),
  normal:unit(-dx/(x1-x0),1,-dz/(z1-z0))}
}

export function sampleTerrain(x:number,z:number,scenario:Scenario='dry',hit?:{y:number,normal:Vec}){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Object.hasOwn(scenarios,scenario))
  throw RangeError('Invalid terrain input')
 if(!hit&&(Math.abs(x)>SIZE/2||Math.abs(z)>SIZE/2))throw RangeError('Outside terrain')
 if(hit&&!Number.isFinite(hit.y))throw RangeError('Invalid contact height')
 const kind=surfaceAt(x,z)
 const {dryGrip,wetGrip}=materials[kind]
 const point=hit?{y:hit.y,normal:unit(hit.normal.x,hit.normal.y,hit.normal.z)}:triangle(x,z)
 const waterDepth=valley?Math.max(0,waterLevel(x,z)-point.y):kind==='water'?Math.max(0,-1.8-point.y):0
 const wetness=waterDepth>0?1:scenarios[scenario]
 const predictedGrip=dryGrip*(1-wetness)+wetGrip*wetness
 return {kind,wetness,waterDepth,normal:point.normal,height:point.y,predictedGrip}
}
export type TerrainSample=ReturnType<typeof sampleTerrain>
