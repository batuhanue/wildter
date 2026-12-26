shader_type spatial;
render_mode blend_mix,cull_disabled,depth_draw_never,ambient_light_disabled,shadows_disabled;
#include "wildter.gdshaderinc"
uniform float opacity = 0.4;
void fragment() {
	vec3 base = vPaint.rgb; vMetal = 0.0; vBase = base; NORMAL = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	ALBEDO = base; ROUGHNESS = 0.08; SPECULAR = 0.0;
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz), wv = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); float nv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	EMISSION = around(base, 0.08, 0.0, 1.0, 1.0, wn, wv, nv); ALPHA = clamp(opacity + (1.0 - opacity) * 0.7 * pow(1.0 - nv, 4.0) * step(0.2, opacity), 0.0, 1.0);
	W_AIR
}
