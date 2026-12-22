shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Written by tools/godot/airshaders.mjs from the web game; do not edit here.
#include "fx.gdshaderinc"
uniform float power = 0.0; uniform vec3 tint; uniform vec3 u_sun = vec3(0.0, 1.0, 0.0);
varying vec3 vP;
// p: corner (x -1.0.1, y 0.0.1), root: foot on the ground, k: strength. Gives the place and how bright it is.
void beam(vec2 p,vec3 root,float s,vec3 eye,vec3 sun,float t,float k,out vec3 at,out float a){
 // A low sun would lay the beams flat behind the undergrowth: they are drawn a little steeper.
 sun=normalize(vec3(sun.x,max(sun.y,0.46),sun.z));
 float len=(10.0+7.0*s)/sun.y;vec3 mid=root+sun*len*0.35,f=mid-eye;float away=length(f);
 vec3 side=normalize(cross(sun,f)+vec3(1e-4,0.0,0.0));
 at=root+sun*(p.y*len-0.4)+side*p.x*(0.5+1.1*fract(s*7.3))*(0.75+0.5*p.y);
 float mu=max(0.0,dot(f.xz,sun.xz)/max(length(f.xz)*length(sun.xz),0.01));
 // The gap in the crowns opens and closes as the boughs move.
 a=k*(0.1+0.9*mu*mu*mu)*(0.55+0.45*sin(t*(0.35+0.3*fract(s*3.7))+s*40.0))*smoothstep(5.0,17.0,away)*(1.0-smoothstep(42.0,60.0,away));
}
float beamShape(vec2 p){float x=1.0-p.x*p.x;return x*x*smoothstep(0.0,0.22,p.y)*(1.0-smoothstep(0.4,1.0,p.y));}
void vertex() {
	vec4 foot = vec4(MODEL_MATRIX[3].xyz, MODEL_MATRIX[0].x); vec3 at; float a;
	beam(VERTEX.xy, foot.xyz, foot.w, w_eye, u_sun, w_time, power, at, a); a *= cloudShade(foot.xz, w_time, min(1.0, w_sunny.w * 2.5));
	vP = vec3(VERTEX.xy, a); VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (a < 0.006) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { ALBEDO = tint * w_gain; ALPHA = vP.z * beamShape(vP.xy); }
