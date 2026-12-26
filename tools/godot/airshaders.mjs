// Writes the wind, mist, sunbeam, lens, rain and mote shaders of the phone build from the web's own GLSL, so both stay one text.
import {writeFileSync} from 'node:fs'
import {SPLAT} from '../../src/client/lensSplat.ts'
import {MOTE_VERTEX} from '../../src/client/motes.ts'
import {AIR_GLSL,LEAF_GLSL,WIND_GLSL} from '../../src/client/air.ts'
import {BEAM_GLSL} from '../../src/client/beams.ts'
import {POUR,RAIN_VERTEX,SPLASH} from '../../src/client/rainView.ts'
const gd=s=>s.replace(/(?<![\w.])(\d+)\.(?!\d)/g,'$1.0').replace(/(?<![\w\d])\.(\d)/g,'0.$1')
const note='// Written by tools/godot/airshaders.mjs from the web game; do not edit here.\n'
writeFileSync('godot/shaders/mote.gdshader',`shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
${note}#include "fx.gdshaderinc"
uniform float u_day = 1.0; uniform vec3 u_sun = vec3(0.0, 1.0, 0.0); uniform float u_near = 0.7; uniform vec3 u_eye;
varying flat vec4 vCol; varying vec3 vSoft; // a firefly is a round light, everything else a small folded leaf${gd(MOTE_VERTEX)}
void vertex() {
	vec3 at; vec4 col; float id = float(INSTANCE_ID), pick = h1(id + 0.4), fly = u_day < 0.35 && pick >= 0.78 && pick < 0.975 && h1(id + 0.5) > 0.4 ? 1.0 : 0.0;
	vSoft = vec3(VERTEX.xy, fly); mote(VERTEX.xy * (1.0 + 1.9 * fly), id, u_eye, w_time, u_day, u_sun, u_near, at, col); vCol = vec4(w_raw(col.rgb), col.a);
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (col.a < 0.004) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() {
	ALBEDO = vCol.rgb; ALPHA = vCol.a;
	if (vSoft.z > 0.5) { float r = max(0.0, 1.0 - length(vSoft.xy) * 1.42), core = smoothstep(0.62, 0.86, r); ALPHA *= min(1.0, core + r * r * 0.55); ALBEDO *= 1.0 + 0.5 * core; }
}
`)
writeFileSync('godot/shaders/lens.gdshader',`shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled, skip_vertex_transform;
${note}#include "fx.gdshaderinc"
uniform float u_day = 1.0; uniform float now = 0.0;
varying vec2 vP; varying flat vec3 vTint; varying flat vec3 vHow; varying flat float vK;${gd(SPLAT)}
void vertex() {
	// Nothing here is a real transform: place and size, then birth, life and look, then seed and turn, then the tint.
	mat4 m = MODEL_MATRIX; vec4 at = vec4(m[0].xyz, m[1].x), how = vec4(m[1].yz, m[2].xy);
	vec3 tint = m[3].xyz; float kind = how.y, turn = how.w;
	float age = now - at.w; vK = age / how.x; vP = VERTEX.xy; vTint = tint; vHow = vec3(how.x, kind, how.z);
	float fly = min(1.0, age / 0.13), run = max(0.0, vK - 0.12); vec2 c = mix(vec2(0.0, -0.25), at.xy, fly * fly);
	float wet = step(1.5, kind), mud = 1.0 - step(0.5, kind);
	c.y -= wet * run * run * (0.35 + how.z * 0.5) + mud * run * run * 0.07 + (1.0 - wet) * (1.0 - mud) * run * run * 0.5;
	c.x += wet * sin(run * 14.0 + how.z * 30.0) * 0.008;
	float s = at.z * fly * (1.0 + 0.35 * sin(min(1.0, age / 0.26) * 3.1416)); vec2 q = vec2(VERTEX.x, VERTEX.y * (1.0 + wet * run * 0.5)); float a = turn * (1.0 - wet);
	q = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * q * s; float aspect = VIEWPORT_SIZE.x / VIEWPORT_SIZE.y;
	// Godot flips y when it draws to a texture; its projection matrix says so.
	POSITION = vK >= 1.0 || age < 0.0 ? vec4(3.0, 3.0, 0.5, 1.0) : vec4(c.x + q.x / aspect, (c.y + q.y) * sign(PROJECTION_MATRIX[1][1]), 0.5, 1.0);
}
void fragment() { vec4 c = splat(vP, vHow.y, vHow.z, vTint, vK, u_day); ALBEDO = w_raw(c.rgb); ALPHA = c.a; }
`)
writeFileSync('godot/shaders/air.gdshaderinc',note+gd(WIND_GLSL+AIR_GLSL+LEAF_GLSL)+'\n')
writeFileSync('godot/shaders/sunbeam.gdshader',`shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
${note}#include "fx.gdshaderinc"
uniform float power = 0.0; uniform vec3 tint; uniform vec3 u_sun = vec3(0.0, 1.0, 0.0);
varying vec3 vP;${gd(BEAM_GLSL)}
void vertex() {
	vec4 foot = vec4(MODEL_MATRIX[3].xyz, MODEL_MATRIX[0].x); vec3 at; float a;
	beam(VERTEX.xy, foot.xyz, foot.w, w_eye, u_sun, w_time, power, at, a); a *= cloudShade(foot.xz, w_time, min(1.0, w_sunny.w * 2.5));
	vP = vec3(VERTEX.xy, a); VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (a < 0.006) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { ALBEDO = tint * w_gain; ALPHA = vP.z * beamShape(vP.xy); }
`)
const wetHead=`shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, skip_vertex_transform;
${note}#include "fx.gdshaderinc"
uniform vec3 u_eye; uniform float u_now = 0.0; uniform float u_hard = 0.0; uniform vec3 u_light = vec3(1.0);
`
writeFileSync('godot/shaders/rain.gdshader',`${wetHead}uniform float u_px = 0.001; uniform vec4 u_dry = vec4(0.0, 0.0, 0.0, 1.0); uniform vec3 u_roof = vec3(0.0);
varying vec3 vP;${gd(RAIN_VERTEX)}
void vertex() {
	vec3 at; float a; rainDrop(VERTEX.xy, float(INSTANCE_ID), u_eye, u_now, u_px, u_hard, u_dry, u_roof, at, a); vP = vec3(VERTEX.xy, a);
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (a < 0.004) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { ALBEDO = u_light; ALPHA = vP.z * 0.8 * (1.0 - vP.x * vP.x) * smoothstep(0.0, 0.5, vP.y) * (1.0 - smoothstep(0.8, 1.0, vP.y)); }
`)
writeFileSync('godot/shaders/crown.gdshader',`${wetHead}varying vec4 vP;${gd(SPLASH)}
void vertex() {
	// Not a real transform: birth, seed and size stand in the first row.
	float k = (u_now - MODEL_MATRIX[0].y) / 0.26, size = MODEL_MATRIX[2].x; vec3 spot = MODEL_MATRIX[3].xyz, to = u_eye - spot; to.y = 0.0; to = normalize(to + vec3(1e-4, 0.0, 0.0));
	vP = vec4(VERTEX.xy, k, MODEL_MATRIX[1].x); vec3 at = spot + vec3(to.z, 0.0, -to.x) * VERTEX.x * size + vec3(0.0, (VERTEX.y - 0.09) * size * 1.25, 0.0) + to * 0.03;
	VERTEX = (VIEW_MATRIX * vec4(at, 1.0)).xyz; if (k < 0.0 || k >= 1.0) POSITION = vec4(3.0, 3.0, 0.5, 1.0); else POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
}
void fragment() { float a = splashAt(vP.xy, vP.z, vP.w); if (a < 0.01) discard; ALBEDO = u_light; ALPHA = a * 0.55; }
`)
writeFileSync('godot/shaders/pour.gdshader',`${wetHead}${gd(POUR)}
void vertex() { VERTEX = (VIEW_MATRIX * MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() { ALBEDO = u_light; ALPHA = min(1.0, pourAt(UV, u_now) * (0.35 + u_hard)); }
`)
