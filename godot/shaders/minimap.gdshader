shader_type canvas_item;
// Flat map, the way you face is up, in a rounded frame with a thin cream line.
uniform sampler2D map : filter_linear, repeat_disable;
uniform vec2 at; // map position 0..1
uniform float turn;
uniform vec2 size = vec2(200.0, 146.0);
uniform float metres = 1.15; // metres per unit
uniform float radius = 14.0;
void fragment() {
	vec2 q = (UV - vec2(0.5, 0.58)) * size;
	float a = cos(turn), b = sin(turn);
	q = vec2(q.x * a - q.y * b, q.x * b + q.y * a) * metres / 2880.0;
	vec3 col = textureLod(map, at + q, 0.0).rgb;
	vec2 r = abs(UV - 0.5) * size - size * 0.5 + radius;
	float edge = length(max(r, 0.0)) + min(max(r.x, r.y), 0.0) - radius;
	col = mix(col, vec3(0.86, 0.82, 0.70), 0.8 * smoothstep(-2.6, -1.8, edge));
	COLOR = vec4(col, 1.0 - smoothstep(-0.9, 0.1, edge));
}
