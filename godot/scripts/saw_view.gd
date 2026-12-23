class_name SawView extends Node3D
## The motor saw at work (sawView.ts): it stands in the wood itself, so the bar really goes through the cut. Across a
## standing trunk from the side, down through a log, along the root of a bough. Two draw calls while it is in use, none otherwise.
const LONG := .43; const HIGH := .072; const SIDE := -.075; const LINKS := 46 ## the guide bar and its chain (sawModel.ts)
var game: Game; var body: Node3D; var chain := MultiMeshInstance3D.new(); var engine := AudioStreamPlayer.new()
var _is: Saw; var _run := 0.0; var _dust := 0.0; var _shake := 0.0; var _was := Vector3.ZERO; var _turn := Quaternion.IDENTITY; var _loud := 0.0

func _ready() -> void: engine.bus = "Bed"; engine.volume_db = -80; add_child(engine); chain.visible = false; add_child(chain)
func _make() -> void:
	body = game.scenery.loose("motor_saw"); add_child(body); var p: Array = game.scenery.shapes.saw_link[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = LINKS
	for i in LINKS: mm.set_instance_custom_data(i, Color.WHITE)
	mm.custom_aabb = AABB(Vector3(-.2, -.1, -.1), Vector3(.7, .2, .1)); chain.multimesh = mm; chain.material_override = p[1]; engine.stream = game.sound.clips.saw

## Where a link sits, `u` 0..1 once round: out along the top, round the nose, back below, round the sprocket.
static func link(u: float) -> Transform3D:
	var h := HIGH / 2 - .002; var a := LONG - .036; var b := -.055; var l := a - b; var c := PI * h; var d := fposmod(u, 1) * (2 * l + 2 * c); var x: float; var y: float; var t: float
	if d < l: x = b + d; y = h; t = 0
	elif d < l + c: t = (d - l) / h; x = a + sin(t) * h; y = cos(t) * h; t = -t
	elif d < 2 * l + c: x = a - (d - l - c); y = -h; t = PI
	else: t = (d - 2 * l - c) / h; x = b - sin(t) * h; y = -cos(t) * h; t = PI - t
	return Transform3D(Basis(Vector3.BACK, t), Vector3(x, y, SIDE))

## The bar along X, the top handle along Y, for the work at hand. `trunk`: the standing tree as felt (chop_view.gd).
static func pose(w: Saw, trunk: Dictionary, f: Vector3) -> Transform3D:
	var s := w.site; var c := Chop.cut_at(s, f); var p: Vector3 = trunk.at if trunk else c[0]; var to := Vector3(p.x - f.x, 0, p.z - f.z).normalized()
	if w.job == "fell" and trunk:
		# Lying on its side, across the trunk from the right, and through it away from the woodsman.
		var part := (w.done + w.deep) / w.need; var ox := (Vector3(to.z, 0, -to.x) * .93 + to * .37).normalized(); var oz := Vector3.UP; var oy := oz.cross(ox); var r: float = trunk.r
		var at: Vector3 = p - ox * (r + .15) + to * (-r * 1.02 - .03 + part * r * 1.75 - .06 * (1 - w.bite))
		if oy.dot(to) > 0: oy = -oy; oz = -oz # the body is held on the player's side of the bar
		return Transform3D(Basis(ox, oy, oz), at - oz * SIDE) # it is the bar, not the body beside it, that lies in the cut
	# Upright, square to the grain, down through it.
	var limb := w.job == "limb"; var wood := Vector3(c[1].x, c[1].y if limb else 0.0, c[1].z).normalized(); var out := to - wood * to.dot(wood); out.y = 0
	if out.length_squared() < .02: out = to
	out = out.normalized(); var r := .09 if limb else maxf(.12, minf(s.h, s.d) / 2); var top: float = c[0].y + .1 if limb else s.y + s.h + .055
	out.y = -.16 - .1 * w.deep; out = out.normalized(); var side := out.cross(Vector3.UP).normalized()
	return Transform3D(Basis(out, side.cross(out), side), Vector3(c[0].x, top + .03 * (1 - w.bite) - w.deep * (.17 if limb else s.h * .94), c[0].z) - out * (r + .13) - side * SIDE)

func update(dt: float, trunk: Dictionary) -> void:
	if not body: if game.scenery and not game.scenery.shapes.is_empty() and game.scenery.shapes.has("motor_saw"): _make()
	if not body: return
	var w := game.camp.work as Saw; var on := w != null and game.walker != null; body.visible = on; chain.visible = on; _voice(dt, w if on else null)
	if not on: _is = null; return
	var f := game.place(); var p := pose(w, trunk, f); var q := p.basis.get_rotation_quaternion(); var c: Vector3 = trunk.at if trunk else Chop.cut_at(w.site, f)[0]; var to := Vector3(c.x - f.x, 0, c.z - f.z).normalized()
	# Moving on to the next cut it swings over instead of jumping.
	if _is != w: _is = w; _was = p.origin; _turn = q
	var k := 1 - exp(-dt * 11); _was = _was.lerp(p.origin, k); _turn = _turn.slerp(q, k)
	# Up from below while the cord is pulled, with a jerk at each pull; then it trembles with the engine.
	var t := minf(1, w.time / Saw.START); var lift := minf(1, w.time / .3); var pull := exp(-pow((w.time - .14) / .06, 2)) + exp(-pow((w.time - .64) / .06, 2)) if t < 1 else 0.0; var back := (1 - t) * (1 - t * t * (3 - 2 * t) * .35)
	_shake += dt * (60 + 130 * w.rev); var j := .0011 + .0016 * w.rev + (.0035 if w.stuck > 0 else 0.0) if w.running() else 0.0
	var at := _was - to * .16 * back + Vector3.UP * (-.45 * (1 - lift) * (1 - lift) + .02 * pull + .05 * back) + Vector3(sin(_shake), sin(_shake * 1.31 + 1), sin(_shake * .83 + 2)) * j
	body.global_transform = Transform3D(Basis(_turn) * Basis.from_euler(Vector3(sin(_shake * .9) * j * 3 - .12 * pull, 0, sin(_shake * 1.17) * j * 3 + .05 * pull)), at); chain.global_transform = body.global_transform
	_run = fmod(_run + dt * (maxf(0, w.rev - .24) * 7.3 if w.running() and w.stuck <= 0 else 0.0), 1)
	for i in LINKS: chain.multimesh.set_instance_transform(i, link(i / float(LINKS) + _run))
	# Sawdust comes off in a stream where the chain leaves the wood, back towards the body.
	if not w.cutting(): return
	_dust -= dt * (1 + 5 * w.bite * w.rev)
	if _dust <= 0: _dust = .1; var x := body.global_basis.x; game.fx.leaves(body.global_transform * Vector3(.05, -.05, SIDE), [0xe0c48e, 0xd2ad72, 0xc79c62], Vector3(-x.x * 3.4 - to.x * .8, 0, -x.z * 3.4 - to.z * .8), .1 + .16 * w.rev, true)

## The loop follows the engine and sinks under load.
func _voice(dt: float, w: Saw) -> void:
	if w: for id in w.heard: game.heard.append(id)
	if w: w.heard.clear()
	var to := .2 + .24 * w.rev + .1 * w.bite if w and w.running() and not game.frozen else 0.0; _loud = lerpf(_loud, to, 1 - exp(-dt * 14))
	if _loud < .003 and to == 0: if engine.playing: engine.stop()
	if _loud < .003 and to == 0: return
	if not engine.playing: engine.play()
	engine.volume_db = linear_to_db(maxf(1e-4, _loud)); if w: engine.pitch_scale = .38 + .95 * w.rev
