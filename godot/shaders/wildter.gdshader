shader_type spatial;
render_mode cull_back,ambient_light_disabled;
#include "wildter.gdshaderinc"
uniform vec4 lamp[6]; // the head lamps of one side: middle (x, y), half width, half height
uniform vec3 dome = vec3(0.0, 1.0, -0.7);
uniform float tail = -1.9; // red glass behind this burns
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y); }
void fragment() {
	int kind = int(vStuff.z + 0.5); vec3 base = vPaint.rgb; float rough = vStuff.x, metal = vStuff.y, open = vPaint.a, inside = vStuff.w, bump = 0.0;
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
	else if (kind == 1) rough += 0.05 * (grain(vSpot.xz * 7.0 + vSpot.y * 5.0) - 0.5);
	// Mud climbs from the sills; the cabin stays clean.
	vec3 pd = vSpot * vec3(7.3, 9.1, 6.7); float h = vNow.y;
	float nd = 0.5 + 0.25 * sin(pd.x + sin(pd.z * 1.7)) * sin(pd.z + pd.y * 1.3) + 0.25 * sin(pd.y * 2.1 + pd.x * 0.7); nd = nd * 0.75 + 0.25 * grain(vSpot.zy * 38.0 + vSpot.x * 21.0);
	float line = mix(-0.75, 0.55, dirt), k = clamp(smoothstep(0.0, 1.0, (line - h - (nd - 0.5) * 0.45) * 2.0) * (0.45 + 0.55 * nd) * min(1.0, dirt * 2.2), 0.0, 0.92) * (1.0 - inside);
	base = mix(base, dirt_color * (0.8 + 0.4 * nd), k); rough = mix(rough, 0.96, k); metal *= 1.0 - k;
	if (bump > 0.0) { // a slope from the grain itself
		vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX), r1 = cross(dy, NORMAL), r2 = cross(NORMAL, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2); NORMAL = normalize(max(abs(det), 1e-12) * NORMAL - g);
	}
	vMetal = metal; vBase = base; ALBEDO = base; ROUGHNESS = rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz), wv = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz);
	vec3 e = around(base, rough, metal, open, 1.0 - 0.94 * inside, wn, wv, dot(NORMAL, VIEW));
	// Lamps: red burns with the engine and flares with the brakes, the head lamp has its fluted glass, the dials glow at night.
	float clear_ = (1.0 - k) * w_gain;
	if (kind == 4) e += clear_ * step(vNow.z, tail) * vec3(1.0, 0.045, 0.02) * (0.45 * lit.x + 0.9 * lit.y) * 1.7;
	else if (kind == 5) e += clear_ * base * (0.10 + 0.5 * glow.x);
	else if (kind == 6) { vec4 l = lamp[0]; for (int i = 1; i < 6; i++) if (abs(abs(vSpot.x) - lamp[i].x) <= lamp[i].z && abs(vSpot.y - lamp[i].y) <= lamp[i].w) { l = lamp[i]; break; }
		vec2 q = vec2(abs(vSpot.x), vSpot.y) - l.xy, u = abs(q) / l.zw; float r = max(l.z, l.w) < 1.15 * min(l.z, l.w) ? length(u) : pow(dot(u * u, u * u), 0.25), rib = 0.5 + 0.5 * sin(q.x * 520.0); e = mix(e, e * (0.55 + 0.5 * rib), 0.6 * step(r, 0.9)); e *= 0.55 + 0.45 * smoothstep(0.95, 0.2, r); e += clear_ * vec3(1.0, 0.9, 0.68) * glow.x * (0.5 + 3.0 * smoothstep(0.8, 0.0, r)) * (0.7 + 0.3 * rib); }
	else if (kind == 7) e += w_gain * smoothstep(0.35, 0.8, base.g) * vec3(1.0, 0.72, 0.38) * glow.y;
	else if (kind == 12) e += w_gain * vec3(1.0, 0.26, 0.08) * (0.10 + glow.y);
	else if (kind == 8) e += w_gain * vec3(1.0, 0.82, 0.55) * glow.z * 1.6;
	// The dome lamp's own light on what is near it.
	if (inside > 0.5) { vec3 to = dome - vNow; e += base * open * w_gain * vec3(1.0, 0.78, 0.5) * glow.z * 0.22 / (0.35 + dot(to, to)); }
	EMISSION = e;
	W_AIR
}
