class_name FuelView extends Node3D
## Diesel as it is seen and heard (fuelView.ts): the shelf, filler and can on the truck's flank, the holster on
## the nearest pump, the nozzle in the hand or the neck with the hose behind it.
const TAIL := Vector3(0, -.15, -.15)
var game: Game; var hook: Array[Node3D] = []; var can: Node3D; var gun: Node3D; var line := MeshInstance3D.new(); var was := Vector3.INF; var look := 0.0; var at := -1; var air := AudioStreamPlayer3D.new(); var level := 0.0

func _late() -> void:
	hook = [game.tools._one("fuel_holster"), game.tools._one("fuel_holster_bare")]; can = game.tools._one("jerrycan"); gun = game.tools._one("fuel_nozzle")
	line.material_override = game.scenery.plain(); line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; line.visible = false; add_child(line)
	air.bus = "Bed"; air.unit_size = 2.5; air.attenuation_filter_cutoff_hz = 20500; add_child(air)

static func tube(p: PackedVector3Array, r: float, color: Color) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_color(color); var last := PackedVector3Array(); var lean := PackedVector3Array()
	for k in p.size():
		var d := (p[mini(k + 1, p.size() - 1)] - p[maxi(0, k - 1)]).normalized(); var a := Vector3(d.z, 0, -d.x); a = Vector3.RIGHT if a.length() < .15 else a.normalized(); var b := d.cross(a); var ring := PackedVector3Array(); var out := PackedVector3Array()
		for q in 6: out.append(a * cos(q * TAU / 6) + b * sin(q * TAU / 6)); ring.append(p[k] + out[q] * r)
		if last: for q in 6: var n := (q + 1) % 6; for v in [[last, lean, q], [ring, out, n], [last, lean, n], [last, lean, q], [ring, out, q], [ring, out, n]]: st.set_normal(v[1][v[2]]); st.add_vertex(v[0][v[2]])
		last = ring; lean = out
	return st.commit()

func update(dt: float) -> void:
	if game.scenery.shapes.is_empty() or game.tools.boards.is_empty(): return
	if not can: _late()
	var f := game.camp.fuel; var n := f.nozzle; var car := game.view.global_transform; var eye := game.cam.global_transform; var g := game.gait
	var flat: bool = Cars.at.lidded and f.at == "truck" and (n.is_empty() or n.to == "hand" or n.to == "tank"); can.visible = not flat or game.tail > .03 # under the lid of a boot it lies down, and stands up to be filled
	if f.at is Array: can.global_transform = Transform3D(Basis(Vector3.UP, f.at[2]), Vector3(f.at[0], World.height(f.at[0], f.at[1]), f.at[1]))
	elif flat: can.global_transform = car * Transform3D(Basis(Vector3.BACK, Vector3.RIGHT, Vector3.UP), Fuel.SHELF + Vector3(-.23, .09, 0))
	elif f.at == "truck": can.global_transform = car * Transform3D(Basis(Vector3.UP, PI / 2), Fuel.SHELF)
	elif f.pouring: # its spout in the neck; the emptier it gets the higher the bottom comes
		var b := Basis(Vector3.BACK, PI / 2 - .42 + (1 - f.can / Fuel.CAN) * .8); can.global_transform = car * Transform3D(b * Basis(Vector3.UP, PI), Fuel.FILLER + Vector3(.05, .045, 0) - b * Vector3(-.15, .44, 0))
	else: can.global_transform = eye * Transform3D(Basis.from_euler(Vector3(.12, 1.25, .05)), Vector3(.4 - g.x, -.74 + g.y * .8, -.62))
	look -= dt
	if look <= 0:
		look = .5; at = -1; for i in f.pumps.size(): if Vector2(f.pumps[i].at.x - eye.origin.x, f.pumps[i].at.z - eye.origin.z).length() < 45: at = i
		if at >= 0: for h in hook: h.global_transform = Transform3D(Basis(Vector3.UP, f.pumps[at].yaw), f.pumps[at].at)
	var off: bool = not n.is_empty() and n.pump == at; hook[0].visible = at >= 0 and not off; hook[1].visible = at >= 0 and off; gun.visible = not n.is_empty(); line.visible = gun.visible
	if n:
		if n.to == "hand": gun.global_transform = eye * Transform3D(Basis.from_euler(Vector3(-.12, PI + .12, 0)), Vector3(.2 - g.x * .8, -.22 + g.y * .7, -.42))
		elif n.to == "tank": gun.global_transform = car * Transform3D(Basis.from_euler(Vector3(.32, -PI / 2, 0)), Fuel.FILLER + Vector3(.215, .075, 0))
		else: gun.global_transform = car * Transform3D(Basis.from_euler(Vector3(1.15, PI, 0)), Fuel.SHELF + Vector3(.02, .67, -.17))
		var end := gun.global_transform * TAIL
		if end.distance_squared_to(was) > 1e-6: was = end; line.mesh = tube(Fuel.hose(f.pumps[n.pump], end, null if n.to == "hand" else Transform3D(Basis(Vector3.UP, car.basis.get_euler().y), car.origin)), .0125, Color(0x272728ff))
	else: was = Vector3.INF
	_sound(f, dt)

func _sound(f: Fuel, dt: float) -> void:
	if f.clicks: f.clicks = 0; game.sound.shot("click", .6, 1.0, "Tyres")
	var id := "glug" if f.pouring else "flow" if f.nozzle.get("flow", false) else ""
	level = move_toward(level, 0.0 if game.frozen or not id else .55 if id == "glug" else .34, dt * 4); air.volume_db = linear_to_db(maxf(1e-4, level)); air.global_position = game.truck.global_position
	if id and (air.stream != game.sound.clips[id] or not air.playing): air.stream = game.sound.clips[id]; air.play()
	elif not id and level == 0 and air.playing: air.stop()
