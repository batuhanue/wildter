// Mud, dirt and water that reach the camera lens behind a driving truck. Few and mostly near the
// edges. Written once per hit into a small instanced ring; the shader flies each one in from the
// truck, lets it run down and fade. One draw call, none while the lens is clean.
import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import type {Kick} from '../simulation/kick.ts'

const N=20
// How many a second at full throw, how long they stay, sizes (share of half the screen height), look.
export const HIT:Record<string,{rate:number,life:number,size:[number,number],kind:number,colors:number[]}>={
 mud:{rate:1.5,life:4.5,size:[.08,.21],kind:0,colors:[0x33281c,0x3f3122,0x4a3b2a]},
 dirt:{rate:1.1,life:1.5,size:[.09,.17],kind:1,colors:[0x7a5a36,0x8a6a42,0x634a2e]},
 grass:{rate:.45,life:1.4,size:[.08,.14],kind:1,colors:[0x4c4a22,0x5c4426]},
 gravel:{rate:.35,life:1,size:[.05,.09],kind:1,colors:[0x8d887d,0x76726a]},
 water:{rate:7,life:2.2,size:[.028,.085],kind:2,colors:[0xffffff]},
}
export const SPLAT=`
float h1(float n){return fract(sin(n*91.7)*4758.5453);}
float ring(float a,float seed){ // a lumpy outline, the same all the way round
 return .5+.5*(sin(a*3.+seed*40.)*.45+sin(a*5.+seed*71.)*.33+sin(a*9.+seed*23.)*.22);
}
// xyz colour, w cover. p in -1..1, y up.
vec4 splat(vec2 p,float kind,float seed,vec3 tint,float k,float day){
 float a=atan(p.y,p.x),r=length(p);
 if(kind<.5){
  float body=.36+.2*ring(a,seed),cover=smoothstep(body+.05,body-.05,r);
  for(int i=0;i<4;i++){float s=seed+float(i)*.37;vec2 c=vec2(cos(s*37.),sin(s*37.))*(.62+.24*h1(s));cover=max(cover,smoothstep(.13,.07,length(p-c)/(.5+h1(s+3.))));}
  float lump=.5+.5*sin(p.x*9.+seed*31.)*sin(p.y*8.+seed*17.);
  float rim=smoothstep(body-.24,body,r);
  vec3 c=tint*(.72+.35*lump+.4*p.y*rim);
  return vec4(c*(.16+.84*day),cover*.93*(1.-smoothstep(.65,1.,k)));
 }
 if(kind<1.5){
  float cover=0.,shade=1.;
  for(int i=0;i<6;i++){float s=seed*7.+float(i)*1.3;vec2 c=vec2(h1(s)-.5,h1(s+9.)-.5)*1.3;float d=length((p-c)*vec2(1.,.75+.6*h1(s+2.)))/(.1+.2*h1(s+5.)),o=smoothstep(1.,.72,d);if(o>cover){cover=o;shade=.75+.5*h1(s+7.)+.25*(p.y-c.y)*4.;}}
  float dust=(1.-smoothstep(.1,.95,r))*.16;
  return vec4(tint*mix(1.15,shade,cover)*(.16+.84*day),max(cover*.88,dust)*(1.-smoothstep(.45,1.,k)));
 }
 // A drop turns the world upside down: sky below, ground above, a dark rim and one glint.
 vec2 q=vec2(p.x*(1.18+.25*p.y),p.y);float d=length(q)/(.72+.1*ring(a,seed));
 if(d>1.)return vec4(0.);
 vec3 c=mix(vec3(.7,.8,.86),vec3(.2,.24,.17),smoothstep(-.5,.45,q.y))*(.1+.9*day);
 float rim=smoothstep(.62,1.,d),glint=smoothstep(.26,.1,length(q-vec2(-.26,.32)));
 return vec4(mix(c*(1.-.55*rim),vec3(.95)*(.2+.8*day),glint),(.3+.42*rim+.6*glint)*smoothstep(1.,.93,d)*(1.-smoothstep(.6,1.,k)));
}`

export function lensSplat(scene:T.Scene){
 const quad=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry()
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position)
 const at=new T.InstancedBufferAttribute(new Float32Array(N*4),4),how=new T.InstancedBufferAttribute(new Float32Array(N*4),4),tint=new T.InstancedBufferAttribute(new Float32Array(N*3),3)
 for(let i=0;i<N;i++)at.array[i*4+3]=-99
 for(const [n,a] of [['aAt',at],['aHow',how],['aTint',tint]] as const){a.setUsage(T.DynamicDrawUsage);geo.setAttribute(n,a)}
 geo.instanceCount=N
 const u={uNow:{value:0},uAspect:{value:1.8},uDay:{value:1}}
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,vertexShader:`
attribute vec4 aAt,aHow; attribute vec3 aTint; // place, size, birth · life, kind, seed, turn
uniform float uNow,uAspect; varying vec2 vP; varying vec3 vTint; varying vec3 vHow; varying float vK;
void main(){
 float age=uNow-aAt.w;vK=age/aHow.x;vP=position.xy;vTint=aTint;vHow=aHow.xyz;
 if(vK>=1.||age<0.){gl_Position=vec4(3.,3.,.5,1.);return;}
 float fly=min(1.,age/.13),run=max(0.,vK-.12);
 vec2 c=mix(vec2(0.,-.25),aAt.xy,fly*fly);
 float wet=step(1.5,aHow.y),mud=1.-step(.5,aHow.y);
 c.y-=wet*run*run*(.35+aHow.z*.5)+mud*run*run*.07+(1.-wet)*(1.-mud)*run*run*.5;
 c.x+=wet*sin(run*14.+aHow.z*30.)*.008;
 float s=aAt.z*fly*(1.+.35*sin(min(1.,age/.26)*3.1416));
 vec2 q=vec2(position.x,position.y*(1.+wet*run*.5));
 float a=aHow.w*(1.-wet);q=mat2(cos(a),sin(a),-sin(a),cos(a))*q*s;
 gl_Position=vec4(c+vec2(q.x/uAspect,q.y),0.,1.);
}`,fragmentShader:`uniform float uDay; varying vec2 vP; varying vec3 vTint; varying vec3 vHow; varying float vK;${SPLAT}
void main(){vec4 c=splat(vP,vHow.y,vHow.z,vTint,vK,uDay);gl_FragColor=c;}`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=99;mesh.visible=false;scene.add(mesh)
 let next=0,until=0,resets=-1;const due=[0,0]
 function hit(kind:string){
  const h=HIT[kind];if(!h)return
  let x=0,y=0;for(let i=0;i<8;i++){x=Math.random()*2-1;y=Math.random()*1.9-.9;if((x/.6)**2+(y/.62)**2>1)break}
  const i=next;next=(next+1)%N;const life=h.life*(.75+Math.random()*.5),c=h.colors[Math.floor(Math.random()*h.colors.length)]
  at.setXYZW(i,x,y,h.size[0]+(h.size[1]-h.size[0])*Math.random()**2,u.uNow.value);how.setXYZW(i,life,h.kind,Math.random(),Math.random()*6.28)
  tint.setXYZ(i,(c>>16)/255,(c>>8&255)/255,(c&255)/255)
  at.needsUpdate=how.needsUpdate=tint.needsUpdate=true;until=Math.max(until,u.uNow.value+life)
 }
 return {mesh,hit,update(game:Game,kick:Kick,dt:number,now:number,aspect:number,day:number,open:boolean){
  u.uNow.value=now;u.uAspect.value=aspect;u.uDay.value=day
  if(resets!==game.resets){resets=game.resets;for(let i=0;i<N;i++)at.setW(i,-99);at.needsUpdate=true;until=0}
  if(open&&kick.amount>0){
   const speed=Math.abs(game.drive.speed)
   for(let j=0;j<2;j++){
    const w=game.drive.wheels[2+j],kind=w.contact?w.terrain?.kind:undefined
    if(!kind||!HIT[kind])continue
    const slip=Math.abs(w.omega*.43-(w.longitudinalMps??0)),throwing=Math.min(1,Math.max(0,speed-3)/14+Math.max(0,slip-1)/9)
    due[j]+=HIT[kind].rate*.5*throwing*Math.min(.05,dt)*(.4+Math.random()*1.2)
    if(due[j]>=1){due[j]-=1;hit(kind)}
   }
   if(kick.landed>1.6){const kind=game.drive.wheels.find(w=>w.contact&&w.terrain)?.terrain?.kind;if(kind)for(let i=0;i<Math.min(5,kick.landed*.9*(HIT[kind]?.rate>1?1:.5));i++)hit(kind)}
  }
  kick.landed=0;mesh.visible=open&&until>now
 },dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}}
}
