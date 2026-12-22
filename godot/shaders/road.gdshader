shader_type spatial;
render_mode blend_mix,depth_draw_never,ambient_light_disabled,skip_vertex_transform;
#include "common.gdshaderinc"
varying vec3 vTerrainWorld;
#include "ground.gdshaderinc"
#include "grid.gdshaderinc"
varying vec2 vRight;
varying vec3 vMix;
void vertex() {
	vec3 p = VERTEX;
	// Between its corners the ribbon never dips under the ground; bridge decks are left alone.
	float g = groundAt(p.xz) + 0.05;
	if (p.y > g - 0.6) p.y = max(p.y, g);
	p.y -= rutDepth(p.xz);
	vTerrainWorld = p; vRight = NORMAL.xz; vMix = CUSTOM0.xyz;
	// Pulled a hair towards the eye along its own ray: no depth fighting with the ground.
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz * 0.9985;
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
	vec2 xz = vTerrainWorld.xz;
	vec4 nTex;
	vec3 n0 = wtBaseNormal(xz, nTex);
	vec2 right = normalize(vRight), tang = vec2(-right.y, right.x);
	float u = clamp(UV.x, 0.03, 0.97), s = UV.y;
	vec2 gx = dFdx(vec2(u, s)), gy = dFdy(vec2(u, s));
	WtSample wtSurf = sampleRibbon(int(vMix.x + 0.5), u, s, gx, gy, right, tang);
	if (vMix.z > 0.01) {
		WtSample b = sampleRibbon(int(vMix.y + 0.5), u, s, gx, gy, right, tang);
		wtSurf = heightMix(wtSurf, b, vMix.z, 1.3);
	}
	float rdSnow = alpineSnowMask(xz, vTerrainWorld.y, nTex.z, wtFbm(xz * 0.055), wtFbm(xz * 0.23) - 0.5);
	if (rdSnow > 0.02) {
		float shoulder = smoothstep(0.12, 0.44, abs(UV.x - 0.5));
		wtSurf = heightMix(wtSurf, sampleSnow(xz, 0.5), rdSnow * (0.28 + 0.62 * shoulder), 1.15);
	}
	rutShade(wtSurf, n0, xz, vec2(0.0));
	float edge = min(UV.x, 1.0 - UV.x) + (wtFbm(xz * 0.45) - 0.5) * 0.16 + (wtSurf.h - 0.5) * 0.08;
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn);
	FOG = w_haze(-VERTEX.z);
	ALPHA = smoothstep(0.015, 0.11, edge);
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR;
	DIFFUSE_LIGHT += e / W_PI;
	SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, vec3(0.04), ROUGHNESS);
}
