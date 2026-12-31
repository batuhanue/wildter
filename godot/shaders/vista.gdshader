shader_type spatial;
// Far mountains and clouds (vista.ts): real distance, drawn at the back of the depth range.
render_mode unshaded,cull_disabled,fog_disabled,shadows_disabled,skip_vertex_transform;
#include "common.gdshaderinc"
uniform bool cloud = false;
uniform float drift = 0.0;
uniform float shut = 0.0; // the ceiling of a rainy day swallows them
uniform vec3 uSun;uniform vec3 uLight;uniform vec3 uSky;
varying vec3 vCol;
void vertex() {
	float c = cos(drift), s = sin(drift);
	vec3 world = vec3(VERTEX.x * c + VERTEX.z * s, VERTEX.y, VERTEX.z * c - VERTEX.x * s);
	vec3 n = vec3(NORMAL.x * c + NORMAL.z * s, NORMAL.y, NORMAL.z * c - NORMAL.x * s);
	vec3 light = uLight * max(dot(n, uSun), 0.0) + uSky * (cloud ? 1.25 + 0.35 * n.y : 0.62 + 0.38 * n.y);
	vec3 to = world - w_eye;
	float len = length(to), up = to.y / len;
	// Air: bluer and paler with distance, thickest where the slopes sink into the valley's own fog.
	float air = cloud ? 0.25 + 0.6 * (1.0 - smoothstep(0.06, 0.3, up)) : mix(0.62, 0.24, smoothstep(-0.005, 0.085, up));
	vec3 rock = w_linear(COLOR.rgb) * light;
	// Distant ridges take their hue from the sky, with snow still catching the sun.
	vec3 ridge = mix(w_sky.rgb * vec3(1.04, 0.53, 0.80), rock, 0.49);
	vCol = mix(cloud ? rock : ridge, w_fog, air);
	if (cloud) vCol = mix(vCol, w_fog * (0.8 + 0.12 * n.y), shut);
	VERTEX = (VIEW_MATRIX * vec4(world, 1.0)).xyz;
	POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	POSITION.z = POSITION.w * (2e-6 + 2.6e-5 * (1.0 - min(1.0, len / 9000.0)));
}
void fragment() { ALBEDO = vCol; }
