import * as T from 'three'
import {noiseTexture} from './noiseTexture.ts'
import type {DayState} from '../simulation/time.ts'

// Atmospheric dynamic sky dome with HDR solar disc, lunar disc, twinkling night stars,
// Mie scattering corona, wispy high clouds, and horizon colour locked to scene.fog.
export function createSky(scene:T.Scene,sunOffset:T.Vector3,fogColor:T.Color,radius=2100){
 const sunDir=sunOffset.clone().normalize()
 const moonDir=sunDir.clone().negate()
 const uniforms={
  uSunDir:{value:sunDir},
  uMoonDir:{value:moonDir},
  uZenith:{value:new T.Color(0x3c6ba6)},
  uMid:{value:new T.Color(0x7299c4)},
  uHorizon:{value:fogColor.clone()},
  uSunColor:{value:new T.Color(0xffe6b3)},
  uNight:{value:0},
  uTime:{value:0},
  uCloud:{value:0},
  uNoise:{value:noiseTexture()}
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
 // Pinned to the far plane and drawn last: only pixels nothing else covered pay for clouds.
 gl_Position.z=gl_Position.w*.99999;
}`,
  fragmentShader:`
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform float uNight;
uniform float uTime;
uniform float uCloud;
varying vec3 vDir;

float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
uniform sampler2D uNoise;
float skyClouds(vec2 p){
 // A slow warp folds the noise into streaks instead of round blobs.
 vec2 w=vec2(textureLod(uNoise,p*.006+.3,0.).r,textureLod(uNoise,p*.006+.7,0.).r)-.5;
 vec2 q=(p+w*7.)*vec2(.7,1.25);
 return textureLod(uNoise,q*.0125,0.).r*.62+textureLod(uNoise,q*.041+.4,0.).r*.26+textureLod(uNoise,q*.12,0.).r*.12;
}

// The ceiling of a rainy day: soft lumps, without the streaks of fair weather.
float rainClouds(vec2 p){
 p+=(vec2(textureLod(uNoise,p*.014+.3,0.).r,textureLod(uNoise,p*.014+.7,0.).r)-.5)*1.1;
 return textureLod(uNoise,p*.022,0.).r*.56+textureLod(uNoise,p*.055+.4,0.).r*.29+textureLod(uNoise,p*.15,0.).r*.15;
}
void main(){
 vec3 dir=normalize(vDir);
 float h=clamp(dir.y,0.0,1.0);
 // Smooth vertical sky gradient locked to the exact fog colour at the horizon.
 vec3 col=mix(uHorizon,uMid,smoothstep(0.0,.24,h));
 col=mix(col,uZenith,smoothstep(.18,.88,h));

 float mu=max(dot(dir,uSunDir),0.0);
 float dayMask=1.0-uNight*.85;
 // Warm golden horizon scatter & Mie halo around the sun
 float horizonBand=1.0-smoothstep(0.0,.34,abs(dir.y));
 col+=uSunColor*(pow(mu,5.0)*.24+pow(mu,22.0)*.52+pow(mu,4.0)*horizonBand*.22)*dayMask;

 // Subtle high sunlit or moonlit cirrus wisps above the horizon
 if(h>.08){
  vec2 uv=dir.xz/(h+.22)*1.8+vec2(uTime*.004,uTime*.002);
  float c=smoothstep(.54,.82,skyClouds(uv))*smoothstep(.08,.28,h)*(1.0-smoothstep(.7,.98,h));
  vec3 dayCloud=mix(vec3(.92,.95,.99),uSunColor*1.35,pow(mu,3.0)*.65+.2);
  vec3 nightCloud=vec3(.14,.19,.28);
  vec3 cloudCol=mix(dayCloud,nightCloud,uNight);
  col=mix(col,cloudCol,c*mix(.14,.12,uNight));
 }

 // Radiant HDR solar corona + crisp sun disc
 float sunAbove=smoothstep(-.04,.04,uSunDir.y)*smoothstep(-.02,.04,dir.y);
 float corona=pow(mu,180.0)*1.6+pow(mu,900.0)*3.2;
 float disc=smoothstep(.99935,.99975,mu)*9.0;
 col+=uSunColor*(corona+disc)*sunAbove;

 // Night sky: moon disc + lunar glow + procedural twinkling stars
 if(uNight>.04){
  float mmu=max(dot(dir,uMoonDir),0.0);
  float moonAbove=smoothstep(-.03,.05,uMoonDir.y)*smoothstep(-.02,.04,dir.y);
  float moonGlow=pow(mmu,18.0)*.14+pow(mmu,140.0)*.45;
  float moonDisc=smoothstep(.99945,.99978,mmu)*2.6;
  col+=vec3(.76,.85,1.0)*(moonGlow+moonDisc)*moonAbove*uNight;

  if(h>.06){
   // Stars live on a cube map of cells, each a round point a couple of pixels wide.
   vec3 ad=abs(dir);
   vec2 face=ad.y>ad.x&&ad.y>ad.z?dir.xz/ad.y+4.:ad.x>ad.z?dir.zy/ad.x+vec2(sign(dir.x)*9.,0.):dir.xy/ad.z+vec2(sign(dir.z)*17.,0.);
   vec2 sp=face*150.0,grid=floor(sp);
   float starSeed=skyHash(grid);
   if(starSeed>.985){
    vec2 at=.25+.5*vec2(skyHash(grid+7.),skyHash(grid+19.));
    float px=max(fwidth(sp.x),fwidth(sp.y));
    float pt=1.-smoothstep(.0,clamp(px*1.3,.07,.25),length(fract(sp)-at));
    float twinkle=.65+.35*sin(uTime*(1.6+fract(starSeed*37.0)*2.8)+starSeed*60.0);
    float starMask=smoothstep(.06,.32,h)*smoothstep(.15,.85,uNight);
    col+=mix(vec3(1.,.86,.7),vec3(.78,.88,1.),fract(starSeed*913.))*(.25+(starSeed-.985)*66.)*twinkle*starMask*pt*1.5;
   }
  }
 }

 // Rain clouds: they gather from torn patches into one low ceiling, darker in the bellies, and it takes
 // the sun, the moon and the stars with it. Never read on a clear day.
 if(uCloud>.002&&dir.y>-.02){
  vec2 uv=dir.xz/(h+.2)*1.5+vec2(uTime*.011,uTime*.006);
  float n=rainClouds(uv+3.),belly=rainClouds(uv*1.7+vec2(uTime*.008,9.));
  float cover=smoothstep(0.,.24,n-mix(.68,.02,uCloud))*smoothstep(-.02,.1,dir.y);
  vec3 grey=mix(uHorizon,uMid,.16)*mix(.66,1.06,smoothstep(.36,.62,belly*.55+n*.45))*mix(1.,.8,h);
  grey+=uSunColor*pow(mu,9.)*.12*dayMask*(1.-.6*uCloud);
  col=mix(col,grey,cover);
 }

 gl_FragColor=vec4(col,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
 })
 const geo=new T.SphereGeometry(radius,32,20)
 const mesh=new T.Mesh(geo,mat)
 mesh.name='sky-dome'
 mesh.frustumCulled=false
 mesh.renderOrder=1000
 scene.add(mesh)

 const cDayZenith=new T.Color(0x3c6ba6)
 const cDayMid=new T.Color(0x7299c4)
 const cDuskZenith=new T.Color(0x26355e)
 const cDuskMid=new T.Color(0xc97352)
 const cNightZenith=new T.Color(0x060b18)
 const cNightMid=new T.Color(0x0e192d)
 const cDaySun=new T.Color(0xffe6b3)
 const cDuskSun=new T.Color(0xff8c48)
 const tmpZenith=new T.Color()
 const tmpMid=new T.Color()
 const tmpSun=new T.Color()

 return {
  mid:uniforms.uMid.value,
  update(cam:T.Camera,time:number,cycle?:DayState,horizon?:T.Color,cloud=0){
   mesh.position.copy(cam.position)
   uniforms.uTime.value=time;uniforms.uCloud.value=cloud
   if(horizon)uniforms.uHorizon.value.copy(horizon)
   if(!cycle)return
   uniforms.uSunDir.value.set(cycle.sunDir.x,cycle.sunDir.y,cycle.sunDir.z)
   uniforms.uMoonDir.value.set(cycle.moonDir.x,cycle.moonDir.y,cycle.moonDir.z)
   uniforms.uNight.value=cycle.night
   tmpZenith.copy(cNightZenith).lerp(cDayZenith,cycle.daylight).lerp(cDuskZenith,cycle.twilight*.75)
   tmpMid.copy(cNightMid).lerp(cDayMid,cycle.daylight).lerp(cDuskMid,cycle.twilight*.82)
   tmpSun.copy(cDaySun).lerp(cDuskSun,cycle.twilight)
   uniforms.uZenith.value.copy(tmpZenith)
   // The colour the water mirrors greys with the sky.
   uniforms.uMid.value.copy(tmpMid).lerp(uniforms.uHorizon.value,.75*cloud)
   uniforms.uSunColor.value.copy(tmpSun)
  },
  dispose(){
   mesh.removeFromParent()
   geo.dispose()
   mat.dispose()
  }
 }
}
