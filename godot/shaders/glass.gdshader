shader_type spatial;
render_mode world_vertex_coords,blend_mix,cull_disabled,depth_draw_never,ambient_light_disabled,shadows_disabled;
#include "truck.gdshaderinc"
void fragment() {
	vMetal = 0.0; vBase = color;
	ALBEDO = color; ROUGHNESS = 0.17; SPECULAR = 0.0; ALPHA = opacity;
	vec3 glow; shade(color, 0.17, 0.0, NORMAL, VIEW, INV_VIEW_MATRIX, glow);
	EMISSION = glow;
	W_AIR
}
