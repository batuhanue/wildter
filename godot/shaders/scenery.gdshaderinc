// Scenery of the web game's landscape.ts and fade.ts: instanced models that dissolve by distance.
#include "common.gdshaderinc"
#ifdef CUTOUT
uniform sampler2D albedo : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
#else
uniform sampler2D albedo : source_color, filter_linear_mipmap_anisotropic, repeat_enable, hint_default_white;
#endif
#ifdef BUMP
uniform sampler2D bump : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
#endif
uniform vec3 color = vec3(1.0);
uniform float cut = 0.5;
uniform bool painted = false;
// A mesh on its own carries no per-instance tint.
uniform bool single = false;
uniform vec4 band = vec4(-2.0, -1.0, 100.0, 120.0);
uniform bool invert = false;
// Wind in the upper part of a plant, and the share of each facet's own plane in its light (below 0: none).
uniform float sway = 0.0;
uniform float facet = -1.0;
global uniform vec3 w_car;
global uniform vec3 w_car_way;
varying flat vec2 vFade;
varying vec3 vTint;
void vertex() {
	vec3 origin = MODEL_MATRIX[3].xyz;
	float dist = distance(origin.xz, w_eye.xz);
	vFade = vec2(smoothstep(band.x, band.y, dist), 1.0 - smoothstep(band.z, band.w, dist));
	mat3 m = mat3(MODEL_MATRIX);
	vec3 s2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
	vTint = color * INSTANCE_TINT;
	if (painted) vTint *= w_linear(COLOR.rgb);
	vec3 at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	if (sway > 0.0) {
		float gust = sin(w_time * 1.1 + origin.x * 0.13 + origin.z * 0.09) + 0.4 * sin(w_time * 2.7 + origin.x * 0.7 + VERTEX.x * 3.0);
		at += vec3(0.8, 0.0, 0.45) * gust * VERTEX.y * VERTEX.y * sqrt(s2.y) * sway;
		if (sway > 0.03) { // undergrowth gives way to the truck: it lies down under it and leans off its sides
			vec2 off = origin.xz - w_car.xz, way = w_car_way.xz;
			vec2 p = vec2(off.x * way.y - off.y * way.x, dot(off, way));
			vec2 out_ = p - clamp(p, vec2(-0.92, -2.05), vec2(0.92, 2.05));
			float press = 1.0 - smoothstep(0.0, 0.75, length(out_));
			if (press > 0.0) {
				float lift = max(0.0, at.y - origin.y);
				float side = p.x < 0.0 ? -1.0 : 1.0;
				at.y -= lift * 0.74 * press;
				at.xz += (vec2(way.y, -way.x) * side * 0.75 + way * 0.35) * lift * press;
			}
		}
	}
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz;
	NORMAL = normalize(mat3(VIEW_MATRIX) * (m * (NORMAL / s2)));
#ifdef BUMP
	TANGENT = normalize(mat3(VIEW_MATRIX) * (m * TANGENT));
	BINORMAL = normalize(mat3(VIEW_MATRIX) * (m * BINORMAL));
#endif
	if (vFade.x * vFade.y <= 0.001) POSITION = vec4(3.0, 3.0, 0.5, 1.0);
	else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() {
#ifndef SOLID
	float dithered = vFade.x * vFade.y;
	if (dithered < 0.999) {
		float t = w_dither(FRAGCOORD.xy);
		if (invert ? dithered <= 1.0 - t : dithered <= t) discard;
	}
#endif
	vec4 tx = texture(albedo, UV);
#ifdef CUTOUT
	if (tx.a < cut) discard;
#endif
	vec3 c = tx.rgb * vTint;
#ifdef BUMP
	vec3 b = texture(bump, UV).xyz * 2.0 - 1.0;
	b.z = sqrt(max(0.0, 1.0 - dot(b.xy, b.xy)));
	NORMAL = normalize(TANGENT * b.x + BINORMAL * b.y + NORMAL * b.z);
#endif
	if (facet >= 0.0) {
		vec3 plane = normalize(cross(dFdx(VERTEX), dFdy(VERTEX)));
		NORMAL = normalize(mix(FRONT_FACING ? NORMAL : -NORMAL, dot(plane, VERTEX) > 0.0 ? -plane : plane, facet));
	}
	ALBEDO = c; ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = c * w_hemi(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz));
	FOG = w_haze(-VERTEX.z);
}
void light() {
	DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR / W_PI;
}
