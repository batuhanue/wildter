shader_type spatial;
// Far forest cards (impostors.ts): one camera-facing quad per tree, dithered in where the meshes end.
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled,shadows_disabled;
#include "common.gdshaderinc"
uniform sampler2D card : source_color, filter_linear_mipmap, repeat_disable;
uniform vec2 near = vec2(215.0, 20.0);
varying flat float vFade;
varying flat vec3 vTint;
void vertex() {
	vec3 centre = MODEL_MATRIX[3].xyz;
	vec3 to = w_eye - centre; to.y = 0.0;
	float dist = length(to);
	if (dist < near.x - near.y) {
		vFade = 0.0; vTint = vec3(0.0); VERTEX = vec3(0.0); NORMAL = vec3(0.0, 1.0, 0.0);
		POSITION = vec4(3.0, 3.0, 0.5, 1.0);
	} else {
		to /= max(dist, 0.001);
		vec3 p = centre + vec3(to.z, 0.0, -to.x) * VERTEX.x * length(MODEL_MATRIX[0].xyz) + vec3(0.0, VERTEX.y * length(MODEL_MATRIX[1].xyz), 0.0);
		p.xz += vec2(0.872, 0.49) * VERTEX.y * VERTEX.y * length(MODEL_MATRIX[1].xyz) * 0.03 * (0.1 + windGust(centre.xz, w_time));
		vFade = smoothstep(near.x - near.y, near.x + near.y, dist);
		vTint = INSTANCE_CUSTOM.rgb;
		UV = vec2((VERTEX.x + 0.5 + INSTANCE_CUSTOM.a) / 7.0, 1.0 - VERTEX.y);
		VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
		NORMAL = mat3(VIEW_MATRIX) * normalize(to + vec3(0.0, 1.4, 0.0));
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
}
void fragment() {
	if (vFade < 0.999 && vFade < w_dither(FRAGCOORD.xy)) discard;
	vec4 t = texture(card, UV);
	if (t.a < 0.38) discard;
	vec3 n = FRONT_FACING ? NORMAL : -NORMAL;
	ALBEDO = t.rgb * vTint * mix(0.62, 0.95, smoothstep(0.0, 0.55, 1.0 - UV.y));
	ROUGHNESS = 1.0; SPECULAR = 0.0;
	EMISSION = ALBEDO * w_hemi(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz));
	W_AIR
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * (LIGHT_IS_DIRECTIONAL ? 1.0 : ATTENUATION) * W_SUN / W_PI; } // takes no sun shadow
