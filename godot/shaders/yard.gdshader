shader_type spatial;
render_mode blend_mix,depth_draw_never,ambient_light_disabled,skip_vertex_transform;
#include "common.gdshaderinc"
varying vec3 vTerrainWorld;
#include "ground.gdshaderinc"
varying vec3 vSurf;
void vertex() {
	vec3 p = VERTEX;
	p.y -= rutDepth(p.xz) + 0.018 * nearTruck(p.xz);
	vTerrainWorld = p; vSurf = CUSTOM0.xyz; COLOR.rgb = w_linear(COLOR.rgb);
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz * 0.9988;
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
	vec2 xz = vTerrainWorld.xz;
	vec4 nTex;
	vec3 n0 = wtBaseNormal(xz, nTex);
	float nMacro = wtFbm(xz * 0.055);
	int layer = int(floor(vSurf.x + 0.5));
	WtSample wtSurf = sampleArea(layer < 0 ? 2 : layer, xz, layer == 14 ? 4.6 : layer == -1 ? 2.6 : layer == 9 ? 5.6 : 5.4, nMacro);
	if (layer < 0) {
		float grain = dot(wtSurf.col, vec3(0.3, 0.6, 0.1)) / 0.21;
		wtSurf.col = vec3(mix(1.0, clamp(grain, 0.45, 1.7), 0.55) * mix(0.88, 1.1, nMacro));
		wtSurf.nxz *= 0.55;
	}
	if (layer == -2) {
		float row = sin(dot(xz, vec2(0.31, 0.95)) * 8.4);
		wtSurf.col *= 0.82 + 0.26 * row;
		wtSurf.nxz += vec2(0.31, 0.95) * cos(dot(xz, vec2(0.31, 0.95)) * 8.4) * 0.5;
	}
	wtSurf.col *= COLOR.rgb;
	// Asphalt and stone do not end along a ruler: the edge crumbles, and dust and grit lie on its last half metre.
	float rim = 9.0;
	if (vSurf.z < 0.01 && (layer != -1 || COLOR.r < 0.3)) {
		rim = texture(uRim, xz / 2880.0 + 0.5).r * 6.375 - 3.2;
		rim -= 0.10 + 0.34 * wtFbm(xz * 0.8) + 0.16 * (wtFbm(xz * 3.1 + vec2(3.0, 8.0)) - 0.5);
		float dust = (1.0 - smoothstep(0.0, 0.75, rim + (wtSurf.h - 0.5) * 0.5)) * 0.75;
		wtSurf.col = mix(wtSurf.col, vec3(0.235, 0.195, 0.145) * (0.7 + 0.6 * wtSurf.h), dust);
		wtSurf.rough = mix(wtSurf.rough, 0.96, dust);
	}
	vec2 sky = wtSky(xz);
	float pool = rutShade(wtSurf, n0, xz, vec2(0.0), layer == 9 || layer == -2 ? 0.0 : smoothstep(0.74, 0.81, sky.x)); // it does not rain in under a roof
	if (!uLean) wtGrain(wtSurf, vTerrainWorld, w_eye, pool);
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn) * sky.x;
	W_POOL
	W_AIR
	w_shade *= farShade(xz, -VERTEX.z);
	ALPHA = smoothstep(0.0, 0.09, rim + (wtSurf.h - 0.5) * 0.12);
	if (vSurf.z > 0.01) ALPHA = smoothstep(0.05, 1.0, (vSurf.y + (wtFbm(xz * 0.45) - 0.5) * 1.4 * min(1.0, vSurf.y * 2.0)) / vSurf.z + (wtSurf.h - 0.5) * 0.3);
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN;
	DIFFUSE_LIGHT += e / W_PI;
	if (e.r + e.g + e.b > 0.0) SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, vec3(0.04), ROUGHNESS);
}
