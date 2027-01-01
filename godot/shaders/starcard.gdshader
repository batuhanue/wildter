shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, skip_vertex_transform;
// The stars of the valley's own constellations (K7): one batch of cards on the night sky, behind the far mountains
// and in front of the sky's own dust of stars. Each faces the eye: a small hard core, a wide soft glow and a faint
// cross, so they read as the brightest stars of the night and a shape can be found among them by eye.
global uniform float w_gain;
global uniform float w_time;
uniform float show = 0.0;
varying float vLit;
void vertex() {
	vec3 at = (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0)).xyz; float size = length(MODEL_MATRIX[0].xyz);
	VERTEX = at + vec3(VERTEX.xy * size, 0.0);
	POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	POSITION.z = POSITION.w * 1.5e-6;
	vLit = show * (0.82 + 0.18 * sin(w_time * (1.2 + COLOR.a * 2.4) + COLOR.a * 50.0));
}
void fragment() {
	vec2 p = (UV - 0.5) * 2.0; float d = min(1.0, length(p)), core = 1.0 - smoothstep(0.0, 0.17, d), halo = (1.0 - d) * (1.0 - d) * (1.0 - d);
	float ray = (max(0.0, 1.0 - abs(p.x) * 16.0) + max(0.0, 1.0 - abs(p.y) * 16.0)) * (1.0 - d) * (1.0 - d);
	ALBEDO = COLOR.rgb * (core * 3.0 + halo * 0.7 + ray * 0.8) * vLit * w_gain;
}
