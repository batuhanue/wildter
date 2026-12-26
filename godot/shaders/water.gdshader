shader_type spatial;
render_mode blend_mix,depth_draw_never,cull_back,ambient_light_disabled,specular_disabled,shadows_disabled;
#include "common.gdshaderinc"
global uniform float w_aloft;
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
// One tile of wind sea (tools/godot/art/ground.mjs): slope, height, and the light its waves gather below.
uniform sampler2D uWaves : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray uTerrainAlbedo : source_color, filter_linear_mipmap, repeat_enable;
uniform vec3 uSky;uniform vec3 uHorizon;uniform vec3 uSunDir;uniform vec3 uGlint;
varying vec3 vLakeWorld;
void vertex() { vLakeWorld = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; NORMAL = vec3(0.0, 1.0, 0.0); }
void fragment() {
 // UV.x is the real depth in metres, brooks carry 100 on top.
 float vShore=UV.x,wRun=step(50.,vShore),wDeep=vShore-100.*wRun;
 vec3 toEye=w_eye-vLakeWorld;float eyeDist=length(toEye);toEye/=eyeDist;
 vec2 wp=vLakeWorld.xz;
 // Three trains of waves that cross: a long lazy one, the ripples of the breeze, and a fine shiver close by.
 float gust=texture(uNoise,wp*.0045+w_time*vec2(.004,.0025)).r;
 vec4 a=texture(uWaves,wp*.064+w_time*vec2(-.022,-.009)),b=texture(uWaves,vec2(wp.y,-wp.x)*.171+w_time*vec2(.031,-.024));
 vec2 fine=vec2(0.);if(eyeDist<45.)fine=(texture(uWaves,wp*.53+w_time*vec2(-.09,.05)).rg*2.-1.)*(1.-smoothstep(12.,45.,eyeDist));
 vec2 sa=a.rg*2.-1.,sb=b.rg*2.-1.;sb=vec2(-sb.y,sb.x);
 float breeze=mix(.55,1.3,smoothstep(.35,.65,gust))*mix(1.,.45,smoothstep(60.,220.,eyeDist))*smoothstep(-.05,.7,wDeep+.25);
 vec2 slope=(sa*.26+sb*.17+fine*.10)*breeze;
 vec3 wN=normalize(vec3(-slope.x,1.,-slope.y));
 // Waves turn their faces to a low look, so a lake mirrors less than a pane of glass would.
 float ndv=max(dot(wN,toEye),0.),fres=.02+.66*pow(1.-ndv,5.5);
 // What the eye sees through the water: every colour dies at its own depth, red first. Meltwater adds its own milky green.
 float through=max(wDeep,0.)*min(2.6,1./max(toEye.y,.2));
 vec3 body=mix(vec3(.110,.270,.205),vec3(.022,.205,.200),smoothstep(.2,1.6,wDeep));
 body=mix(body,vec3(.008,.098,.122),smoothstep(1.4,3.4,wDeep));
 body*=1.+.55*(a.b+b.b-1.);
 vec3 c=body;float bed=0.;
 if(wDeep<1.9){
  // The stony bed, bent as the surface bends the look at it, with the light of the waves running over it.
  vec3 down=refract(-toEye,wN,.752);vec2 q=wp+down.xz/max(-down.y,.2)*max(wDeep,0.);
  vec3 stone=texture(uTerrainAlbedo,vec3(.22+.56*abs(fract(q.x*.31)*2.-1.),q.y*.42,2.)).rgb*vec3(.80,.70,.52);
  stone*=.55+.8*texture(uNoise,q*.035).r;
  float net=texture(uWaves,q*.21+w_time*vec2(.021,.014)).a*texture(uWaves,q.yx*.17-w_time*vec2(.017,.012)).a;
  stone*=1.+5.5*net*smoothstep(.04,.35,wDeep)*(1.-smoothstep(.9,1.9,wDeep));
  bed=1.-smoothstep(1.3,1.9,wDeep);c=mix(body,stone,exp(-through*vec3(1.35,.62,.72))*bed);
 }
 // The edge breathes: a bright broken line where the water laps, and a fainter one drawing back behind it.
 float lace=a.b*.6+b.b*.6,swash=.05*sin(w_time*.9+gust*22.)+(lace-.6)*.22,lap=wDeep+swash*.6;
 float wFoam=smoothstep(.0,.022,lap)*(1.-smoothstep(.035,.10,lap+(lace-.6)*.2));
 wFoam=max(wFoam,.55*smoothstep(.12,.15,lap)*(1.-smoothstep(.15,.24,lap))*smoothstep(.56,.72,lace));
 if(wRun>0.&&wDeep<.65){float broken=texture(uWaves,wp*.31+w_time*vec2(.23,.15)).b+.35*sb.x;wFoam=max(wFoam,smoothstep(.60,.80,broken)*(1.3-2.*wDeep)*.8);}
 wFoam*=1.-smoothstep(40.,150.,eyeDist)*.6;
 c=mix(c,vec3(.80,.80,.74),clamp(wFoam*.85,0.,.9));
 vec3 refl=reflect(-toEye,wN);refl.y=abs(refl.y);
 // The wood on the far shore stands on its head in the water; the ripples cut it into strokes.
 float turn=atan(refl.x,refl.z)*2.4;
 float crown=.075+.10*textureLod(uNoise,vec2(turn*.31,.37),0.).r+.05*textureLod(uNoise,vec2(turn*1.7,.71),0.).r;
 vec3 seen=mix(uHorizon*.86,uSky*.80,smoothstep(0.,.42,refl.y))+w_glow*pow(max(dot(refl,uSunDir),0.),5.)*.8;
 seen=mix(seen*vec3(.30,.34,.22),seen,mix(1.,smoothstep(crown-.03,crown+.03,refl.y),.8*(1.-wRun)));
 seen*=vec3(.84,.96,.93); // the lake keeps a breath of its own colour in all it mirrors
 float mirror=clamp(fres,0.,.66)*(1.-.75*clamp(wFoam,0.,1.));
 // The sun in the waves: a soft road of light, and in it the crests that happen to face the eye flash up one by one.
 vec3 hv=normalize(toEye+uSunDir);vec2 want=hv.xz/max(hv.y,.05);
 float road=exp(-dot(want,want)*16.),flash=0.;
 if(road>.004){
  vec2 s1=texture(uWaves,wp*.37+w_time*vec2(-.055,.037),-1.).rg*2.-1.,s2=texture(uWaves,wp.yx*.61+w_time*vec2(.049,.061),-1.).rg*2.-1.;
  vec2 miss=(slope*.8+(s1+s2)*.30)*1.15+want*.62;flash=exp(-dot(miss,miss)*mix(520.,190.,smoothstep(4.,60.,eyeDist)));
 }
 vec3 glint=uGlint*(road*.16+flash*7.*smoothstep(.0,.25,road))*smoothstep(.15,1.2,eyeDist)*(1.-clamp(wFoam,0.,1.));
 ALBEDO=c*(1.-mirror);ROUGHNESS=1.;SPECULAR=0.;
 EMISSION=c*(1.-mirror)*w_hemi(vec3(0.,1.,0.))+seen*mirror+glint;
 // On the map: broad strokes of light drifting across the open water, as a brush would lay them.
 if(w_aloft>0.){
  vec2 bp=wp*vec2(.0046,.021)+vec2(.0021,.0009)*w_time;
  float m=texture(uNoise,bp).r,n=texture(uNoise,bp*2.7+.31).r,stroke=smoothstep(.56,.64,m*.65+n*.35)*.75*w_aloft*(1.-wRun)*smoothstep(.3,2.4,wDeep);
  ALBEDO*=1.-stroke;EMISSION=mix(EMISSION,uSky*.2,stroke);
 }
 // Wherever the bed is drawn here the water hides the real one, but for the last centimetres of the edge.
 ALPHA=smoothstep(-.01,.05,wDeep+wRun*.02+swash*.15)*clamp(max(max(1.-exp(-1.5*through),max(fres,wFoam))+.10+wRun*.3,bed*smoothstep(.02,.16,wDeep)),0.,.99);
 W_AIR
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN / W_PI; }
