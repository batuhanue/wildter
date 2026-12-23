shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Written by tools/godot/airshaders.mjs from the web game; do not edit here.
#include "fx.gdshaderinc"
uniform vec3 u_eye; uniform float u_now = 0.0; uniform float u_hard = 0.0; uniform vec3 u_light = vec3(1.0);

// Water leaving a pipe: strands that slide down a narrow falling sheet. u across, v 0 at the mouth.
float pourAt(vec2 uv,float t){
 float x=uv.x*2.0-1.0,a=sin(x*7.0+sin(uv.y*9.0-t*17.0)*1.4)*0.5+0.5,b=sin(uv.y*23.0-t*31.0+x*3.0)*0.5+0.5;
 return (1.0-smoothstep(0.55,1.0,abs(x)))*(0.45+0.35*a+0.3*a*b)*smoothstep(0.0,0.06,uv.y);
}
void vertex() { VERTEX = (VIEW_MATRIX * MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() { ALBEDO = u_light; ALPHA = min(1.0, pourAt(UV, u_now) * (0.35 + u_hard)); }
