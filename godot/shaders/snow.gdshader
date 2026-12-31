shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Snow where rain would fall (climate.gd): the count and the dry places of rain.gdshader, in a smaller box of air
// round the eye (snow is seen near, and the same flakes stand closer), and flakes that sink slowly and wander. It takes the streaks' place in the
// same draw, so falling snow costs what falling rain does.
#include "fx.gdshaderinc"
uniform vec3 u_eye; uniform float u_now = 0.0; uniform float u_hard = 0.0; uniform vec3 u_light = vec3(1.0);
uniform float u_px = 0.001; uniform vec4 u_dry = vec4(0.0, 0.0, 0.0, 1.0); uniform vec3 u_roof = vec3(0.0);
varying vec3 vP;
float dryAt(vec3 p, vec4 d, vec3 h) { vec2 q = p.xz - d.xy; q = abs(vec2(q.x * d.w - q.y * d.z, q.x * d.z + q.y * d.w)); return q.x < h.x && q.y < h.y && p.y < h.z - 0.7 * q.x ? 0.0 : 1.0; }
float r1(float n) { return fract(sin(n * 78.23) * 4375.5453); }
void vertex() {
	float id = float(INSTANCE_ID), s = r1(id + 0.4); vec3 box = vec3(13.0, 10.0, 13.0), r = vec3(r1(id + 0.1), r1(id + 0.2), r1(id + 0.3));
	vec3 fall = vec3(0.95, -1.15 - 0.75 * s, 0.53) * (0.8 + 0.4 * u_hard);
	vec3 c = mod(r * box + fall * u_now - u_eye + box * 0.5, box) - box * 0.5;
	c.xz += 0.22 * vec2(sin(u_now * (0.9 + s) + id), cos(u_now * (0.7 + 0.6 * s) + id * 1.7)); // a flake wanders as it sinks
	// Never smaller than a pixel: a far flake keeps its size on the screen and gives up its strength.
	float away = length(c), w = 0.012 + 0.013 * s, k = max(w, away * u_px * 0.9), thin = w / k;
	float a = min(1.0, thin * thin) * smoothstep(0.5, 1.6, away) * (1.0 - smoothstep(4.4, 6.3, max(abs(c.x), abs(c.z)))) * step(r1(id + 0.6), u_hard * 1.25) * dryAt(u_eye + c, u_dry, u_roof);
	vP = vec3(VERTEX.x, VERTEX.y * 2.0 - 1.0, a);
	VERTEX = (VIEW_MATRIX * vec4(u_eye + c, 1.0)).xyz + vec3(vP.xy, 0.0) * k;
	if (a < 0.004) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { float d = dot(vP.xy, vP.xy); if (d > 1.0) discard; ALBEDO = u_light; ALPHA = vP.z * 0.92 * (1.0 - d * d); }
