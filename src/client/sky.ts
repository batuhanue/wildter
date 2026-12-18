import * as T from 'three'
import type {DayState} from '../simulation/time.ts'

// Atmospheric dynamic sky dome with HDR solar disc, lunar disc, twinkling night stars,
// Mie scattering corona, wispy high clouds, and horizon colour locked to scene.fog.
export function createSky(scene:T.Scene,sunOffset:T.Vector3,fogColor:T.Color,radius=2100){
 const sunDir=sunOffset.clone().normalize()
 const moonDir=sunDir.clone().negate()
 const uniforms={
  uSunDir:{value:sunDir},
  uMoonDir:{value:moonDir},
  uZenith:{value:new T.Color(0x2f6eb8)},
  uMid:{value:new T.Color(0x78b1db)},
  uHorizon:{value:fogColor.clone()},
  uSunColor:{value:new T.Color(0xffe6b3)},
  uNight:{value:0},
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
uniform vec3 uMoonDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform float uNight;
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
  col=mix(col,cloudCol,c*mix(.38,.22,uNight));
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
   vec2 grid=floor(vec2(atan(dir.z,dir.x)*95.0,asin(clamp(dir.y,-1.0,1.0))*95.0));
   float starSeed=skyHash(grid);
   if(starSeed>.984){
    float twinkle=.65+.35*sin(uTime*(1.6+fract(starSeed*37.0)*2.8)+starSeed*60.0);
    float starMask=smoothstep(.06,.32,h)*smoothstep(.15,.85,uNight);
    col+=vec3(.88,.93,1.0)*((starSeed-.984)*62.5)*twinkle*starMask*1.35;
   }
  }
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
 mesh.renderOrder=-1000
 scene.add(mesh)

 const cDayZenith=new T.Color(0x2f6eb8)
 const cDayMid=new T.Color(0x78b1db)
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
  update(cam:T.Camera,time:number,cycle?:DayState,horizon?:T.Color){
   mesh.position.copy(cam.position)
   uniforms.uTime.value=time
   if(horizon)uniforms.uHorizon.value.copy(horizon)
   if(!cycle)return
   uniforms.uSunDir.value.set(cycle.sunDir.x,cycle.sunDir.y,cycle.sunDir.z)
   uniforms.uMoonDir.value.set(cycle.moonDir.x,cycle.moonDir.y,cycle.moonDir.z)
   uniforms.uNight.value=cycle.night
   tmpZenith.copy(cNightZenith).lerp(cDayZenith,cycle.daylight).lerp(cDuskZenith,cycle.twilight*.75)
   tmpMid.copy(cNightMid).lerp(cDayMid,cycle.daylight).lerp(cDuskMid,cycle.twilight*.82)
   tmpSun.copy(cDaySun).lerp(cDuskSun,cycle.twilight)
   uniforms.uZenith.value.copy(tmpZenith)
   uniforms.uMid.value.copy(tmpMid)
   uniforms.uSunColor.value.copy(tmpSun)
  },
  dispose(){
   mesh.removeFromParent()
   geo.dispose()
   mat.dispose()
  }
 }
}
