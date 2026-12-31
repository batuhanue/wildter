// The Wildter and the other cars: one material for all of a car. What each point is made of comes with the point (tools/godot/art/wildter, tools/godot/art/cars):
// colour and how much sky it sees, how rough, how metallic, what kind of stuff, and which moving part it belongs to.
#include "common.gdshaderinc"
const int HUB = 18, AXLE = 23, LINK = 33; // first of each in the list of parts
uniform vec4 part[141]; // three rows for every part, in the truck's own space
uniform vec4 hubs[4]; // middle of each wheel, how far its tyre is pressed
uniform vec3 feet[4]; // the ground under it
uniform vec3 tyre = vec3(0.24, 0.16, 0.43); // where its wall begins, how high the wall is, the wheel's radius
uniform float twist = 0.0; // of the frame
uniform vec4 torn = vec4(0.0); // tyres with a cut side: the carcass hangs on its rim like a wet sack
uniform vec3 axles = vec3(-0.43, 1.2, -1.2); // the wheels at rest: height, front, rear
uniform float thin = 0.0; // the caster of the shadow stands a little inside the skin it falls on
uniform float dirt = 0.36;
uniform vec3 dirt_color = vec3(0.1441, 0.0976, 0.0513);
uniform vec3 age = vec3(0.15, 0.35, 0.0); // rust, wear of the paint, how much it has faded
uniform vec4 crust = vec4(0.0, 0.0, 0.0, -9.0); // rust and old mud eaten into the lower sheets: its colour, how high it stands
uniform vec2 lit = vec2(0.0); // tail lights, brakes
uniform vec4 glow = vec4(0.0); // head lights, dials, dome lamp, warmth of the cabin's own light
global uniform float w_night;
varying flat vec4 vStuff; // rough, metal, kind, clean
varying vec4 vPaint; // base, sky
varying vec3 vSpot; // where on the truck, with its parts at rest
varying vec3 vNow; // and where now
varying float vMetal; // below nothing: lacquer, and how much of it
varying vec3 vBase;

vec3 go(int b, vec3 p, float w) { vec4 q = vec4(p, w); b *= 3; return vec3(dot(part[b], q), dot(part[b + 1], q), dot(part[b + 2], q)); }
void vertex() {
	vec4 c = floor(CUSTOM0 * 255.0 + 0.5); int b = int(c.w), k = int(c.z);
	vStuff = vec4(CUSTOM0.xy, float(k & 15), float(k >> 4)); vPaint = vec4(w_linear(COLOR.rgb), COLOR.a); vSpot = VERTEX;
	vec3 p = VERTEX, n = NORMAL;
	if (b >= LINK && b < LINK + 8) { // hangs between the body and an axle or the rear window
		int t = b == LINK ? AXLE : b == LINK + 1 ? AXLE + 1 : b == LINK + 2 ? 5 : b == LINK + 3 ? 3 : b; float w = UV.x;
		// A damper does not grow with the wheel's fall: its can rides on the axle, its boot stays under the body, and only the
		// rod between them slides. Springs, arms and shafts go on hanging in proportion.
		if (CUSTOM0.y > 0.99 && CUSTOM0.x < 0.12) w = min(1.0, w / 0.6); // the bright rod: its foot stays in the can
		else if (CUSTOM0.y < 0.01 && abs(CUSTOM0.x - 0.502) < 0.006 && k == 0) w = 1.0; // the painted can
		else if (CUSTOM0.y < 0.01 && k == 16) w = 0.0; // the boot
		p = mix(p, go(t, p, 1.0), w); n = mix(n, go(t, n, 0.0), w);
	} else if (b > 0) { p = go(b, p, 1.0); n = go(b, n, 0.0); }
	if (b >= HUB && b < HUB + 4) {
		if (torn[b - HUB] > 0.0) { // no air: the tread sags off the rim, the sides fold, the lips of the cut stand out
			int i = b - HUB; vec3 at = vec3(hubs[i].xyz), a = vec3(part[b * 3].x, part[b * 3 + 1].x, part[b * 3 + 2].x), r = p - at; float s = dot(r, a); vec3 out_ = r - a * s; float far = length(out_), wall = clamp((far - tyre.x) / tyre.y, 0.0, 1.0);
			vec2 q = vSpot.yz - vec2(axles.x, i < 2 ? axles.y : axles.z); float turn = atan(q.y, q.x), k = torn[i] * wall, lip = (abs(turn) - 0.62) * 7.0;
			p -= out_ / max(far, 0.01) * k * tyre.y * (0.17 + 0.10 * sin(turn * 5.0 + 1.0)) + feet[i] * k * tyre.y * 0.30;
			p += a * sign(s) * torn[i] * (0.045 * sin(turn * 9.0) * wall * (1.0 - wall) * 4.0 + 0.030 * exp(-lip * lip) * wall);
		}
		// The tyre is soft: what would reach below the ground lies flat on it, and the wall above swells sideways, ahead and behind.
		int i = b - HUB; vec3 g = feet[i], a = vec3(part[b * 3].x, part[b * 3 + 1].x, part[b * 3 + 2].x), f = cross(a, g), r = p - hubs[i].xyz;
		float sq = hubs[i].w, s = dot(r, a), h = -dot(r, g), wall = clamp((length(r - a * s) - tyre.x) / tyre.y, 0.0, 1.0), lower = smoothstep(0.05, tyre.z - sq, h);
		p += g * max(0.0, h - tyre.z + sq) + a * s * lower * (2.6 * wall * (1.0 - wall) + 0.35 * wall) * sq * 6.0 + f * dot(r, f) * lower * wall * sq * 0.9;
	} else if (b < AXLE || b >= AXLE + 4 && b < LINK - 1 || b >= LINK + 10) p.xy += vec2(-p.y - 0.2, p.x) * twist * 0.6 * clamp(p.z / 2.5, -0.75, 0.75);
	n = normalize(n); vNow = p; VERTEX = p - n * thin; NORMAL = n;
}
vec3 sky_at(float y) {
	// What stands round the truck colours it: the haze of the hour at the horizon, the sky of the hour above.
	vec3 top = w_sky.rgb / max(dot(w_sky.rgb, vec3(0.333)), 1e-4) * 0.533, horizon = w_fog / max(dot(w_fog, vec3(0.333)), 1e-4) * 0.70, ground = vec3(0.0782, 0.0685, 0.0369);
	vec3 woods = horizon * vec3(0.24, 0.27, 0.20); // hills and trees stand round it: the dark band that draws a car's shape in its paint
	return y > 0.0 ? mix(woods, mix(horizon * 1.12, top, pow(y, 0.55)), smoothstep(0.05, 0.17, y)) : mix(woods, ground, pow(-y, 0.35));
}
vec3 env(vec3 d, float rough, float sun) {
	float w = 0.02 + rough * 0.8; // wider lobe: average over a band of heights
	vec3 c = (sky_at(clamp(d.y - w, -1.0, 1.0)) + 2.0 * sky_at(d.y) + sky_at(clamp(d.y + w, -1.0, 1.0))) * 0.25;
	float s = mix(48.0, 2.0, sqrt(rough));
	return c + sun * vec3(1.0, 0.93, 0.78) * pow(max(0.0, dot(d, normalize(w_sunny.xyz))), s) * 3.0 * (s + 1.0) / 49.0;
}
vec2 dfg(float nv, float rough) {
	vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
	float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
	return vec2(-1.04, 1.04) * a + r.zw;
}
vec3 around(vec3 base, float rough, float metal, float open, float sun, vec3 wn, vec3 wv, float nv) {
	vec3 f0 = mix(vec3(0.04), base, metal), diff = base * (1.0 - metal);
	vec2 ab = dfg(clamp(nv, 0.0, 1.0), rough);
	vec3 single = f0 * ab.x + ab.y;
	float day = (0.12 + 0.4 * (1.0 - w_night)) * w_gain, seen = clamp(pow(open + nv, exp2(-16.0 * rough - 1.0)) - 1.0 + open, 0.0, 1.0);
	return diff * open * (w_hemi(wn) + day * env(wn, 1.0, sun) * (1.0 - max(single.r, max(single.g, single.b)))) + day * seen * env(reflect(-wv, wn), rough, sun) * single;
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN;
	DIFFUSE_LIGHT += e / W_PI * (1.0 - max(vMetal, 0.0));
	if (e.r + e.g + e.b > 0.0) {
		SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, mix(vec3(0.04), vBase, max(vMetal, 0.0)), ROUGHNESS);
		if (vMetal < 0.0) SPECULAR_LIGHT -= e * vMetal * w_ggx(NORMAL, LIGHT, VIEW, vec3(0.05), 0.16);
	}
}
