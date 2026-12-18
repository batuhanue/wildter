import * as T from 'three'

// Atmospheric sunny sky dome with HDR solar disc, Mie scattering corona, wispy high clouds,
// and horizon colour locked to scene.fog so distant terrain dissolves seamlessly into the sky.
export function createSky(scene:T.Scene,sunOffset:T.Vector3,fogColor:T.Color,radius=2100){
 const sunDir=sunOffset.clone().normalize()
 const uniforms={
  uSunDir:{value:sunDir},
  uZenith:{value:new T.Color(0x2f6eb8)},
  uMid:{value:new T.Color(0x78b1db)},
  uHorizon:{value:fogColor.clone()},
  uSunColor:{value:new T.Color(0xffe6b3)},
  uTime:{value:0}
 }
 const mat=new T.ShaderMaterial({
  uniforms,
  side:T.BackSide,
  depthWrite:false,
  fog:false,
  toneMapped:true,
  vertexShader:`
varying vec3 vDir;
void main(){
 vDir=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`,
  fragmentShader:`
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform float uTime;
varying vec3 vDir;

float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skyNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1.0,0.0)),f.x),
            mix(skyHash(i+vec2(0.0,1.0)),skyHash(i+vec2(1.0,1.0)),f.x),f.y);
}
float skyClouds(vec2 p){
 return skyNoise(p)*.55+skyNoise(p*2.17+vec2(9.2,4.7))*.3+skyNoise(p*4.31)*.15;
}

void main(){
 vec3 dir=normalize(vDir);
 float h=clamp(dir.y,0.0,1.0);
 // Clear blue sky above, easing into the exact fog haze colour right at the horizon.
 vec3 col=mix(uHorizon,uMid,smoothstep(0.0,.24,h));
 col=mix(col,uZenith,smoothstep(.18,.88,h));

 float mu=max(dot(dir,uSunDir),0.0);
 // Warm golden horizon scatter & Mie halo around the sun
 float horizonBand=1.0-smoothstep(0.0,.32,abs(dir.y));
 col+=uSunColor*(pow(mu,5.0)*.24+pow(mu,22.0)*.52+pow(mu,4.0)*horizonBand*.16);

 // Subtle high sunlit cirrus wisps well above the horizon
 if(h>.08){
  vec2 uv=dir.xz/(h+.22)*1.8+vec2(uTime*.004,uTime*.002);
  float c=smoothstep(.54,.82,skyClouds(uv))*smoothstep(.08,.28,h)*(1.0-smoothstep(.7,.98,h));
  vec3 cloudCol=mix(vec3(.92,.95,.99),uSunColor*1.35,pow(mu,3.0)*.65+.2);
  col=mix(col,cloudCol,c*.38);
 }

 // Radiant HDR solar corona + crisp sun disc (rolls off smoothly via ACES tone mapping)
 float corona=pow(mu,180.0)*1.6+pow(mu,900.0)*3.2;
 float disc=smoothstep(.99935,.99975,mu)*9.0;
 col+=uSunColor*(corona+disc)*smoothstep(-.02,.04,dir.y);

 gl_FragColor=vec4(col,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
 })
 const geo=new T.SphereGeometry(radius,32,20)
 const mesh=new T.Mesh(geo,mat)
 mesh.name='sky-dome'
 mesh.frustumCulled=false
 mesh.renderOrder=-1000
 scene.add(mesh)
 return {
  update(cam:T.Camera,time:number){
   mesh.position.copy(cam.position)
   uniforms.uTime.value=time
  },
  dispose(){
   mesh.removeFromParent()
   geo.dispose()
   mat.dispose()
  }
 }
}
