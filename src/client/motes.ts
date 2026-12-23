// Small life in the air around the eye: dust and pollen in the sun, drifting leaves, gnats in
// little clouds, a few butterflies, and fireflies after dark. One instanced draw whose whole
// motion is in the shader; the box of air wraps round the camera, so nothing is ever uploaded.
import * as T from 'three'

export const MOTE_VERTEX=`
float h1(float n){return fract(sin(n*91.7)*4758.5453);}
// p: corner of the diamond (z 0), id: which mote. Gives the world place and the colour.
void mote(vec2 p,float id,vec3 eye,float t,float day,vec3 sun,float near,out vec3 at,out vec4 col){
 vec3 box=vec3(34.,11.,34.),r=vec3(h1(id+.1),h1(id+.2),h1(id+.3));float pick=h1(id+.4),s=h1(id+.5);
 vec3 drift=vec3(.55,0.,.3)*t,size=vec3(0.);vec3 wander=vec3(sin(t*.6+s*40.),sin(t*.45+s*70.),cos(t*.5+s*20.))*.35;float kind;
 if(pick<.66){kind=0.;drift.y=sin(t*.2+s*9.)*.3;}
 else if(pick<.78){kind=1.;drift=drift*2.2+vec3(0.,-.42*t,0.);wander*=1.6;}
 else if(pick<.975){ // gnats: about seven share a cloud
  kind=2.;float c=floor(id/35.);r=vec3(h1(c+.61),.28+.16*h1(c+.62),h1(c+.63));drift*=.12;
  wander=vec3(sin(t*(3.1+s*2.)+s*90.),sin(t*(2.7+s*2.)+s*50.),cos(t*(3.4+s)+s*70.))*(.18+.35*s)+vec3(0.,.12*sin(t*9.+s*30.),0.);
 }else{kind=3.;r.y=.22+.12*r.y;drift*=.5;wander=vec3(sin(t*.7+s*40.)*2.2,sin(t*2.1+s*9.)*.35,cos(t*.6+s*20.)*2.2);}
 vec3 c=mod(r*box+drift+wander-eye+box*.5,box)-box*.5;c.y+=1.4;at=eye+c;
 float away=length(c),fade=smoothstep(near,near+1.2,away)*(1.-smoothstep(12.5,16.5,max(abs(c.x),abs(c.z))))*smoothstep(-4.,-3.,c.y-1.4)*(1.-smoothstep(4.3,5.4,c.y-1.4));
 vec3 f=c/max(away,.001),rt=normalize(vec3(f.z,0.,-f.x)+vec3(1e-4,0.,0.)),up=cross(f,rt);
 if(kind<.5){
  float k=max(.006+.009*s,away*.0011),lit=pow(max(0.,dot(f,sun)),6.);
  at+=(rt*p.x-up*p.y)*k;col=vec4(mix(vec3(.86,.82,.66),vec3(1.,.9,.62),lit)*(.08+.92*day),(.3+.6*lit)*fade*day);
 }else if(kind<1.5){
  float a=t*(1.4+s*2.)+s*50.,b=t*(1.1+s)+s*80.;vec3 u=vec3(cos(a),.35*sin(b),sin(a)),v=normalize(cross(u,vec3(sin(b),1.2,cos(b))));
  at+=(u*p.y*1.25+v*p.x*.62+cross(u,v)*abs(p.x)*.22)*(.026+.022*s);
  vec3 tone=s<.4?vec3(.50,.49,.20):s<.75?vec3(.66,.49,.20):vec3(.47,.33,.19);col=vec4(tone*(.1+.9*day)*(1.+.18*p.x),fade);
 }else if(kind<2.5){
  float glow=smoothstep(.35,.05,day)*step(.4,s);float blink=glow*pow(.5+.5*sin(t*(1.1+s)+s*60.),4.);
  float k=mix(max(.007,away*.0009),max(.02,away*.0026),glow);at+=(rt*p.x-up*p.y)*k*(1.+glow*1.2);
  col=mix(vec4(vec3(.13,.11,.08)*(.2+.8*day),.8*fade*day),vec4(.86,.96,.38,fade*blink),glow);
 }else{
  float flap=abs(sin(t*(11.+s*3.)+s*30.))*1.25;vec3 u=normalize(vec3(cos(t*.7+s*40.)*.7,.15,-sin(t*.6+s*20.))),v=normalize(cross(u,vec3(0.,1.,0.)));
  at+=(u*p.y*.8+(v*cos(flap)*p.x+vec3(0.,1.,0.)*sin(flap)*abs(p.x)))*.035;
  col=vec4((s<.5?vec3(.86,.80,.62):vec3(.78,.50,.20))*(.1+.9*day),fade*step(.25,day));
 }
}`

export function motes(scene:T.Scene,count:number){
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0,0,-1,0],3));geo.setIndex([0,3,2,3,1,2]) // folds along its middle
 geo.setAttribute('aId',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:count},(_,i)=>i)),1));geo.instanceCount=count
 const u={uEye:{value:new T.Vector3()},uTime:{value:0},uDay:{value:1},uSun:{value:new T.Vector3(0,1,0)},uNear:{value:.7}}
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute float aId;uniform vec3 uEye,uSun;uniform float uTime,uDay,uNear;varying vec4 vCol;${MOTE_VERTEX}
void main(){vec3 at;mote(position.xy,aId,uEye,uTime,uDay,uSun,uNear,at,vCol);gl_Position=vCol.a<.004?vec4(3.,3.,.5,1.):projectionMatrix*viewMatrix*vec4(at,1.);}`,
 fragmentShader:`varying vec4 vCol;void main(){gl_FragColor=vCol;}`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=4;scene.add(mesh)
 return {mesh,update(eye:T.Vector3,now:number,day:number,sun:T.Vector3,near:number,rain=0){geo.instanceCount=Math.round(count*Math.max(0,1-3*rain));mesh.visible=geo.instanceCount>0;u.uEye.value.copy(eye);u.uTime.value=now%3600;u.uDay.value=day;u.uSun.value.copy(sun);u.uNear.value=near},
  dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}}
}
