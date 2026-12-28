shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
// Daylight in the hangar: what a window lets in (a shaft of lit dust, UV2.x = 0) and the glow round a lamp's cone (1).
// UV.x runs across the shaft, UV.y from the pane down to the floor.
#include "common.gdshaderinc"
uniform vec3 day = vec3(1.0); uniform vec3 lamp = vec3(0.0); uniform float power = 1.0;
varying vec3 at;
float mote(vec2 p) { vec2 i = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); vec2 o = vec2(h, fract(h * 57.3)) * 0.6 - 0.3; return smoothstep(0.09, 0.0, length(f - o)) * step(0.72, fract(h * 91.7)); }
void vertex() { at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float x = UV.x * 2.0 - 1.0, side = 1.0 - x * x, fall = UV2.x < 0.5 ? (1.0 - UV.y) * smoothstep(0.0, 0.05, UV.y) : exp(-UV.y * 2.2) * smoothstep(1.0, 0.6, UV.y);
	// Smoke hangs in slow bands; the motes sink through them.
	float band = 0.72 + 0.28 * sin(at.y * 1.7 + at.x * 0.9 + w_time * 0.13) * sin(at.z * 1.3 - w_time * 0.09);
	vec2 p = vec2(at.x + at.z, at.y) * 7.0 + vec2(sin(w_time * 0.21 + at.y) * 0.5, w_time * 0.16);
	float away = smoothstep(0.4, 2.2, -VERTEX.z) * smoothstep(0.12, 0.65, abs(dot(NORMAL, VIEW))); // a sheet seen on edge would be a bright line
	ALBEDO = (UV2.x < 0.5 ? day : lamp) * (band + mote(p) * 5.0 * side) * w_gain; ALPHA = side * side * fall * power * away; FOG = vec4(0.0);
}
