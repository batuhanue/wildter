shader_type spatial;
render_mode ambient_light_disabled,specular_disabled;
#include "animal.gdshaderinc"
// Hip height, front and back leg; neck height, neck, how far the head goes down (animalModels.ts JOINT).
uniform vec3 hip;
uniform vec3 neck;
void vertex() {
	vec4 pose = INSTANCE_CUSTOM; vec3 p = VERTEX, n = NORMAL;
	if (UV.x > 2.9) turn_at(p, n, vec2(hip.x, p.z > 0.0 ? hip.y : hip.z), sin((pose.x + (UV.x > 3.2 ? 0.5 : 0.0) + (p.z < 0.0 ? 0.12 : 0.0)) * 6.2832) * pose.y);
	else if (UV.x > 1.5) turn_at(p, n, neck.xy, pose.z * neck.z + pose.w);
	VERTEX = p; NORMAL = n; vTint = w_linear(COLOR.rgb);
}
