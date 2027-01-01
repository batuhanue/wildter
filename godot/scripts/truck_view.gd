class_name TruckView extends Node3D
## The car in use, the Wildter (tools/godot/art/wildter) or one of the fifty (tools/godot/art/cars): a few pieces near by, one far off. Doors, wheels, needles, levers and springs are parts
## of those pieces; the shader puts every part where `move` says, so all of it moves without a draw call of its own.
var data: Dictionary; var mats := {}; var near := true; var fine := {}; var far: Array[MeshInstance3D] = []; var rows := PackedVector4Array(); var bone := {}
var lamps: Array[SpotLight3D] = []; var shade: MeshInstance3D
var low := PackedFloat64Array([0, 0, 0, 0]); var ground := [Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP]; var twist := 0.0; var spare := Transform3D(); var loose := false ## the fifth wheel, where it is while off the tailgate; tyre squash, the ground under each, frame twist
var cut := Vector4.ZERO: ## which tyres are torn, and how far they have come off
	set(v):
		if v == cut: return
		cut = v; for k in mats: mats[k].set_shader_parameter("torn", v)
var rim := MeshInstance3D.new(); var hinge := Node3D.new() ## the lit edge of the driver's door while it can be opened
var hood := 0.0; var cargo := true; var uncapped := false ## how far the bonnet is up; the load on the rack; the filler's cap off
var now := {speed = 0.0, rpm = 0.0, fuel = 0.0, heat = 0.0, gear = 0.0, range = 0.0, gas = 0.0, brake = 0.0, clutch = 0.0, wipe = 0.0, head = 0.0, spin = 0.0} ## what the needles, levers and pedals show, a little behind the truth
const GATE := {0: Vector2(0, 0), 1: Vector2(-1, 1), 2: Vector2(-1, -1), 3: Vector2(0, 1), 4: Vector2(0, -1), 5: Vector2(1, 1), -1: Vector2(1, -1)}

## What the Wildter does not say of itself: the shape of its tyres, its lamps, its dials, how far things open.
const OWN := {tyre = [.24, .16, .43], tail = -1.9, lamps = [[.61, .18, .09615, .09615]], dome = [0, 1.0, -.7], beam = [0, .32, 2.12], box = [[-2.6, -1.7, -3.6], [2.6, 2.5, 2.8]]}
var car := "" ## the one that is drawn
var beams := true; var lidded := false ## false for a friend's car (K8): it brings no lamp of its own into the valley; its boot has a lid
var parts: Array[Node] = []; var tale := {} ## the full numbers of it
static func file(id: String) -> String: return "res://world/truck.res" if id == Cars.FIRST else "res://world/cars/%s.res" % id

func _ready() -> void:
	rows.resize(141); for k in ["paint", "glass", "shade"]: var m := ShaderMaterial.new(); m.shader = load("res://shaders/wildter%s.gdshader" % ("_glass" if k == "glass" else "")); mats[k] = m
	var l := SpotLight3D.new(); l.light_color = Color("fff1d0"); l.spot_range = 62; l.spot_angle = rad_to_deg(.7); l.spot_attenuation = 1.2; l.spot_angle_attenuation = .8; l.visible = false # one wide beam stands in for the pair, as on the web
	if beams: add_child(l); lamps.append(l)
	else: l.free()
	rim.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rim.visible = false; add_child(hinge); hinge.add_child(rim)
	var glow := StandardMaterial3D.new(); glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; glow.cull_mode = BaseMaterial3D.CULL_DISABLED; glow.albedo_color = Color("ffe6ae"); rim.material_override = glow
	mats.shade.set_shader_parameter("thin", .014)
	if beams: wear(Cars.FIRST)

## Draws another car from now on. The materials stay, so nothing is compiled anew; `pack` when it has been read already.
func wear(id: String, pack: Resource = null) -> void:
	if car == id: return
	if pack == null: pack = load(file(id))
	car = id; _camp = -1; camp = 0; data = (pack as Pack).data; tale = OWN.duplicate(); tale.merge(data, true); for o in parts: remove_child(o); o.queue_free()
	parts.clear(); fine.clear(); far.clear(); bone.clear(); for i in 47: move_row(i, Transform3D())
	for i in data.bones.size(): bone[data.bones[i]] = i
	var v := func(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])
	var lit := PackedVector4Array(); for i in 6: var q: Array = tale.lamps[mini(i, tale.lamps.size() - 1)] if tale.lamps else [9, 9, .1, .1]; lit.append(Vector4(q[0], q[1], q[2], q[3]))
	for k in mats: mats[k].set_shader_parameter("tyre", v.call(tale.tyre)); mats[k].set_shader_parameter("age", v.call(tale.get("age", [.15, .35, 0]))); var c: Array = tale.get("crust", [0, 0, 0, -9]); mats[k].set_shader_parameter("crust", Vector4(c[0], c[1], c[2], c[3])); mats[k].set_shader_parameter("axles", Vector3(data.rig.hub0.at.y, data.rig.hub0.at.z, data.rig.hub2.at.z))
	mats.paint.set_shader_parameter("lamp", lit); mats.paint.set_shader_parameter("tail", tale.tail); mats.paint.set_shader_parameter("dome", v.call(tale.dome))
	var lo: Vector3 = v.call(tale.box[0]); var box := AABB(lo, v.call(tale.box[1]) - lo); var beam: Vector3 = v.call(Cars.of(id).spots.beam if Cars.of(id) else tale.beam)
	if lamps: lamps[0].transform = Transform3D(Basis.looking_at(Vector3(0, -.77, 12.08)), beam)
	lidded = Cars.of(id).spots.has("boot") if Cars.of(id) else false
	for id_ in data.meshes:
		var o := MeshInstance3D.new(); o.mesh = data.meshes[id_]; var glass: bool = id_.ends_with("glass"); o.material_override = mats.glass if glass else mats.paint; o.custom_aabb = box; add_child(o); parts.append(o)
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if not id_.begins_with("far"): fine[id_] = o; continue
		far.append(o); if not glass: shade = o
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var at: Vector3 = data.rig.doorL.at
	for loop: PackedVector3Array in data.edge:
		var n := loop.size()
		for i in n:
			var a := loop[i] - at; var b := loop[(i + 1) % n] - at; if a.is_equal_approx(b): continue
			var t := (b - a).normalized() * .004; var s := t.cross(Vector3.RIGHT); var q := []; for p: Vector3 in [a - t - s, b + t - s, b + t + s, a - t + s]: q.append(p + Vector3(.006, 0, 0))
			for k in [0, 1, 2, 0, 2, 3]: st.add_vertex(q[k])
	rim.mesh = st.commit(); hinge.position = at; level(true)

func lights(night: float, engine: bool) -> void:
	var p := (night - .28) / .72 * (26 if engine else 9) if night > .28 else 0.0
	for l in lamps: l.visible = p > 0; l.light_energy = p * 5.5 / PI * Day.gain
	mats.paint.set_shader_parameter("glow", Vector4(p / 26, clampf(night * 1.6 - .2, 0, 1) * (.9 if engine else .25), dome, 0))
var dome := 0.0

func level(full: bool) -> void:
	near = full
	for id in fine: fine[id].visible = full
	# The light model throws the shadow of the near one too: the outline is the same, at a tenth of the triangles.
	for o in far: o.visible = not full or o == shade
	shade.material_override = mats.shade if full else mats.paint
	shade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if full else GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func soften(squash: PackedFloat64Array, normal: Array, bent: float, dt: float) -> void:
	low = squash; var k := 1 - exp(-minf(.1, dt) * 45); twist += (bent - twist) * k
	for i in 4: ground[i] = ground[i].lerp(normal[i], k).normalized()

## Puts a part where it is now: `t` moves it from its place at rest, in the truck's frame.
func move(id: String, t: Transform3D) -> void:
	if id in bone: move_row(bone[id], t)
func move_row(n: int, t: Transform3D) -> void:
	var i := n * 3; var b := t.basis; var o := t.origin
	rows[i] = Vector4(b.x.x, b.y.x, b.z.x, o.x); rows[i + 1] = Vector4(b.x.y, b.y.y, b.z.y, o.y); rows[i + 2] = Vector4(b.x.z, b.y.z, b.z.z, o.z)
## About its own hinge.
func swing(id: String, angle: float) -> Transform3D:
	var r: Dictionary = data.rig[id]; var b := Basis(r.axis, angle); var t := Transform3D(b, r.at - b * r.at); move(id, t); return t
## The roof of a camper: 0 folded for the road, 1 up. Its model is drawn with everything open.
var camp := 0.0; var _camp := -1.0
func _pitch() -> void:
	_camp = camp; var r: Dictionary = data.rig
	if "tent" in r:
		var up := smoothstep(.15 if "awning" in r else 0.0, 1, camp); var t: Dictionary = r.tent; var tall := up
		if "poptop" in r: var a: float = r.poptop.open; swing("poptop", a * (1 - up)); tall = tan(a * up) / tan(a)
		# Cloth falls in on itself as the lid comes down; the tent on a rack is laid flat upon its floor and tucked in.
		var tuck := Vector3(1, tall, 1) if "poptop" in r else Vector3(lerpf(.66, 1, smoothstep(0, .55, up)), lerpf(.10, 1, up), lerpf(.70, 1, smoothstep(0, .55, up)))
		var b := Basis.from_scale(tuck); var at := Vector3(t.at.x, t.base, t.at.z); move("tent", GONE if tall < .02 else Transform3D(b, at - b * at))
	if "awning" in r:
		var q: Dictionary = r.awning; var out := smoothstep(0, .6, camp); var legs := smoothstep(.45, .8, camp); var b := Basis.from_scale(Vector3(maxf(out, .01), maxf(out, .01), 1)); move("awning", GONE if out <= 0 else Transform3D(b, q.at - b * q.at))
		# The poles go out with the edge of the sail, then slide down to the ground.
		var end: Vector3 = q.at + Vector3(q.side * q.reach, -q.drop, 0); var l := Basis.from_scale(Vector3(1, maxf(legs, .02), 1)); move("poles", GONE if out <= 0 else Transform3D(l, end - l * end + Vector3(-q.side * q.reach, q.drop, 0) * (1 - out)))
const GONE := Transform3D(Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO)

## What the driver's dials and levers show. `d`: {speed, rpm, fuel, gear, low, gas, brake, clutch, head, wet, running, night, inside, open}.
func tell(d: Dictionary, dt: float) -> void:
	var to := func(k: String, v: float, rate: float) -> void: now[k] += (v - now[k]) * (1 - exp(-dt * rate))
	var on: bool = d.running; var top: float = tale.dials.max if "dials" in tale else 160.0; var revs: float = tale.dials.rev if "dials" in tale else 5000.0; to.call("speed", clampf(absf(d.speed) * 3.6 / top, 0, 1.05), 9.0); to.call("rpm", clampf(d.rpm / revs, 0, 1.04) if on else 0.0, 14.0); to.call("fuel", d.fuel if on or d.key else 0.0, 1.6); to.call("heat", (.12 + .42 * d.warm) if on or d.key else 0.0, 1.2)
	var g: Vector2 = GATE.get(int(d.gear), Vector2.ZERO); to.call("gear", g.y, 12.0); now.lane = now.get("lane", 0.0) + (g.x - now.get("lane", 0.0)) * (1 - exp(-dt * 12)); to.call("range", d.low, 8.0); to.call("gas", d.gas, 14.0); to.call("brake", d.brake, 14.0); to.call("clutch", d.clutch, 14.0)
	now.head = d.head; now.spin = fmod(now.spin + dt * (d.rpm / 60 * TAU * .13 if on else 0.0), TAU); dome = move_toward(dome, clampf(d.night * 1.5 - .3, 0, 1) if d.open else 0.0, dt * 2.2)
	# Wipers: only while it rains, and they always finish their stroke.
	var beat := .9 + .7 * clampf(d.wet, 0, 1); if on and d.wet > .03 or now.wipe > 0: now.wipe += dt * beat; if now.wipe >= 1: now.wipe = fmod(now.wipe, 1.0) if on and d.wet > .03 else 0.0

## hubs: four transforms in the truck's frame.
func pose(eye: Vector3, hubs: Array, inside := false, door := 0.0, trunk := 0.0, wheel := 0.0, axles := []) -> void:
	var d := eye.distance_to(global_position); if near and d > 14.0 and not inside: level(false)
	elif not near and (d < 12.0 or inside): level(true)
	# From the seat nothing under the floor shows, and of the wheels only the spare, through the rear window.
	if near: var c := get_viewport().get_camera_3d(); fine.under.visible = not inside; fine.wheels.visible = not inside or c == null or global_basis.z.dot(-c.global_basis.z) < .2
	hinge.transform = Transform3D(Basis(Vector3.UP, -door), data.rig.doorL.at); swing("doorL", -door); swing("hood", -hood); swing("steering", wheel)
	# The tailgate swings to its hinge first, then the window lifts.
	var other := car != Cars.FIRST; var gate: Transform3D
	if not other: gate = swing("gate", smoothstep(0, .62, trunk / 1.75) * 1.82); swing("hatch", smoothstep(.38, 1, trunk / 1.75) * 1.22)
	else: # a window or a lid lifts first, the flap below it falls after
		var both: bool = data.rig.gate.open != 0 and data.rig.hatch.open != 0; var k := trunk / 1.75; swing("hatch", smoothstep(0, .62 if both else 1.0, k) * data.rig.hatch.open); gate = swing("gate", smoothstep(.38 if both else 0.0, 1, k) * data.rig.gate.open)
		if lidded or not data.carried or data.rig.gate.open == 0 or data.rig.spare.at.z > data.rig.gate.at.z + .25: gate = Transform3D()
	move("spare", spare * Transform3D(Spare.rest().inverse(), Vector3.ZERO) * Transform3D(Basis(), -data.spare) if loose else gate); move("cargo", Transform3D() if cargo else GONE); move("cap", GONE if uncapped else Transform3D())
	if camp != _camp: _pitch()
	var steer := 0.0
	for i in hubs.size():
		var h: Transform3D = hubs[i]; var rest: Vector3 = data.rig["hub%d" % i].at; move("hub%d" % i, h * Transform3D(Basis(), -rest))
		if other: move("link%d" % i, Transform3D(Basis(), h.origin - rest))
		if i < 2 or other: # the knuckle turns with the wheel, not round with it
			var up: Vector3 = axles[i >> 1].basis.y if axles.size() == 2 else Vector3.UP; var x := h.basis.x.normalized(); var z := x.cross(up).normalized(); move("knuckle%d" % i, Transform3D(Basis(x, z.cross(x), z), h.origin) * Transform3D(Basis(), -rest)); if i == 1: steer = -x.z if axles.is_empty() else -(axles[0].basis.inverse() * x).z
	if axles.size() == 2:
		for j in 2: move("axleF" if j == 0 else "axleR", axles[j] * Transform3D(Basis(), -(data.rig.axleF if j == 0 else data.rig.axleR).at))
		move("tie", axles[0] * Transform3D(Basis(), -data.rig.axleF.at) * Transform3D(Basis(), Vector3(steer * .185, 0, 0)))
	if near:
		var a4 := [4.5, 2.0 if tale.dials.small else 4.5, 2.0] if other else [4.6, 4.0, 2.2]; swing("speed", -now.speed * a4[0]); swing("revs", -now.rpm * a4[1]); swing("fuel", -now.fuel * a4[2]); swing("heat", -now.heat * a4[2]); swing("compass", -now.head); for p in ["gas", "brake", "clutch"]: swing(p, -now[p] * .24)
		var a: Vector3 = data.rig.gear.at; var b := Basis.from_euler(Vector3(now.gear * .17, 0, now.get("lane", 0.0) * .13)); move("gear", Transform3D(b, a - b * a)); swing("transfer", -now.range * .30)
		var w := sin(now.wipe * PI); w = w * w * (3 - 2 * w); swing("wiperL", -w * 1.45); swing("wiperR", -w * 1.45); swing("fan", now.spin * 1.2); swing("crank", now.spin)
	var at := PackedVector4Array(); var feet := PackedVector3Array(); var flat := global_basis.inverse()
	for i in 4: var h: Transform3D = hubs[i]; at.append(Vector4(h.origin.x, h.origin.y, h.origin.z, low[i])); feet.append((flat * ground[i]).normalized())
	for k in mats: var m: ShaderMaterial = mats[k]; m.set_shader_parameter("part", rows); m.set_shader_parameter("twist", twist); m.set_shader_parameter("hubs", at); m.set_shader_parameter("feet", feet)
	mats.glass.set_shader_parameter("opacity", .06 if inside else .30); mats.paint.set_shader_parameter("fill", 0.0 if inside else .9)
