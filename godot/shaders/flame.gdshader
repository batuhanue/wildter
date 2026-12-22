shader_type spatial;
// A camp fire's flames on two crossed cards: noise rising through a tapering tongue.
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;
#include "common.gdshaderinc"
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
uniform float seed = 0.0;
uniform float power = 0.85;
void vertex() {
	float lick = sin(w_time * 7.0 + seed + VERTEX.y * 5.0) * 0.05 * UV.y;
	VERTEX.x += lick; VERTEX.z += lick * 0.6;
}
void fragment() {
	vec2 p = vec2(UV.x * 2.0 - 1.0, UV.y);
	float n = textureLod(grain, vec2(p.x * 0.35 + seed, p.y * 0.45 - w_time * 0.9), 0.0).r * 0.65 + textureLod(grain, vec2(p.x * 0.8 - seed, p.y * 0.9 - w_time * 1.7), 0.0).r * 0.35;
	float wide = mix(0.95, 0.12, pow(p.y, 0.75));
	float body = smoothstep(wide, wide * 0.25, abs(p.x) + (n - 0.5) * 0.85 * (0.35 + p.y)) * smoothstep(0.0, 0.07, p.y) * smoothstep(1.0, 0.55, p.y + (0.5 - n) * 0.5);
	vec3 c = mix(vec3(0.95, 0.16, 0.02), vec3(1.0, 0.55, 0.12), smoothstep(0.15, 0.6, body));
	ALBEDO = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.65, 1.0, body) * (1.0 - p.y)) * power * w_gain;
	ALPHA = clamp(body * 1.6, 0.0, 0.95);
}
