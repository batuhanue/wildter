shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,shadows_disabled;
#include "fx.gdshaderinc"
global uniform vec4 uPatch;
void vertex() { // the marks lie on the road, and that rises a little where the truck has left it (road.gdshaderinc)
	vec2 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz; float e = min(min(p.x - uPatch.x, uPatch.z - p.x), min(p.y - uPatch.y, uPatch.w - p.y));
	VERTEX.y += 0.045 * (1.0 - smoothstep(0.0, 8.0, e));
}
void fragment() {
	float x = UV.x, y = UV.y * 32.0, a = x < 0.18 ? x * 4.0 : x < 0.5 ? mix(0.72, 0.55, (x - 0.18) / 0.32) : x < 0.82 ? mix(0.55, 0.72, (x - 0.5) / 0.32) : (1.0 - x) * 4.0;
	float side = step(0.5, x), rib = step(mod(y - 2.0 - 3.0 * side, 6.0), 2.0) * step(0.125, x) * step(x, 0.875);
	ALBEDO = COLOR.rgb * (1.0 - 0.22 * rib) * w_gain; ALPHA = a * 0.42; W_AIR
}
