class_name GearView extends Node3D
## The recovery kit where it is (gearView.ts): boards on the roof rack, under the arm or in the mud, the
## compressor with its four hoses, the plug tool in the tread, and what they sound like.
var game: Game; var boards: Array[Node3D] = []; var pump: Node3D; var tool: Node3D; var roll: Node3D; var lines := MeshInstance3D.new(); var laid := -1; var clock := 0.0; var air := AudioStreamPlayer3D.new(); var level := 0.0

func _one(id: String) -> Node3D:
	var n := game.scenery.loose(id); n.visible = false; add_child(n)
	for o in n.get_children(): o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	return n
func _late() -> void: # the scenery is ready only after the game
	for i in 2: boards.append(_one("recovery_board"))
	pump = _one("compressor"); tool = _one("plug_tool"); roll = _one("plug_kit"); lines.material_override = game.scenery.plain(); lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; lines.visible = false; add_child(lines)
	air.bus = "Bed"; air.unit_size = 2.5; air.attenuation_filter_cutoff_hz = 20500; add_child(air)

## A point beside the truck, on the ground, h metres up.
func _at(yaw: float, x: float, z: float, h: float) -> Vector3: var p := game.truck.global_position + Basis(Vector3.UP, yaw) * Vector3(x, 0, z); p.y = World.height(p.x, p.z) + h; return p

func _hoses(wheel: int, yaw: float) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_color(Color(0x8a5a3cff)); st.set_smooth_group(-1)
	for i in 4:
		var p := PackedVector3Array(); for v in Gear.hose(wheel, i): p.append(_at(yaw, v.x, v.z, v.y))
		var was := PackedVector3Array()
		for k in p.size():
			var d := (p[mini(k + 1, p.size() - 1)] - p[maxi(0, k - 1)]).normalized(); var a := (Vector3.RIGHT if absf(d.y) > .9 else Vector3.UP).cross(d).normalized(); var b := d.cross(a); var ring := PackedVector3Array()
			for q in 5: ring.append(p[k] + (a * cos(q * TAU / 5) + b * sin(q * TAU / 5)) * .0085)
			if was: for q in 5: var n := (q + 1) % 5; for v in [was[q], ring[n], was[n], was[q], ring[q], ring[n]]: st.add_vertex(v)
			was = ring
	st.generate_normals(); return st.commit()

func update(dt: float) -> void:
	if game.scenery.shapes.is_empty(): return
	if boards.is_empty(): _late()
	clock += dt; var kit := game.truck.kit; var held: bool = game.walker != null and game.camp.hand.get("id", "") == "boards"; var yaw := game.truck.global_basis.get_euler().y; var g := game.gait
	for i in 2:
		boards[i].visible = true
		if kit.boards: boards[i].global_transform = Gear.lie(kit.boards[i])
		elif held: boards[i].global_transform = game.cam.global_transform * Transform3D(Basis.from_euler(Vector3(.16, .1, -1.25)), Vector3(.37 + i * .045 - g.x, -.43 + g.y * .8 + i * .012, -.62))
		else: boards[i].global_transform = game.view.global_transform * Transform3D(Basis(Vector3.BACK, PI / 2), Vector3(-.735 - i * .045, 1.42, -.52)) # on edge outside the roof rack
	var w: int = kit.pump.get("wheel", -1)
	if w != laid:
		laid = w; lines.visible = w >= 0; pump.visible = w >= 0
		if w >= 0: lines.mesh = _hoses(w, yaw); var a := Gear.pump_at(w); pump.global_transform = Transform3D(Basis(Vector3.UP, yaw - signf(Gear.HUBS[w].y) * PI / 2), _at(yaw, a.x, a.y, 0))
	if w >= 0 and kit.blowing() > 0: pump.rotation.z = sin(clock * 170) * .004
	tool.visible = not kit.mending.is_empty(); roll.visible = tool.visible
	if tool.visible:
		var h := Gear.HUBS[kit.mending.wheel]; var s := signf(h.x); var n := signf(h.y); var t: float = kit.mending.t; var k: float = t / Gear.PUMP.mend
		# Worked in with a twist, drawn back a little, and pushed home.
		var deep := minf(1, k * 1.5) * .075 - (maxf(0, sin(t * 7)) * .012 if k < .75 else 0.0) - ((k - .85) * .6 if k > .85 else 0.0)
		tool.global_transform = Transform3D(Basis.from_euler(Vector3(0, yaw, -s * 1.2)) * Basis(Vector3.UP, sin(t * 7) * .7), _at(yaw, h.x + s * (.2 - deep), h.y + n * .1, .71 - deep * .35))
		roll.global_transform = Transform3D(Basis(Vector3.UP, yaw + s * 1.35), _at(yaw, s * 1.32, h.y + n * .12, 0))
	_sound(kit, dt)

## The compressor, a valve let open, a tyre that has just been cut.
func _sound(kit: Gear, dt: float) -> void:
	for i in kit.pops: game.sound.shot("burst", 1.0, .95 + i * .03, "Tyres")
	kit.pops.clear(); var b := kit.blowing(); var id := "pump" if b > 0 else "hiss" if b < 0 else ""
	if not id: for i in 4: if kit.hole[i] and kit.cold[i] > .5: id = "hiss"
	level = move_toward(level, 0.0 if game.frozen or not id else .5 if id == "pump" else .34, dt * 4); air.volume_db = linear_to_db(maxf(1e-4, level)); air.global_position = game.truck.global_position
	if id and air.stream != game.sound.clips[id]: air.stream = game.sound.clips[id]; air.play()
	elif id and not air.playing: air.play()
	elif level == 0 and air.playing: air.stop()
	if id == "pump": air.pitch_scale = 1.04 - .1 * minf(1, kit.cold[kit.pump.wheel] / 28)
	elif id: air.pitch_scale = 1
