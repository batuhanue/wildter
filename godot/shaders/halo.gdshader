shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// The bloom of small bright things: lamps, tail lights, fires. Each is a card that faces the eye, bright in the middle
// and gone at its rim, so only the pixels round a light pay for it and no picture has to be blurred.
#include "common.gdshaderinc"
uniform float power = 1.0;
varying flat vec3 vLight;
void vertex() {
	vec3 at = (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0)).xyz; float away = length(at), size = length(MODEL_MATRIX[0].xyz), d = w_fog_density * away;
	vLight = COLOR.rgb * power * w_gain * exp(-d * d) * (1.0 - smoothstep(260.0, 340.0, away));
	size *= 1.0 + min(away, 200.0) * 0.012; // haze widens it with distance, as the eye sees it
	at -= normalize(at) * min(0.35, away * 0.2); // in front of the thing that shines
	VERTEX = at + vec3(VERTEX.xy * size, 0.0);
	POSITION = max(vLight.r, vLight.b) < 0.002 || at.z > -0.3 ? vec4(3.0, 3.0, 0.5, 1.0) : PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() {
	float d = min(1.0, length(UV - 0.5) * 2.0), rim = (1.0 - d) * (1.0 - d);
	ALBEDO = vLight * rim * (0.16 + 0.10 / (0.05 + d * d * 6.0)); FOG = vec4(0.0);
}
