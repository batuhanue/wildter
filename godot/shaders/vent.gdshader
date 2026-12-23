shader_type spatial;
render_mode cull_disabled,ambient_light_disabled;
// Turbine ventilators on the roofs (ventView.ts): the bulb above the neck turns, each at its own pace, a twentieth apart,
// so that all of them close the circle together.
#include "common.gdshaderinc"
uniform float turn = 0.0;
varying vec3 vBase;
void vertex() {
	vec3 at = MODEL_MATRIX[3].xyz;
	float a = VERTEX.y < 0.295 ? 0.0 : turn * (17.0 + floor(fract(at.x * 0.37 + at.z * 0.73) * 7.0)) * 0.05 + at.x, c = cos(a), n = sin(a);
	VERTEX = vec3(VERTEX.x * c + VERTEX.z * n, VERTEX.y, VERTEX.z * c - VERTEX.x * n);
	NORMAL = vec3(NORMAL.x * c + NORMAL.z * n, NORMAL.y, NORMAL.z * c - NORMAL.x * n);
	vBase = w_linear(COLOR.rgb);
}
void fragment() {
	NORMAL = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	ALBEDO = vBase; ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = ALBEDO * w_hemi(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz));
	W_AIR
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN / W_PI; }
