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
uniform vec2 reach = vec2(42.0, 62.0);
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
	uvec2 id = uvec2(ivec2(round(origin / 20.0)) * 32 + ivec2(VERTEX.xz) + 65536);
	vec4 a = hash4(id, 1u);
	vec2 root = origin + (VERTEX.xz + a.xy) * 0.625;
	float cov = texture(cover, root / (CELL * float(GRID)) + 0.5).r;
	float corner = VERTEX.y, rank = UV.x;
	float away = distance(root, w_eye.xz);
	float keep = 1.0 - 0.72 * clamp((away - 14.0) / 44.0, 0.0, 1.0);
	if (a.z >= cov || rank > keep || away > reach.y) {
		POSITION = vec4(3.0, 3.0, 0.5, 1.0); VERTEX = vec3(0.0); vCol = vec3(0.0);
	} else {
		vec4 b = hash4(id, 2u), c = hash4(id, 10u + uint(UV.y)), d = hash4(id, 20u + uint(UV.y));
		float h = (0.28 + 0.48 * a.w) * (0.78 + 0.44 * cov);
		float dry = b.x * b.x, shade = 0.86 + 0.28 * b.y;
		float ang = c.x * 6.2831853, r = 0.14 * sqrt(c.y), w = 0.022 + 0.022 * c.z, face = c.w * W_PI;
		float lean = (0.12 + 0.28 * d.x) * h, la = ang + d.y - 0.5, lift = 0.0;
		vec2 p = root + vec2(cos(ang), sin(ang)) * r;
		vec3 col = vec3(0.32 + 0.11 * dry, 0.47 + 0.04 * dry, 0.17 + 0.04 * dry) * shade;
		if (corner > 1.5) {
			lift = h * (0.65 + 0.45 * d.z);
			p += vec2(cos(la), sin(la)) * lean;
			col = vec3(0.49 + 0.19 * dry, 0.66 + 0.04 * dry, 0.26 + 0.07 * dry) * shade;
			if (b.z < 0.11 && UV.y < 2.5) {
				int f = int(b.w * 4.0);
				col = f == 0 ? vec3(0.890, 0.784, 0.310) : f == 1 ? vec3(0.910, 0.894, 0.839) : f == 2 ? vec3(0.573, 0.467, 0.761) : vec3(0.851, 0.541, 0.298);
			}
		}
		float y = groundAt(root) - 0.03;
		float shown = (1.0 - smoothstep(reach.x, reach.y, away)) * (1.0 - smoothstep(keep * 0.8, keep, rank) * step(keep, 0.999));
		if (corner < 1.5) p += vec2(cos(face), sin(face)) * w * (corner * 2.0 - 1.0) * min(2.2, 1.0 / sqrt(keep)) * step(0.001, shown);
		vec2 off = p - w_car.xz;
		float press = smoothstep(1.4, 2.7, length(off)), rut = rutDepth(p);
		float k = shown * mix(0.2, 1.0, press) * (1.0 - 0.87 * smoothstep(0.004, 0.031, rut));
		float gust = sin(w_time * 1.7 + p.x * 0.27 + p.y * 0.16) + 0.45 * sin(w_time * 3.1 + p.x * 0.71 - p.y * 0.43);
		y += lift * k - rut;
		p += lift * k * vec2(0.16, 0.09) * gust + normalize(off + 1e-4) * lift * 0.55 * (1.0 - press) * shown;
		vCol = w_linear(col);
		VERTEX = (VIEW_MATRIX * vec4(p.x, y, p.y, 1.0)).xyz;
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0); // both faces are lit like the ground
	ALBEDO = vCol; ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = vCol * w_hemi_sky / W_PI;
	FOG = w_haze(-VERTEX.z);
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * (LIGHT_IS_DIRECTIONAL ? 1.0 : ATTENUATION) * LIGHT_COLOR / W_PI; } // takes no sun shadow
