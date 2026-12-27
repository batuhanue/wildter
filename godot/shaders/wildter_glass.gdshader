shader_type spatial;
render_mode blend_mix,cull_disabled,depth_draw_never,ambient_light_disabled,shadows_disabled;
#include "wildter.gdshaderinc"
uniform float opacity = 0.4; // from inside next to nothing; from outside dark, with the sky and the trees in it
void fragment() {
	vec3 base = vPaint.rgb; vMetal = 0.0; vBase = base; NORMAL = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	ALBEDO = base; ROUGHNESS = 0.08; SPECULAR = 0.0;
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz), wv = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); float nv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float seen = step(0.2, opacity), f = 0.075 + 0.925 * pow(1.0 - nv, 5.0), day = (0.12 + 0.4 * (1.0 - w_night)) * w_gain;
	vec3 mirror_ = env(reflect(-wv, wn), 0.03, 1.0) * day; ALPHA = clamp(opacity + (1.0 - opacity) * f * seen, 0.0, 1.0);
	EMISSION = mix(around(base, 0.08, 0.0, 1.0, 1.0, wn, wv, nv), base * 0.25 * day + mirror_ * f * 1.9 / max(ALPHA, 0.2), seen);
	W_AIR
}
