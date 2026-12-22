shader_type canvas_item;
// The web's CSS plane: heading-up map leaning back 52 degrees about its own centre.
uniform sampler2D map : filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec2 at; // map position 0..1
uniform float turn;
uniform vec2 size = vec2(145.0, 90.0); // css px
uniform float metres = 0.72; // metres per css px on the plane
uniform float radius = 16.0;
void fragment() {
	vec2 p = (UV - vec2(0.5, 0.64)) * size; // screen px from the plane's centre
	float c = cos(0.9076), s = sin(0.9076), d = 520.0;
	float y = p.y * d / (d * c + p.y * s), z = -y * s; // plane point behind that pixel
	vec2 q = vec2(p.x * (d - z) / d, y);
	float a = cos(turn), b = sin(turn);
	q = vec2(q.x * a - q.y * b, q.x * b + q.y * a) * metres / 2880.0;
	vec3 col = textureLod(map, at + q, 0.0).rgb;
	vec2 r = abs(UV - 0.5) * size - size * 0.5 + radius;
	float edge = length(max(r, 0.0)) - radius;
	COLOR = vec4(col, 1.0 - smoothstep(-0.7, 0.3, edge));
}
