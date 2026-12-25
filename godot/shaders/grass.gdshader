shader_type spatial;
// Meadow grass (grass.ts). One shared lattice mesh per 20 m chunk; where a tuft stands, its height,
// its colour and its lean all come from the world position, so nothing is built while driving.
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled;
#include "common.gdshaderinc"
#include "grid.gdshaderinc"
uniform sampler2D cover : filter_nearest, repeat_disable;
uniform sampler2D uRut : filter_linear, repeat_disable;
global uniform vec4 uRutWin;
global uniform vec4 uPatch;
global uniform vec3 w_car;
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
	// VERTEX: lattice cell (x, z) and corner (y = 0, 1 for the foot, 2 for the tip). UV: rank, blade.
	vec2 origin = MODEL_MATRIX[3].xz;
	uvec2 id = uvec2(ivec2(round(origin / 20.0)) * 128 + ivec2(VERTEX.xz) + 65536);
	vec4 a = hash4(id, 1u);
	vec2 root = origin + (VERTEX.xz + a.xy) * step_;
	float corner = VERTEX.y, rank = UV.x, cov = 0.0;
	float away = distance(root, w_eye.xz);
	float keep = 1.0 - thin_ * clamp((away - 9.0) / 34.0, 0.0, 1.0);
	// From the cheapest question to the dearest: a third to a half of the lattice stands empty.
	bool grows = rank <= keep && away <= reach.y;
	if (grows) {
		cov = textureLod(cover, root / (CELL * float(GRID)) + 0.5, 0.0).r;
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
		vec4 b = hash4(id, 2u), c = hash4(id, 10u + uint(UV.y));
		// Short turf with taller drifts through it, in the colours of the painted meadow.
		float wash = clamp((noise(root * 0.021 + vec2(7.0, 3.0)) - 0.5) / 0.22, 0.0, 1.0);
		float dry = 0.55 * wash + 0.35 * b.x * b.x, shade = (0.86 + 0.22 * noise(root * 0.055)) * (0.76 + 0.36 * b.y);
		float ang = c.x * 6.2831853, r = 0.24 * sqrt(c.y), lift = 0.0;
		vec2 p = root + vec2(cos(ang), sin(ang)) * r;
		float shown = (1.0 - smoothstep(reach.x, reach.y, away)) * (1.0 - smoothstep(keep * 0.8, keep, rank) * step(keep, 0.999));
		float y = groundAt(root) - 0.03;
		vec3 col;
		if (corner > 1.5) {
			vec4 d = hash4(id, 20u + uint(UV.y));
			float tall = clamp((noise(root * 0.09 + vec2(3.0, 40.0)) - 0.44) / 0.2, 0.0, 1.0);
			float h = (0.08 + 0.08 * a.w + 0.36 * tall * (0.55 + 0.45 * b.w)) * (0.7 + 0.3 * cov);
			float lean = (0.15 + 0.45 * d.x) * h, la = ang + d.y - 0.5;
			lift = h * (0.65 + 0.45 * d.z);
			p += vec2(cos(la), sin(la)) * lean;
			col = vec3(0.53 + 0.12 * dry, 0.575 + 0.01 * dry, 0.225 + 0.03 * dry) * shade;
			// Flowers keep company: one kind to a patch, few in between.
			if (UV.y < 1.5 && b.z < 0.012 + 0.16 * clamp((noise(root * 0.05 + vec2(11.0, 29.0)) - 0.52) / 0.12, 0.0, 1.0)) {
				int f = int(clamp((noise(root * 0.013 + vec2(5.0, 17.0)) - 0.35) / 0.3 + 0.25 * (b.w - 0.5), 0.0, 0.999) * 3.0);
				col = f == 0 ? vec3(0.863, 0.780, 0.455) : f == 1 ? vec3(0.902, 0.878, 0.800) : vec3(0.663, 0.545, 0.690);
			}
			vec2 off = p - w_car.xz;
			float press = smoothstep(1.4, 2.7, length(off));
			float rut = rutDepth(p);
			float k = shown * mix(0.2, 1.0, press) * (1.0 - 0.87 * smoothstep(0.004, 0.031, rut));
			// The field bows as a gust runs over it, and the bowed blades catch the light.
			float g = windGust(p, w_time), bow = 0.1 + 0.62 * g + 0.13 * (0.3 + g) * sin(w_time * 3.4 + p.x * 1.9 + p.y * 2.7);
			y += lift * k * (1.0 - 0.42 * bow * bow) - rut;
			p += lift * k * (vec2(0.872, 0.49) * bow + vec2(-0.49, 0.872) * 0.09 * sin(w_time * 5.9 + p.x * 4.1 + p.y * 3.3));
			if (press < 1.0) p += normalize(off + 1e-4) * lift * 0.55 * (1.0 - press) * shown;
			vCol = w_linear(col) * (0.93 + (0.1 + 0.22 * step(0.001, lift)) * g);
		} else {
			col = vec3(0.37 + 0.07 * dry, 0.42 + 0.01 * dry, 0.155 + 0.01 * dry) * shade;
			float w = 0.011 + 0.012 * c.z, face = c.w * W_PI;
			p += vec2(cos(face), sin(face)) * w * (corner * 2.0 - 1.0) * min(3.0, 1.35 / keep) * step(0.001, shown);
			y -= rutDepth(p);
			float g = windGust(p, w_time);
			vCol = w_linear(col) * (0.93 + 0.1 * g);
		}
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
	EMISSION = vCol * w_hemi_sky / W_PI * vStand.x;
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
