shader_type spatial;
render_mode unshaded, fog_disabled;
// The table: a photograph's light, falling off into the corners of the screen.
uniform sampler2D wood : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float gloom = 1.0;
void fragment() {
	vec2 m = 1.0 - abs(mod(UV * 3.0 - 1.0, 2.0) - 1.0); // mirrored past its rim, for screens of an odd shape
	 vec2 s = SCREEN_UV - vec2(.46, .44);
	ALBEDO = texture(wood, m).rgb * (1.0 - gloom * .34 * smoothstep(.12, .62, dot(s, s) * 1.25));
}
