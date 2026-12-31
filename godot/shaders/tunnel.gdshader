shader_type spatial;
render_mode unshaded, fog_disabled;
varying vec3 local;
void vertex() {
	local = VERTEX;
}
void fragment() {
	float rib = abs(mod(local.z + 5.0, 10.0) - 5.0);
	float glow = exp(-0.34 * rib * rib);
	float ceiling = smoothstep(3.0, 6.0, local.y);
	float light = 0.30 + 0.26 * glow + 0.13 * ceiling;
	vec3 base = pow(COLOR.rgb, vec3(2.2));
	vec3 paint = base * light * vec3(0.8,0.96,1.17);
	paint += vec3(1.0,0.74,0.4)*glow*(0.024 + 0.07*ceiling);
	if (COLOR.r > 0.8) {
		paint = base * (COLOR.g > 0.87 ? 1.6 : 0.8);
	}
	ALBEDO = mix(paint,vec3(0.06,0.095,0.14),smoothstep(50.0,290.0,length(VERTEX)) * 0.9);
}
