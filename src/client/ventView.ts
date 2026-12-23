import * as T from 'three'
import type {Site} from '../valley.ts'
import {windAt} from '../simulation/wind.ts'
import {WIND_TURN} from './air.ts'
import {bare,block,shade,turned,type G} from './craft.ts'

// Turbine ventilators on the ridges of barns and workshops: a sheet-metal bulb of curved vanes that the wind turns and
// that lets the warm air out. One draw call for all of them near by, turned in the vertex shader. Also in vents.gd.
/** Where they stand on each roof: shares of the building's box, along and across, and up. */
export const VENTS:Record<string,readonly (readonly [number,number,number])[]>={
 barn:[[.1025,.985,-.24],[.1025,.985,.22]],workshop:[[-.27,.985,0],[.21,.985,0]],repair_shop:[[-.3,.985,0],[.02,.985,0]],lumber_mill:[[-.33,.985,0],[.1,.985,0]]}
const REACH=230,MOST=24,NECK=.3
/** The bulb: 14 vanes, each a strip bent outward and swept with the turn. In metres, foot at 0. */
export function ventModel():G{
 const TIN=0xaab0ae,p:G[]=[block(.62,.16,.62,0,.05,0,0x8d9390,{c:.03}),turned([[.24,.1],[.24,NECK-.02],[.27,NECK-.02],[.27,NECK]],16,0x9aa09e,{vary:.03})]
 const N=14,rows=6,pos:number[]=[],v=(i:number,r:number,edge:number):[number,number,number]=>{
  const u=r/rows,R=.27+.13*Math.sin(Math.PI*(.08+.84*u))-.05*u,a=i/N*6.2832+edge*.36+u*.22,q=R+(edge?.018:-.02);return [Math.cos(a)*q,NECK+.02+u*.4,Math.sin(a)*q]}
 for(let i=0;i<N;i++)for(let r=0;r<rows;r++){
  const a=v(i,r,0),b=v(i,r,1),c=v(i,r+1,1),d=v(i,r+1,0)
  pos.push(...a,...c,...b,...a,...d,...c, ...a,...b,...c,...a,...c,...d)
 }
 const g=new T.BufferGeometry(),col=new Float32Array(pos.length),k=new T.Color();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
 for(let i=0;i<pos.length/3;i++){const w=Math.floor(i/(rows*12));k.setHex(TIN).multiplyScalar((w%2?1.04:.93)*(i%12<6?1:.62)).toArray(col,i*3)}
 g.setAttribute('color',new T.BufferAttribute(col,3))
 p.push(g,turned([[.3,NECK],[.31,NECK+.015],[.3,NECK+.035],[.22,NECK+.035]],16,0x9aa09e,{vary:.03}),turned([[.24,NECK+.4],[.25,NECK+.42],[.2,NECK+.47],[.06,NECK+.5],[.035,NECK+.54],[0,NECK+.55]],16,0xb4b9b6,{vary:.04}))
 shade(p);return bare(p)
}
export function createVents(scene:T.Scene,sites:readonly Site[]){
 const turn={value:0},mat=new T.MeshLambertMaterial({vertexColors:true}),up=new T.Vector3(0,1,0),one=new T.Vector3(1.15,1.15,1.15)
 mat.onBeforeCompile=s=>{
  s.uniforms.uVent=turn
  // Every bulb runs at its own pace, a twentieth apart, so that all of them close the circle together.
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float uVent;vec3 ventTurn(vec3 v,vec3 at,float y){float a=y<${NECK-.005}?0.:uVent*(17.+floor(fract(at.x*.37+at.z*.73)*7.))*.05+at.x;float c=cos(a),n=sin(a);return vec3(v.x*c+v.z*n,v.y,v.z*c-v.x*n);}`)
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=ventTurn(objectNormal,instanceMatrix[3].xyz,position.y);')
   .replace('#include <begin_vertex>','vec3 transformed=ventTurn(position,instanceMatrix[3].xyz,position.y);')
 }
 const at=sites.flatMap(s=>(VENTS[s.id]??[]).map(([u,y,v])=>{const c=Math.cos(s.yaw),n=Math.sin(s.yaw);return {x:s.x+u*s.w*c+v*s.d*n,y:s.y+y*s.h-.06,z:s.z-u*s.w*n+v*s.d*c,yaw:s.yaw}}))
 const mesh=new T.InstancedMesh(ventModel(),mat,MOST),m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),last=new T.Vector3(1e9,0,0);let pace=1
 mesh.name='vents';mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 return {
  update(eye:T.Vector3,now:number,dt:number){
   if((eye.x-last.x)**2+(eye.z-last.z)**2>100){
    last.copy(eye);const near=at.map(v=>({v,d:Math.hypot(v.x-eye.x,v.z-eye.z)})).filter(o=>o.d<REACH).sort((a,b)=>a.d-b.d).slice(0,MOST)
    near.forEach(({v},i)=>mesh.setMatrixAt(i,m.compose(p.set(v.x,v.y,v.z),q.setFromAxisAngle(up,v.yaw),one)));mesh.count=near.length;mesh.visible=near.length>0;mesh.instanceMatrix.needsUpdate=true
   }
   if(!mesh.visible)return
   // The bulb is light but not weightless: it gathers a gust and runs on after it.
   pace+=(1.1+8.5*windAt(eye.x,eye.z,now%WIND_TURN)-pace)*(1-Math.exp(-dt*.55));turn.value=(turn.value+pace*dt)%(Math.PI*40)
  },
  dispose(){mesh.removeFromParent();mesh.geometry.dispose();mat.dispose();mesh.dispose()}
 }
}
