shader_type spatial;
render_mode unshaded, fog_disabled, depth_draw_never;
// What the pencil keeps from the lamp, softer the higher that end is held.
uniform vec4 a_; uniform vec4 b_; // x y, height, width
varying vec2 at;
void vertex() { at = VERTEX.xy; }
void fragment() {
	vec2 lean = vec2(.52, -.40); vec2 a = a_.xy + lean * a_.z; vec2 b = b_.xy + lean * b_.z; vec2 e = b - a; float t = clamp(dot(at - a, e) / max(dot(e, e), 1e-9), 0.0, 1.0);
	float d = length(at - a - e * t); float h = mix(a_.z, b_.z, t); float w = mix(a_.w, b_.w, t); float soft = .006 + h * .30;
	ALBEDO = vec3(.03, .018, .008); ALPHA = .62 * (1.0 - smoothstep(max(0.0, w - soft * .5), w + soft, d)) * mix(1.0, .28, clamp(h * 2.2, 0.0, 1.0));
}
