// Clods, torn grass, gravel and drops thrown by the tyres (wheelSpray.ts).
// Instance: x = velocity; y = birth, life, landing time; z = size (negative: a blade), turn, turn.
#include "fx.gdshaderinc"
uniform float uDrag = 0.45;
uniform float uDay = 1.0;
varying vec3 vTint;
void vertex() {
	vec3 v = MODEL_MATRIX[0].xyz, t = MODEL_MATRIX[1].xyz, g = MODEL_MATRIX[2].xyz, p = MODEL_MATRIX[3].xyz;
	float a = w_fx - t.x, f = min(a, t.z), s = (1.0 - exp(-uDrag * f)) / uDrag, size = abs(g.x);
	p.xz += v.xz * s; p.y += (v.y + 9.81 / uDrag) * s - 9.81 * f / uDrag;
	float k = (a < 0.0 || a >= t.y) ? 0.0 : size * min(1.0, (t.y - a) / 0.35);
	vec3 scale = g.x < 0.0 ? vec3(0.35, 0.08, 1.6) : vec3(1.0, a > t.z ? 0.55 : 0.85, 1.1);
	float rx = g.y + INSTANCE_CUSTOM.x * f, ry = g.z + INSTANCE_CUSTOM.x * 0.6 * f;
	mat3 turn = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, cos(rx), sin(rx)), vec3(0.0, -sin(rx), cos(rx))) * mat3(vec3(cos(ry), 0.0, -sin(ry)), vec3(0.0, 1.0, 0.0), vec3(sin(ry), 0.0, cos(ry)));
	vec3 n = turn * normalize(NORMAL / scale);
	vTint = COLOR.rgb * (0.35 + 0.65 * uDay);
	VERTEX = (VIEW_MATRIX * vec4(p + turn * (VERTEX * scale * k), 1.0)).xyz;
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
}
void light() { DIFFUSE_LIGHT += clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * LIGHT_COLOR / W_PI; }
