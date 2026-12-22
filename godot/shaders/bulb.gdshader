shader_type spatial;
render_mode unshaded;
#include "common.gdshaderinc"
uniform float power = 0.0;
void fragment() { ALBEDO = vec3(0.0331, 0.0273, 0.0194) * w_hemi_sky + vec3(1.0, 0.539, 0.188) * power * w_gain; FOG = w_haze(-VERTEX.z); }
