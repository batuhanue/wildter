import * as T from 'three'
import {fbm} from '../valley.ts'
import {seedRandom} from '../world.ts'

// The far view: a ring of faceted, snow-capped mountains beyond the map's rim and a few faceted
// clouds. One draw call each. Both stand at their real distance but are drawn at the back of the
// depth range, so the camera's far plane does not have to reach them.
const DEPTH=`
 // Behind everything the camera can reach, in front of the sky, still sorted among themselves.
 gl_Position.z=gl_Position.w*(.99986+.00012*min(1.,length(world-cameraPosition)/9000.));`

function mountains(){
 const A=620,pos:number[]=[],nor:number[]=[],col:number[]=[],R:number[]=[]
 // Rings close together where the slopes are near, wider apart towards the back.
 for(let r=1840;r<4500;r+=52+(r-1840)*.045)R.push(r)
 const rng=seedRandom(4711),jit=Array.from({length:A*R.length},()=>[rng()-.5,rng()-.5])
 const clamp=(v:number)=>Math.min(1,Math.max(0,v))
 // Broad worn massifs behind a belt of wooded hills; between them the sky comes down to the valley.
 const lift=(x:number,z:number,r:number)=>{
  const belt=clamp((r-1800)/420),far=clamp((r-2250)/900),back=1-clamp((r-3700)/800)
  const hills=belt*(45+190*fbm(x/560+3,z/560-8,3)),mass=Math.max(0,fbm(x/1500+30,z/1500+11,2)-.3)/.5
  // Ridges and the gullies between them, at two sizes.
  const ridge=1-Math.abs(2*fbm(x/900-5,z/900+2,2)-1),rib=1-Math.abs(2*fbm(x/330+9,z/330-4,2)-1)
  return -40+hills*(.55+.45*back)+far*back*(90+mass*(260+250*ridge*ridge+105*rib)+50*(fbm(x/150,z/150,2)-.5))
 }
 const at=(i:number,j:number)=>{
  const k=i%A,[ja,jr]=jit[j*A+k],a=(k+ja*.5)/A*Math.PI*2,r=R[j]+jr*30,x=Math.sin(a)*r,z=Math.cos(a)*r
  return new T.Vector3(x,lift(x,z,r),z)
 }
 const rock=[0x6b7078,0x636871,0x747981,0x7b7e82].map(c=>new T.Color(c)),snow=new T.Color(0xe4e9ee),wood=[0x5d6a41,0x55623c,0x68734a].map(c=>new T.Color(c)),heath=[0x7c7f5e,0x747758,0x868566].map(c=>new T.Color(c)),bush=[0x3f4d31,0x475736,0x38482d].map(c=>new T.Color(c))
 const n=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),c=new T.Color()
 const put=(p:T.Vector3,q:T.Vector3,r:T.Vector3)=>{for(const v of [p,q,r]){pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b)}}
 const grid=R.map((_,j)=>Array.from({length:A},(_,i)=>at(i,j)))
 // The slope each corner stands on: facets keep a third of their own lean, so a mountain reads as
 // one body with planes on it instead of a heap of loose triangles.
 const lean=grid.map((row,j)=>row.map((_,i)=>{
  const a=grid[j][(i+A-1)%A],b=grid[j][(i+1)%A],d=grid[Math.max(0,j-1)][i],e=grid[Math.min(R.length-1,j+1)][i],v=new T.Vector3().crossVectors(e1.subVectors(e,d),e2.subVectors(b,a)).normalize()
  return v.y<0?v.negate():v
 }))
 const face=(ks:[number,number][])=>{
  let [p,q,r]=ks.map(([i,j])=>grid[j][i%A])
  n.crossVectors(e1.subVectors(q,p),e2.subVectors(r,p)).normalize();if(n.y<0){n.negate();[q,r]=[r,q]}
  const steep=n.y,y=(p.y+q.y+r.y)/3,x=(p.x+q.x+r.x)/3,z=(p.z+q.z+r.z)/3,u=rng(),drift=fbm(x/210+60,z/210-21,3),k=Math.floor(rng()*3)
  n.multiplyScalar(.5);for(const [i,j] of ks)n.addScaledVector(lean[j][i%A],1/3);n.normalize()
  // Woods climb the lower slopes, heath above them, then bare rock; snow lies in the hollows.
  const line=y+110*(fbm(x/170-7,z/170+15,2)-.5)
  if(y>300&&drift>.63-(y-300)/2300&&steep>.5)c.copy(snow)
  else if(line<170+u*40&&steep>.5)c.copy(wood[k])
  else if(line<300+u*60&&steep>.62)c.copy(heath[k])
  else c.copy(rock[Math.floor(u*4)])
  c.multiplyScalar(.96+.08*rng());put(p,q,r)
 }
 for(let j=0;j<R.length-1;j++)for(let i=0;i<A;i++){
  const a:[number,number]=[i,j],b:[number,number]=[i+1,j],d:[number,number]=[i,j+1],e:[number,number]=[i+1,j+1]
  if((i+j)%2){face([a,b,d]);face([b,e,d])}else{face([a,b,e]);face([a,e,d])}
 }
 // Spruces on the belt, three facets each: only the sides that look into the valley.
 for(let i=0;i<26000;i++){
  const a=rng()*Math.PI*2,r=1880+rng()*820,x=Math.sin(a)*r,z=Math.cos(a)*r,u=rng(),s=rng(),v=rng()
  if(fbm(x/240-11,z/240+44,2)<.36+.24*u)continue
  const y=lift(x,z,r);if(y>270)continue
  const h=20+18*s,w=h*.23,ix=-Math.sin(a),iz=-Math.cos(a),px=-iz,pz=ix,top=new T.Vector3(x,y+h,z)
  const l=new T.Vector3(x+px*w,y-5,z+pz*w),m=new T.Vector3(x+ix*w,y-5,z+iz*w),q=new T.Vector3(x-px*w,y-5,z-pz*w)
  c.copy(bush[Math.floor(v*3)])
  n.set(ix+px,.5,iz+pz).normalize();put(l,m,top);n.set(ix-px,.5,iz-pz).normalize();put(m,q,top)
 }
 // Escarpments at the head of the valley, each with a fall coming over its lip into the woods.
 const wall=[0x7a7e84,0x70757c,0x868789,0x696e76].map(c=>new T.Color(c)),foam=[0xf4f8fb,0xdde8ef,0xeaf1f5].map(c=>new T.Color(c))
 for(const [a0,H,wide] of [[-1.72,265,.24],[-.55,240,.2],[.42,270,.24],[1.25,250,.22],[2.35,262,.23],[3.35,250,.22]]){
  const N=56,prof=[[-30,0],[.2,22],[.44,40],[.7,50],[.93,62],[1,92],[.9,300]]
  const pt=(i:number,k:number)=>{
   const u=i/N*2-1,h=H*(1-Math.abs(u)**2.6)*(.82+.36*fbm(i*.42+a0*9,3.7,2))-(Math.abs(i-N/2)<1?H*.07:0)
   const a=a0+u*wide+(k&&k<6?(rng()-.5)*.006:0),r=1835+prof[k][1]+110*(1-u*u)+(k>1&&k<6?(rng()-.5)*26:0),y=k?h*prof[k][0]*(k<5?.94+.12*rng():1):-30
   return new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r)
  }
  const net=Array.from({length:N+1},(_,i)=>prof.map((_,k)=>pt(i,k)))
  const tri=(p:T.Vector3,q:T.Vector3,r:T.Vector3,set:T.Color[])=>{n.crossVectors(e1.subVectors(q,p),e2.subVectors(r,p)).normalize();if(n.dot(p)>0&&n.y<.5||n.y<-.2)n.negate();c.copy(set[Math.floor(rng()*set.length)]).multiplyScalar(.92+.16*rng());put(p,q,r)}
  for(let i=0;i<N;i++)for(let k=0;k<6;k++){
   const [p,q,r,s]=[net[i][k],net[i+1][k],net[i+1][k+1],net[i][k+1]],set=k<1||k>4?wood:wall
   if((i+k)%2){tri(p,q,r,set);tri(p,r,s,set)}else{tri(p,q,s,set);tri(q,r,s,set)}
  }
  // The fall: strands of white a little in front of the rock, wider and torn at the foot, spray below.
  const face0=[5,4,3,2,1].map(k=>net[N/2][k]),side=new T.Vector3(Math.cos(a0),0,-Math.sin(a0)),out=new T.Vector3(-Math.sin(a0),0,-Math.cos(a0))
  n.copy(out).multiplyScalar(.35).setY(.94).normalize()
  for(let s=0;s<4;s++)for(let k=0;k<4;k++){
   const W=[13,16,20,26,38],edge=(j:number,t:number)=>face0[j].clone().addScaledVector(out,14+j*3).addScaledVector(side,W[j]*(t/4*2-1)+(j?(rng()-.5)*3:0))
   const p=edge(k,s),q=edge(k,s+1),r=edge(k+1,s+1),t=edge(k+1,s);c.copy(foam[Math.floor(rng()*3)]).multiplyScalar(.94+.1*rng());put(p,q,r);put(p,r,t)
  }
  for(let i=0;i<9;i++){const p=face0[4].clone().addScaledVector(out,30).addScaledVector(side,(rng()-.5)*62).setY(face0[4].y+(rng()-.6)*16),w=9+rng()*12;c.copy(foam[1]).multiplyScalar(.86+.1*rng());put(p.clone().addScaledVector(side,-w),p.clone().addScaledVector(side,w),p.clone().setY(p.y+8+12*rng()))}
  // Spruces along the lip and on the scree.
  for(let i=0;i<150;i++){
   const j=1+Math.floor(rng()*(N-2)),top=rng()<.5,p=net[j][top?5:1].clone().lerp(net[j+1][top?5:1],rng()).addScaledVector(out,top?-rng()*50:rng()*18);if(Math.abs(j-N/2)<2&&!top)continue
   const h=20+18*rng(),w=h*.23,tip=p.clone().setY(p.y+h),l=p.clone().addScaledVector(side,w),m=p.clone().addScaledVector(out,w),q=p.clone().addScaledVector(side,-w);for(const v of [l,m,q])v.y-=5
   c.copy(bush[Math.floor(rng()*3)]);n.copy(out).add(side).setY(.5).normalize();put(l,m,tip);n.copy(out).sub(side).setY(.5).normalize();put(m,q,tip)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 return g
}

function clouds(){
 const rng=seedRandom(88),pos:number[]=[],nor:number[]=[]
 for(let k=0;k<11;k++){
  const a=k/15*6.283+rng()*.3,far=2600+rng()*2600,x=Math.sin(a)*far,z=Math.cos(a)*far,y=760+rng()*620,size=(130+rng()*190)*(far/3600)
  // Two or three flattened lumps sharing a flat base, long axis across the view.
  for(let l=0,m=2+Math.floor(rng()*2);l<m;l++){
   const s=size*(l?.45+rng()*.25:.8),off=l?(l%2?1:-1)*size*(.6+rng()*.25):0,g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
   const seen=new Map<string,number>()
   for(let i=0;i<p.count;i++){
    const id=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()
    let r=seen.get(id);if(r===undefined){r=.78+.4*rng();seen.set(id,r)}
    p.setXYZ(i,p.getX(i)*r*s*1.5,Math.max(-.1*s,p.getY(i)*r*s*.42),p.getZ(i)*r*s*.8)
   }
   g.rotateY(a);g.translate(x+Math.cos(a)*off,y,z-Math.sin(a)*off);g.computeVertexNormals()
   pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);g.dispose()
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(pos.length).fill(.93),3))
 return g
}

export function vista(scene:T.Scene){
 const shared={uSun:{value:new T.Vector3(0,1,0)},uLight:{value:new T.Color()},uSky:{value:new T.Color()},uHaze:{value:new T.Color()},uShut:{value:0}}
 const make=(g:T.BufferGeometry,cloud:boolean)=>{
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...shared,uDrift:{value:0}},side:cloud?T.FrontSide:T.DoubleSide,fog:false,depthWrite:true,vertexColors:true,
   vertexShader:`
uniform vec3 uSun,uLight,uSky,uHaze;
uniform float uDrift,uShut;
varying vec3 vCol;
void main(){
 float c=cos(uDrift),s=sin(uDrift);
 vec3 world=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);
 vec3 n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);
 float lit=max(dot(n,uSun),0.);
 vec3 lightSum=uLight*lit+uSky*${cloud?'(1.25+.35*n.y)':'(.62+.38*n.y)'};
 vCol=color*lightSum;
 vec3 toCam=world-cameraPosition;
 float up=toCam.y/length(toCam);
 // Air: bluer and paler with distance, thickest where the slopes sink into the valley's own fog.
 float air=${cloud?'.25+.6*(1.-smoothstep(.06,.3,up))':'mix(.6,.1,smoothstep(-.005,.05,up))'};
 vCol=mix(vCol,uHaze,air);${cloud?'\n vCol=mix(vCol,uHaze*(.8+.12*n.y),uShut);':''}
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);${DEPTH}
}`,
   fragmentShader:`
varying vec3 vCol;
void main(){
 gl_FragColor=vec4(vCol,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}))
  m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=cloud?999:998;scene.add(m)
  return m
 }
 const peaks=make(mountains(),false),sky=make(clouds(),true)
 peaks.name='far-mountains';sky.name='clouds'
 return {
  update(time:number,sun:T.Vector3,light:T.DirectionalLight,ambient:T.HemisphereLight,haze:T.Color,shut=0){
   shared.uSun.value.copy(sun)
   shared.uLight.value.copy(light.color).multiplyScalar(light.intensity/Math.PI)
   shared.uSky.value.copy(ambient.color).multiplyScalar(ambient.intensity/Math.PI*1.1)
   shared.uHaze.value.copy(haze);shared.uShut.value=shut
   ;(sky.material as T.ShaderMaterial).uniforms.uDrift.value=time*.00035
  },
  dispose(){for(const m of [peaks,sky]){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose()}}
 }
}
