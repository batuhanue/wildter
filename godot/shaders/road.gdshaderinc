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
	float over = p.y - g;
	// Only where the ground below steps back as well (patch.gdshader), and not at the foot of a bridge, where the bank falls away along the road.
	vec2 along = vec2(-NORMAL.z, NORMAL.x) * 2.5;
	float laid = smoothstep(0.30, 0.70, textureLod(uRoadMask, clamp(p.xz / uWorldSize + 0.5, 0.001, 0.999), 0.0).r);
	laid *= 1.0 - smoothstep(0.04, 0.14, g - 0.05 - 0.5 * (groundAt(p.xz + along) + groundAt(p.xz - along)));
	p.y -= laid * nearTruck(p.xz) * (1.0 - smoothstep(0.10, 0.30, over)) * (0.040 + 0.95 * max(over, 0.0));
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
	if (abs(xz.x + 360.0) < 403.0 && abs(xz.y - 680.0) < 281.0) {
		float rdSnow = alpineSnowMask(xz, vTerrainWorld.y, nTex.z, wtFbm(xz * 0.055), wtFbm(xz * 0.23) - 0.5);
		if (rdSnow > 0.02) {
			float shoulder = smoothstep(0.12, 0.44, abs(UV.x - 0.5));
			wtSurf = heightMix(wtSurf, sampleSnow(xz, 0.5), rdSnow * (0.28 + 0.62 * shoulder), 1.15);
		}
	}
	float pool = rutShade(wtSurf, n0, xz, vec2(0.0), 1.0);
	float edge = min(UV.x, 1.0 - UV.x) + (wtFbm(xz * 0.45) - 0.5) * 0.16 + (wtSurf.h - 0.5) * 0.08;
	if (!uLean) wtGrain(wtSurf, vTerrainWorld, w_eye, pool);
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn) * wtSky(xz).x;
	W_POOL
	W_AIR
	w_shade *= farShade(xz, -VERTEX.z);
	ALPHA = smoothstep(0.015, 0.11, edge);
}
void light() {
	if (ATTENUATION > 0.0) {
		float ndl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
		if (ndl > 0.0) {
			vec3 e = ndl * ATTENUATION * W_SUN;
			DIFFUSE_LIGHT += e * (1.0 / W_PI);
			SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, vec3(0.04), ROUGHNESS);
		}
	}
}
