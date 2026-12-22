// Truck paint, metal and glass: three.js MeshStandardMaterial plus vehicleLook.ts (sky gradient
// reflections and the dirt that climbs from the sills).
#include "common.gdshaderinc"
uniform sampler2D albedo : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D normal_map : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D orm : filter_linear_mipmap_anisotropic;
uniform vec3 color = vec3(1.0);
uniform vec2 normal_scale = vec2(1.0);
uniform float opacity = 0.4;
uniform float dirt = 0.22;
uniform vec3 dirt_color = vec3(0.1441, 0.0976, 0.0513);
uniform vec3 car_pos;
uniform vec3 car_up = vec3(0.0, 1.0, 0.0);
global uniform float w_night;
uniform float shine = 1.0; // glass reflects more
varying vec3 vWorld;
varying float vMetal;
varying vec3 vBase;

vec3 sky_at(float y) {
	vec3 top = vec3(0.3864, 0.5271, 0.6867), horizon = vec3(0.7682, 0.7157, 0.5520), ground = vec3(0.0782, 0.0685, 0.0369);
	return y > 0.0 ? mix(horizon, top, pow(y, 0.55)) : mix(horizon * 0.8, ground, pow(-y, 0.35));
}
vec3 env(vec3 d, float rough) {
	float w = rough * 0.8; // wider lobe: average over a band of heights
	vec3 c = (sky_at(clamp(d.y - w, -1.0, 1.0)) + 2.0 * sky_at(d.y) + sky_at(clamp(d.y + w, -1.0, 1.0))) * 0.25;
	float s = mix(48.0, 2.0, sqrt(rough));
	return c + vec3(1.0, 0.93, 0.78) * pow(max(0.0, dot(d, normalize(vec3(0.5, 0.55, 0.35)))), s) * 3.0 * (s + 1.0) / 49.0;
}
vec2 dfg(float nv, float rough) {
	vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
	float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
	return vec2(-1.04, 1.04) * a + r.zw;
}
void vertex() { vWorld = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void shade(vec3 base, float rough, float metal, vec3 n, vec3 view, mat4 inv_view, out vec3 glow) {
	vec3 wn = normalize((inv_view * vec4(n, 0.0)).xyz), wv = normalize((inv_view * vec4(view, 0.0)).xyz);
	vec3 f0 = mix(vec3(0.04), base, metal), diff = base * (1.0 - metal);
	vec2 ab = dfg(clamp(dot(n, view), 0.0, 1.0), rough);
	vec3 single = f0 * ab.x + ab.y;
	float day = (0.12 + 0.4 * (1.0 - w_night)) * shine * w_gain;
	glow = diff * (w_hemi(wn) + day * env(wn, 1.0) * (1.0 - max(single.r, max(single.g, single.b)))) + day * env(reflect(-wv, wn), rough) * single;
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR;
	DIFFUSE_LIGHT += e / W_PI * (1.0 - vMetal);
	SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, mix(vec3(0.04), vBase, vMetal), ROUGHNESS);
}
