shader_type canvas_item;
// The round of the binoculars (K7): everything outside it is dark, its rim soft. It closes in as the glass comes up.
uniform float open = 1.0;
uniform float aspect = 2.2;
void fragment() {
	vec2 p = (UV - 0.5) * vec2(aspect, 1.0);
	float r = mix(1.3, 0.44, open * open * (3.0 - 2.0 * open)), d = length(p);
	float rim = smoothstep(r - 0.012, r + 0.012, d);
	// A breath of shade towards the rim, as glass gives.
	float shade = smoothstep(r * 0.55, r, d) * 0.28;
	COLOR = vec4(vec3(0.012, 0.016, 0.014), max(rim * 0.985, shade) * smoothstep(0.0, 0.35, open));
}
