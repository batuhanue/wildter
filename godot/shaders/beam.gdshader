shader_type spatial;
// The light column over the next stop (kit.ts, stopMarker).
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
#include "common.gdshaderinc"
uniform vec3 color = vec3(1.0);
uniform float fade = 1.0;
varying float high;
void vertex() { high = VERTEX.y + 35.0; }
void fragment() {
	float a = (1.0 - smoothstep(0.0, 70.0, high)) * 0.85 * (0.7 + 0.3 * sin(high * 0.3 - w_time * 3.0));
	ALBEDO = color * a * fade * w_gain;
}
