// Clods, torn grass, gravel and drops thrown by the tyres (wheelSpray.ts).
// Instance: x = velocity; y = birth, life, landing time; z = size (negative: a blade), turn, turn.
#include "fx.gdshaderinc"
uniform float uDrag = 0.45;
uniform float uDay = 1.0;
varying vec3 vTint;
void vertex() {
	vec3 t = MODEL_MATRIX[1].xyz;
	float a = w_fx - t.x;
	if (a < 0.0 || a >= t.y) {
		vTint = vec3(0.0); VERTEX = vec3(0.0); NORMAL = vec3(0.0, 1.0, 0.0);
		POSITION = vec4(3.0, 3.0, 0.5, 1.0);
	} else {
		vec3 v = MODEL_MATRIX[0].xyz, g = MODEL_MATRIX[2].xyz, p = MODEL_MATRIX[3].xyz;
		float f = min(a, t.z), s = (1.0 - exp(-uDrag * f)) / uDrag, size = abs(g.x);
		p.xz += v.xz * s; p.y += (v.y + 9.81 / uDrag) * s - 9.81 * f / uDrag;
		float k = size * min(1.0, (t.y - a) / 0.35);
		vec3 scale = g.x < 0.0 ? vec3(0.35, 0.08, 1.6) : vec3(1.0, a > t.z ? 0.55 : 0.85, 1.1);
		float rx = g.y + INSTANCE_CUSTOM.x * f, ry = g.z + INSTANCE_CUSTOM.x * 0.6 * f;
		mat3 turn = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, cos(rx), sin(rx)), vec3(0.0, -sin(rx), cos(rx))) * mat3(vec3(cos(ry), 0.0, -sin(ry)), vec3(0.0, 1.0, 0.0), vec3(sin(ry), 0.0, cos(ry)));
		vec3 n = turn * normalize(NORMAL / scale);
		vTint = COLOR.rgb * (0.35 + 0.65 * uDay);
		VERTEX = (VIEW_MATRIX * vec4(p + turn * (VERTEX * scale * k), 1.0)).xyz;
		NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * W_SUN / W_PI; }
