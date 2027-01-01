class_name Effects extends Node3D
## Street lamps, smoke, skid marks, contact shadows and what the tyres throw. Particles are written
## once into ring buffers; the shaders fly them, so a quiet frame costs nothing here.
const DUST := {1: [0xaba498, 1.15], 2: [0x9b8466, 1.35], 3: [0x5b4631, 1.25], 5: [0x7d7458, .75], 6: [0xd4ecf2, 1.6], 7: [0xc8cacd, .15], 8: [0xc8cacd, .15]}
const SPRAY := { ## rate, roll, size, throw, colours, blade
	3: [30.0, 2.2, .05, .11, 1.0, [0x3d2814, 0x4d3218, 0x2e1f10, 0x5a3c1e], false], 2: [18.0, 1.1, .03, .07, .9, [0x7a5a36, 0x8a6a42, 0x634a2e], false],
	5: [16.0, .9, .04, .09, .8, [0x4f7a22, 0x64902c, 0x3e641c, 0x5c4426], true], 1: [8.0, .35, .018, .035, .75, [0x8d887d, 0x76726a, 0xa29d90], false], 6: [45.0, 4.0, .025, .055, 1.2, [0xbcd0d6, 0xd8e6ea, 0xa9bfc6], false]}
const DIRT := {0: [-.0015, 0x5c574c], 1: [.01, 0x77705f], 2: [.018, 0x6a5840], 3: [.07, 0x3a2c1f], 4: [.002, 0x6d675c], 5: [.006, 0x4b4630], 6: [-.12, 0x4a4636]}
class Ring:
	var mm := MultiMesh.new()
	var node := MultiMeshInstance3D.new()
	var at := 0
	var last := 0.0
	func add(t: Transform3D, c: Color, u: Color) -> void: mm.set_instance_transform(at, t); mm.set_instance_color(at, c); mm.set_instance_custom_data(at, u); at = (at + 1) % mm.instance_count
var smoke: Ring; var bits: Ring; var drops: Ring; var skids: Ring; var shade: Ring
var clock := 0.0
var warm := false; var borrow := Vector3.INF; var power := 0.0 ## a fire or a lantern takes the second street light
var heads := PackedVector3Array(); var lights: Array[OmniLight3D] = []; var pool: ShaderMaterial; var pools: Array[MultiMeshInstance3D] = []; var bulb: ShaderMaterial; var masts: Array[MeshInstance3D] = []; var mast: ShaderMaterial; var pick := 0.0; var chimneys: MeshInstance3D
var halos: ShaderMaterial; var flares := MultiMesh.new() ## round the street lamps; and on the truck (two tail lights, two head lights) and the nearest fire
var phase := ""; var since := 99.0; var warmth := 0.0; var throttle := 0.0; var acc := 0.0; var dust := [0.0, 0.0, 0.0, 0.0]; var carry := [0.0, 0.0, 0.0, 0.0]; var stamp := [Vector3.INF, Vector3.INF, Vector3.INF, Vector3.INF]
var normal := [Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP]; var dark := [0.0, 0.0, 0.0, 0.0]; var under := 0.0
var rinse := 0.0 ## dirt a wash by hand is still taking off (K7)
var dirt := .22; var dirt_color := Color.hex(0x6a5840ff).srgb_to_linear()

func mat(file: String, order := 0) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % file); m.render_priority = order; return m
func lin(hex: int) -> Color: return Color.hex((hex << 8) | 255).srgb_to_linear()
func ring(mesh: Mesh, m: Material, n: int) -> Ring:
	var r := Ring.new(); r.mm.transform_format = MultiMesh.TRANSFORM_3D; r.mm.use_colors = true; r.mm.use_custom_data = true; r.mm.mesh = mesh; r.mm.instance_count = n
	var none := Transform3D(Basis(Vector3.ZERO, Vector3(-1e6, 1, 0), Vector3.ZERO), Vector3.ZERO)
	for i in n: r.mm.set_instance_transform(i, none)
	r.node.multimesh = r.mm; r.node.material_override = m; r.node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.node.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); r.node.visible = false; add_child(r.node); return r

func _ready() -> void:
	var k: float = {low = .4, medium = .7, high = 1.0, ultra = 1.2}[Quality.name_]
	var quad := QuadMesh.new(); var flat := PlaneMesh.new(); flat.size = Vector2.ONE; var clod := SphereMesh.new(); clod.radius = 1; clod.height = 2; clod.radial_segments = 5; clod.rings = 2
	var noise := FastNoiseLite.new(); noise.noise_type = FastNoiseLite.TYPE_VALUE; noise.frequency = 1.0 / 16; noise.fractal_octaves = 3; noise.fractal_lacunarity = 2.1; var nt := NoiseTexture2D.new(); nt.width = 128; nt.height = 128; nt.seamless = true; nt.noise = noise
	smoke = ring(quad, mat("smoke", 14), 560); smoke.node.material_override.set_shader_parameter("uNoise", nt)
	bits = ring(clod, mat("bit"), int(420 * k)); drops = ring(clod, mat("drop", 13), int(260 * k)); drops.node.material_override.set_shader_parameter("uDrag", .9)
	skids = ring(flat, mat("skid", 9), 180); shade = ring(flat, mat("contact", 9), 5)
	for i in 180: skids.mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
	var d: Dictionary = (load("res://world/lines.res") as Pack).data
	bulb = mat("bulb"); pool = mat("glow", 9); pool.set_shader_parameter("color", Vector3(.93, .76, .47))
	for l in d.lamps:
		var glows: bool = l.mat.transparent; var e: PackedFloat32Array = l.at
		if not glows and l.mat.color[0] < .031: continue # iron parts are drawn by the land
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = l.mesh; mm.instance_count = e.size() / 16
		for i in mm.instance_count:
			var o := i * 16; var t := Transform3D(Vector3(e[o], e[o + 1], e[o + 2]), Vector3(e[o + 4], e[o + 5], e[o + 6]), Vector3(e[o + 8], e[o + 9], e[o + 10]), Vector3(e[o + 12], e[o + 13], e[o + 14])); mm.set_instance_transform(i, t)
			if glows: heads.append(t * Vector3(0, 4.75, 1.25))
		var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.material_override = pool if glows else bulb; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
		if glows: n.visible = false; pools.append(n)
	# The lantern in the door of a camp's open tent lights up with the street.
	for s in World.t.sites:
		if s.id != "tent_gear": continue
		var e: PackedFloat32Array = s.buffer; var glass := CylinderMesh.new(); glass.top_radius = .07; glass.bottom_radius = .07; glass.height = .165; glass.radial_segments = 8; glass.rings = 0
		for i in e.size() / 16:
			var o := i * 16; var t := Transform3D(Vector3(e[o], e[o + 4], e[o + 8]), Vector3(e[o + 1], e[o + 5], e[o + 9]), Vector3(e[o + 2], e[o + 6], e[o + 10]), Vector3(e[o + 3], e[o + 7], e[o + 11]))
			var n := MeshInstance3D.new(); n.mesh = glass; n.material_override = bulb; n.position = t * Vector3(0, .785, .452); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); heads.append(n.position - Vector3(0, .1, 0))
	# The lamps under the roof of a filling station are among those the two lights stand in for.
	for s in World.t.sites:
		if s.id != "fuel_station": continue
		var e: PackedFloat32Array = s.buffer
		for i in e.size() / 16:
			var o := i * 16; var b := Basis(Vector3(e[o], e[o + 4], e[o + 8]), Vector3(e[o + 1], e[o + 5], e[o + 9]), Vector3(e[o + 2], e[o + 6], e[o + 10])).orthonormalized(); heads.append(Vector3(e[o + 3], e[o + 7], e[o + 11]) + b * Vector3(-.2, 3.3, 4.15))
	for i in 2: var o := OmniLight3D.new(); o.light_color = Color("ffc68a"); o.omni_range = 26; o.omni_attenuation = 1.6; o.visible = false; add_child(o); lights.append(o)
	# Soft light round every lamp, and round what shines on the truck.
	halos = mat("halo", 15); var round_ := MultiMesh.new(); var bloom := MultiMeshInstance3D.new(); round_.transform_format = MultiMesh.TRANSFORM_3D; round_.use_colors = true; round_.mesh = quad; round_.instance_count = heads.size()
	for i in heads.size(): round_.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 1.7), heads[i] + Vector3.UP * .1)); round_.set_instance_color(i, Color(1, .62, .26))
	bloom.multimesh = round_; bloom.material_override = halos; flares.transform_format = MultiMesh.TRANSFORM_3D; flares.use_colors = true; flares.mesh = quad; flares.instance_count = 5
	for i in 5: flares.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3.DOWN * 900)); flares.set_instance_color(i, Color.BLACK)
	var own := MultiMeshInstance3D.new(); own.multimesh = flares; own.material_override = mat("halo", 15); own.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5)
	for n in [bloom, own]: n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
	mast = mat("glow", 15); mast.set_shader_parameter("color", Vector3(1, .235, .157)); mast.set_shader_parameter("mast", true)
	for b in World.t.beacons: var o := MeshInstance3D.new(); o.mesh = quad; o.material_override = mast; o.position = Vector3(b.x, b.y, b.z); o.extra_cull_margin = 10; add_child(o); masts.append(o)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = d.smoke; a[Mesh.ARRAY_TEX_UV] = d.puff; var pm := ArrayMesh.new(); pm.add_surface_from_arrays(Mesh.PRIMITIVE_POINTS, a)
	chimneys = MeshInstance3D.new(); chimneys.mesh = pm; chimneys.material_override = mat("chimney", 13); chimneys.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(chimneys)

## Lamps, mast and chimneys: everything that needs no truck.
func town(eye: Vector3, night: float, dt: float, low := 0.0) -> void:
	var on := clampf((night - .25) / .35, 0, 1); var glim := maxf(on, .55 * low); bulb.set_shader_parameter("power", glim * 3.2); halos.set_shader_parameter("power", glim * 3.0) # lit already while the sun stands low
	pool.set_shader_parameter("power", on * .5)
	for p in pools: p.visible = on > 0
	pick -= dt
	if pick <= 0 and on > 0:
		pick = .3; var a := -1; var b := -1; var da := INF; var db := INF
		for i in heads.size():
			var d := heads[i].distance_squared_to(eye)
			if d < da: b = a; db = da; a = i; da = d
			elif d < db: b = i; db = d
		if b >= 0: lights[0].position = heads[a]; lights[1].position = heads[b]
	for l in lights: l.light_color = Color("ffc68a"); l.visible = on > 0; l.light_energy = on * 30 / PI * Day.gain; l.omni_range = 26
	if borrow != Vector3.INF: var l := lights[1]; l.visible = true; l.position = borrow; l.light_color = Color("ffa25c") if warm else Color("ffc68a"); l.light_energy = power / PI * Day.gain; l.omni_range = 17; pick = 0
	var lit := fmod(Time.get_ticks_msec() / 1000.0, 1.5) < .5; mast.set_shader_parameter("power", .35 + .65 * night)
	for m in masts: m.visible = lit; m.scale = Vector3.ONE * (4 + 10 * night)

func drive(game: Game, dt: float) -> void:
	dt = minf(dt, .1); clock += dt; RenderingServer.global_shader_parameter_set("w_fx", clock)
	var light: float = game.day.state.daylight; var t := game.truck; var body := game.view.global_transform; var v := t.linear_velocity
	for r in [smoke, bits, drops]: r.node.material_override.set_shader_parameter("uDay", light); r.node.visible = r.last > clock
	_shine(game, body, t); _exhaust(game, t, body, v, dt); _wheels(game, t, body, v, light, dt)

## Tail lights burn with the head lights and flare up with the brakes; by day they are dark red glass.
var lit := Vector2(-1, -1)
func _shine(game: Game, body: Transform3D, t: Truck) -> void:
	var night: float = game.day.state.night; var head: float = (2.0 if game.cinema.on else maxf(night, .72)) if game.lamps == 1 else 0.0 if game.lamps == 0 else night # as the lamps themselves
	var now := Vector2(1.0 if t.running and head > .28 else 0.0, 1.0 if t.running and t.pedal > .06 else 0.0)
	if now != lit: lit = now; for m: ShaderMaterial in game.view.mats.values(): m.set_shader_parameter("lit", lit)
	var eye := (game.cam.global_position - body.origin).normalized().dot(body.basis.z)
	for i in 4:
		var back := i < 2; var side := -1 if i % 2 else 1; var k := clampf((-eye if back else eye) * 1.6 - .15, 0, 1) * ((.35 * lit.x + .75 * lit.y) * (.55 + .45 * night) if back else clampf((head - .28) * 2, 0, 1) * (1.6 if head <= 1 else 1.9))
		flares.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * (.62 if back else 1.2)), body * ((Cars.at.stop if back else Cars.at.head) * Vector3(side, 1, 1)))); flares.set_instance_color(i, Color(k, k * .05, k * .025) if back else Color(k, k * .88, k * .66))
	var fire := borrow != Vector3.INF and power > 0; flares.set_instance_transform(4, Transform3D(Basis.from_scale(Vector3.ONE * (2.6 if warm else 1.0)), borrow if fire else Vector3.DOWN * 900)); flares.set_instance_color(4, Color(1, .42, .12) * clampf(power / 30, 0, .6) if fire else Color.BLACK)

func _puff(n: int, tip: Vector3, dir: Vector3, vel: Vector3, dt: float, o: Array) -> void: # speed, shade, alpha, size, grow, life, spread
	for i in n:
		var w: Vector3 = dir * o[0] * randf_range(.75, 1.25) + vel + Vector3(randf() - .5, randf() - .5, randf() - .5) * o[6]; var early := randf() * dt; var life: float = o[5] * randf_range(.75, 1.25)
		smoke.add(Transform3D(Basis(w, Vector3(clock - early, life, o[3] * randf_range(.8, 1.2)), Vector3(o[4] * randf_range(.75, 1.25), o[2] * randf_range(.8, 1.2), clampf(o[1] + (randf() - .5) * .08, 0, 1))), tip), Color.WHITE, Color(randf(), 0, 0, 0)); smoke.last = maxf(smoke.last, clock + life)

## A hard hit throws up what it lands on: outwards from every tyre that touched, or from the bumper that struck,
## more of it the harder the hit and the looser the ground (groundContact.ts, burst).
func burst(game: Game, i: Impact) -> void:
	var t := game.truck; var part := minf(1, i.force / 7); var v := t.linear_velocity; var spots := []; var light: float = game.day.state.daylight
	if i.crashed: spots.append(t.global_transform * Vector3(i.crash.from.x * .9, -.35, i.crash.from.z * 1.95 * Cars.at.under.y / 4.75))
	else: for w in 4: if t.touch[w]: spots.append(t.point[w])
	for at in spots:
		var kind := World.kind(at.x, at.z); var some: Array = DUST.get(kind, [0xc8cacd, .15]); var n := roundi((14 if i.crashed else 9) * part * minf(1.2, .25 + some[1] * .75))
		for q in n:
			var a := (q + randf()) / n * TAU; var out := (1.2 + 2.6 * randf()) * (.5 + part); var life := .7 + randf() * .7; var size := (.9 + randf() * .8) * (.7 + part * .7); var w := Vector3(cos(a) * out + v.x * .3, (.5 + randf() * 1.3) * (.5 + part), sin(a) * out + v.z * .3); var thrown := (kind == 3 or kind == 6) and q % 3 > 0
			if thrown: w = Vector3(w.x * 1.3, 1.6 + randf() * 2.4 * part, w.z * 1.3); life = 2 * w.y / 9.81; size *= .2
			smoke.add(Transform3D(Basis(w, Vector3(clock, life, size), Vector3.ZERO), at + Vector3(cos(a) * .3, .08 + randf() * .12, sin(a) * .3)), lin(some[0]) * (.38 + .62 * light), Color(randf(), 2 if thrown else 1, 0, 0)); smoke.last = maxf(smoke.last, clock + life)

func _exhaust(game: Game, t: Truck, body: Transform3D, v: Vector3, dt: float) -> void:
	if game.phase != phase:
		if game.phase == "CATCHING": since = 0
		phase = game.phase
	since += dt; var on := phase == "RUNNING" or phase == "CATCHING"; warmth = minf(1, warmth + dt / 120) if on else maxf(0, warmth - dt / 600); var gas := absf(t.throttle)
	if on:
		var tip: Vector3 = body * Cars.at.tip; var dir := (body.basis * Vector3(.12 * signf(Cars.at.tip.x), -.08, -1)).normalized(); var r := t.rpm / 1000; var cold := 1 - warmth; var heavy := gas * clampf(t.lab.et / game.sound.full, 0, 1); var rate := 7 + r * 4 + heavy * 26
		var o := [2.2 + r * 1.3, .72 - .5 * heavy + .18 * cold, .07 + .22 * heavy + .07 * cold, .1, .5 + .2 * r, 2.2 + cold, .35]
		if since < 3.2:
			var k := pow(1 - since / 3.2, .7); o = [o[0] + 1.4 * k, o[1] * (1 - k) + .24 * k, o[2] * (1 - k) + .24 * k, .1, o[4] + .35 * k, o[5] + 1.1 * k, .7]; rate += 50 * k
		acc += dt * rate; var n := int(acc); acc -= n; _puff(n, tip, dir, v, dt, o)
		var stab := (gas - throttle) / maxf(dt, 1e-3)
		if stab > 2.5 and phase == "RUNNING": var soot := "d" in str(Cars.of(t.id).get("sound", ["", 8, ""])[2]); _puff(mini(18 if soot else 10, roundi(stab * (2.2 if soot else 1.2))), tip, dir, v, dt, [3.4, .05 if soot else .1, .62 if soot else .42, .16, 1.25, 2.4, .5])
	throttle = gas

static func lay(n: Vector3, f: Vector3) -> Basis:
	f = f.slide(n); f = f.normalized() if f.length_squared() > 1e-5 else n.cross(Vector3.RIGHT).normalized(); return Basis(n.cross(f), n, f)

func _wheels(game: Game, t: Truck, body: Transform3D, v: Vector3, light: float, dt: float) -> void:
	var fast := absf(t.speed); var fw := body.basis.z; var settle := 1 - exp(-dt * 9); var foot := []; var wide: float = Cars.of(t.id).get("width", .26); var dim := .32 + .68 * light; var down := 0; var rate := 0.0; var seen := 0; var goal := dirt_color; var hubs := t.hubs(body, game.drawn.slice(1)); var low_ := 0.0
	shade.node.visible = true
	for i in 4:
		var on := t.touch[i]; var kind := t.under[i]; var n: Vector3 = t.normal[i]
		if on: normal[i] = normal[i].lerp(n, settle).normalized()
		var up: Vector3 = normal[i]; var lift := lerpf(.085, .028, smoothstep(.62, .94, World.road(t.point[i].x, t.point[i].z))); low_ += lift / 4; foot.append(body * hubs[i].origin - up * (game.truck.radius - game.low[i]))
		var head := (body.basis * Vector3(sin(t.angle[i]), 0, cos(t.angle[i])))
		dark[i] += ((minf(.78, (.36 + .34 * clampf(t.load_[i] / 4200, .25, 1.25)) * dim) if on else 0.0) - dark[i]) * settle
		shade.mm.set_instance_transform(i, Transform3D(lay(up, head) * Basis.from_scale(Vector3(wide * 1.8, 1, game.truck.radius * 1.9)), foot[i] + up * lift)); shade.mm.set_instance_custom_data(i, Color(dark[i], 0, 0, 0))
		if not on: stamp[i] = Vector3.INF; carry[i] = 0.0; continue
		down += 1; var p: Vector3 = t.point[i]; var k := i ^ 1; var slip := absf(t.lab.slip[k]); var side := rad_to_deg(atan2(absf(t.lab.dv[k]), maxf(1, absf(t.lab.du[k])))); var hard := kind == 0 or kind == 4
		if DIRT.has(kind):
			var r: float = DIRT[kind][0]; rate += r * (minf(fast, 18) / 1.5 + minf(3, slip * 12)) if r > 0 else r * (1 + fast * .4); seen += 1
			if r > 0: goal = lin(DIRT[kind][1])
		var skid := slip > .22 or side > 11 and fast > 1 or t.handbrake and fast > 1.2
		if not hard or not skid: stamp[i] = Vector3.INF
		elif stamp[i] == Vector3.INF: stamp[i] = p
		else:
			var gap: Vector3 = p - stamp[i]
			if gap.length_squared() > .18:
				if gap.length_squared() < 16: skids.add(Transform3D(lay(n, gap) * Basis.from_scale(Vector3(wide * 1.12, 1, clampf(gap.length() * 1.18, .48, 1.05))), (p + stamp[i]) * .5 + n * (lift - .008)), Color(lin(0x141517), 1) * .72, Color()); skids.node.visible = true
				stamp[i] = p
		var much: float = (minf(1.5, slip * 2.2 + side * .04) if skid and fast > 2.2 else 0.0) if hard else (maxf(0, fast - 2.2) * .075 + maxf(0, slip - .14) * 1.9) * DUST[kind][1] * (1.0 if kind in [3, 6] else 1 - .9 * game.day.weather.z) # wet ground raises no dust
		if much > .06:
			dust[i] += minf(dt, .05) * much * 16
			while dust[i] >= 1:
				dust[i] -= 1; var kick := minf(3.2, .5 + fast * .18 + slip * 1.8); var w := Vector3(-fw.x * kick * .45 + (randf() - .5) * .9, .45 + randf() * .65 + (.7 if kind == 6 else 0.0), -fw.z * kick * .45 + (randf() - .5) * .9)
				var life := (.45 if kind == 6 else .65) + randf() * .4; var size := (.65 + minf(1.2, much * .55)) * randf_range(.8, 1.2); var thrown := kind == 3 or kind == 6
				if thrown: w = Vector3(w.x * 1.65, randf_range(1.1, 2.4), w.z * 1.65); life = 2 * w.y / 9.81; size *= .18
				var c := lin(0xadc0c2 if kind == 6 else 0xc8cacd if hard else DUST[kind][0]) * (.38 + .62 * light)
				smoke.add(Transform3D(Basis(w, Vector3(clock, life, size), Vector3.ZERO), p + Vector3((randf() - .5) * .14 - fw.x * .22, .09 + randf() * .06, (randf() - .5) * .14 - fw.z * .22)), c, Color(randf(), 2 if thrown else 1, 0, 0)); smoke.last = maxf(smoke.last, clock + life)
		else: dust[i] = maxf(0, dust[i] - dt * 2)
		# Rain lies on hard ground: the tread lifts it as it does the shallows of a lake.
		var film := hard and game.day.weather.z > .3
		if not film and not SPRAY.has(kind) or game.walker: carry[i] = 0.0; continue
		var s: Array = SPRAY[6 if film else kind]; var tread := t.lab.w[k] * game.truck.radius; var gap2 := absf(tread - t.lab.du[k]); var wet := film or kind == 6; var depth := .34 * game.day.weather.z * minf(1, absf(t.lab.du[k]) / 9) if film else 1.0
		carry[i] += (s[0] * maxf(0, gap2 - .3) + s[1] * maxf(0, absf(t.lab.du[k]) - 1.2)) * depth * minf(dt, .05); var count := mini(12, int(carry[i])); carry[i] -= count
		if count: _throw(count, s, wet, p, head, tread, v, gap2)
	if game.day.weather.y: rate -= .16 * game.day.weather.y; seen += 1 # the rain washes the truck
	if seen:
		dirt = clampf(dirt + rate / 4 * dt * .12, 0, 1); dirt_color = dirt_color.lerp(goal, dt * .4)
		for m in game.view.mats.values(): m.set_shader_parameter("dirt", dirt); m.set_shader_parameter("dirt_color", Vector3(dirt_color.r, dirt_color.g, dirt_color.b))
	if rinse > 0: # washed by hand: the dirt runs off in a few seconds, not at once
		var d := minf(rinse, dt * .2); rinse -= d; dirt = maxf(0, dirt - d)
		for m in game.view.mats.values(): m.set_shader_parameter("dirt", dirt)
	under += ((.42 + .07 * down if down >= 2 else 0.0) - under) * settle; var up := ((foot[3] - foot[0]) as Vector3).cross(foot[2] - foot[1]).normalized()
	if up.y < 0: up = -up
	shade.mm.set_instance_transform(4, Transform3D(lay(up, fw) * Basis.from_scale(Vector3(Cars.at.under.x, 1, Cars.at.under.y)), (foot[0] + foot[1] + foot[2] + foot[3]) * .25 + up * low_)); shade.mm.set_instance_custom_data(4, Color(under * dim, 1, 0, 0))

## A tyre lets go: air and dust out of its side, and shreds of the tread over the ground.
func rip(game: Game, i: int) -> void:
	var t := game.drawn[0]; var h := Gear.HUBS[i]; var side := t.basis.x * signf(h.x); var p: Vector3 = t * Vector3(h.x, game.view.data.rig["hub%d" % i].at.y - .22, h.y) + side * .16; var v := game.truck.linear_velocity; var light: float = game.day.state.daylight
	for n in 26:
		var w := side * randf_range(1.2, 4.2) + Vector3(randf() - .5, randf_range(-.1, .9), randf() - .5) * 2.2 + v * .55; var life := randf_range(.6, 1.5)
		smoke.add(Transform3D(Basis(w, Vector3(clock, life, randf_range(.55, 1.25)), Vector3.ZERO), p + side * randf() * .1), lin(0xb7a88e) * (.42 + .62 * light), Color(randf(), 1, 0, 0)); smoke.last = maxf(smoke.last, clock + life)
	for n in 34:
		var w := side * randf_range(.8, 4.5) + Vector3(randf() - .5, randf_range(.5, 1.5), randf() - .5) * 3.0 + v * .7; var land := (w.y + sqrt(w.y * w.y + 5.0)) / 9.81
		bits.add(Transform3D(Basis(w, Vector3(clock, land + randf_range(1.4, 2.6), land), Vector3(-randf_range(.02, .05) if n % 3 else randf_range(.02, .035), randf() * 6.3, randf() * 6.3)), p), lin([0x17181a, 0x222326, 0x2c2d2f].pick_random()), Color((randf() - .5) * 22, 0, 0, 0))
	bits.last = maxf(bits.last, clock + 4)

## Leaves and petals off a bush the truck runs through; `dust` for what a saw throws: many small crumbs.
func leaves(p: Vector3, tint: Array, v: Vector3, h: float, dust := false) -> void:
	for i in int((6 if dust else 3) + h * 14 * minf(1, v.length() / 6)):
		var w := v * randf_range(.15, .5) + Vector3(randf() - .5, randf_range(.5, 1.5), randf() - .5) * 1.7; var land := (w.y + sqrt(w.y * w.y + 19.62 * (1.4 if dust else h * .5))) / 9.81 * 1.25
		bits.add(Transform3D(Basis(w, Vector3(clock, land + randf_range(.3, 1.2), land), Vector3(randf_range(.004, .011) if dust else -randf_range(.02, .045), randf() * 6.3, randf() * 6.3)), p + Vector3(randf() - .5, randf() - .5, randf() - .5) * h), lin(tint.pick_random()), Color((randf() - .5) * 14, 0, 0, 0))
	bits.last = maxf(bits.last, clock + 2.5)

## Water thrown up round a point.
func splash(p: Vector3, h: float) -> void:
	for i in int(5 + h * 26):
		var a := randf() * TAU; var o := (.35 + randf()) * h * 1.5; var w := Vector3(cos(a) * o, (.8 + randf() * 1.7) * (.7 + h * 2.2), sin(a) * o); var size := .012 + randf() * .03 * (.6 + h); var land := (w.y + sqrt(w.y * w.y + 1.6)) / 9.81
		drops.add(Transform3D(Basis(w, Vector3(clock, minf(land, .45 + randf() * .5), land), Vector3(size, randf() * 6, randf() * 6)), p + Vector3(cos(a), .15, sin(a)) * h * .2), lin([0xbcd0d6, 0xd8e6ea, 0xa9c2c9].pick_random()), Color(0, 0, 0, 0))
	drops.last = maxf(drops.last, clock + 1)

func _throw(count: int, s: Array, wet: bool, p: Vector3, f: Vector3, tread: float, v: Vector3, spin: float) -> void:
	var r := drops if wet else bits; var side := Vector3(f.z, 0, -f.x); var dir := signf(tread) if tread != 0 else 1.0; var k := .9 if wet else .45
	for i in count:
		var out: float = minf(14, absf(tread)) * randf_range(.25, .8) * s[4]; var lat := (randf() - .5) * (1.4 + absf(tread) * .15); var size := randf_range(s[2], s[3])
		var w := Vector3(-f.x * dir * out + side.x * lat + v.x * .55, (randf_range(.8, 2.4) + minf(3, spin * .4)) * s[4] + v.y * .3, -f.z * dir * out + side.z * lat + v.z * .55); var h := randf_range(.04, .12)
		var land := (w.y + sqrt(maxf(0, w.y * w.y + 19.62 * (h - size * .3)))) / 9.81
		for j in 3: var e := exp(-k * land); land -= (h - size * .3 + (w.y + 9.81 / k) * (1 - e) / k - 9.81 * land / k) / ((w.y + 9.81 / k) * e - 9.81 / k)
		var life := minf(land, randf_range(.5, 1)) if wet else minf(randf_range(1.2, 2.1), land + 1.4)
		r.add(Transform3D(Basis(w, Vector3(clock, life, land), Vector3(-size if s[6] and randf() < .7 else size, randf() * 6.3, randf() * 6.3)), p + Vector3(-f.x * dir * .24, h, -f.z * dir * .24) + side * (randf() - .5) * .2), lin(s[5].pick_random()), Color((randf() - .5) * 18, 0, 0, 0)); r.last = maxf(r.last, clock + life)
