// Animals in flat facets: vertex colours under the shared light.
#include "common.gdshaderinc"
varying vec3 vTint;
void turn_at(inout vec3 p, inout vec3 n, vec2 o, float a) {
	float c = cos(a), s = sin(a);
	vec2 q = p.yz - o;
	p.yz = o + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
	n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
}
vec3 wire_sway(float phase, float t) {
	return vec3(0.8, 0.12, 0.45) * (sin(t * 1.15 + phase) * 0.12 + sin(t * 2.7 + phase * 1.7) * 0.035 + sin(t * 0.31 + phase * 0.3) * 0.07);
}
void fragment() {
	ALBEDO = vTint; ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = vTint * w_hemi(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz));
	FOG = w_haze(-VERTEX.z);
}
void light() {
	DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR / W_PI;
}
