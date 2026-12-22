// Lighting shared by every material: the same formulas three.js uses in the web game, so both
// versions look alike. The hemisphere light and the fog are ours; Godot's own are switched off.
global uniform vec3 w_eye;
global uniform float w_time;
global uniform vec3 w_fog;
global uniform float w_fog_density;
global uniform vec3 w_hemi_sky;
global uniform vec3 w_hemi_ground;
global uniform float w_rain;
global uniform float w_gain; // night radiance is stored brighter and exposed back: see day.gd

const float W_PI = 3.14159265;
vec4 w_haze(float depth) {
	float d = w_fog_density * depth;
	return vec4(w_fog, 1.0 - exp(-d * d));
}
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
