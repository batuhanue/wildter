// Lighting shared by every material: the same formulas three.js uses in the web game, so both
// versions look alike. The hemisphere light and the fog are ours; Godot's own are switched off.
global uniform vec3 w_eye;
global uniform float w_time;
global uniform vec3 w_fog;
global uniform float w_fog_density;
global uniform vec3 w_hemi_sky;
global uniform vec3 w_hemi_ground;
global uniform float w_rain; // how wet the ground is
global uniform vec4 w_sky; // the colour water mirrors high up; a: how hard it rains
global uniform float w_gain; // night radiance is stored brighter and exposed back: see day.gd

global uniform vec4 w_mist; // strength, height of its floor, depth of the layer, time
global uniform vec4 w_sunny; // to the light, how dark the clouds' shade is
global uniform vec3 w_glow; // what the haze gains towards the sun

const float W_PI = 3.14159265;
float segment(vec2 p, vec4 s) { vec2 a = p - s.xy, b = s.zw - s.xy; return length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-4), 0.0, 1.0)); } // how far p is from the line between two points
#include "air.gdshaderinc"
varying float w_shade;
vec4 w_haze(float depth, vec3 ray) {
	float d = w_fog_density * depth, clear = exp(-d * d);
	if (dot(ray, ray) > 100.0) clear *= 1.0 - airMist(w_eye, ray, w_mist); // it counts from ten metres on; nearer it is exactly none
	return vec4(w_fog + w_glow * airGlow(ray, w_sunny.xyz), 1.0 - clear);
}
// The last line of every fragment(): haze, mist, and the clouds' shade for light() to use.
#define W_AIR { vec3 w_ray = mat3(INV_VIEW_MATRIX) * VERTEX; FOG = w_haze(-VERTEX.z, w_ray); w_shade = w_sunny.w > 0.0 ? cloudShade(w_eye.xz + w_ray.xz, w_mist.w, w_sunny.w) : 1.0; }
#define W_SUN (LIGHT_IS_DIRECTIONAL ? LIGHT_COLOR * w_shade : LIGHT_COLOR)
vec3 w_hemi(vec3 world_normal) {
	return mix(w_hemi_ground, w_hemi_sky, world_normal.y * 0.5 + 0.5) / W_PI;
}
vec3 w_ggx(vec3 n, vec3 l, vec3 v, vec3 f0, float rough) {
	float a = max(rough, 0.0525); a *= a;
	vec3 h = normalize(l + v);
	float nl = clamp(dot(n, l), 0.0, 1.0), nv = clamp(dot(n, v), 0.0, 1.0), nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(v, h), 0.0, 1.0);
	float a2 = a * a;
	float gv = nl * sqrt(a2 + (1.0 - a2) * nv * nv), gl = nv * sqrt(a2 + (1.0 - a2) * nl * nl);
	float d = nh * nh * (a2 - 1.0) + 1.0;
	vec3 f = f0 + (vec3(1.0) - f0) * exp2((-5.55473 * vh - 6.98316) * vh);
	return f * (0.5 / max(gv + gl, 1e-6)) * (a2 / (W_PI * d * d));
}
float w_dither(vec2 p) {
	return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715))));
}
vec3 w_linear(vec3 c) {
	return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, lessThanEqual(c, vec3(0.04045)));
}
