shader_type spatial;
render_mode world_vertex_coords,cull_disabled,ambient_light_disabled;
// Painted parts bolted to the truck (roof load, axles, springs): vertex colours under the game's own sky, which the
// engine's stock material never sees; its shaded side was black.
#include "common.gdshaderinc"
uniform float rough = 1.0;
uniform float metal = 0.0;
varying vec3 vBase;
void vertex() { vBase = w_linear(COLOR.rgb); }
void fragment() {
	NORMAL = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	ALBEDO = vBase * (1.0 - metal); ROUGHNESS = rough; SPECULAR = 0.0;
	EMISSION = ALBEDO * w_hemi(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz));
	W_AIR
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN;
	DIFFUSE_LIGHT += e / W_PI;
	if (rough < 0.99) SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, mix(vec3(0.04), vBase, metal), rough);
}
