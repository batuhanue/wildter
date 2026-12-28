shader_type spatial;
render_mode ambient_light_disabled,skip_vertex_transform;
#include "common.gdshaderinc"
varying vec3 vTerrainWorld;
#include "ground.gdshaderinc"
#include "grid.gdshaderinc"
// The dense ground round the truck: relief from the baked tiles, tyre ruts, parallax up close.
uniform bool parallax = true;
varying vec2 vGrad;
void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// Under a road it steps back: the road takes its place there.
	p.y = groundAt(p.xz) + reliefAt(p.xz) - rutDepth(p.xz) - 0.09 * nearTruck(p.xz) * smoothstep(0.62, 0.94, textureLod(uRoadMask, clamp(p.xz / uWorldSize + 0.5, 0.001, 0.999), 0.0).r);
	const float e = 0.375;
	vGrad = vec2(reliefAt(p.xz + vec2(e, 0.0)) - reliefAt(p.xz - vec2(e, 0.0)), reliefAt(p.xz + vec2(0.0, e)) - reliefAt(p.xz - vec2(0.0, e))) / (2.0 * e);
	vTerrainWorld = p;
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
	vec2 at = vTerrainWorld.xz;
	WtCtx ctx0 = wtFetchCtx(at);
	bool shifted = false;
	if (parallax && ctx0.road <= 0.995) {
		vec3 toEye = w_eye - vTerrainWorld;
		float dist = length(toEye);
		if (dist < 30.0) {
			vec3 v = toEye / dist;
			float k = (1.0 - smoothstep(18.0, 30.0, dist)) * 0.06;
			at -= v.xz / max(v.y, 0.25) * (evaluateWildterHeightCtx(at, ctx0) - 0.5) * k;
			shifted = k > 0.0;
		}
	}
	// The context maps have no mipmaps, so refetching them under a branch is safe; the surface itself is read in uniform flow.
	if (shifted) ctx0 = wtFetchCtx(at);
	vec3 n0 = ctx0.worldN;
	WtSample wtSurf = evaluateWildterTerrainCtx(at, ctx0);
	vec2 sky = wtSky(vTerrainWorld.xz);
	wtFoot(wtSurf, vTerrainWorld.xz, sky.y);
	float pool = rutShade(wtSurf, n0, vTerrainWorld.xz, vGrad, bareGround(wtSurf.col));
	// The bow of the grass, seen from afar: a paler band that travels over the meadows.
	float meadow = smoothstep(1.02, 1.2, wtSurf.col.g / max(wtSurf.col.r, 0.001));
	if (meadow > 0.0) wtSurf.col *= 1.0 + 0.3 * meadow * (windGust(vTerrainWorld.xz, w_time) - 0.3);
	if (!uLean) wtGrain(wtSurf, vTerrainWorld, w_eye, pool);
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn) * sky.x;
	W_POOL
	W_AIR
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
