// Truck paint, metal and glass: three.js MeshStandardMaterial plus vehicleLook.ts (sky gradient
// reflections and the dirt that climbs from the sills).
#include "common.gdshaderinc"
uniform sampler2D albedo : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D normal_map : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D orm : filter_linear_mipmap_anisotropic;
uniform vec3 color = vec3(1.0);
uniform vec2 normal_scale = vec2(1.0);
uniform float opacity = 0.4;
uniform float dirt = 0.36;
uniform vec3 dirt_color = vec3(0.1441, 0.0976, 0.0513);
uniform vec3 car_pos;
uniform vec3 car_up = vec3(0.0, 1.0, 0.0);
global uniform float w_night;
uniform float shine = 1.0; // glass reflects more
varying vec3 vWorld;
varying float vMetal;
varying vec3 vBase;

uniform vec2 lit = vec2(0.0); // tail lights, brakes

vec3 sky_at(float y) {
	// What stands round the truck colours it: the haze of the hour at the horizon, the sky of the hour above.
	vec3 top = w_sky.rgb / max(dot(w_sky.rgb, vec3(0.333)), 1e-4) * 0.533, horizon = w_fog / max(dot(w_fog, vec3(0.333)), 1e-4) * 0.70, ground = vec3(0.0782, 0.0685, 0.0369);
	return y > 0.0 ? mix(horizon, top, pow(y, 0.55)) : mix(horizon * 0.8, ground, pow(-y, 0.35));
}
vec3 env(vec3 d, float rough) {
	float w = rough * 0.8; // wider lobe: average over a band of heights
	vec3 c = (sky_at(clamp(d.y - w, -1.0, 1.0)) + 2.0 * sky_at(d.y) + sky_at(clamp(d.y + w, -1.0, 1.0))) * 0.25;
	float s = mix(48.0, 2.0, sqrt(rough));
	return c + vec3(1.0, 0.93, 0.78) * pow(max(0.0, dot(d, normalize(w_sunny.xyz))), s) * 3.0 * (s + 1.0) / 49.0;
}
vec2 dfg(float nv, float rough) {
	vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
	float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
	return vec2(-1.04, 1.04) * a + r.zw;
}
// The tyre is soft: what would reach below the ground is laid flat on it, and the wall above swells sideways
// and runs out ahead and behind. The frame twists the body a little. Vertex work only (vehicleLook.ts).
#ifdef TYRE
uniform vec4 hubs[4]; // centre and squash
uniform vec3 feet[4]; // ground normal
uniform vec3 shafts[4];
vec3 bend(vec3 p) {
	int k = 0; float best = 1e9;
	for (int i = 0; i < 4; i++) { vec3 d = p - hubs[i].xyz; float q = dot(d, d); if (q < best) { best = q; k = i; } }
	vec3 r = p - hubs[k].xyz, n = feet[k], a = shafts[k], f = cross(a, n);
	float sq = hubs[k].w, s = dot(r, a), h = -dot(r, n), wall = clamp((length(r - a * s) - 0.2) / 0.2, 0.0, 1.0), lower = smoothstep(0.05, 0.43 - sq, h);
	return p + n * max(0.0, h - 0.43 + sq) + a * s * lower * (2.6 * wall * (1.0 - wall) + 0.35 * wall) * sq * 6.0 + f * dot(r, f) * lower * wall * sq * 0.9;
}
#else
uniform vec3 car_fwd = vec3(0.0, 0.0, 1.0);
uniform float twist = 0.0;
vec3 bend(vec3 p) { vec3 r = p - car_pos; return p + cross(car_fwd, r + car_up * 0.2) * twist * 0.6 * clamp(dot(r, car_fwd) / 2.5, -0.75, 0.75); }
#endif
void vertex() { VERTEX = bend(VERTEX); vWorld = VERTEX; }
void shade(vec3 base, float rough, float metal, vec3 n, vec3 view, mat4 inv_view, out vec3 glow) {
	vec3 wn = normalize((inv_view * vec4(n, 0.0)).xyz), wv = normalize((inv_view * vec4(view, 0.0)).xyz);
	vec3 f0 = mix(vec3(0.04), base, metal), diff = base * (1.0 - metal);
	vec2 ab = dfg(clamp(dot(n, view), 0.0, 1.0), rough);
	vec3 single = f0 * ab.x + ab.y;
	float day = (0.12 + 0.4 * (1.0 - w_night)) * shine * w_gain;
	glow = diff * (w_hemi(wn) + day * env(wn, 1.0) * (1.0 - max(single.r, max(single.g, single.b)))) + day * env(reflect(-wv, wn), rough) * single;
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN;
	DIFFUSE_LIGHT += e / W_PI * (1.0 - vMetal);
	if (e.r + e.g + e.b > 0.0) SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, mix(vec3(0.04), vBase, vMetal), ROUGHNESS);
}
