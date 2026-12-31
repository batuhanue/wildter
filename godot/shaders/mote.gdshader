shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Mobile pollen, falling leaves and fireflies.
#include "fx.gdshaderinc"
#include "grid.gdshaderinc"
uniform float u_day = 1.0; uniform vec3 u_sun = vec3(0.0, 1.0, 0.0); uniform float u_near = 0.7; uniform vec3 u_eye;
uniform float u_flies = 0.0; // by still water on a clear night more of the motes glow (climate.gd); 0 leaves the night as it was
varying flat vec4 vCol; varying vec3 vSoft; // a firefly is a round light, everything else a small folded leaf
float h1(float n){return fract(sin(n*91.7)*4758.5453);}
// p: corner of the diamond (z 0), id: which mote. Gives the world place and the colour.
void mote(vec2 p,float id,vec3 eye,float t,float day,vec3 sun,float near,out vec3 at,out vec4 col){
 vec3 box=vec3(34.0,11.0,34.0),r=vec3(h1(id+0.1),h1(id+0.2),h1(id+0.3));float pick=h1(id+0.4),s=h1(id+0.5);
 vec3 drift=vec3(0.55,0.0,0.3)*t,size=vec3(0.0);vec3 wander=vec3(sin(t*0.6+s*40.0),sin(t*0.45+s*70.0),cos(t*0.5+s*20.0))*0.35;float kind;
 if(pick<0.66){kind=0.0;drift.y=sin(t*0.2+s*9.0)*0.3;}
 else if(pick<0.78){kind=1.0;drift=drift*2.2+vec3(0.0,-0.42*t,0.0);wander*=1.6;}
 else if(pick<0.975){ // gnats: about seven share a cloud
  kind=2.0;float c=floor(id/35.0);r=vec3(h1(c+0.61),0.28+0.16*h1(c+0.62),h1(c+0.63));drift*=0.12;
  wander=vec3(sin(t*(3.1+s*2.0)+s*90.0),sin(t*(2.7+s*2.0)+s*50.0),cos(t*(3.4+s)+s*70.0))*(0.18+0.35*s)+vec3(0.0,0.12*sin(t*9.0+s*30.0),0.0);
 }else{kind=3.0;r.y=0.22+0.12*r.y;drift*=0.5;wander=vec3(sin(t*0.7+s*40.0)*2.2,sin(t*2.1+s*9.0)*0.35,cos(t*0.6+s*20.0)*2.2);}
 vec3 c=mod(r*box+drift+wander-eye+box*0.5,box)-box*0.5;c.y+=1.4;at=eye+c;
 float away=length(c),fade=smoothstep(near,near+1.2,away)*(1.0-smoothstep(12.5,16.5,max(abs(c.x),abs(c.z))))*smoothstep(-4.0,-3.0,c.y-1.4)*(1.0-smoothstep(4.3,5.4,c.y-1.4));
 vec3 f=c/max(away,0.001),rt=normalize(vec3(f.z,0.0,-f.x)+vec3(1e-4,0.0,0.0)),up=cross(f,rt);
 if(kind<0.5){
  float low=1.-smoothstep(.19,.64,sun.y);
  float lit=.32*low+.68*pow(max(0.0,dot(f,sun)),3.0);
  float k=max(.024+.046*s,away*.005)*(1.10+.55*lit);
  float glow=(1.-smoothstep(.05,.35,day))*step(.45-.33*u_flies,s),blink=pow(.5+.5*sin(t*(.9+s)+s*60.),3.);
  fade*=mix(1.,smoothstep(2.2,4.5,away),glow);at+=(rt*p.x-up*p.y)*k*(1.+.9*glow);col=mix(vec4(vec3(1.65,1.16,.46)*(.84+.60*lit),(.5+.5*lit)*fade*day*(.70+.30*sin(t*1.7+s*51.))),vec4(1.05,1.12,.42,fade*(.25+.75*blink)),glow);
 }else if(kind<1.5){
  // Falling leaves catch the same gusts as grass. Near the soil they flatten and fade.
  float gust=windGust(at.xz,t);
  at.xz+=vec2(.872,.49)*gust*(.35+.45*s);
  float floorY=groundAt(at.xz)+.025;
  float lift=at.y-floorY;
  fade*=smoothstep(-.45,0.,lift);
  float freeFall=smoothstep(0.,.32,lift);
  at.y=max(floorY,at.y+freeFall*gust*.20);
  float a=t*(1.4+s*2.0)+s*50.0,b=t*(1.1+s)+s*80.0;vec3 u=vec3(cos(a),freeFall*.45*sin(b),sin(a)),v=normalize(cross(u,vec3(freeFall*sin(b),1.2,freeFall*cos(b))));
  at+=(u*p.y*1.25+v*p.x*0.62+cross(u,v)*abs(p.x)*0.22)*(0.039+0.028*s);
  vec3 tone=s<0.4?vec3(.90,.59,.14):s<0.75?vec3(.96,.48,.12):vec3(0.47,0.33,0.19);col=vec4(tone*(0.34+0.66*day)*(1.0+0.18*p.x),fade);
 }else if(kind<2.5){
  float glow=(1.-smoothstep(.05,.35,day))*step(0.4-.3*u_flies,s);float blink=glow*pow(0.5+0.5*sin(t*(1.1+s)+s*60.0),4.0);
  float k=mix(max(0.007,away*0.0009),max(0.02,away*0.0026),glow);at+=(rt*p.x-up*p.y)*k*(1.0+glow*1.2);
  col=mix(vec4(vec3(0.13,0.11,0.08)*(0.2+0.8*day),0.8*fade*day),vec4(0.86,0.96,0.38,fade*blink),glow);
 }else{
  float flap=abs(sin(t*(11.0+s*3.0)+s*30.0))*1.25;vec3 u=normalize(vec3(cos(t*0.7+s*40.0)*0.7,0.15,-sin(t*0.6+s*20.0))),v=normalize(cross(u,vec3(0.0,1.0,0.0)));
  at+=(u*p.y*0.8+(v*cos(flap)*p.x+vec3(0.0,1.0,0.0)*sin(flap)*abs(p.x)))*0.035;
  col=vec4((s<0.5?vec3(0.86,0.80,0.62):vec3(0.78,0.50,0.20))*(0.1+0.9*day),fade*step(0.25,day));
 }
}
void vertex() {
	vec3 at; vec4 col; float id = float(INSTANCE_ID), pick = h1(id + 0.4), fly = u_day < 0.35 && pick >= 0.78 && pick < 0.975 && h1(id + 0.5) > 0.4 ? 1.0 : 0.0;
	vSoft = vec3(VERTEX.xy, pick < .66 ? 2. : fly); mote(VERTEX.xy * (1.0 + 1.9 * fly), id, u_eye, w_time, u_day, u_sun, u_near, at, col); vCol = vec4(w_raw(col.rgb), col.a);
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (col.a < 0.004) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() {
	ALBEDO = vCol.rgb; ALPHA = vCol.a;
	if (vSoft.z > 1.5) {
		float r=length(vSoft.xy);
		float core=1.-smoothstep(.06,.19,r);
		float rays=(1.-smoothstep(.0,.055,min(abs(vSoft.x),abs(vSoft.y))))*(1.-smoothstep(.1,.76,r));
		ALPHA *= min(1.,core+.50*rays+.37*pow(max(0.,1.-r),2.));
		ALBEDO *= 1.+core*1.2;
	} else if (vSoft.z > 0.5) { float r = max(0.0, 1.0 - length(vSoft.xy) * 1.42), core = smoothstep(0.62, 0.86, r); ALPHA *= min(1.0, core + r * r * 0.55); ALBEDO *= 1.0 + 0.5 * core; }
}
