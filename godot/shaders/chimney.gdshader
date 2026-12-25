shader_type spatial;
render_mode unshaded,depth_draw_never,skip_vertex_transform,shadows_disabled;
// Smoke of lived-in houses (chimneySmoke.ts): one draw for the valley, moved here.
#include "common.gdshaderinc"
global uniform float w_night;
varying float vFade;
void vertex() {
	float age = fract(UV.x + w_time * 0.085); vec3 p = VERTEX;
	p.y += age * (5.2 - 1.7 * age);
	p.x += age * age * 3.6 + sin(w_time * 0.7 + UV.y * 40.0 + age * 5.0) * 0.28 * age;
	p.z += age * age * 1.5 + cos(w_time * 0.6 + UV.y * 30.0 + age * 4.0) * 0.28 * age;
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz; float away = -VERTEX.z;
	vFade = smoothstep(0.0, 0.08, age) * (1.0 - age) * (1.0 - smoothstep(170.0, 260.0, away));
	POINT_SIZE = vFade < 0.004 ? 0.0 : min(VIEWPORT_SIZE.y * 0.25, (0.6 + age * 2.3) * (0.8 + UV.y * 0.5) * VIEWPORT_SIZE.y * 0.5 * abs(PROJECTION_MATRIX[1][1]) / max(0.5, away));
	POSITION = (vFade < 0.004 || away <= 0.0) ? vec4(3.0, 3.0, 0.5, 1.0) : PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() {
	vec2 d = POINT_COORD - 0.5; float a = max(0.0, 1.0 - dot(d, d) * 4.0);
	ALBEDO = vec3(0.62, 0.64, 0.67) * (0.05 + 0.95 * (1.0 - w_night)) * w_gain; ALPHA = a * a * vFade * (0.55 + 0.25 * w_night);
}
