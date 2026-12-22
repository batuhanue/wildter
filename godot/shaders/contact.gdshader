shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,shadows_disabled;
// Dark ground under the body and the tyres. Custom: opacity, 1 = body outline, 0 = round.
varying flat vec2 vShade;
void vertex() { vShade = INSTANCE_CUSTOM.xy; }
void fragment() {
	vec2 p = abs(UV - 0.5) * 2.0; float r = 1.0 - smoothstep(0.15, 1.0, length(p)), b = 1.0 - smoothstep(0.0, 0.36, length(max(p - vec2(0.62, 0.64), vec2(0.0))));
	ALBEDO = vec3(0.0); ALPHA = mix(r * r, b * 0.95, vShade.y) * vShade.x;
}
