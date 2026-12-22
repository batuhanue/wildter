shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled, skip_vertex_transform;
// Written by tools/godot/airshaders.mjs from the web game; do not edit here.
#include "fx.gdshaderinc"
uniform float u_day = 1.0; uniform float now = 0.0;
varying vec2 vP; varying flat vec3 vTint; varying flat vec3 vHow; varying flat float vK;
float h1(float n){return fract(sin(n*91.7)*4758.5453);}
float ring(float a,float seed){ // a lumpy outline, the same all the way round
 return 0.5+0.5*(sin(a*3.0+seed*40.0)*0.45+sin(a*5.0+seed*71.0)*0.33+sin(a*9.0+seed*23.0)*0.22);
}
// xyz colour, w cover. p in -1.0.1, y up.
vec4 splat(vec2 p,float kind,float seed,vec3 tint,float k,float day){
 float a=atan(p.y,p.x),r=length(p);
 if(kind<0.5){
  float body=0.36+0.2*ring(a,seed),cover=smoothstep(body+0.05,body-0.05,r);
  for(int i=0;i<4;i++){float s=seed+float(i)*0.37;vec2 c=vec2(cos(s*37.0),sin(s*37.0))*(0.62+0.24*h1(s));cover=max(cover,smoothstep(0.13,0.07,length(p-c)/(0.5+h1(s+3.0))));}
  float lump=0.5+0.5*sin(p.x*9.0+seed*31.0)*sin(p.y*8.0+seed*17.0);
  float rim=smoothstep(body-0.24,body,r);
  vec3 c=tint*(0.72+0.35*lump+0.4*p.y*rim);
  return vec4(c*(0.16+0.84*day),cover*0.93*(1.0-smoothstep(0.65,1.0,k)));
 }
 if(kind<1.5){
  float cover=0.0,shade=1.0;
  for(int i=0;i<6;i++){float s=seed*7.0+float(i)*1.3;vec2 c=vec2(h1(s)-0.5,h1(s+9.0)-0.5)*1.3;float d=length((p-c)*vec2(1.0,0.75+0.6*h1(s+2.0)))/(0.1+0.2*h1(s+5.0)),o=smoothstep(1.0,0.72,d);if(o>cover){cover=o;shade=0.75+0.5*h1(s+7.0)+0.25*(p.y-c.y)*4.0;}}
  float dust=(1.0-smoothstep(0.1,0.95,r))*0.16;
  return vec4(tint*mix(1.15,shade,cover)*(0.16+0.84*day),max(cover*0.88,dust)*(1.0-smoothstep(0.45,1.0,k)));
 }
 // A drop turns the world upside down: sky below, ground above, a dark rim and one glint.
 vec2 q=vec2(p.x*(1.18+0.25*p.y),p.y);float d=length(q)/(0.72+0.1*ring(a,seed));
 if(d>1.0)return vec4(0.0);
 vec3 c=mix(vec3(0.7,0.8,0.86),vec3(0.2,0.24,0.17),smoothstep(-0.5,0.45,q.y))*(0.1+0.9*day);
 float rim=smoothstep(0.62,1.0,d),glint=smoothstep(0.26,0.1,length(q-vec2(-0.26,0.32)));
 return vec4(mix(c*(1.0-0.55*rim),vec3(0.95)*(0.2+0.8*day),glint),(0.3+0.42*rim+0.6*glint)*smoothstep(1.0,0.93,d)*(1.0-smoothstep(0.6,1.0,k)));
}
void vertex() {
	// Nothing here is a real transform: place and size, then birth, life and look, then seed and turn, then the tint.
	mat4 m = MODEL_MATRIX; vec4 at = vec4(m[0].xyz, m[1].x), how = vec4(m[1].yz, m[2].xy);
	vec3 tint = m[3].xyz; float kind = how.y, turn = how.w;
	float age = now - at.w; vK = age / how.x; vP = VERTEX.xy; vTint = tint; vHow = vec3(how.x, kind, how.z);
	float fly = min(1.0, age / 0.13), run = max(0.0, vK - 0.12); vec2 c = mix(vec2(0.0, -0.25), at.xy, fly * fly);
	float wet = step(1.5, kind), mud = 1.0 - step(0.5, kind);
	c.y -= wet * run * run * (0.35 + how.z * 0.5) + mud * run * run * 0.07 + (1.0 - wet) * (1.0 - mud) * run * run * 0.5;
	c.x += wet * sin(run * 14.0 + how.z * 30.0) * 0.008;
	float s = at.z * fly * (1.0 + 0.35 * sin(min(1.0, age / 0.26) * 3.1416)); vec2 q = vec2(VERTEX.x, VERTEX.y * (1.0 + wet * run * 0.5)); float a = turn * (1.0 - wet);
	q = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * q * s; float aspect = VIEWPORT_SIZE.x / VIEWPORT_SIZE.y;
	// Godot flips y when it draws to a texture; its projection matrix says so.
	POSITION = vK >= 1.0 || age < 0.0 ? vec4(3.0, 3.0, 0.5, 1.0) : vec4(c.x + q.x / aspect, (c.y + q.y) * sign(PROJECTION_MATRIX[1][1]), 0.5, 1.0);
}
void fragment() { vec4 c = splat(vP, vHow.y, vHow.z, vTint, vK, u_day); ALBEDO = w_raw(c.rgb); ALPHA = c.a; }
