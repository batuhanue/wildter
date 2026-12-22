shader_type spatial;
render_mode ambient_light_disabled,specular_disabled,shadows_disabled;
#include "animal.gdshaderinc"
// herdView.ts CROW. Custom: when it took off (below 0: sitting), its number, sway of the wire, the wire's phase.
void vertex() {
	vec4 bird = INSTANCE_CUSTOM; float id = bird.y, now = w_time, yaw = COLOR.a * 6.2832, flap = 0.0, head = yaw, fold = 1.0;
	vec3 path = vec3(0.0), q = VERTEX * 1.05;
	if (bird.z < 0.0) {
		float r = 14.0 + id * 22.0, w = (id > 0.5 ? 1.0 : -1.0) * (0.22 + 0.1 * id), a = now * w + id * 40.0;
		head = -a + (w > 0.0 ? 0.0 : W_PI); path = vec3(cos(a) * r, sin(now * 0.3 + id * 9.0) * 3.0, sin(a) * r);
		flap = sin(now * 11.0 + id * 50.0) * 0.7 * smoothstep(0.1, 0.5, sin(now * 0.7 + id * 20.0)) + 0.12; fold = 0.0;
	} else if (bird.x >= 0.0) {
		float t = now - bird.x - id * 0.7;
		if (t > 0.0) {
			float turn = (id - 0.5) * 1.6 + yaw; fold = 0.0; head = turn + sin(t * 0.5 + id * 9.0) * 0.5;
			path = vec3(sin(turn), 0.0, cos(turn)) * (t * 3.0 + min(t, 3.0) * min(t, 3.0) * 0.9) + vec3(0.0, t * 2.1 + sin(t * 2.0) * 0.3, 0.0);
			flap = sin(t * 15.0 + id * 30.0) * 0.9; q *= 1.0 - smoothstep(11.0, 14.0, t);
		}
	}
	if (fold > 0.5) {
		q.y += 0.05; head += sin(floor(now * 0.4 + id * 17.0) * 5.0) * 0.35;
		if (UV.x > 3.5) { q.x = sign(q.x) * (0.055 + UV.y * 0.05); q.y = 0.13 - UV.y * 0.12; q.z -= UV.y * 0.28; }
	} else if (UV.x > 3.5) q.y += UV.y * flap;
	float c = cos(head), s = sin(head);
	q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + path;
	if (bird.z > 0.0 && fold > 0.5) q += wire_sway(bird.w, now) * bird.z;
	if (distance((MODEL_MATRIX * vec4(q, 1.0)).xyz, w_eye) > 170.0) q = vec3(0.0, -9999.0, 0.0);
	VERTEX = q; NORMAL = vec3(c * NORMAL.x + s * NORMAL.z, NORMAL.y, -s * NORMAL.x + c * NORMAL.z); vTint = w_linear(COLOR.rgb);
}
