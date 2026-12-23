shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Written by tools/godot/airshaders.mjs from the web game; do not edit here.
#include "fx.gdshaderinc"
uniform vec3 u_eye; uniform float u_now = 0.0; uniform float u_hard = 0.0; uniform vec3 u_light = vec3(1.0);
uniform float u_px = 0.001; uniform vec4 u_dry = vec4(0.0, 0.0, 0.0, 1.0); uniform vec3 u_roof = vec3(0.0);
varying vec3 vP;
float dryAt(vec3 p,vec4 d,vec3 h){vec2 q=p.xz-d.xy;q=abs(vec2(q.x*d.w-q.y*d.z,q.x*d.z+q.y*d.w));return q.x<h.x&&q.y<h.y&&p.y<h.z-0.7*q.x?0.0:1.0;}
float r1(float n){return fract(sin(n*78.23)*4375.5453);}
// p: corner of the quad (-1.0.1 across, 0.0.1 along), id: which drop, px: width of a pixel one metre away.
void rainDrop(vec2 p,float id,vec3 eye,float t,float px,float hard,vec4 dry,vec3 roof,out vec3 at,out float a){
 vec3 box=vec3(19.0,14.0,19.0),r=vec3(r1(id+0.1),r1(id+0.2),r1(id+0.3));float s=r1(id+0.4);
 vec3 fall=vec3(1.9,-10.5-3.5*s,1.05)*(0.85+0.25*hard);
 vec3 c=mod(r*box+fall*t-eye+box*0.5,box)-box*0.5;float away=length(c);
 vec3 way=normalize(fall),side=normalize(cross(way,c)+vec3(1e-4,0.0,0.0));
 // Never thinner than a pixel: a far drop keeps its width on the screen and gives up its strength.
 float w=0.0038+0.003*s,k=max(w,away*px);
 at=eye+c+side*p.x*k+way*(p.y-0.5)*(0.34+0.3*s)*(0.7+0.4*hard);
 a=(w/k)*smoothstep(1.7,4.0,away)*(1.0-smoothstep(6.5,9.4,max(abs(c.x),abs(c.z))))*step(r1(id+0.6),hard)*dryAt(eye+c,dry,roof);
}
void vertex() {
	vec3 at; float a; rainDrop(VERTEX.xy, float(INSTANCE_ID), u_eye, u_now, u_px, u_hard, u_dry, u_roof, at, a); vP = vec3(VERTEX.xy, a);
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (a < 0.004) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { ALBEDO = u_light; ALPHA = vP.z * 0.8 * (1.0 - vP.x * vP.x) * smoothstep(0.0, 0.5, vP.y) * (1.0 - smoothstep(0.8, 1.0, vP.y)); }
