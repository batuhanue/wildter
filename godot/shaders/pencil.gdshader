shader_type spatial;
render_mode unshaded, fog_disabled;
// A plain cedar pencil: lead, the shaved cone, then the oiled hexagon. COLOR.r tells which.
varying vec3 way; varying vec3 spot;
float hash(float p) { return fract(sin(p * 91.7) * 4373.1); }
float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = i.x + i.y * 57.0; return mix(mix(hash(a), hash(a + 1.0), f.x), mix(hash(a + 57.0), hash(a + 58.0), f.x), f.y); }
void vertex() { way = normalize(mat3(MODEL_MATRIX) * NORMAL); spot = VERTEX; }
void fragment() {
	vec3 n = normalize(way); float a = atan(spot.z, spot.x); float g = noise(vec2(a * 16.0, spot.y * 14.0)) * .6 + noise(vec2(a * 44.0, spot.y * 40.0)) * .4;
	vec3 c = mix(vec3(.62, .41, .27), vec3(.76, .55, .39), g); c = mix(c, mix(vec3(.80, .585, .40), vec3(.90, .70, .50), g), COLOR.g); c = mix(c, vec3(.075, .075, .085) + .03 * g, COLOR.r);
	float d = dot(n, normalize(vec3(-.47, .33, .82))); float l = .44 + .62 * max(d, 0.0) + .10 * d; float s = pow(max(dot(n, normalize(vec3(-.25, .17, 1.0))), 0.0), mix(38.0, 14.0, COLOR.r)) * mix(.16, .22, COLOR.r) * (1.0 - COLOR.g);
	ALBEDO = c * c * l * 1.12 + s;
}
