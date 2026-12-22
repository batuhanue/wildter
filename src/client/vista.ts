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
 const A=230,R=[1900,2150,2400,2650,2900,3200,3550,3950,4400],pos:number[]=[],nor:number[]=[],col:number[]=[]
 const rng=seedRandom(4711),jit=Array.from({length:A*R.length},()=>[rng()-.5,rng()-.5])
 const at=(i:number,j:number)=>{
  const k=i%A,[ja,jr]=jit[j*A+k],a=(k+ja*.7)/A*Math.PI*2,r=R[j]+jr*150,x=Math.sin(a)*r,z=Math.cos(a)*r
  // Ridges from folded noise; a few wide gaps let the sky come down to the valley.
  const n=fbm(x/1250+30,z/1250+11,3),ridge=1-Math.abs(2*n-1)*1.7,wide=fbm(x/2600-7,z/2600+19,2)
  const rise=[0,.12,.3,.52,.78,1,.94,.7,.2][j]
  return new T.Vector3(x,-40+rise*(170+Math.max(0,ridge)*760*(.4+1.6*Math.max(0,wide-.24))+(fbm(x/330,z/330,2)-.5)*330),z)
 }
 const rock=[0x6d747c,0x5f676f,0x7d8286].map(c=>new T.Color(c)),snow=new T.Color(0xeef2f4),wood=[0x55633f,0x4c5a3b,0x616d47].map(c=>new T.Color(c))
 const n=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),c=new T.Color()
 const face=(p:T.Vector3,q:T.Vector3,r:T.Vector3)=>{
  n.crossVectors(e1.subVectors(q,p),e2.subVectors(r,p)).normalize();if(n.y<0){n.negate();[q,r]=[r,q]}
  const y=(p.y+q.y+r.y)/3,u=rng()
  // Trees climb the lower slopes, snow lies where it is high and not too steep.
  if(y>390+u*230&&n.y>.7-(y-390)/1500)c.copy(snow)
  else if(y<210+u*110)c.copy(wood[Math.floor(rng()*3)])
  else c.copy(rock[Math.floor(rng()*3)])
  c.multiplyScalar(.94+.12*rng())
  for(const v of [p,q,r]){pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b)}
 }
 const grid=R.map((_,j)=>Array.from({length:A},(_,i)=>at(i,j)))
 for(let j=0;j<R.length-1;j++)for(let i=0;i<A;i++){
  const a=grid[j][i],b=grid[j][(i+1)%A],d=grid[j+1][i],e=grid[j+1][(i+1)%A]
  if((i+j)%2){face(a,b,d);face(b,e,d)}else{face(a,b,e);face(a,e,d)}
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
 const shared={uSun:{value:new T.Vector3(0,1,0)},uLight:{value:new T.Color()},uSky:{value:new T.Color()},uHaze:{value:new T.Color()}}
 const make=(g:T.BufferGeometry,cloud:boolean)=>{
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...shared,uDrift:{value:0}},side:cloud?T.FrontSide:T.DoubleSide,fog:false,depthWrite:true,vertexColors:true,
   vertexShader:`
uniform vec3 uSun,uLight,uSky,uHaze;
uniform float uDrift;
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
 float air=${cloud?'.25+.6*(1.-smoothstep(.06,.3,up))':'mix(1.,.26,smoothstep(-.005,.085,up))'};
 vCol=mix(vCol,uHaze,air);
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
  update(time:number,sun:T.Vector3,light:T.DirectionalLight,ambient:T.HemisphereLight,haze:T.Color){
   shared.uSun.value.copy(sun)
   shared.uLight.value.copy(light.color).multiplyScalar(light.intensity/Math.PI)
   shared.uSky.value.copy(ambient.color).multiplyScalar(ambient.intensity/Math.PI*1.1)
   shared.uHaze.value.copy(haze)
   ;(sky.material as T.ShaderMaterial).uniforms.uDrift.value=time*.00035
  },
  dispose(){for(const m of [peaks,sky]){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose()}}
 }
}
