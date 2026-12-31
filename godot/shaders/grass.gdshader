shader_type spatial;
// Meadow grass (grass.ts). One shared lattice mesh per 20 m chunk; where a tuft stands, its height,
// its colour and its lean all come from the world position, so nothing is built while driving.
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled;
#include "common.gdshaderinc"
#include "grid.gdshaderinc"
uniform sampler2D cover : filter_linear, repeat_disable;
uniform sampler2D uRut : filter_linear, repeat_disable;
global uniform vec4 uRutWin;
global uniform vec4 uPatch;
global uniform vec3 w_car;
global uniform vec4 w_lens; // a filmed close look: from here to there (x, z) nothing stands in the way
// Trodden ground round the player's roof and camp: 16 m each, side by side in one small picture.
global uniform vec4 w_yards;
uniform sampler2D yard : filter_nearest, repeat_disable;
uniform vec2 reach = vec2(34.0, 56.0);
uniform float step_ = 0.2985;
uniform float thin_ = 0.8;
uniform sampler2D uNoise : filter_linear_mipmap, repeat_enable;
float noise(vec2 p) { return textureLod(uNoise, p / 64.0, 0.0).r; }
float rutSample(vec2 p){
 vec2 uv=(p-uRutWin.xy)/uRutWin.z;
 if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
 float fade=1.-smoothstep(.43,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 return (textureLod(uRut,uv,0.0).r*.5-.16)*fade;
}
float rutDepth(vec2 p){
 float e=min(min(p.x-uPatch.x,uPatch.z-p.x),min(p.y-uPatch.y,uPatch.w-p.y));
 return rutSample(p)*smoothstep(0.,6.,e);
}
varying vec3 vCol;
varying vec2 vStand; // how much sky and how much sun its place gets
uniform sampler2D uOcc : filter_linear, repeat_disable;
uniform sampler2D uTops : filter_linear, repeat_disable;
uniform float uShade = 58.0;
vec4 hash4(uvec2 c, uint k) {
	uvec3 v = uvec3(c, k) * 1664525u + 1013904223u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
	uint w = v.x ^ (v.y << 7u) ^ (v.z >> 5u);
	return vec4(uvec4(v, w) & uvec4(0xffffu)) / 65536.0;
}
void vertex() {
	// VERTEX: lattice cell (x, z) and corner (y = 0, 1 for the foot, 2 for the tip, 3 4 half way). UV: rank, blade.
	vec2 origin = MODEL_MATRIX[3].xz;
	uvec2 id = uvec2(ivec2(round(origin / 20.0)) * 128 + ivec2(VERTEX.xz) + 65536);
	vec4 a = hash4(id, 1u);
	vec2 root = origin + (VERTEX.xz + a.xy) * step_;
	float corner = VERTEX.y, rank = UV.x, cov = 0.0;
	float flower = corner - 5.;
	if (flower >= 0.) corner = 2.;
	float away = distance(root, w_eye.xz);
	float keep = 1.0 - thin_ * clamp((away - 9.0) / 34.0, 0.0, 1.0);
	// From the cheapest question to the dearest: a third to a half of the lattice stands empty.
	// The last three blades of a tuft stand only at one's feet (GRASS_CLOSE in land.gd).
	float extra = UV.y > 4.5 ? 1.0 - smoothstep(4.0, 7.3, away) : 1.0;
	bool grows = (flower < 0. || away < 17.4) && rank <= keep && away <= reach.y && extra > 0.0;
	if (grows) {
		cov = min(1.0, textureLod(cover, root / (CELL * float(GRID)) + 0.5, 0.0).r * 2.65);
		grows = a.z < cov;
		if (grows) {
			vec2 roof = root - w_yards.xy, camp = root - w_yards.zw;
			if (max(abs(roof.x), abs(roof.y)) < 8.0) cov *= 1.0 - textureLod(yard, vec2((roof.x + 8.0) / 32.0, (roof.y + 8.0) / 16.0), 0.0).r;
			if (max(abs(camp.x), abs(camp.y)) < 8.0) cov *= 1.0 - textureLod(yard, vec2((camp.x + 24.0) / 32.0, (camp.y + 8.0) / 16.0), 0.0).r;
			grows = a.z < cov;
		}
	}
	// Worn earth, as painted by the ground shader, keeps only a few tufts.
	if (grows) grows = a.z < cov * (1.0 - 0.88 * clamp((noise(root * 0.16 + vec2(21.0, 4.0)) - 0.68) / 0.05, 0.0, 1.0));
	if (!grows) {
		POSITION = vec4(3.0, 3.0, 0.5, 1.0); VERTEX = vec3(0.0); vCol = vec3(0.0); vStand = vec2(1.0);
	} else {
		// A blade: two feet, two points half way up, one tip (corners 0 1, 3 4, 2). Far blades have no middle.
		vec4 b = hash4(id, 2u), c = hash4(id, 10u + uint(UV.y)), d = hash4(id, 20u + uint(UV.y));
		// Drifts of tall grass through a shorter, thick sward, in the colours of the painted meadow.
		float wash = clamp((noise(root * 0.021 + vec2(7.0, 3.0)) - 0.5) / 0.22, 0.0, 1.0), patch_ = noise(root * 0.055);
		float dry = clamp(0.5 * wash + 0.5 * b.x * b.x - 0.1 + 0.55 * step(0.93, d.w), 0.0, 1.0), shade = (0.84 + 0.26 * patch_) * (0.82 + 0.3 * c.w);
		float ang = c.x * 6.2831853, t = corner < 1.5 ? 0.0 : corner < 2.5 ? 1.0 : 0.56, side = corner == 2.0 ? 0.0 : corner == 0.0 || corner == 3.0 ? -1.0 : 1.0;
		vec2 p = root + vec2(cos(ang), sin(ang)) * 0.17 * sqrt(c.y);
		float shown = (1.0 - smoothstep(reach.x, reach.y, away)) * (1.0 - smoothstep(keep * 0.8, keep, rank) * step(keep, 0.999)) * extra;
		float y = groundAt(root) - 0.03;
		float tall = clamp((noise(root * 0.09 + vec2(3.0, 40.0)) - 0.42) / 0.24, 0.0, 1.0);
		float h = (0.120 + 0.12 * a.w * a.w + 0.05 * patch_ + 0.25 * tall * (0.45 + 0.55 * b.w)) * (0.62 + 0.38 * cov) * (0.62 + 0.55 * d.z);
		// Keep open patches short and let taller tufts form groups.
		h *= mix(.72, 1.16, smoothstep(.30, .65, patch_));
		bool stem = rank < .32 && UV.y == 0.;
		float mixSeed = .66 * noise(root * .11 + vec2(11.,29.)) + .34 * b.z;
		if (stem) h = max(h, (mixSeed >= .62 ? .34 : .26) + .18 * b.w + .12 * tall);
		float la = ang + (d.y - 0.5) * 1.6; vec2 to = vec2(cos(la), sin(la));
		float lean = (stem ? .14 : .18 + .62 * d.x) * h, g = windGust(p, w_time);
		// Deep and cool at the foot, light and warm at the tip, and brighter on the side that leans to the sun.
		vec3 foot = mix(vec3(0.14, 0.39, 0.30), vec3(0.35, 0.42, 0.23), dry);
		vec3 top = mix(vec3(0.62, 0.83, 0.38), vec3(0.89, 0.80, 0.40), dry);
		vec3 col = mix(foot, top, t) * shade * (1.0 + 0.16 * t * dot(to, w_sunny.xz));
		if (t > 0.0) {
			vec2 off = p - w_car.xz;
			float press = smoothstep(1.4, 2.7, length(off)), rut = rutDepth(p);
			if (w_lens.x < 1e5) shown *= smoothstep(0.35, 1.05, segment(p, w_lens));
			float k = shown * mix(0.2, 1.0, press) * (1.0 - 0.87 * smoothstep(0.004, 0.031, rut)), lift = h * k;
			// The field bows as a gust runs over it, and the bowed blades catch the light.
			float bow = 0.1 + 0.62 * g + 0.13 * (0.3 + g) * sin(w_time * 3.4 + p.x * 1.9 + p.y * 2.7), arch = t * t;
			y += lift * t * (1.16 - 0.16 * t) * (1.0 - 0.42 * bow * bow * t) - rut;
			p += to * lean * arch * k + lift * arch * (vec2(0.872, 0.49) * bow + vec2(-0.49, 0.872) * 0.09 * sin(w_time * 5.9 + p.x * 4.1 + p.y * 3.3));
			if (press < 1.0) p += normalize(off + 1e-4) * h * 0.55 * t * (1.0 - press) * shown;
			// The petal fan follows the exact tip position. Fade before the close mesh ends.
			if (flower >= 0.) {
				float near = 1.-smoothstep(13.,17.,away), big = 1.+.04*min(away,13.);
				float radius = (.041+.029*c.w)*k*near*big;
				float angle = ang + (flower-1.) * W_PI / 6.;
				float rim = step(.5,flower) * mix(.73,1.,mod(flower,2.));
				p += vec2(cos(angle),sin(angle))*radius*rim;
				y += radius*rim*(.23+.44*sin(angle));
				vec3 petals = mixSeed < .37 ? vec3(1.,.94,.82) : mixSeed < .49 ? vec3(1.,.76,.12) : mixSeed < .62 ? vec3(1.,.50,.66) : vec3(.80,.55,1.);
				col = flower == 0. ? vec3(.99,.59,.10) : petals*1.19;
				// Lupins: the same fan folded into a spike that faces the eye, violet below and pale at the tip.
				if (mixSeed >= .62 && rank < .32) {
					p -= vec2(cos(angle),sin(angle))*radius*rim; y -= radius*rim*(.23+.44*sin(angle));
					float lv = flower/12., len = (.21+.14*c.w)*k*near;
					vec2 across = normalize(vec2(w_eye.z-root.y, root.x-w_eye.x)+1e-4);
					p += across*(.008+.027*sin(3.14159*pow(lv,.7)))*k*near*big*(mod(flower,2.)*2.-1.)*step(.5,flower);
					y += len*(1.-lv);
					col = mix(vec3(.50,.34,.96), vec3(.95,.80,1.), pow(1.-lv,1.6))*(.92+.16*mod(flower,2.));
				}
			} else
			if (corner == 2.0 && UV.y < 1.5 && b.z < 0.012 + 0.16 * clamp((noise(root * 0.05 + vec2(11.0, 29.0)) - 0.52) / 0.12, 0.0, 1.0)) {
				int f = int(clamp((noise(root * 0.013 + vec2(5.0, 17.0)) - 0.35) / 0.3 + 0.25 * (b.w - 0.5), 0.0, 0.999) * 3.0);
				col = f == 0 ? vec3(0.900, 0.780, 0.360) : f == 1 ? vec3(0.930, 0.905, 0.830) : vec3(0.823, 0.629, 0.878);
			}
			vCol = w_linear(col) * (0.93 + (0.1 + 0.22 * t) * g);
		} else {
			y -= rutDepth(p);
			vCol = w_linear(col) * (0.93 + 0.1 * g);
		}
		// Blades stand edge to edge with the eye less often than chance would have it, so none thins to a hair.
		float w = (0.0106 + 0.0099 * c.z) * (0.7 + 1.5 * h) * min(2.6, 1.3 / keep) * step(0.001, shown), face = c.w * W_PI;
		vec2 broad = vec2(cos(face), sin(face)), eye = normalize(root - w_eye.xz + 1e-4);
		broad = normalize(broad + vec2(-eye.y, eye.x) * sign(dot(broad, vec2(-eye.y, eye.x)) + 1e-4) * 0.7);
		p += broad * w * side * (t > 0.0 ? 0.86 : 1.0);
		vStand = vec2(textureLod(uOcc, root / 2880.0 + 0.5, 0.0).r, 1.0);
		if (away > uShade * 0.86 && w_sunny.y > 0.03) { // beyond the engine's shadow: as farShade in ground.gdshaderinc
			float l = max(length(w_sunny.xz), 0.05), rise = w_sunny.y / l;
			for (int i = 0; i < 4; i++) {
				float t = min(3.0 + float(i) * 5.5, 22.0) / max(rise, 0.62);
				vStand.y = min(vStand.y, 1.0 - smoothstep(-0.6, 2.2, textureLod(uTops, (root + w_sunny.xz / l * t) / 2880.0 + 0.5, 0.0).r * 51.0 - t * rise));
				if (vStand.y <= 0.0) break; // min() of values in [0, 1]: from here on it stays 0
			}
			vStand.y = mix(1.0, vStand.y, smoothstep(uShade * 0.86, uShade, away));
		}
		VERTEX = (VIEW_MATRIX * vec4(p.x, y, p.y, 1.0)).xyz;
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0); // both faces are lit like the ground
	ALBEDO = vCol; ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = vCol * w_hemi_sky / W_PI * vStand.x * vec3(1.12,1.22,1.04);
	W_AIR
	w_shade *= vStand.y;
}
void light() {
	if (ATTENUATION > 0.0) {
		vec3 sun = ATTENUATION * W_SUN * (1.0 / W_PI);
		DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * sun;
		if (dot(VIEW, LIGHT) < 0.0) DIFFUSE_LIGHT += leafThrough(ALBEDO, VIEW, LIGHT) * 0.6 / max(ALBEDO, vec3(0.001)) * sun;
	}
}
