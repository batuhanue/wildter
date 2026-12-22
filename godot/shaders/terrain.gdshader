shader_type spatial;
render_mode ambient_light_disabled,skip_vertex_transform;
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
	if (all(greaterThan(vTerrainWorld.xz, uPatch.xy + 0.05)) && all(lessThan(vTerrainWorld.xz, uPatch.zw - 0.05))) discard;
	vec3 n0;
	WtSample wtSurf = evaluateWildterTerrain(vTerrainWorld.xz, n0);
	rutShade(wtSurf, n0, vTerrainWorld.xz, vec2(0.0));
	ALBEDO = wtSurf.col; ROUGHNESS = wtSurf.rough; SPECULAR = 0.0; METALLIC = 0.0;
	vec3 wn = wtNormal(n0, wtSurf);
	// Beyond the grass the land itself shows its facets.
	vec3 plane = normalize(cross(dFdx(vTerrainWorld), dFdy(vTerrainWorld)));
	if (plane.y < 0.0) plane = -plane;
	wn = normalize(mix(wn, plane, 0.65 * smoothstep(40.0, 110.0, distance(vTerrainWorld, w_eye))));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	EMISSION = wtSurf.col * w_hemi(wn);
	FOG = w_haze(-VERTEX.z);
}
void light() {
	vec3 e = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR;
	DIFFUSE_LIGHT += e / W_PI;
	SPECULAR_LIGHT += e * w_ggx(NORMAL, LIGHT, VIEW, vec3(0.04), ROUGHNESS);
}
