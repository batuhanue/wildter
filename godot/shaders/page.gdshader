shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
// A sheet of the catalogue. `turn` carries it from lying on the right (0) over the spine to lying on the left (1); the
// outer edge leads as it is lifted and trails as it falls, so the paper bends. Lying down it has the outline and the
// light of the open book it was measured from. The same bend is worked out in catalogue.gd for its shadow.
uniform sampler2D front : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D back : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float turn = 0.0;
uniform float way = 1.0; // which way it is being turned
uniform float base = 0.0;
uniform float haste = 0.0; // it blurs a little as it flies
uniform vec4 cast_ = vec4(2.0, .1, 0.0, 0.0); // the shadow of the sheet in the air: how far from the spine, how soft, how dark, over which side
uniform vec2 ink[16]; // the tick, about the middle of its box
uniform vec2 box_front; uniform vec2 box_back;
uniform float drawn_front = 0.0; uniform float drawn_back = 0.0; // how much of it is on the paper, in points
const float TOP_R[25] = {0.6045, 0.6083, 0.6114, 0.6134, 0.6145, 0.6146, 0.6155, 0.6155, 0.6145, 0.6145, 0.6134, 0.6122, 0.6106, 0.6101, 0.6095, 0.6085, 0.6075, 0.6072, 0.6065, 0.6065, 0.6065, 0.6065, 0.6065, 0.6065, 0.6075};
const float LOW_R[25] = {-0.5995, -0.6030, -0.6055, -0.6072, -0.6080, -0.6085, -0.6085, -0.6085, -0.6085, -0.6075, -0.6067, -0.6058, -0.6046, -0.6044, -0.6035, -0.6025, -0.6015, -0.6013, -0.6005, -0.6005, -0.6005, -0.5995, -0.5995, -0.5995, -0.5995};
const float TOP_L[25] = {0.6047, 0.6093, 0.6121, 0.6143, 0.6154, 0.6155, 0.6165, 0.6155, 0.6151, 0.6143, 0.6133, 0.6125, 0.6107, 0.6095, 0.6088, 0.6085, 0.6075, 0.6065, 0.6065, 0.6057, 0.6055, 0.6055, 0.6055, 0.6055, 0.6055};
const float LOW_L[25] = {-0.5997, -0.6040, -0.6065, -0.6084, -0.6095, -0.6100, -0.6105, -0.6100, -0.6095, -0.6085, -0.6084, -0.6072, -0.6060, -0.6054, -0.6040, -0.6035, -0.6025, -0.6025, -0.6015, -0.6015, -0.6005, -0.6005, -0.6005, -0.5995, -0.5995};
const float LIT_R[24] = {0.8970, 0.9570, 0.9770, 0.9750, 0.9630, 0.9500, 0.9370, 0.9270, 0.9200, 0.9140, 0.9110, 0.9100, 0.9100, 0.9120, 0.9160, 0.9200, 0.9250, 0.9270, 0.9270, 0.9230, 0.9130, 0.8970, 0.8730, 0.8440};
const float LIT_L[24] = {0.7100, 0.7680, 0.8300, 0.8810, 0.9170, 0.9400, 0.9540, 0.9610, 0.9650, 0.9670, 0.9680, 0.9680, 0.9670, 0.9660, 0.9640, 0.9620, 0.9600, 0.9590, 0.9560, 0.9520, 0.9420, 0.9260, 0.9030, 0.8820};
varying float angle;
varying float up;
varying vec2 at;
vec2 bend(float s, float v, out float a) {
	float air = sin(PI * turn);
	float q = turn + .13 * air * (v - .5) * way * (.35 + .65 * s);
	float lead = air * (way > 0.0 ? mix(.72, -.34, smoothstep(.3, .92, turn)) : mix(.34, -.72, smoothstep(.08, .7, turn)));
	vec2 p = vec2(0.0); float d = s / 24.0; a = 0.0;
	for (int i = 0; i < 24; i++) { a = PI * smoothstep(0.0, 1.0, clamp(q + lead * ((float(i) + .5) * d - .46), 0.0, 1.0)); p += vec2(cos(a), sin(a)) * d; }
	return p;
}
void vertex() {
	float s = UV.x; float v = UV.y; float a; vec2 p = bend(s, v, a); at = UV; angle = a; up = p.y;
	float k = s * 24.0; int i = min(int(k), 23); float f = k - float(i);
	float side = smoothstep(-.3, .3, p.x / max(s, .001)); float flat_ = clamp(abs(p.x) / max(s, .001), 0.0, 1.0); flat_ *= flat_;
	float top = mix(.6070, mix(mix(TOP_L[i], TOP_L[i + 1], f), mix(TOP_R[i], TOP_R[i + 1], f), side), flat_);
	float low = mix(-.6040, mix(mix(LOW_L[i], LOW_L[i + 1], f), mix(LOW_R[i], LOW_R[i + 1], f), side), flat_);
	VERTEX = vec3(-.0035 + p.x * (p.x > 0.0 ? .9735 : .9665), mix(top, low, v), base + p.y * .97);
	NORMAL = vec3(-sin(a), 0.0, cos(a));
}
float grain(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
void fragment() {
	bool face = FRONT_FACING; vec2 uv = face ? at : vec2(1.0 - at.x, at.y); vec3 c;
	if (face) c = texture(front, uv, haste).rgb; else c = texture(back, uv, haste).rgb;
	float drawn = face ? drawn_front : drawn_back;
	if (drawn > 0.0) { // graphite: it catches on the grain of the paper
		vec2 q = uv * vec2(1.0, 1.25); vec2 at_ = q - (face ? box_front : box_back); float m = 1.0; float w = 0.0;
		for (int i = 0; i < 15; i++) {
			float part = clamp(drawn - float(i), 0.0, 1.0); if (part <= 0.0) break;
			vec2 e = (ink[i + 1] - ink[i]) * part; vec2 g = at_ - ink[i]; float t = clamp(dot(g, e) / max(dot(e, e), 1e-9), 0.0, 1.0); float d = length(g - e * t);
			float wide = .00150 + .00085 * smoothstep(3.0, 6.0, float(i) + t) - .0008 * smoothstep(10.0, 15.0, float(i) + t); float l = smoothstep(wide + .0005, wide - .0004, d); w = max(w, l);
		}
		m = .60 + .55 * grain(q * 1500.0) * (.5 + .5 * grain(q * 640.0 + 7.0)); c = mix(c, c * vec3(.17, .165, .175) + .012, clamp(w * m * 1.12, 0.0, .97));
	}
	float k = clamp(at.x, 0.0, 1.0) * 23.0; int i = min(int(k), 22); float f = k - float(i);
	float rest = face ? mix(LIT_R[i], LIT_R[i + 1], f) : mix(LIT_L[i], LIT_L[i + 1], f);
	// The lamp stands at the upper left; the side that looks away from it goes dark, and a little light comes through.
	vec3 n = vec3(-sin(angle), 0.0, cos(angle)) * (face ? 1.0 : -1.0); float d = dot(n, vec3(-.47, .33, .82)); float lamp = .56 + .43 * d + .10 * max(0.0, -d);
	float held = smoothstep(.015, .20, up); float lit = mix(rest, lamp, held); vec3 tint = mix(vec3(1.0), vec3(1.015, .985, .93), held * clamp(.75 - d, 0.0, 1.0));
	float dark = cast_.z * (1.0 - smoothstep(cast_.x - cast_.y, cast_.x + cast_.y, at.x)) * (cast_.w > .5 == face ? 1.0 : 0.0);
	ALBEDO = c * pow(lit, 2.2) * tint * pow(1.0 - dark, 2.2);
}
