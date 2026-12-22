import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,cyl,beam,V} from './procedural.ts'
import {block,plank} from './craft.ts'
import {trunk} from './machines.ts'
import {seedRandom} from '../world.ts'

// Small hand-held and camp models (replacing the old graybox stand-ins): split firewood,
// scrap metal, wooden crates, the roof load, the trunk cargo tray, matchbox, campfire with a
// shader flame, and a canvas ridge tent. Each model is one merged, vertex-coloured mesh
// (plus a textured part where it needs one), so a scene full of them stays cheap.

type G=T.BufferGeometry
const box=(w:number,h:number,d:number,x:number,y:number,z:number,hex:number,vary=.05)=>block(w,h,d,x,y,z,hex,{vary})
const BARK=0x5c4532,GRAIN=0xd1ad78,STEEL=0x8c969c,RUST=0x8a5634

function merge(parts:G[]){
 const g=mergeGeometries(parts.map(p=>{const q=p.index?p.toNonIndexed():p;if(!q.attributes.uv)q.setAttribute('uv',new T.BufferAttribute(new Float32Array(q.attributes.position.count*2),2));return q}))!
 parts.forEach(p=>p.dispose())
 g.computeBoundingSphere()
 return g
}
const materials=new Map<string,T.Material>()
function mat(key:string,make:()=>T.Material){let m=materials.get(key);if(!m){m=make();materials.set(key,m)}return m}
const painted=(rough=.85,metal=0)=>mat('vc'+rough+'/'+metal,()=>new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal}))
function mesh(g:G,m:T.Material,shadow=true){const x=new T.Mesh(g,m);x.castShadow=shadow;x.receiveShadow=true;return x}

// A log lying along X: bark sides, light end grain on the cut faces.
const log=(r:number,len:number,x:number,y:number,z:number,ry=0,rz=0,seed=1)=>{
 const g=trunk(r*(.94+.08*seedRandom(seed)()),len,0,0,0,10).rotateY(Math.PI/2)
 g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z)
 return g
}
// An irregular stone: a squashed, jittered icosahedron.
function stone(r:number,x:number,y:number,z:number,seed:number,hex=0x7d8183){
 const rng=seedRandom(seed),g=new T.IcosahedronGeometry(r,0)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(.8+.4*rng()),p.getY(i)*(.55+.25*rng()),p.getZ(i)*(.8+.4*rng()))
 g.computeVertexNormals()
 return paint(g.translate(x,y,z),hex,.12,seed)
}

// --- Pickups ----------------------------------------------------------------------------------
export function woodBundle(){
 const p:G[]=[]
 const spots:[number,number,number][]=[[-.1,.07,0],[.1,.07,.01],[0,.2,-.01],[-.2,.2,.02]]
 spots.slice(0,3).forEach(([x,y,z],i)=>p.push(log(.075,.6+i*.03,z,y,x,Math.PI/2+(i-1)*.06,0,i+3)))
 // Split halves read as firewood: a half-cylinder with a pale flat face.
 const half=cyl(.085,.085,.55,9,BARK,.12,GRAIN)
 const pos=half.attributes.position
 for(let i=0;i<pos.count;i++)if(pos.getX(i)<0)pos.setX(i,0)
 half.computeVertexNormals();paint(half,BARK,.12,9,GRAIN)
 const c=half.attributes.color as T.BufferAttribute,n=half.attributes.normal
 for(let i=0;i<c.count;i++)if(n.getX(i)<-.8){const k=new T.Color(GRAIN);c.setXYZ(i,k.r,k.g,k.b)}
 half.rotateX(Math.PI/2).rotateY(.4).translate(.02,.29,0)
 p.push(half)
 // Two twine bands.
 for(const z of [-.16,.16])p.push(cyl(.17,.17,.025,10,0x9b8456,.05).rotateX(Math.PI/2).translate(0,.14,z).scale(1,1.05,1))
 return mesh(merge(p),painted(.9))
}
export function scrapMetal(){
 const p:G[]=[]
 // A bent sheet: a box with its far half folded up.
 const sheet=new T.BoxGeometry(.5,.02,.34,6,1,1),sp=sheet.attributes.position
 for(let i=0;i<sp.count;i++){const x=sp.getX(i);if(x>.05)sp.setY(i,sp.getY(i)+(x-.05)*.45)}
 sheet.computeVertexNormals();p.push(paint(sheet.translate(0,.03,0),RUST,.18,21))
 p.push(cyl(.035,.035,.62,10,STEEL,.06).rotateZ(Math.PI/2).rotateY(.35).translate(-.02,.08,.06))
 p.push(cyl(.028,.028,.5,10,0x6d777d,.06).rotateZ(Math.PI/2).rotateY(-.5).translate(.04,.12,-.05))
 // A small gear and a few bolts.
 const gear=new T.TorusGeometry(.085,.028,6,12);p.push(paint(gear.rotateX(Math.PI/2.3).translate(.13,.07,.08),0x9aa1a5,.08,22))
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;p.push(box(.03,.035,.03,.13+Math.cos(a)*.115,.07,.08+Math.sin(a)*.115*.43,0x9aa1a5,.05))}
 for(let i=0;i<3;i++)p.push(cyl(.012,.012,.07,6,0xb8a26a,.05).rotateZ(1.2).translate(-.15+i*.05,.04,-.1))
 return mesh(merge(p),painted(.5,.55))
}

// --- Crate, roof load, trunk tray, matchbox ---------------------------------------------------
export function crate(w=1.04,h=1,d=1.04){
 const p:G[]=[],t=.06
 p.push(box(w-.05,h-.05,d-.05,0,0,0,0x5d4630,.05))
 for(let i=0;i<5;i++){const y=(i-2)*h*.19;for(const s of [-1,1])p.push(plank(w-.04,h*.18,.03,0,y,s*(d/2-.022),0x9a7a54,{vary:.1}),plank(d-.04,h*.18,.03,s*(w/2-.022),y,0,0x9a7a54,{vary:.1,ry:Math.PI/2}));p.push(plank(w-.04,.03,d*.185,0,h/2-.022,(i-2)*d*.19,0x9a7a54,{vary:.1}))}
 // Frame boards on every edge, a diagonal brace on each side face.
 for(const sy of [-1,1])for(const sz of [-1,1])p.push(box(w,t*1.6,t,0,sy*(h/2-t*.8),sz*(d/2-t/2+.004),0x7a5a34,.06))
 for(const sx of [-1,1])for(const sz of [-1,1])p.push(box(t,h,t*1.6,sx*(w/2-t/2+.004),0,sz*(d/2-t*.8),0x7a5a34,.06))
 for(const sx of [-1,1])for(const sy of [-1,1])p.push(box(t*1.6,t,d,sx*(w/2-t*.8),sy*(h/2-t/2+.004),0,0x7a5a34,.06))
 for(const sz of [-1,1])p.push(beam(V(-w/2+.08,-h/2+.08,sz*(d/2+.005)),V(w/2-.08,h/2-.08,sz*(d/2+.005)),t,0x80603a))
 // Stencil band.
 p.push(box(w*.5,h*.12,.01,0,h*.05,d/2+.012,0x2c2a26,.02))
 return mesh(merge(p),painted(.82))
}
export function roofLoad(){
 // Tarp-covered cargo strapped to the rack: a soft, bulging block with two ratchet straps.
 const g=new T.BoxGeometry(1.36,.44,1.52,8,4,8),pp=g.attributes.position
 for(let i=0;i<pp.count;i++){
  const x=pp.getX(i)/.68,y=pp.getY(i)/.22,z=pp.getZ(i)/.76
  const bulge=(1-x*x)*(1-z*z)
  pp.setY(i,pp.getY(i)+(y>0?.06*bulge:0))
  pp.setX(i,pp.getX(i)*(1-.05*Math.max(0,y)));pp.setZ(i,pp.getZ(i)*(1-.05*Math.max(0,y)))
 }
 g.computeVertexNormals()
 const p:G[]=[paint(g,0x4f6a4a,.08,31)]
 for(const z of [-.42,.42])p.push(box(1.42,.5,.06,0,.03,z,0xd2a13a,.04))
 return mesh(merge(p),painted(.75))
}
export function cargoTray(){
 const p:G[]=[]
 // Plank floor with low sides: an open wooden tray rather than a grey slab.
 for(let i=0;i<6;i++)p.push(plank(.96,.03,.09,0,.015,-.24+i*.096,0x8e6c45,{vary:.1,end:GRAIN}))
 for(const z of [-.28,.28])p.push(box(.96,.2,.035,0,.1,z,0x76583a,.1))
 for(const x of [-.47,.47])p.push(box(.035,.2,.56,x,.1,0,0x76583a,.1))
 for(const x of [-.47,.47])for(const z of [-.28,.28])p.push(box(.05,.22,.05,x,.11,z,0x3d3f40,.05))
 return mesh(merge(p),painted(.85))
}
let matchLabel:T.CanvasTexture|undefined
export function matchbox(){
 const group=new T.Group()
 if(!matchLabel){
  const c=document.createElement('canvas');c.width=256;c.height=160
  const g=c.getContext('2d')!
  g.fillStyle='#d9b468';g.fillRect(0,0,256,160)
  g.fillStyle='#b8322a';g.fillRect(0,0,256,40);g.fillRect(0,120,256,40)
  g.fillStyle='#1d1d1d';g.beginPath();g.arc(128,80,28,0,Math.PI*2);g.fill()
  g.fillStyle='#f2c54a';g.beginPath();g.moveTo(128,56);g.quadraticCurveTo(146,86,128,102);g.quadraticCurveTo(110,86,128,56);g.fill()
  g.fillStyle='#f4ead2';g.font='bold 26px Arial';g.textAlign='center';g.fillText('KİBRİT',128,30);g.fillText('ÇAMLIGÖL',128,150)
  matchLabel=new T.CanvasTexture(c);matchLabel.colorSpace=T.SRGBColorSpace
 }
 const sleeveTop=new T.MeshStandardMaterial({map:matchLabel,roughness:.7})
 const sleeveSide=mat('striker',()=>new T.MeshStandardMaterial({color:0x5c3224,roughness:.95}))
 const sleeve=new T.Mesh(new T.BoxGeometry(.24,.08,.16),[sleeveSide,sleeveSide,sleeveTop,sleeveTop,sleeveSide,sleeveSide])
 const drawer=mesh(merge([box(.22,.068,.18,0,0,-.03,0xe6dcc8,.04),...Array.from({length:7},(_,i)=>box(.17,.012,.012,0,.036,-.1+i*.018,0xd64531,.1))]),painted(.8))
 drawer.position.y=-.004
 for(const m of [sleeve,drawer]){m.castShadow=true;group.add(m)}
 return group
}
export const trunkLog=()=>mesh(merge([log(.05,.44,0,0,0,Math.PI/2,0,5)]),painted(.9))
export const trunkBar=()=>mesh(merge([cyl(.03,.03,.44,8,STEEL,.06).rotateX(Math.PI/2)]),painted(.45,.6))

// --- Campfire ---------------------------------------------------------------------------------
export function fireRing(){
 const p:G[]=[]
 for(let i=0;i<11;i++){const a=i/11*Math.PI*2;p.push(stone(.12+(i%3)*.02,Math.cos(a)*.48,.06,Math.sin(a)*.48,40+i))}
 // Charred patch under the logs.
 p.push(paint(new T.CircleGeometry(.42,16).rotateX(-Math.PI/2).translate(0,.012,0),0x2a2420,.15,60))
 // Teepee of four logs leaning in.
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.3;p.push(log(.05,.62,Math.cos(a)*.14,.2,Math.sin(a)*.14,-a,.75,50+i))}
 return mesh(merge(p),painted(.95))
}
// Fire: three crossed quads with a scrolling-noise flame shader, additive, no depth write.
const flameShader={
 vertex:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragment:`uniform float uTime,uBurn;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 vec2 uv=vUv;float t=uTime;
 float q=n(vec2(uv.x*5.,uv.y*4.-t*3.2))*.6+n(vec2(uv.x*11.,uv.y*9.-t*5.7))*.4;
 float w=1.-abs(uv.x-.5)*2.;
 float shape=w*(1.15-uv.y*1.05)-q*.62*uv.y-(1.-uBurn)*.35;
 float a=smoothstep(.02,.3,shape);
 vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.72,.22),smoothstep(.15,.55,shape));
 c=mix(c,vec3(1.,.95,.75),smoothstep(.5,.85,shape));
 gl_FragColor=vec4(c*a*1.6,a);
}`}
export function flames(){
 const uniforms={uTime:{value:0},uBurn:{value:1}}
 const m=new T.ShaderMaterial({uniforms,vertexShader:flameShader.vertex,fragmentShader:flameShader.fragment,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const p:G[]=[]
 for(let i=0;i<3;i++)p.push(new T.PlaneGeometry(.62,.95).translate(0,.47,0).rotateY(i*Math.PI/3))
 const g=mergeGeometries(p)!;p.forEach(x=>x.dispose())
 const fire=new T.Mesh(g,m);fire.position.y=.08;fire.renderOrder=2
 return {mesh:fire,uniforms}
}
let smokeTex:T.CanvasTexture|undefined
export function smokePuff(){
 if(!smokeTex){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,2,32,32,32)
  r.addColorStop(0,'rgba(200,200,196,.55)');r.addColorStop(.6,'rgba(170,172,170,.22)');r.addColorStop(1,'rgba(160,160,160,0)')
  g.fillStyle=r;g.fillRect(0,0,64,64)
  smokeTex=new T.CanvasTexture(c);smokeTex.colorSpace=T.SRGBColorSpace
 }
 return new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:.6}))
}
export function embers(){
 const p:G[]=[]
 for(let i=0;i<9;i++){const a=i*2.4,r=.05+(i%3)*.06;p.push(box(.05,.03,.04,Math.cos(a)*r,.03,Math.sin(a)*r,0xff7a2a,.3).rotateY(a))}
 return new T.Mesh(merge(p),mat('ember',()=>new T.MeshBasicMaterial({vertexColors:true})))
}

// --- Tent -------------------------------------------------------------------------------------
// Ridge tent, 2.2 m wide, 2.7 m long, 1.45 m tall; door on +Z with one flap rolled back.
export function tent(){
 const group=new T.Group()
 const W=1.1,H=1.45,L=1.32,rng=seedRandom(77)
 // Canvas: two sagging roof panels and the rear gable, one textured, vertex-shaded mesh.
 const pos:number[]=[],col:number[]=[]
 const tri=(a:number[],b:number[],c:number[],shade:number)=>{pos.push(...a,...b,...c);for(let i=0;i<3;i++)col.push(.74*shade,.69*shade,.56*shade)}
 const N=8
 for(const side of [-1,1])for(let i=0;i<N;i++)for(let j=0;j<4;j++){
  const z0=-L+2*L*i/N,z1=-L+2*L*(i+1)/N,t0=j/4,t1=(j+1)/4
  const pt=(z:number,t:number)=>{const sag=.05*Math.sin(Math.PI*t)*(1-Math.abs(z)/L*.5);return [side*W*t+side*sag*.4,H*(1-t)-sag,z]}
  const shade=.82+.18*(side>0?1:.85)+(rng()-.5)*.04
  const a=pt(z0,t0),b=pt(z1,t0),c=pt(z1,t1),d=pt(z0,t1)
  if(side>0){tri(a,c,b,shade);tri(a,d,c,shade)}else{tri(a,b,c,shade);tri(a,c,d,shade)}
 }
 // Rear gable.
 tri([-W,0,-L],[W,0,-L],[0,H,-L],.75)
 // Front gable with the door: left panel closed, right flap rolled up to the ridge.
 tri([-W,0,L],[-.12,0,L],[0,H,L],.8)
 tri([.12,0,L],[W,0,L],[.0,H,L],.8)
 const canvas=new T.BufferGeometry()
 canvas.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 canvas.setAttribute('color',new T.Float32BufferAttribute(col,3))
 canvas.computeVertexNormals()
 const cloth=mesh(canvas,mat('canvas',()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide})))
 group.add(cloth)
 const p:G[]=[]
 // Dark interior seen through the door, ground sheet, poles, rolled flap, pegs and guy lines.
 p.push(box(.24,.9,.02,0,.45,L-.05,0x1e2321,.02))
 p.push(box(2.3,.03,2.8,0,.015,0,0x3e4a43,.05))
 p.push(cyl(.018,.018,2*L+.2,8,0x8f989d,.03).rotateX(Math.PI/2).translate(0,H,0))
 for(const z of [-L-.05,L+.05])p.push(cyl(.02,.02,H,8,0x8f989d,.03).translate(0,H/2,z))
 p.push(cyl(.06,.06,.5,10,0xb3a688,.06).rotateZ(Math.PI/2).rotateY(-.25).translate(.42,1.02,L+.03))
 for(const sx of [-1,1])for(const z of [-L*.85,0,L*.85]){
  const px=sx*(W+.55),pz=z
  p.push(cyl(.012,.012,.18,5,0xc9cfd2,.02).translate(px,.06,pz))
  p.push(beam(V(sx*W*.55,H*.45,z),V(px,.1,pz),.012,0xe2dccd))
 }
 for(const z of [-L-.45,L+.45]){p.push(beam(V(0,H,z>0?L+.05:-L-.05),V(0,.08,z),.012,0xe2dccd));p.push(cyl(.012,.012,.18,5,0xc9cfd2,.02).translate(0,.06,z))}
 group.add(mesh(merge(p),painted(.8)))
 return group
}

// --- Freight: timber on the roof rack, a marker for the next stop -------------------------------
// Five logs (bottom row of three, two on top) shown one by one with the load, plus two straps.
// Origin at the rack floor, logs along the truck (+Z).
export function roofLogs(){
 const g=new T.Group(),slots=[[-.4,.19],[0,.19],[.4,.19],[-.2,.53],[.2,.53]] as const
 const logs=slots.map(([x,y],i)=>{
  const m=mesh(merge([log(.19,2.7,0,0,0,Math.PI/2,0,11+i)]),painted(.9))
  m.position.set(x,y,(i%2-.5)*.12);g.add(m);return m
 })
 const straps=[-.7,.7].map(z=>{
  const m=mesh(merge([box(1.2,.04,.07,0,.72,z,0xd2a13a,.04),box(.04,.7,.07,-.6,.37,z,0xd2a13a,.04),box(.04,.7,.07,.6,.37,z,0xd2a13a,.04)]),painted(.75),false)
  g.add(m);return m
 })
 return {group:g,logs,straps}
}
// A tall soft light column for the next stop, readable from far away, and reflective stakes
// round the stop zone (placed on the ground by the caller).
export const STAKES=16
export function stopMarker(color=0xffc35a){
 const g=new T.Group()
 const beamGeo=new T.CylinderGeometry(1.3,2.2,70,20,1,true).translate(0,35,0)
 const beamMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{uColor:{value:new T.Color(color)},uTime:{value:0},uFade:{value:1}},
  vertexShader:'varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 uColor;uniform float uTime,uFade;varying float vY;void main(){float a=(1.-smoothstep(0.,70.,vY))*.85;a*=.7+.3*sin(vY*.3-uTime*3.);gl_FragColor=vec4(uColor*a*uFade,1.);}'
 })
 const beamMesh=new T.Mesh(beamGeo,beamMat);beamMesh.frustumCulled=false;beamMesh.renderOrder=5
 const stakeGeo=merge([box(.08,1.1,.08,0,.55,0,0xe8e4da,.03),box(.1,.22,.1,0,1,0,0xff8a1f,.02)])
 const stakeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:new T.Color(color),emissiveIntensity:.0})
 const stakes=new T.InstancedMesh(stakeGeo,stakeMat,STAKES);stakes.castShadow=true;stakes.frustumCulled=false
 g.add(beamMesh)
 return {group:g,beam:beamMat,stakes,stakeMat}
}
