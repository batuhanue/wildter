// The land in 80 m squares. Three paints of one kind: with the hole for the patch, whole, and beyond the shadow.
#include "common.gdshaderinc"
varying vec3 vTerrainWorld;
#include "ground.gdshaderinc"
#include "grid.gdshaderinc"
void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	p.y = gridAt(ivec2(round(p.xz / CELL + float(GRID) * 0.5))) - UV.x * 6.0;
	vTerrainWorld = p;
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	NORMAL = mat3(VIEW_MATRIX) * vec3(0.0, 1.0, 0.0);
}
void fragment() {
#ifdef HOLED // the dense patch round the truck stands here instead
	if (all(greaterThan(vTerrainWorld.xz, uPatch.xy + 0.05)) && all(lessThan(vTerrainWorld.xz, uPatch.zw - 0.05))) discard;
#endif
	vec3 n0;
	WtSample wtSurf = evaluateWildterTerrain(vTerrainWorld.xz, n0);
	vec2 sky = wtSky(vTerrainWorld.xz);
	wtFoot(wtSurf, vTerrainWorld.xz, sky.y);
	float pool = rutShade(wtSurf, n0, vTerrainWorld.xz, vec2(0.0), bareGround(wtSurf.col));
	// The bow of the grass, seen from afar: a paler band that travels over the meadows.
	float meadow = smoothstep(1.02, 1.2, wtSurf.col.g / max(wtSurf.col.r, 0.001));
	if (meadow > 0.0) wtSurf.col *= 1.0 + 0.3 * meadow * (windGust(vTerrainWorld.xz, w_time) - 0.3);
	if (!uLean) wtGrain(wtSurf, vTerrainWorld, w_eye, pool);
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	// Beyond the grass the land itself shows its facets.
	vec3 plane = normalize(cross(dFdx(vTerrainWorld), dFdy(vTerrainWorld)));
	if (plane.y < 0.0) plane = -plane;
	wn = normalize(mix(wn, plane, 0.65 * smoothstep(40.0, 110.0, distance(vTerrainWorld, w_eye))));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn) * sky.x;
	W_POOL
	W_AIR
	w_shade *= farShade(vTerrainWorld.xz, -VERTEX.z);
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
