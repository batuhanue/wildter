import * as T from 'three'
import {block,plank,turned} from './craft.ts'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {gust} from './fade.ts'
import type {Pole,TownSign,Beacon} from '../valleyProps.ts'

// Things that are not one-model-per-spot: sagging power cables between the poles, the town
// name boards (text in one canvas atlas) and the blinking warning light on the radio mast.
// Everything here is a handful of draw calls for the whole map.

// Insulator tips on the pole model (utility_pole.glb at its placed size), in its own frame.
const TIPS:[number,number][]=[[-1.06,9.08],[1.06,9.0],[.22,9.2]]

const tip=(p:Pole,[lx,ly]:[number,number])=>[p.x+Math.cos(p.yaw)*lx,p.y+ly,p.z-Math.sin(p.yaw)*lx]
/** Swing of a wire in the wind, metres at mid span; the crows sitting on it move along. */
export const SWAY=`
vec3 wireSway(float phase,float t){return vec3(.8,.12,.45)*(sin(t*1.15+phase)*.12+sin(t*2.7+phase*1.7)*.035+sin(t*.31+phase*.3)*.07);}`
/** A place on cable k between two poles, with its share of the swing. */
export function cableAt(a:Pole,b:Pole,k:number,t:number){
 const flip=Math.cos(a.yaw-b.yaw)<0,p=tip(a,TIPS[k]),q=tip(b,flip&&k<2?TIPS[1-k]:TIPS[k]),sag=.028*Math.hypot(b.x-a.x,b.z-a.z)
 return {x:p[0]+(q[0]-p[0])*t,y:p[1]+(q[1]-p[1])*t-4*sag*t*(1-t),z:p[2]+(q[2]-p[2])*t,weight:4*t*(1-t),phase:(a.x*.13+a.z*.09+k*.5)%6.283}
}

function cables(lines:Pole[][]){
 const pos:number[]=[],sway:number[]=[]
 for(const line of lines)for(let i=0;i<line.length-1;i++){
  const a=line[i],b=line[i+1],span=Math.hypot(b.x-a.x,b.z-a.z)
  for(let k=0;k<TIPS.length;k++){
   const n=Math.max(4,Math.ceil(span/2.5))
   let prev=cableAt(a,b,k,0)
   for(let j=1;j<=n;j++){
    const c=cableAt(a,b,k,j/n)
    for(const e of [prev,c]){pos.push(e.x,e.y,e.z);sway.push(e.weight,e.phase)}
    prev=c
   }
  }
 }
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(sway,2))
 const wire=new T.LineBasicMaterial({color:0x26282a})
 wire.onBeforeCompile=s=>{s.uniforms.uGust=gust;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uGust;'+SWAY).replace('#include <begin_vertex>','vec3 transformed=position+wireSway(uv.y,uGust)*uv.x;')}
 const m=new T.LineSegments(g,wire)
 m.name='power-cables'
 return m
}

function boards(signs:TownSign[]){
 const rowH=96,W=512
 const c=document.createElement('canvas');c.width=W;c.height=Math.max(1,signs.length)*rowH
 const g=c.getContext('2d')!
 signs.forEach((s,i)=>{
  const y=i*rowH
  g.fillStyle='#1f5b8c';g.fillRect(0,y,W,rowH)
  g.strokeStyle='#f2f2ee';g.lineWidth=6;g.strokeRect(8,y+8,W-16,rowH-16)
  g.fillStyle='#f6f6f2';g.font='bold 54px Inter, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.fillText(s.text.toLocaleUpperCase('tr-TR'),W/2,y+rowH/2+3,W-40)
 })
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const faces:T.BufferGeometry[]=[],frames:T.BufferGeometry[]=[]
 const bw=2.3,bh=bw*rowH/W,top=2.55
 signs.forEach((s,i)=>{
  const place=(g:T.BufferGeometry)=>g.rotateY(s.yaw).translate(s.x,s.y,s.z)
  const face=new T.PlaneGeometry(bw,bh)
  const uv=face.attributes.uv,v0=1-(i+1)/signs.length,v1=1-i/signs.length
  for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)>.5?v1:v0)
  faces.push(place(face.translate(0,top-bh/2,.035)))
  // Two timber posts on stones, a board behind the plate, a frame and a small lapped roof.
  const mid=top-bh/2,W=bw+.2,p:T.BufferGeometry[]=[block(bw+.04,bh+.04,.05,0,mid,0,0x5f4c3b)]
  for(const e of [-1,1]){
   p.push(block(.13,top+.22,.13,e*(bw/2+.08),(top+.22)/2,-.01,0x6a5442,{vary:.08}),turned([[.2,-.1],[.19,.08],[.12,.13],[0,.13]],7,0x8b867c,{wobble:.25}).translate(e*(bw/2+.08),0,-.01))
   p.push(plank(W,.07,.09,0,mid+e*(bh/2+.03),.01,0x7a624c),block(.05,.34,.05,e*(bw/2-.05),mid-bh/2-.13,0,0x6a5442,{rz:-e*.85}))
   for(let k=0;k<4;k++)p.push(plank((W+.5)/4-.008,.028,.27,-(W+.5)/2+(k+.5)*(W+.5)/4,top+.235+(k%2)*.006,e*.115,(k+(e>0?1:0))%3?0x5a4636:0x665040,{rx:e*.5,rough:.4}))
  }
  p.push(plank(W+.54,.04,.08,0,top+.305,0,0x54443a));frames.push(...p.map(place))
 })
 const group=new T.Group();group.name='town-signs'
 if(!signs.length)return {group,dispose(){}}
 const faceMesh=new T.Mesh(mergeGeometries(faces)!,new T.MeshStandardMaterial({map:tex,roughness:.55}))
 const frameMesh=new T.Mesh(mergeGeometries(frames.map(f=>f.index?f.toNonIndexed():f).map(f=>{f.deleteAttribute('uv');return f}))!,new T.MeshStandardMaterial({vertexColors:true,roughness:.88}))
 for(const m of [faceMesh,frameMesh]){m.castShadow=true;m.receiveShadow=true;group.add(m)}
 faces.forEach(f=>f.dispose());frames.forEach(f=>f.dispose())
 return {group,dispose(){tex.dispose();for(const m of [faceMesh,frameMesh]){m.geometry.dispose();(m.material as T.Material).dispose()}}}
}

function glow(){
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,'rgba(255,235,225,1)');r.addColorStop(.18,'rgba(255,60,40,.95)');r.addColorStop(1,'rgba(255,0,0,0)')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return t
}

export function infrastructure(scene:T.Scene,{lines,signs,beacons}:{lines:Pole[][],signs:TownSign[],beacons:Beacon[]}){
 const wires=cables(lines)
 scene.add(wires)
 const towns=boards(signs)
 scene.add(towns.group)
 const tex=glow()
 const lights=beacons.map(b=>{
  // Fog off: an aviation light is meant to cut through haze.
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true}))
  s.position.set(b.x,b.y,b.z);s.scale.setScalar(5);s.name='mast-beacon'
  scene.add(s)
  return s
 })
 return {
  update(seconds:number,night:number){
   // 1.5 s period, 0.5 s on: the usual obstruction-light rhythm.
   const on=seconds%1.5<.5
   for(const s of lights){
    const m=s.material as T.SpriteMaterial
    m.opacity=on?.35+.65*night:0
    s.scale.setScalar(4+10*night)
   }
  },
  dispose(){
   wires.removeFromParent();wires.geometry.dispose();(wires.material as T.Material).dispose()
   towns.group.removeFromParent();towns.dispose()
   for(const s of lights){s.removeFromParent();s.material.dispose()}
   tex.dispose()
  }
 }
}
