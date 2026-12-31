shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,fog_disabled,shadows_disabled,skip_vertex_transform;
global uniform float w_gain;
global uniform float w_time;
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
varying vec3 vDir;
void vertex() {
	vDir = VERTEX;
	VERTEX = (VIEW_MATRIX * MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	POSITION.z = POSITION.w * 1e-6;
}

uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform float uNight;
uniform float uCloud = 0.0;
uniform float uGold = 0.0; // the golden hours



float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

float heaps(vec2 p){
 p+=(vec2(textureLod(uNoise,p*.011+.3,1.).r,textureLod(uNoise,p*.011+.7,1.).r)-.5)*1.26;
 return textureLod(uNoise,p*vec2(.016,.018),0.).r*.62+textureLod(uNoise,p*.062+.4,0.).r*.25+textureLod(uNoise,p*.17,0.).r*.13;
}

// The ceiling of a rainy day: soft lumps, without the streaks of fair weather.
float rainClouds(vec2 p){
 p+=(vec2(textureLod(uNoise,p*.014+.3,0.).r,textureLod(uNoise,p*.014+.7,0.).r)-.5)*1.1;
 return textureLod(uNoise,p*.022,0.).r*.56+textureLod(uNoise,p*.055+.4,0.).r*.29+textureLod(uNoise,p*.15,0.).r*.15;
}
void fragment(){
 vec3 dir=normalize(vDir);
 float h=clamp(dir.y,0.0,1.0);
 // Smooth vertical sky gradient locked to the exact fog colour at the horizon.
 vec3 col=mix(uHorizon,uMid,smoothstep(.015,.37,h));
 col=mix(col,uZenith,smoothstep(.18,.88,h));

 // Rose band between the apricot horizon and the cool upper sky.
 float blush=1.0-smoothstep(.0,.165,abs(h-.145));
 col=mix(col,vec3(1.,.53,.46),blush*(.13+.43*uGold)*(1.-uNight)*(1.-uCloud));
 float mu=max(dot(dir,uSunDir),0.0);
 float dayMask=1.0-uNight*.85;
 // Warm golden horizon scatter & Mie halo around the sun
 float horizonBand=1.0-smoothstep(0.0,.34,abs(dir.y));
 col+=uSunColor*(pow(mu,4.0)*.28+pow(mu,20.0)*.60+pow(mu,3.0)*horizonBand*mix(.16,.34,uGold)*(1.0+uNight*1.6))*dayMask;

 // Fair-weather clouds: soft heaps in loose streets, thinner towards their edges, each lit on the side of the sun
 // and violet-grey in its own shade. Low down they pale into the haze.
 if(h>.015&&uCloud<.98){
  vec2 uv=dir.xz*(1.-.62*h)*4.4+vec2(w_time*.0035,w_time*.0018);
  float n=heaps(uv),n2=heaps(uv-normalize(dir.xz+vec2(.00001))*.46+uSunDir.xz*.15);
  float c=smoothstep(-.018,.086,n-.546)*smoothstep(.015,.10,h)*(1.-.75*smoothstep(.55,.95,h))*(1.-uCloud);
  if(c>.002){
   float lit=clamp(.55+(n-n2)*3.4-(n-.535)*.9,0.,1.);
   vec3 bright=mix(vec3(1.02,1.0,.97),uSunColor*vec3(1.12,1.2,1.22),.35+.65*uGold)+uSunColor*pow(mu,6.)*.55;
   vec3 dark=mix(uMid,uHorizon,.5)*mix(vec3(.80,.84,.92),vec3(.86,.78,.80),uGold);
   dark=mix(dark,vec3(.91,.35,.29),.69*uGold);
   vec3 day=mix(dark,bright,smoothstep(.08,.91,lit));
   day+=vec3(.46,.26,.103)*smoothstep(.38,.72,lit)*(1.-smoothstep(.54,.64,n))*(.35+uGold);
   col=mix(col,mix(mix(day,uHorizon*1.02,.55*(1.-smoothstep(.02,.22,h))),vec3(.10,.13,.20),uNight),c*mix(.96,.52,uNight));
  }
 }

 // Radiant HDR solar corona + crisp sun disc
 float sunAbove=smoothstep(-.04,.04,uSunDir.y)*smoothstep(-.02,.04,dir.y);
 float corona=pow(mu,180.0)*1.6+pow(mu,900.0)*3.2;
 float disc=smoothstep(.99935,.99975,mu)*9.0;
 col+=uSunColor*(corona+disc)*sunAbove;

 // Night sky: moon disc + lunar glow + procedural twinkling stars
 if(uNight>.04){
  float mmu=max(dot(dir,uMoonDir),0.0);
  float moonAbove=smoothstep(-.03,.3,uMoonDir.y)*smoothstep(-.02,.04,dir.y);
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
    float twinkle=.65+.35*sin(w_time*(1.6+fract(starSeed*37.0)*2.8)+starSeed*60.0);
    float starMask=smoothstep(.06,.32,h)*smoothstep(.15,.85,uNight);
    col+=mix(vec3(1.,.86,.7),vec3(.78,.88,1.),fract(starSeed*913.))*(.25+(starSeed-.985)*66.)*twinkle*starMask*pt*1.5;
   }
  }
 }

 // Rain clouds: they gather from torn patches into one low ceiling, darker in the bellies, and it takes
 // the sun, the moon and the stars with it. Never read on a clear day.
 if(uCloud>.002&&dir.y>-.02){
  vec2 uv=dir.xz/(h+.2)*1.5+vec2(w_time*.011,w_time*.006);
  float n=rainClouds(uv+3.),belly=rainClouds(uv*1.7+vec2(w_time*.008,9.));
  float cover=smoothstep(0.,.24,n-mix(.68,.02,uCloud))*smoothstep(-.02,.1,dir.y);
  vec3 grey=mix(uHorizon,uMid,.16)*mix(.66,1.06,smoothstep(.36,.62,belly*.55+n*.45))*mix(1.,.8,h);
  grey+=uSunColor*pow(mu,9.)*.12*dayMask*(1.-.6*uCloud);
  col=mix(col,grey,cover);
 }

 ALBEDO=col*w_gain;
}