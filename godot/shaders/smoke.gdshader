shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,skip_vertex_transform,shadows_disabled;
// Exhaust (exhaust.ts) and tyre dust (groundContact.ts) in one draw.
// Instance: x = velocity, y = birth, life, size; z = growth, opacity, shade; origin = start.
// Custom: seed, kind (0 exhaust, 1 dust, 2 thrown clod).
#include "fx.gdshaderinc"
uniform sampler2D uNoise : repeat_enable, filter_linear;
uniform float uDay = 1.0;
varying flat vec4 vLook; // opacity, shade, seed, age
varying flat vec4 vTint; // colour, kind
void vertex() {
	vec3 v = MODEL_MATRIX[0].xyz, t = MODEL_MATRIX[1].xyz, g = MODEL_MATRIX[2].xyz, p = MODEL_MATRIX[3].xyz;
	float a = w_fx - t.x, x = a / t.y, seed = INSTANCE_CUSTOM.x, kind = INSTANCE_CUSTOM.y, size = 0.0, alpha = 0.0;
	if (a >= 0.0 && x < 1.0) {
		const float K = 2.4;
		float e = exp(-K * a), s = (1.0 - e) / K;
		if (kind < 0.5) {
			// Drag towards the wind, hot gas rising, curls: the exact solution of the web's steps.
			vec2 w = vec2(2.1, 1.7), ph = seed * vec2(40.0, 31.0 ) + vec2(0.0, 1.5708), lag = ph - atan(w / K), amp = 0.35 * K / sqrt(K * K + w * w);
			vec2 curl = amp * ((cos(lag) - cos(w * a + lag)) / w - sin(lag) * s), wind = vec2(0.55, 0.25);
			p.xz += wind * a + (v.xz - wind) * s + curl;
			float B = -0.9 / (K * t.y), A = 0.9 / K - B / K;
			p.y += A * a + 0.5 * B * a * a + (v.y - A) * s;
			size = t.z + g.x * pow(a, 0.7);
			alpha = g.y * min(1.0, a / 0.06) * pow(1.0 - x, 1.2);
		} else {
			p.xz += v.xz * s; p.y += v.y * a - 0.5 * (kind > 1.5 ? 9.81 : 0.85) * a * a;
			size = 0.62 * t.z * (0.55 + x * 1.65) * (1.0 - x * x); alpha = 0.38;
		}
	}
	vLook = vec4(alpha, kind > 0.5 ? COLOR.r : g.z, seed, x); vTint = vec4(kind > 0.5 ? w_raw(COLOR.rgb) : COLOR.rgb, kind); // dust is of one colour all over
	if (size <= 0.0) {
		VERTEX = vec3(0.0);
		POSITION = vec4(3.0, 3.0, 0.5, 1.0);
	} else {
		VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz + vec3((UV - 0.5) * size, 0.0) * vec3(1.0, -1.0, 1.0);
		POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	}
}
void fragment() {
	vec2 p = (UV - 0.5) * vec2(1.0, -1.0);
	if (vTint.a > 0.5) {
		float lump = 0.12 * sin(atan(p.y, p.x) * 5.0 + vLook.y * 20.0), a = 1.0 - smoothstep(0.15, 1.0 + lump, length(p) * 2.0);
		ALBEDO = vTint.rgb; ALPHA = a * a * vLook.x;
	} else {
		float a = vLook.z * 6.283 + vLook.w * 0.8;
		vec2 q = (mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * p * 4.0 + vLook.z * 23.0) / 8.0;
		float n = texture(uNoise, q).r, d = length(p) * 2.0 + (n - 0.5) * 0.75;
		float cover = smoothstep(1.0, 0.6, d) * smoothstep(vLook.w * 0.75 - 0.1, vLook.w * 0.75 + 0.25, n);
		// Most of a puff's square is empty air, all the more the older it is: there the light on it is not worked out.
		ALBEDO = vec3(0.0); ALPHA = vLook.x * cover;
		if (ALPHA > 0.0) {
			vec3 N = normalize(vec3(p * 2.0 + (vec2(texture(uNoise, q + 0.16).r, texture(uNoise, q + 0.89).r) - 0.5) * 1.1, sqrt(max(0.05, 1.0 - dot(p, p) * 4.0))));
			float lit = 0.48 + 0.62 * clamp(dot(N, normalize(vec3(0.25, 0.85, 0.45))), 0.0, 1.0), l = 0.25 + 0.75 * uDay;
			ALBEDO = w_raw(mix(mix(vec3(0.05), vec3(0.16, 0.155, 0.15), l), vec3(0.86, 0.86, 0.84) * l, vLook.y) * lit * (0.85 + 0.3 * n));
		}
	}
}
