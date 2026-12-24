import * as T from 'three'
import {SIZE,lakes,streams,riverZ,riverLevel,RIVER,valleyHeight} from '../valley.ts'
import {noiseTexture} from './noiseTexture.ts'

/** Streams carry a hundred on top of their depth: shallow water breaking white over stones. */
const RUN=100
type Sheet={pos:number[],deep:number[],idx:number[]}
const sheet=():Sheet=>({pos:[],deep:[],idx:[]})
const strip=(s:Sheet,row:number,wide:number)=>{for(let k=0;k<wide-1;k++){const a=(row-1)*wide+k,b=row*wide+k;s.idx.push(a,b,a+1,a+1,b,b+1)}}
/** Rows from the bank inwards, in metres from the true water line; the last one is the middle. */
const ROWS=[-.7,0,.45,1.1,2.2,4.2,8,15]

/** A lake as a net that follows its real shore, every point knowing how deep the water is there. */
function lake(l:typeof lakes[number]):Sheet{
 const s=sheet(),round=Math.round(Math.min(144,Math.max(96,(l.rx+l.rz)*1.1)))
 const deep=(x:number,z:number)=>l.level-valleyHeight(x,z)
 // Walk in from the outer rim until the ground dips under the level.
 const shore=(a:number)=>{const cx=Math.cos(a)*l.rx,cz=Math.sin(a)*l.rz;let k=1.05;for(;k>.15;k-=.004)if(deep(l.x+cx*k,l.z+cz*k)>0)break;return k}
 // Where land juts out, the shore runs along the line of sight from the middle: closer spokes follow it there.
 const spokes:[number,number][]=[]
 const between=(a:number,ka:number,b:number,kb:number,n:number)=>{
  if(!n||Math.abs(ka-kb)*(l.rx+l.rz)/2<2.6)return
  const m=(a+b)/2,k=shore(m);between(a,ka,m,k,n-1);spokes.push([m,k]);between(m,k,b,kb,n-1)
 }
 const first=shore(0);let k=first
 for(let i=0;i<round;i++){
  const a=i/round*Math.PI*2,b=(i+1)/round*Math.PI*2,next=i+1<round?shore(b):first
  spokes.push([a,k]);between(a,k,b,next,5);k=next
 }
 spokes.push([0,first])
 spokes.forEach(([a,edge],i)=>{
  const cx=Math.cos(a)*l.rx,cz=Math.sin(a)*l.rz,long=Math.hypot(cx,cz)
  for(const r of ROWS){
   const u=Math.min(1.06,Math.max(.12,edge-r/long)),x=l.x+cx*u,z=l.z+cz*u
   s.pos.push(x,l.level,z);s.deep.push(r<=0?r===0?0:-.12:Math.max(.02,deep(x,z)))
  }
  s.pos.push(l.x,l.level,l.z);s.deep.push(deep(l.x,l.z))
  if(i)strip(s,i,ROWS.length+1)
 })
 return s
}
function river():Sheet{
 const s=sheet(),half=RIVER.half+2.5,across=[-1,-.78,-.5,0,.5,.78,1]
 let k=0
 for(let x=-SIZE/2;x<=SIZE/2;x+=4,k++){
  const z=riverZ(x),dz=riverZ(x+.5)-riverZ(x-.5),l=Math.hypot(1,dz),y=riverLevel(x)
  for(const a of across){const X=x-dz/l*half*a,Z=z+half/l*a;s.pos.push(X,y,Z);s.deep.push(Math.abs(a)===1?-.12:Math.max(-.12,y-valleyHeight(X,Z)))}
  if(k)strip(s,k,across.length)
 }
 return s
}
function brook(st:typeof streams[number]):Sheet{
 const s=sheet(),n=st.x.length,w=st.half+.7
 for(let i=0;i<n;i++){
  const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=st.x[b]-st.x[a],dz=st.z[b]-st.z[a],l=Math.hypot(dx,dz)||1
  for(const e of [-1,0,1]){s.pos.push(st.x[i]-e*dz/l*w,st.level[i],st.z[i]+e*dx/l*w);s.deep.push(RUN+(e?0:.35))}
  if(i)strip(s,i,3)
 }
 return s
}
function build(s:Sheet){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(s.pos,3));g.setAttribute('aShore',new T.Float32BufferAttribute(s.deep,1))
 g.setIndex(s.idx);g.computeVertexNormals()
 // Winding depends on the way the water runs; the surface always faces up.
 const up=g.attributes.normal.array as Float32Array;let sum=0;for(let i=1;i<up.length;i+=3)sum+=up[i]
 if(sum<0)for(let i=0;i<s.idx.length;i+=3)[s.idx[i],s.idx[i+1]]=[s.idx[i+1],s.idx[i]]
 g.setIndex(s.idx);g.computeVertexNormals()
 return g
}

/** Lakes, the river and the brooks. Still colour from real depth, a painted reflection of sky and wood. */
export function water(scene:T.Scene,time:{value:number}){
 const sky={value:new T.Color(0x78b1db)},horizon={value:new T.Color(0xc9d8d6)},sun={value:new T.Vector3(0,1,0)},glint={value:new T.Color(1,1,1)},above={value:0}
 const mat=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uLakeTime:time,uNoise:{value:noiseTexture()},uSky:sky,uHorizon:horizon,uSunDir:sun,uGlint:glint,uAbove:above})
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nattribute float aShore;varying float vShore;varying vec3 vLakeWorld;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvLakeWorld=(modelMatrix*vec4(transformed,1.0)).xyz;vShore=aShore;')
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
uniform float uLakeTime;uniform sampler2D uNoise;uniform vec3 uSky,uHorizon,uSunDir,uGlint;uniform float uAbove;
varying float vShore;varying vec3 vLakeWorld;
float wRun,wDeep,wFoam;
float ripple(vec2 p){return texture2D(uNoise,p*.021+uLakeTime*vec2(.0031,.0017)).r+.6*texture2D(uNoise,p.yx*.047-uLakeTime*vec2(.0042,.0026)).r;}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
vec3 toEye=cameraPosition-vLakeWorld;float eyeDist=length(toEye);toEye/=eyeDist;
vec2 wp=vLakeWorld.xz;const float e=.35;
float r0=ripple(wp);
vec2 grad=vec2(ripple(wp+vec2(e,0.))-r0,ripple(wp+vec2(0.,e))-r0)/e;
float calm=mix(.11,.03,smoothstep(6.,120.,eyeDist));
// Close up the broad ripples blur out; small ones take over.
float close=1.-smoothstep(2.,14.,eyeDist);
if(close>0.){vec2 fp=wp*7.3+uLakeTime*vec2(.21,-.13);float f0=ripple(fp);grad+=vec2(ripple(fp+vec2(e,0.))-f0,ripple(fp+vec2(0.,e))-f0)/e*close*1.5;}
vec3 wN=normalize(vec3(-grad.x*calm,1.,-grad.y*calm));
wRun=step(50.,vShore);wDeep=vShore-100.*wRun;
// How much water the eye looks through: a low glance sees the colour, a look down sees the bed.
float through=max(wDeep,0.)*min(2.6,1./max(toEye.y,.2));
// Meltwater: the stone flour in it turns the shallows milky turquoise, the depths a clear blue green.
vec3 body=mix(vec3(.150,.255,.200),vec3(.034,.182,.190),smoothstep(.1,1.7,wDeep));
body=mix(body,vec3(.012,.078,.110),smoothstep(1.5,3.6,wDeep));
// Light the ripples gather on the bed, in the shallows only.
body+=vec3(.07,.078,.042)*smoothstep(.86,1.02,ripple(wp*4.6))*(1.-smoothstep(.1,1.1,wDeep));
// The edge breathes: a thin broken line of foam that comes and goes with the lap of the water.
float lap=wDeep+.035*sin(uLakeTime*.8+r0*9.)+(r0-.8)*.09;
wFoam=smoothstep(.012,.03,lap)*(1.-smoothstep(.045,.085,lap))*(1.-smoothstep(40.,150.,eyeDist)*.6);
float broken=ripple(wp*7.+uLakeTime*vec2(.9,.6));
wFoam=max(wFoam*.8,wRun*smoothstep(.88,1.02,broken)*(1.3-2.*wDeep)*.8);
diffuseColor.rgb=mix(body,vec3(.62,.66,.6),clamp(wFoam,0.,.8));`)
   .replace('#include <opaque_fragment>',`float fres=.03+.97*pow(1.-max(dot(wN,toEye),0.),5.);
vec3 refl=reflect(-toEye,wN);
// The wood on the far shore stands on its head in the water; the ripples cut it into strokes.
float turn=atan(refl.x,refl.z)*2.4;
float crown=.075+.10*texture2D(uNoise,vec2(turn*.31,.37)).r+.05*texture2D(uNoise,vec2(turn*1.7,.71)).r;
vec3 seen=mix(uHorizon*vec3(.44,.56,.62),uSky*.62,smoothstep(0.,.3,refl.y));
seen=mix(seen*vec3(.27,.33,.19),seen,mix(1.,smoothstep(crown-.012,crown+.012,refl.y),.85*(1.-wRun)));
outgoingLight=mix(outgoingLight,seen,clamp(fres,0.,.78)*(1.-.7*clamp(wFoam,0.,1.)));
outgoingLight+=uGlint*pow(max(dot(refl,uSunDir),0.),260.)*2.2*smoothstep(.2,3.5,eyeDist);
// On the map: broad strokes of light drifting across the open water, as a brush would lay them.
if(uAbove>0.){
 vec2 bp=wp*vec2(.0046,.021)+vec2(.0021,.0009)*uLakeTime;
 float a=texture2D(uNoise,bp).r,b=texture2D(uNoise,bp*2.7+.31).r,stroke=smoothstep(.56,.64,a*.65+b*.35);
 outgoingLight=mix(outgoingLight,uSky*.2,stroke*uAbove*(1.-wRun)*smoothstep(.3,2.4,wDeep));
}
diffuseColor.a=smoothstep(0.,.03,wDeep+wRun*.02)*clamp(max(1.-exp(-1.5*through),max(fres,wFoam))+.10+wRun*.3,0.,.98);
#include <opaque_fragment>`)
 }
 for(const s of [...lakes.map(lake),river(),...streams.map(brook)]){
  const m=new T.Mesh(build(s),mat);m.name='water';m.renderOrder=3;m.matrixAutoUpdate=false;scene.add(m)
 }
 return {sky,horizon,sun,glint,above}
}
