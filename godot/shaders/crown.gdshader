shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Written by tools/godot/airshaders.mjs from the web game; do not edit here.
#include "fx.gdshaderinc"
uniform vec3 u_eye; uniform float u_now = 0.0; uniform float u_hard = 0.0; uniform vec3 u_light = vec3(1.0);
varying vec4 vP;
// A drop bursting: a flat ring that opens, and three beads thrown up. p: -1.0.1 across, 0.0.1 up; k: its age.
float splashAt(vec2 p,float k,float s){
 float ring=length(vec2(p.x,(p.y-0.09)*3.6)),r=0.18+0.72*sqrt(k);
 float a=(1.0-smoothstep(0.0,0.13,abs(ring-r)))*(1.0-k)*0.8;
 for(int i=0;i<3;i++){
  float f=float(i)-1.0+(s-0.5)*0.5;vec2 b=vec2(f*(0.2+0.55*k),0.09+(0.55+0.35*fract(s*7.0+f*0.37))*4.0*k*(1.0-k)*0.8);
  a=max(a,1.0-smoothstep(0.03,0.085,length((p-b)*vec2(1.0,0.8))));
 }
 return a*(1.0-smoothstep(0.75,1.0,k));
}
void vertex() {
	// Not a real transform: birth, seed and size stand in the first row.
	float k = (u_now - MODEL_MATRIX[0].y) / 0.26, size = MODEL_MATRIX[2].x; vec3 spot = MODEL_MATRIX[3].xyz, to = u_eye - spot; to.y = 0.0; to = normalize(to + vec3(1e-4, 0.0, 0.0));
	vP = vec4(VERTEX.xy, k, MODEL_MATRIX[1].x); vec3 at = spot + vec3(to.z, 0.0, -to.x) * VERTEX.x * size + vec3(0.0, (VERTEX.y - 0.09) * size * 1.25, 0.0) + to * 0.03;
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (k < 0.0 || k >= 1.0) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { float a = splashAt(vP.xy, vP.z, vP.w); if (a < 0.01) discard; ALBEDO = u_light; ALPHA = a * 0.55; }
