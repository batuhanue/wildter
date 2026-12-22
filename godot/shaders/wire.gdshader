shader_type spatial;
render_mode unshaded,shadows_disabled;
#include "common.gdshaderinc"
// Wires swing in the wind; uv: share of the swing at this point and its phase (infrastructure.ts).
void vertex() {
	VERTEX += vec3(0.8, 0.12, 0.45) * (sin(w_time * 1.15 + UV.y) * 0.12 + sin(w_time * 2.7 + UV.y * 1.7) * 0.035 + sin(w_time * 0.31 + UV.y * 0.3) * 0.07) * UV.x;
}
void fragment() { ALBEDO = vec3(0.0194, 0.0212, 0.0232) * w_gain; FOG = w_haze(-VERTEX.z); }
