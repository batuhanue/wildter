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
// Vertex-only meshes have no colour map. Sampling the 1px fallback with
// anisotropic filtering can return black for their packed material UVs.
uniform bool has_albedo = false;
// A mesh on its own carries no per-instance tint.
uniform bool single = false;
uniform vec4 band = vec4(-2.0, -1.0, 100.0, 120.0);
uniform bool invert = false;
// Wind in the upper part of a plant, and the share of each facet's own plane in its light (below 0: none).
uniform float sway = 0.0;
uniform float facet = -1.0;
// 1: panes marked in the uv channel, 2: panes told by their colour, 3: loose cloth (fade.ts).
uniform int life = 0;
global uniform vec2 w_homes;
global uniform vec3 w_car;
global uniform vec3 w_car_way;
global uniform vec4 w_lens; // see grass.gdshader
varying flat vec4 vFade; // z: a pane, w: whose
varying vec3 vTint;
// Plaster, wood or stone (tools/godot/art/skins.mjs): a relief laid along the grain of every facet near the eye.
uniform bool grain = false; // only my own models carry it; a tree's UV points into its picture
uniform sampler2DArray uSkins : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray uFinish : filter_linear_mipmap_anisotropic, repeat_enable;
varying flat float vSkin; // 1 plaster, 2 wood, 3 stone, 4 iron, 0 none
varying vec2 vGrain; // metres along and across the grain; on glass, where in its window
varying float vFoot; // the lowest part of a thing sees less of the sky
void vertex() {
	vec3 origin = MODEL_MATRIX[3].xyz;
	float dist = distance(origin.xz, w_eye.xz);
	vFade = vec4(smoothstep(band.x, band.y, dist), 1.0 - smoothstep(band.z, band.w, dist), 0.0, 0.0);
	if (vFade.x * vFade.y <= 0.001) {
		vTint = vec3(0.0); vFoot = 1.0; vSkin = 0.0; vGrain = vec2(0.0); VERTEX = vec3(0.0); NORMAL = vec3(0.0, 1.0, 0.0);
#ifdef BUMP
		TANGENT = vec3(1.0, 0.0, 0.0); BINORMAL = vec3(0.0, 0.0, 1.0);
#endif
		POSITION = vec4(3.0, 3.0, 0.5, 1.0);
	} else {
		if (life == 1 || life == 2) {
			vFade.w = fract(sin(dot(floor(origin.xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
			if (life == 2) vFade.z = abs(NORMAL.y) < 0.3 ? 1.0 : 0.0;
			else if (UV.x >= 2.0 && UV.x < 3.5) { vFade.z = 1.0; vFade.w = UV.x > 3.45 ? 0.05 : fract(vFade.w + fract(UV.x) * 2.0); } // a lamp, unlike a window, burns all night
		}
		vSkin = grain && dist < 75.0 ? (abs(UV.x - 1.25) < 0.002 ? 4.0 : (UV.x > 0.2 && UV.x < 0.8 ? round(UV.x * 4.0) : 0.0)) : 0.0; vGrain = UV2;
		mat3 m = mat3(MODEL_MATRIX);
		vec3 s2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
		vTint = color;
		if (painted) vTint *= w_linear(COLOR.rgb) * (UV.y >= 2.0 ? vec3(1.0) : INSTANCE_TINT); // glass, tyres and lamps keep their own colour
		else vTint *= INSTANCE_TINT;
		float tall = sqrt(s2.y);
		vFoot = mix(mix(0.8, 0.5, smoothstep(0.7, 2.2, tall)), 1.0, smoothstep(-0.05, 1.0, VERTEX.y * tall / min(1.5, tall * 0.7)));
		vec3 at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
		if (sway > 0.03) {
			if (VERTEX.y != 0.0) at += windLean(VERTEX, origin, tall, w_time, sway);
			if (w_lens.x < 1e5) at = mix(origin - vec3(0.0, 0.2, 0.0), at, smoothstep(0.55, 1.35, segment(origin.xz, w_lens)));
			// undergrowth gives way to the truck: it lies down under it and leans off its sides
			vec2 off = origin.xz - w_car.xz;
			if (dot(off, off) < 9.2 && at.y > origin.y) {
				vec2 way = w_car_way.xz;
				vec2 p = vec2(off.x * way.y - off.y * way.x, dot(off, way));
				vec2 out_ = p - clamp(p, vec2(-0.92, -2.05), vec2(0.92, 2.05));
				float press = 1.0 - smoothstep(0.0, 0.75, length(out_));
				if (press > 0.0) {
					float lift = at.y - origin.y;
					float side = p.x < 0.0 ? -1.0 : 1.0;
					at.y -= lift * 0.74 * press;
					at.xz += (vec2(way.y, -way.x) * side * 0.75 + way * 0.35) * lift * press;
				}
			}
		} else if (sway > 0.0) {
			at += windTree(VERTEX, origin, tall, w_time, sway, CUSTOM0);
		}
		if (life == 3 && UV.x >= 4.0) at += vec3(0.8, 0.1, 0.45) * (sin(w_time * 2.1 + at.x * 1.3 + at.z * 0.9) + 0.5 * sin(w_time * 5.3 + at.x * 3.1 - at.y * 2.0)) * (UV.x - 4.0) * (0.07 + 0.16 * windGust(at.xz, w_time));
		VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz;
		NORMAL = normalize(mat3(VIEW_MATRIX) * (m * (NORMAL / s2)));
#ifdef BUMP
		TANGENT = normalize(mat3(VIEW_MATRIX) * (m * TANGENT));
		BINORMAL = normalize(mat3(VIEW_MATRIX) * (m * BINORMAL));
#endif
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
}
void fragment() {
#ifndef SOLID
	float dithered = vFade.x * vFade.y;
	if (dithered < 0.999) {
		float t = w_dither(FRAGCOORD.xy);
		if (invert ? dithered <= 1.0 - t : dithered <= t) discard;
	}
#endif
	vec4 tx = has_albedo ? texture(albedo, UV) : vec4(1.0);
#ifdef CUTOUT
	if (tx.a < cut) discard;
#endif
	vec3 c = tx.rgb * vTint;
	if (sway > 0.0) {
		// Shift olive foliage towards pine and sage while preserving bark and petals.
		float foliage = smoothstep(0.72, 1.06, c.g / max(c.r, 0.001)) * smoothstep(0.0, 0.56, 1.0 - c.b / max(c.g, 0.001));
		vec3 leaf = vec3(c.r * 0.80, c.g * 1.22, c.b + c.g * 0.32);
		c = mix(c, leaf, foliage);
	}
#ifdef BUMP
	vec3 b = texture(bump, UV).xyz * 2.0 - 1.0;
	b.z = sqrt(max(0.0, 1.0 - dot(b.xy, b.xy)));
	NORMAL = normalize(TANGENT * b.x + BINORMAL * b.y + NORMAL * b.z);
#endif
	float rough = 1.0, skylight = 1.0, metal = 0.0;
	if (vSkin > 0.5) {
		vec2 q = vGrain * (vSkin < 1.5 ? vec2(0.417) : vSkin < 2.5 ? vec2(0.5, 2.0) : vSkin < 3.5 ? vec2(0.83) : vec2(2.5));
		vec3 rel = texture(uSkins, vec3(q, vSkin - 1.0)).rgb; rel.xy = rel.xy * 2.0 - 1.0;
		float near = 1.0 - smoothstep(30.0, 75.0, -VERTEX.z);
		c *= mix(1.0, rel.z * 1.992, near);
		vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX); vec2 gx = dFdx(vGrain), gy = dFdy(vGrain); float turn = gx.x * gy.y - gy.x * gx.y;
		if (abs(turn) > 1e-12) {
			vec3 along = (dx * gy.y - dy * gx.y) / turn, over = (dy * gx.x - dx * gy.x) / turn;
			NORMAL = normalize(NORMAL + (normalize(along + 1e-9) * rel.x + normalize(over + 1e-9) * rel.y) * near * (vSkin < 1.5 ? 1.15 : 0.8));
		}
		// Recesses collect cool dust. Abraded high points catch warm afternoon light.
		vec4 finish = texture(uFinish, vec3(q, vSkin - 1.0));
		float ridge = (finish.a * 2.0 - 1.0) * near;
		skylight = mix(1.0, finish.r, near);
		metal = finish.b * near;
		rough = mix(1.0, clamp(finish.g, 0.28, 1.0), near);
		c *= vec3(1.0) + max(ridge, 0.0) * vec3(0.135, 0.104, 0.067) + min(ridge, 0.0) * vec3(0.105, 0.068, 0.036);
	} else if (vFade.z > 0.5 && life == 1 && UV.x < 3.45 && vGrain.x + vGrain.y > 0.0) { // curtains, drawn back to either side, and a short one over the top
		float side = abs(vGrain.x - 0.5) * 2.0, own = fract(vFade.w * 13.0), hem = 0.50 + 0.22 * own + 0.16 * abs(vGrain.y - 0.42), fold = 0.5 + 0.5 * sin(vGrain.x * 74.0 + sin(vGrain.y * 5.0));
		float cloth = max(smoothstep(hem, hem + 0.02, side), smoothstep(0.83, 0.85, vGrain.y + 0.02 * sin(vGrain.x * 40.0))) * step(own, 0.8);
		c = mix(c, mix(vec3(0.34, 0.29, 0.21), vec3(0.36, 0.20, 0.15), step(0.6, own)) * (0.35 + 0.65 * fold), cloth);
	}
	if (facet >= 0.0) {
		vec3 plane = normalize(cross(dFdx(VERTEX), dFdy(VERTEX)));
		NORMAL = normalize(mix(FRONT_FACING ? NORMAL : -NORMAL, dot(plane, VERTEX) > 0.0 ? -plane : plane, facet));
	}
	if (vFade.z > 0.5 && life == 1) rough = 0.13; // panes flash when the sun stands right
	ALBEDO = c; ROUGHNESS = rough; METALLIC = metal; SPECULAR = 0.0;
	vec3 worldN = mat3(INV_VIEW_MATRIX) * NORMAL;
	EMISSION = c * vFoot * skylight * w_hemi(worldN);
	if (metal > 0.01) {
		vec3 reflected = reflect(-VIEW, NORMAL);
		vec3 env = w_hemi(mat3(INV_VIEW_MATRIX) * reflected);
		EMISSION = mix(EMISSION, env * skylight * (c + vec3(0.042)), metal);
	}
	if (vFade.z > 0.5 && life == 1) { // glass: the sky and the far wood stand in it, clearer the flatter one looks; no two panes hang quite true
		vec3 n = normalize(worldN + 0.05 * vec3(sin(vFade.w * 40.0), 0.7 * sin(vFade.w * 71.0), cos(vFade.w * 53.0)));
		vec3 v = normalize((INV_VIEW_MATRIX * vec4(-VERTEX, 0.0)).xyz), r = reflect(-v, n);
		float f = 1.0 - clamp(dot(n, v), 0.0, 1.0); f = 0.07 + 0.93 * f * f * f * f;
		vec3 seen = mix(w_hemi_ground * 0.028, mix(w_fog, w_sky.rgb, smoothstep(0.12, 0.6, r.y)), smoothstep(0.04, 0.16, r.y + 0.05 * sin(r.x * 23.0 + vFade.w * 9.0)));
		EMISSION = mix(EMISSION, seen, f);
	}
	if (vFade.z > 0.5 && w_homes.y > 0.0) { // each home and each window goes dark at its own hour
		float pane = life == 1 ? 1.0 : smoothstep(1.38, 1.5, tx.b / max(tx.r, 0.004)) * smoothstep(1.03, 1.1, tx.b / max(tx.g, 0.004)) * smoothstep(0.018, 0.024, tx.b) * (1.0 - smoothstep(0.13, 0.17, tx.b));
		EMISSION += vec3(1.0, 0.56, 0.19) * 1.3 * pane * w_homes.y * w_gain * (1.0 - smoothstep(w_homes.x - 0.02, w_homes.x + 0.02, vFade.w)) * (0.75 + 0.5 * fract(vFade.w * 7.0));
	}
	W_AIR
}
void light() {
	if (ATTENUATION > 0.0) {
		vec3 sun = ATTENUATION * W_SUN * (1.0 / W_PI);
		DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * sun;
		if (ROUGHNESS < 0.99) SPECULAR_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * sun * min(W_PI * w_ggx(NORMAL, LIGHT, VIEW, mix(vec3(0.04), ALBEDO + vec3(0.04), METALLIC), ROUGHNESS), vec3(1.2)); // a grazing board may shine, not glare
	}
	// Leaves between the eye and the sun light up from within, each facet by the way it turns. A crown stands in its own
	// shade, yet thin leaves hand the light on, so a part of it gets through there too.
	if (LIGHT_IS_DIRECTIONAL && sway > 0.0 && dot(VIEW, LIGHT) < 0.0) {
		float lets = sway > 0.03 ? ATTENUATION : mix(0.5, 1.0, ATTENUATION) * (1.4 + 2.2 * clamp(-dot(NORMAL, LIGHT), 0.0, 1.0));
		DIFFUSE_LIGHT += leafThrough(ALBEDO, VIEW, LIGHT) / max(ALBEDO, vec3(0.001)) * vec3(0.76, 0.88, 0.73) * lets * W_SUN * (1.0 / W_PI);
	}
}
