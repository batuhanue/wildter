shader_type spatial;
render_mode world_vertex_coords,cull_back,ambient_light_disabled;
#include "truck.gdshaderinc"
void fragment() {
	vec3 base = texture(albedo, UV).rgb * color, m = texture(orm, UV).rgb;
	float h = dot(vWorld - car_pos, car_up);
	vec3 pd = vWorld * vec3(7.3, 9.1, 6.7);
	float nd = 0.5 + 0.25 * sin(pd.x + sin(pd.z * 1.7)) * sin(pd.z + pd.y * 1.3) + 0.25 * sin(pd.y * 2.1 + pd.x * 0.7);
	float line = mix(-0.75, 0.55, dirt);
	float k = clamp(smoothstep(0.0, 1.0, (line - h - (nd - 0.5) * 0.35) * 2.0) * (0.45 + 0.55 * nd) * min(1.0, dirt * 2.2), 0.0, 0.92);
	// Lamp lenses are painted a washed pink: give them the deep red of a real one.
	float lens = smoothstep(3.0, 4.2, base.r / max(0.02, max(base.g, base.b)));
	base = mix(base, vec3(0.7, 0.03, 0.015) * (0.55 + 0.9 * base.r), lens);
	base = mix(base, dirt_color * (0.8 + 0.4 * nd), k);
	vec3 b = texture(normal_map, UV).xyz * 2.0 - 1.0;
	b.xy *= normal_scale; b.z = sqrt(max(0.0, 1.0 - dot(b.xy, b.xy)));
	NORMAL = normalize(TANGENT * b.x + BINORMAL * b.y + NORMAL * b.z);
	float rough = mix(m.g, 0.96, k), metal = m.b * (1.0 - k);
	vMetal = metal; vBase = base;
	ALBEDO = base; ROUGHNESS = rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 glow; shade(base, rough, metal, NORMAL, VIEW, INV_VIEW_MATRIX, glow);
	// The rear lenses are lit from inside, cell by cell; the strip under the roof only by the brakes.
	float cell = 0.62 + 0.38 * smoothstep(-0.3, 0.3, sin(h * 74.0)), burn = h > 0.75 ? lit.y : 0.45 * lit.x + 0.9 * lit.y;
	glow += lens * (1.0 - k) * step(dot(vWorld - car_pos, car_fwd), -1.2) * vec3(1.0, 0.045, 0.02) * burn * cell * 1.7 * w_gain;
	EMISSION = glow;
	W_AIR
}
