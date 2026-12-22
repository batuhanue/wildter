shader_type spatial;
render_mode unshaded,shadows_disabled;
#include "common.gdshaderinc"
void fragment() { ALBEDO = vec3(0.0194, 0.0212, 0.0232) * w_gain; FOG = w_haze(-VERTEX.z); }
