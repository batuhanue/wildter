class_name WaterRings extends MultiMeshInstance3D
## Rings on the water from whatever touches it (waterRings.ts): feet, wheels, the float, a fish that comes up.
## One draw call of flat broken strokes that grow and fade, none when nothing stirs.
const MOST := 40
var game: Game; var list := []; var steps := 0.0; var rest := 0.0; var rise := 5.0; var roll := [0.0, 0.0, 0.0, 0.0]; var foot := Vector3.ZERO

func _ready() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Two rings of brush strokes: each swells in the middle and runs out thin at both ends.
	for q in [[1.0, .05, [0, .95, 1.7, 2.9, 3.6, 4.9, 5.5]], [.74, .032, [.4, 1.5, 2.5, 3.3, 4.4, 5.7]]]:
		var from: Array = q[2]
		for i in from.size():
			var long: float = fposmod(from[(i + 1) % from.size()] - from[i], TAU) * (.62 + .2 * ((i * 7 % 5) / 5.0)); var n := maxi(5, roundi(long * 11))
			var p := func(k: int, s: float) -> Vector3: var u := k / float(n); var a: float = from[i] + long * u; var r: float = q[0] + s * q[1] * pow(maxf(0, sin(PI * u)), .7) * (.6 + .4 * ((i * 3 % 4) / 3.0)) + .012 * sin(a * 3 + i); return Vector3(cos(a) * r, 0, sin(a) * r)
			for k in n: for v in [p.call(k, -1.0), p.call(k + 1, 1.0), p.call(k, 1.0), p.call(k, -1.0), p.call(k + 1, -1.0), p.call(k + 1, 1.0)]: st.add_vertex(v)
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.vertex_color_use_as_albedo = true; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.no_depth_test = false; m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; m.render_priority = 11
	multimesh = MultiMesh.new(); multimesh.transform_format = MultiMesh.TRANSFORM_3D; multimesh.use_colors = true; multimesh.mesh = st.commit(); multimesh.instance_count = MOST; multimesh.visible_instance_count = 0
	material_override = m; cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); visible = false

func drop(x: float, y: float, z: float, grow: float, strong := 1.0, life := 1.6, from := .06) -> void:
	if list.size() >= MOST: list.pop_front()
	list.append([Vector3(x, y + .015, z), 0.0, life, from, grow, strong, randf() * 6])

func update(dt: float) -> void:
	var w := game.walker; var t := game.truck; var eye := game.cam.global_position
	if w and w.depth > .04:
		var f := w.global_position; var y := f.y + w.depth; steps += minf(1, Vector2(f.x - foot.x, f.z - foot.z).length()); foot = f; rest += dt
		if steps > (.8 if w.swim else .5): steps = 0; rest = 0; drop(f.x, y, f.z, .9 + w.speed * .3, .55 + minf(.6, w.speed * .15), 1.5, .2)
		elif rest > 2.4: rest = 0; drop(f.x, y, f.z, .8, .3, 2, .2)
	if not w or game.afloat.under > 0:
		var s := Vector2(t.linear_velocity.x, t.linear_velocity.z).length()
		for i in 4:
			if not (t.under[i] == 6 if t.touch[i] else game.afloat.under > .15): continue
			roll[i] += s * dt + dt * .12; if roll[i] < .85: continue
			roll[i] = randf() * .2; var at: Vector3 = t.point[i] if t.touch[i] else t.global_position; var y := World.water_level(at.x, at.z); if y > -1e8: drop(at.x, y, at.z, .9 + minf(2.2, s * .35), .4 + minf(.8, s * .12), 1.3, .3)
	# A fish comes up now and then, near enough to be seen.
	rise -= dt
	if rise <= 0:
		rise = 2.5 + randf() * 6; var a := randf() * TAU; var d := 7 + randf() * 26; var x := eye.x + cos(a) * d; var z := eye.z + sin(a) * d; var y := World.water_level(x, z)
		if y > -1e8 and absf(y - eye.y) < 14 and World.kind(x, z) == 6:
			for i in 3: drop(x, y, z, .7 + i * .55, .8 - i * .2, 1.6 + i * .5, .05)
			game.sound.shot("plop", .22 * (1 - d / 40), randf_range(.8, 1.2), "Bed")
	for r in list: r[1] += dt
	list = list.filter(func(r: Array) -> bool: return r[1] < r[2]); visible = list.size() > 0; multimesh.visible_instance_count = list.size(); if not visible: return
	var far: Vector3 = game.day.sea.get_shader_parameter("uHorizon"); var up: Vector3 = game.day.sea.get_shader_parameter("uSky"); var tint := far.lerp(up, .3)
	for i in list.size():
		var r: Array = list[i]; var u: float = r[1] / r[2]; var s: float = r[3] + r[4] * (1 - pow(1 - u, 1.8)); var f: float = minf(1, u * 8) * pow(1 - u, 1.4) * r[5] * .62
		multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, r[6]) * Basis.from_scale(Vector3(s, 1, s)), r[0])); multimesh.set_instance_color(i, Color(tint.x * f, tint.y * f, tint.z * f))
