class_name Rain extends Node3D
## Rain you can see (rainView.ts): streaks in a box of air round the eye, crowns where drops land, rings on open
## water, and the roofs' water running out of the downpipes of nearby houses. Nothing is drawn in dry weather.
const SPOUTS := { ## where the downpipes end, as shares of the placed box, and the way the water leaves them
	barn = [[-.278, .0432, .452, -1.5708], [.4827, .0432, -.452, 1.5708]]}
const CROWNS := 90; const POURS := 10; const REACH := 60.0
var game: Game; var streaks := MultiMeshInstance3D.new(); var crowns := MultiMeshInstance3D.new(); var pours := MultiMeshInstance3D.new()
var mats: Array[ShaderMaterial] = []; var homes := []; var mouths := PackedVector3Array(); var look := 0.0; var due := 0.0; var next := 0; var ring := 0.0; var drip := 0.0

func _ready() -> void:
	var quad := func(p: PackedVector3Array) -> ArrayMesh:
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = p; a[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
	var card: ArrayMesh = quad.call(PackedVector3Array([Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)]))
	for r in [[streaks, card, {low = 600, medium = 900, high = 1300, ultra = 1800}[Quality.name_], "rain"], [crowns, card, CROWNS, "crown"], [pours, _sheet(), POURS, "pour"]]:
		var o: MultiMeshInstance3D = r[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = r[1]; mm.instance_count = r[2]; var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % r[3]); m.render_priority = 13; mats.append(m)
		o.multimesh = mm; o.material_override = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); o.visible = false; add_child(o)
	for i in CROWNS: crowns.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3(0, -99, 0), Vector3.ZERO, Vector3.ZERO), Vector3.ZERO))
	pours.multimesh.visible_instance_count = 0
	for s in World.t.sites:
		if not SPOUTS.has(s.id): continue
		var b: PackedFloat32Array = s.buffer
		for i in b.size() / 16: homes.append([s.id, Transform3D(Basis(Vector3(b[i * 16], b[i * 16 + 4], b[i * 16 + 8]), Vector3(b[i * 16 + 1], b[i * 16 + 5], b[i * 16 + 9]), Vector3(b[i * 16 + 2], b[i * 16 + 6], b[i * 16 + 10])), Vector3(b[i * 16 + 3], b[i * 16 + 7], b[i * 16 + 11]))])

## A narrow sheet that leaves the pipe and falls; uv.y runs along the fall.
func _sheet() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in 8: for i in 3:
		var v := j / 7.0; var x := i / 2.0 - .5; st.set_uv(Vector2(i / 2.0, v)); st.add_vertex(Vector3(x * (.07 + .05 * v), -.3 * v * v - .04 * v, .24 * v + .012 * cos(x * 3)))
	for j in 7: for i in 2:
		for k in [0, 1, 3, 1, 4, 3]: st.add_index(j * 3 + i + k)
	return st.commit()

func _pipes(eye: Vector3) -> void:
	var near := homes.filter(func(h: Array) -> bool: return Vector2(h[1].origin.x - eye.x, h[1].origin.z - eye.z).length() < REACH); mouths.clear(); var n := 0
	near.sort_custom(func(a: Array, b: Array) -> bool: return a[1].origin.distance_squared_to(eye) < b[1].origin.distance_squared_to(eye))
	for h in near: for q in SPOUTS[h[0]]:
		if n >= POURS: break
		var t: Transform3D = h[1]; var at := t * Vector3(q[0], q[1], q[2]); var way := Basis(Vector3.UP, atan2(t.basis.z.x, t.basis.z.z) + q[3])
		pours.multimesh.set_instance_transform(n, Transform3D(way, at)); n += 1; mouths.append(Vector3(at.x, maxf(World.height(at.x, at.z), at.y - .4), at.z) + way.z * .24)
	pours.multimesh.visible_instance_count = n

func _land(now: float, p: Vector3, size: float) -> void:
	# Not a real transform: birth, seed and size sit where the turn would be.
	crowns.multimesh.set_instance_transform(next, Transform3D(Basis(Vector3(0, now, 0), Vector3(randf(), 0, 0), Vector3(size, 0, 0)), p)); next = (next + 1) % CROWNS

func update(dt: float, hard: float, cab: bool) -> void:
	var on := hard > .01; streaks.visible = on; crowns.visible = on; pours.visible = on and pours.multimesh.visible_instance_count > 0
	if not on: look = 0; return
	var cam := game.cam; var eye := cam.global_position; var now := fmod(Day.since(), 3600.0); var day := game.day
	var shine: Vector3 = (day.v3(day.pale) * .55 + Vector3.ONE * .3 * day.state.daylight) * Day.gain
	for m in mats: m.set_shader_parameter("u_eye", eye); m.set_shader_parameter("u_now", now); m.set_shader_parameter("u_hard", hard); m.set_shader_parameter("u_light", shine)
	var vp := get_viewport()
	mats[0].set_shader_parameter("u_px", 2 * tan(deg_to_rad(cam.fov) / 2) / maxf(1, vp.get_visible_rect().size.y * vp.get_final_transform().get_scale().y * vp.scaling_3d_scale))
	look -= dt
	if look <= 0:
		look = .7; _pipes(eye); var b := game.camp.barns.near(eye.x, eye.z, 22); var roof := Vector3.ZERO
		if b: var s: Dictionary = b.site; var p := Barns.spot(s, 0, 0); roof = Vector3(4.45 * s.w / Barns.BOX.w, 6.5 * s.d / Barns.BOX.d, s.y + 7.8 * s.h / Barns.BOX.h); mats[0].set_shader_parameter("u_dry", Vector4(p.x, p.y, sin(s.yaw), cos(s.yaw)))
		var shed := game.camp.hangar; if shed.near(eye.x, eye.z, 22): roof = Vector3(6.6, 7.6, shed.site.y + 8.0); mats[0].set_shader_parameter("u_dry", Vector4(shed.site.x, shed.site.z, sin(shed.site.yaw), cos(shed.site.yaw)))
		var d: Dictionary = game.camp.den if game.camp.den.get("id", "") != "hammock" else {} # the canvas over the player's own head, or the whole body of the van one sits in
		if d: var y: float = d.get("yaw", d.site.yaw if d.has("site") else 0.0); roof = Vector3(1.15, 2.9, d.y + 2.6) if d.id == "berth" else Vector3(1.6, 1.6, d.y + 2.3); mats[0].set_shader_parameter("u_dry", Vector4(d.x, d.z, sin(y), cos(y)))
		mats[0].set_shader_parameter("u_roof", roof)
	due += minf(.05, dt) * hard * 330; var f := -cam.global_basis.z; var way := atan2(f.x, f.z)
	while due >= 1:
		due -= 1
		if mouths and randf() < .22: _land(now, mouths[randi() % mouths.size()] + Vector3(randf() - .5, 0, randf() - .5) * .16, randf_range(.07, .12)); continue
		# Most of them where the eye looks: a drop behind the back is work for nothing.
		var a := way + (randf() - .5) * 2.1; var d := (4.5 if cab else 1.6) + 11 * pow(randf(), .8); var x := eye.x + sin(a) * d; var z := eye.z + cos(a) * d; var g := World.height(x, z); var w := World.water_level(x, z)
		if game.camp.barns.roofed(x, z) or game.camp.hangar.roofed(x, z) or game.camp.den and game.camp.den.id != "hammock" and Vector2(x - game.camp.den.x, z - game.camp.den.z).length() < 1.8: continue
		if w > g:
			ring += .12; if ring >= 1: ring = 0; game.works.rod.rings.drop(x, w, z, randf_range(.32, .52), .32, .8, .03)
		_land(now, Vector3(x, maxf(g, w), z), randf_range(.035, .07))
	# Now and then a drop reaches the camera's glass.
	drip += dt * hard * (1.3 if not cab and game.walker == null else 0.0); if drip >= 1: drip = randf() * .5; game.air.hit(6)
