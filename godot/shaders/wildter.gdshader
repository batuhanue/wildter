shader_type spatial;
render_mode cull_back,ambient_light_disabled;
#include "wildter.gdshaderinc"
uniform vec4 lamp[6]; // the head lamps of one side: middle (x, y), half width, half height
uniform vec3 dome = vec3(0.0, 1.0, -0.7);
uniform float fill = 0.0; // the eye outside opens for what is behind the glass
uniform float tail = -1.9; // red glass behind this burns
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y); }
void fragment() {
	float fine2 = 1.0 - smoothstep(0.0015, 0.0050, length(vec2(dFdx(vSpot.y), dFdy(vSpot.y))));
	int kind = int(vStuff.z + 0.5); vec3 base = vPaint.rgb; float rough = vStuff.x, metal = vStuff.y, open = vPaint.a, inside = vStuff.w, bump = 0.0, coat = 0.0;
	float fine = 1.0 - smoothstep(0.0004, 0.0035, max(length(dFdx(vSpot)), length(dFdy(vSpot)))); // how much of the finest grain a pixel can hold
	// Grain of leather, weave of cloth, year rings of wood: made here, so they stay sharp however near the eye is.
	if (kind == 2) { float g = grain(UV * 420.0) * 0.6 + grain(UV * 910.0) * 0.4, w = grain(UV * 9.0); bump = g * 0.00022 * fine; base *= 0.86 + 0.24 * w + 0.12 * (g - 0.5) * fine; rough = clamp(rough + 0.14 * (g - 0.5) * fine + 0.10 * (w - 0.5), 0.2, 1.0); }
	else if (kind == 9) { vec2 q = UV * 1500.0; float g = 0.5 + 0.25 * (sin(q.x) + sin(q.y)); bump = g * 0.00018 * fine; base *= 0.90 + 0.12 * g * fine + 0.14 * (grain(UV * 14.0) - 0.4); }
	else if (kind == 10) { float s = hash(floor(vPaint.rg * 900.0)); vec2 q = UV * vec2(16.0, 16.0); float a = abs(NORMAL.y) > 0.0 ? 1.0 : 1.0, r = grain(q * vec2(3.0, 34.0) + s * 40.0) * 0.6 + grain(q * vec2(9.0, 90.0) + s * 11.0) * 0.4; base *= 0.74 + 0.46 * r * a; bump = r * 0.0003 * fine; rough = clamp(rough + 0.15 * (r - 0.5), 0.1, 1.0); }
	else if (kind == 3 && torn != vec4(0.0) && torn[(vSpot.z > 0.0 ? 0 : 2) + (vSpot.x > 0.0 ? 1 : 0)] > 0.0 && vStuff.x > 0.87) { // a cut through the side, its cords and its lining bare
		vec2 q = vSpot.yz - vec2(axles.x, vSpot.z > 0.0 ? axles.y : axles.z); float turn = atan(q.y, q.x), wall = (length(q) - tyre.x) / tyre.y, rag = grain(vec2(turn * 26.0, wall * 9.0)), along = turn / 0.62;
		float gap = (abs(wall - 0.58 - 0.10 * sin(turn * 4.0)) - 0.27 * (1.0 - along * along) + 0.10 * (rag - 0.5)) * step(abs(along), 1.0) + step(1.0, abs(along));
		float cords = 0.5 + 0.5 * sin(turn * 210.0); base = gap < -0.05 ? vec3(0.003) : gap < 0.03 ? mix(vec3(0.30, 0.23, 0.13), vec3(0.05), cords) : base * (0.92 + 0.16 * rag); open *= gap < -0.05 ? 0.25 : 1.0;
	}
	else if (kind == 3) base *= 0.92 + 0.16 * grain(vSpot.yz * 60.0 + vSpot.x * 40.0);
	float broad = grain(vSpot.zy * vec2(4.3, 5.1) + vSpot.x * 3.7), spots = grain(vSpot.zy * vec2(31.0, 37.0) + vSpot.x * vec2(29.0, 23.0));
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); float out_ = 1.0 - inside, h = vNow.y, crack = smoothstep(0.62, 0.22, open) * out_;
	if (kind == 1 && inside < 0.5) {
		// Years on the paint: it has faded in clouds, it is scratched, and where water stands and stones hit, the rust comes through.
		base *= 0.94 + 0.12 * broad; float grey = dot(base, vec3(0.30, 0.59, 0.11)); base = mix(base, vec3(grey) * 1.12 + 0.02, age.z * (0.35 + 0.65 * max(wn.y, 0.0)) * (0.55 + 0.45 * broad));
		float low = smoothstep(0.30, -0.45, h), eaten = broad * 0.52 + spots * 0.44 + 0.30 * crack + 0.17 * low, r = smoothstep(1.10 - 0.52 * age.x, 1.19 - 0.52 * age.x, eaten) * step(0.01, age.x);
		float bubble = smoothstep(1.02 - 0.52 * age.x, 1.12 - 0.52 * age.x, eaten) * step(0.01, age.x);
		base = mix(base, base * vec3(0.72, 0.60, 0.50), bubble * 0.7); base = mix(base, mix(vec3(0.115, 0.040, 0.014), vec3(0.24, 0.095, 0.034), spots), r); rough = mix(rough + 0.10 * (spots - 0.4) * age.y + 0.12 * age.y * broad, 0.9, max(r, 0.5 * bubble));
		coat = (1.0 - 0.45 * age.y * (0.6 + 0.8 * broad)) * (1.0 - 0.75 * age.z) * (1.0 - max(r, bubble)); // the lacquer that is left
		// A soft highlight on folded enamel, dull primer only on worn examples.
		// Suppress interpolation over large flat panels by keeping just the crest.
		float relief = (1.0 - smoothstep(5.0, 15.0, -VERTEX.z)) * age.y;
		float lip = smoothstep(0.32, 0.88, UV.y) * relief;
		float pit = smoothstep(0.26, 0.85, -UV.y) * relief;
		float scuff = lip * smoothstep(0.40, 0.78, spots * 0.75 + broad * 0.25) * (1.0 - r);
		base = mix(base * (1.0 - 0.18 * pit), vec3(0.365, 0.304, 0.214), scuff * 0.55);
		rough = clamp(rough + 0.12 * pit + 0.25 * scuff - 0.045 * lip, 0.08, 1.0);
		coat *= 1.0 - 0.77 * scuff;
		if (crust.w > -5.0) { // it climbs in ragged tongues, thins to stains and runs
			float along = vSpot.z + vSpot.x * 1.3, tall = grain(vec2(along * 4.3, vSpot.y * 2.4)) * 0.34 + grain(vec2(along * 17.0, vSpot.y * 9.0)) * 0.26 + grain(vec2(along * 61.0, vSpot.y * 26.0)) * 0.24 + grain(vec2(along * 170.0, vSpot.y * 90.0)) * 0.16, up = crust.w + (tall - 0.45) * 0.66 - vSpot.y;
			float eat = smoothstep(-0.02, 0.07, up) * (0.86 + 0.14 * spots), stain = smoothstep(-0.34, 0.06, up) * 0.42 * (0.35 + 0.65 * grain(vec2(along * 46.0, vSpot.y * 3.0)));
			base = mix(base, base * vec3(0.78, 0.63, 0.49), stain); base = mix(base, crust.rgb * (0.70 + 0.36 * broad + 0.26 * spots), eat); rough = mix(rough, 0.93, max(eat, stain)); coat *= 1.0 - max(eat, stain);
		}
	} else if (kind == 0 && metal > 0.3 && inside < 0.5) { float r = smoothstep(0.95 - 0.40 * age.x, 1.20 - 0.40 * age.x, broad * 0.6 + spots * 0.45 + 0.35 * crack) * step(0.05, age.x); base = mix(base * (0.86 + 0.22 * broad), vec3(0.150, 0.066, 0.030), r); metal *= 1.0 - 0.8 * r; rough = mix(rough + 0.16 * spots * age.y, 0.85, r); }
	// Dust lies on what looks up, gathers in the gaps and dries on the lower half; mud climbs from the sills; the cabin stays clean.
	bool lens = kind >= 4 && kind <= 8 || kind == 11; vec3 dry = mix(dirt_color * 1.9, vec3(0.330, 0.268, 0.190), 0.55);
	float film = (smoothstep(0.30, 0.95, wn.y) * (0.05 + 0.34 * dirt) + smoothstep(0.55, -0.55, h) * (0.04 + 0.40 * dirt)) * (0.40 + 0.85 * broad) * (0.80 + 0.40 * spots) * out_ * (lens ? 0.45 : 1.0);
	float black = 1.0 - smoothstep(0.018, 0.090, dot(base, vec3(0.30, 0.59, 0.11))); film *= (1.0 - 0.80 * black * (1.0 - dirt)) * (0.30 + 0.70 * smoothstep(0.25, 0.75, open)); // new rubber and plastic are washed with the car: black stays black until it has been in the mud
	base = mix(base, dry, clamp(film, 0.0, 0.7)); coat *= 1.0 - clamp(film * 1.8, 0.0, 1.0); rough = mix(rough, 0.92, clamp(film * 1.5, 0.0, 0.85)); metal *= 1.0 - clamp(film * 1.2, 0.0, 0.8);
	base = mix(base, dirt_color * 0.45, crack * (0.30 + 0.45 * dirt) * (lens ? 0.3 : 1.0 - 0.80 * black * (1.0 - dirt)));
	if (kind == 3) base = mix(base, dry * 0.62, (0.22 + 0.55 * dirt) * (0.45 + 0.55 * spots) * (0.55 + 0.45 * (1.0 - open)) * out_);
	vec3 pd = vSpot * vec3(7.3, 9.1, 6.7);
	float nd = 0.5 + 0.25 * sin(pd.x + sin(pd.z * 1.7)) * sin(pd.z + pd.y * 1.3) + 0.25 * sin(pd.y * 2.1 + pd.x * 0.7); nd = nd * 0.62 + 0.38 * spots;
	float line = mix(-0.75, 0.55, dirt), k = clamp(smoothstep(0.0, 1.0, (line - h - (nd - 0.5) * 0.45) * 2.0) * (0.45 + 0.55 * nd) * min(1.0, dirt * 2.2), 0.0, 0.92) * out_;
	base = mix(base, dirt_color * (0.8 + 0.4 * nd), k); rough = mix(rough, 0.96, k); metal *= 1.0 - k; coat *= 1.0 - k;
	if (bump > 0.0) { // a slope from the grain itself
		vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX), r1 = cross(dy, NORMAL), r2 = cross(NORMAL, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2); NORMAL = normalize(max(abs(det), 1e-12) * NORMAL - g);
	}
	vec3 nx = dFdx(NORMAL), ny = dFdy(NORMAL); rough = sqrt(sqrt(clamp(rough * rough * rough * rough + min(0.5 * (dot(nx, nx) + dot(ny, ny)), 0.18), 0.0, 1.0))); // an edge narrower than a pixel does not sparkle
	if (kind == 4 || kind == 5) base *= (kind == 5 ? 0.46 : 0.66) + 0.30 * (sin(vSpot.y * 620.0) * 0.5 + 0.5) * fine2;
	vMetal = coat > 0.0 ? -coat : metal; vBase = base; ALBEDO = base; ROUGHNESS = rough; SPECULAR = 0.0; METALLIC = 0.0;
	wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); vec3 wv = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz);
	float nv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 e = around(base, rough, metal, open, 1.0 - 0.94 * inside, wn, wv, nv) * (1.0 + fill * inside);
	// Lacquer over the colour: the sky, the haze and the dark line of the woods stand in it, clearest where the eye glances along the sheet.
	if (coat > 0.0) {
		float m = 1.0 - nv, F = 0.050 + 0.80 * m * m * m; vec3 d = reflect(-wv, wn); float day = (0.12 + 0.4 * (1.0 - w_night)) * w_gain, cloud = smoothstep(0.40, 0.74, grain(d.xz / (abs(d.y) + 0.32) * 1.7 + 5.0)) * smoothstep(0.06, 0.30, d.y);
		vec3 haze = w_fog / max(dot(w_fog, vec3(0.333)), 1e-4); vec3 c = env(d, 0.03, 0.0) * 1.25 + haze * (0.85 * cloud + 0.55 * smoothstep(0.03, 0.16, d.y) * smoothstep(0.55, 0.16, d.y));
		F *= coat * clamp(open * 1.6 - 0.35, 0.0, 1.0); e = e * (1.0 - 0.6 * F) + day * F * c;
	}
	// Lamps: red burns with the engine and flares with the brakes, the head lamp has its fluted glass, the dials glow at night.
	float clear_ = (1.0 - k) * w_gain;
	if (kind == 11) { // clear glass, ribbed inside, with a bright bowl behind it
		float rib = sin(vSpot.y * 620.0) * fine2; vec3 wide = normalize(wn + vec3(0.0, 0.34 * rib - 0.10, 0.0)); float day = (0.12 + 0.4 * (1.0 - w_night)) * w_gain, m = 1.0 - nv; m *= m;
		e = day * (env(reflect(-wv, wide), 0.22, 0.30) * vec3(0.60, 0.635, 0.64) * (0.80 + 0.20 * rib) * (0.35 + 0.65 * open) + (0.05 + 0.80 * m * m) * env(reflect(-wv, wn), 0.06, 1.0)); e = mix(e, around(dry, 0.9, 0.0, open, 1.0, wn, wv, nv), clamp(0.04 + film + k, 0.0, 0.8)); ALBEDO = vec3(0.07); vBase = ALBEDO;
	}
	if (kind == 4) e += clear_ * step(vNow.z, tail) * vec3(1.0, 0.045, 0.02) * (0.45 * lit.x + 0.9 * lit.y) * 1.7;
	else if (kind == 5) e += clear_ * base * (0.10 + 0.5 * glow.x);
	else if (kind == 6) { vec4 l = lamp[0]; for (int i = 1; i < 6; i++) if (abs(abs(vSpot.x) - lamp[i].x) <= lamp[i].z && abs(vSpot.y - lamp[i].y) <= lamp[i].w) { l = lamp[i]; break; }
		// A deep bowl of mirror behind fluted glass: what is seen in it slides as the eye moves.
		vec2 q = vec2(abs(vSpot.x), vSpot.y) - l.xy, u = q / l.zw; bool disc_ = max(l.z, l.w) < 1.15 * min(l.z, l.w); vec3 vt = transpose(mat3(MODEL_MATRIX)) * wv; vt.x *= sign(vSpot.x);
		float r = disc_ ? length(u) : pow(dot(u * u, u * u), 0.25), rib = sin(q.x * 560.0); vec2 deep = u - clamp(vt.xy / max(vt.z, 0.35), -1.2, 1.2) * min(l.z, l.w) / l.zw * 0.55; float bowl = disc_ ? length(deep) : max(abs(deep.x), abs(deep.y));
		vec3 nb = normalize(vec3(-deep * vec2(0.95, 0.80) + vec2(0.22 * rib, 0.0), 1.0)); nb.x *= sign(vSpot.x); vec3 back = mat3(MODEL_MATRIX) * nb;
		float day = (0.12 + 0.4 * (1.0 - w_night)) * w_gain, bulb = smoothstep(0.30, 0.22, length(deep * vec2(l.z / l.w, 1.0)));
		vec3 mirror_ = env(reflect(-wv, back), 0.12, 0.35) * vec3(0.86, 0.90, 0.90) * mix(1.0, 0.30, smoothstep(0.86, 1.08, bowl)); mirror_ = mix(mirror_, mirror_ * 0.42 + 0.05, bulb);
		mirror_ = mirror_ * 1.2 + vec3(0.20, 0.215, 0.215) * (0.25 + 0.75 * open) * (1.0 - 0.45 * bulb) * mix(1.0, 0.35, smoothstep(0.80, 1.06, bowl));
		e = day * (mirror_ * (0.82 + 0.18 * rib) * smoothstep(1.02, 0.90, r) + (0.05 + 0.95 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 5.0)) * env(reflect(-wv, wn), 0.06, 1.0)); e = mix(e, around(dry, 0.9, 0.0, open, 1.0, wn, wv, dot(NORMAL, VIEW)), clamp(0.10 + film + k, 0.0, 0.8)); ALBEDO = vec3(0.10);
		e += clear_ * vec3(1.0, 0.9, 0.68) * glow.x * (0.5 + 3.0 * smoothstep(0.8, 0.0, r)) * (0.85 + 0.15 * rib); }
	else if (kind == 7) e += w_gain * smoothstep(0.35, 0.8, base.g) * vec3(1.0, 0.72, 0.38) * glow.y;
	else if (kind == 12) e += w_gain * vec3(1.0, 0.26, 0.08) * (0.10 + glow.y);
	else if (kind == 8) e += w_gain * vec3(1.0, 0.82, 0.55) * glow.z * 1.6;
	// The dome lamp's own light on what is near it.
	if (inside > 0.5) { vec3 to = dome - vNow; e += base * open * w_gain * vec3(1.0, 0.78, 0.5) * glow.z * 0.22 / (0.35 + dot(to, to)); }
	if (fill > 0.0) e = mix(e, vec3(dot(e, vec3(0.30, 0.59, 0.11))) * vec3(1.02, 1.0, 0.96), 0.68 * inside); // through the panes the cloth pales
	EMISSION = e;
	W_AIR
}
