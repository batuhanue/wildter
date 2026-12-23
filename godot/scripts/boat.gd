class_name Boat extends Node3D
## The valley's rowing boats in use (game.ts sail, boatView.ts): pushed off the bank, rowed, fished from and stepped out of.
## One that lies at a pier near by carries its oars inside. Three draw calls aboard, one near a pier, none elsewhere.
const NEAR := 45.0; const MOST := 8
var game: Game; var hull: Rowing; var site := {}; var level := 0.0; var aboard := false; var to := Vector2.INF; var ashore := false; var since := 0.0
var oars := MultiMeshInstance3D.new(); var locks := MultiMeshInstance3D.new(); var body: Node3D; var idle := []
var _was := []; var _now := []; var _turned := NAN; var _swing := 0.0; var _ease := 0.0; var _wet := false; var _way := 0.0; var _look := 0.0; var _ticks := 0; var _box := BoxShape3D.new(); var _stand := CapsuleShape3D.new()

func _init() -> void: _box.size = Vector3(1.36, .44, 3.6); _stand.radius = .3; _stand.height = 1.7

func _hits(shape: Shape3D, at: Transform3D) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); q.shape = shape; q.transform = at; if game.walker: q.exclude = [game.walker.get_rid()]
	return not game.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()
func _free(x: float, z: float, yaw: float) -> bool: return not _hits(_box, Transform3D(Basis(Vector3.UP, yaw), Vector3(x, World.water_level(x, z) + .42, z)))

## [E] at a boat: off the shore, aboard, and out of it again.
func sail(s: Dictionary) -> String:
	if s.is_empty(): return _out()
	if hull or not game.walker: return ""
	var h := Rowing.new(s.x, s.z, s.yaw - PI / 2); h.open = _free; var things := game.camp.things; var afloat := h.room(h.x, h.z, h.yaw) >= 0
	# Its own collider stands where it lies: out of the way before the place is looked for.
	things.take(s)
	var at := Vector2(h.x, h.z) if afloat else h.launch()
	if at == Vector2.INF: things.put(s, true); return "Su çok uzak"
	site = Things.piece(s.id, s.x, s.y, s.z, s.yaw, Vector3(s.w, s.h, s.d), 0.0 if afloat else s.get("tilt", 0.0)); site.tint = s.tint; site.home = s.id; things.out = site
	hull = h; level = World.water_level(at.x, at.y); aboard = afloat; to = Vector2.INF if afloat else at; ashore = true; since = 0; _was = []; _turned = NAN; _wet = false
	game.heard.append("board" if afloat else "scrape"); return "Kürek çek · yanlara dön" if afloat else ""

## One tick, after the walker's.
func tick(dt: float, forward: float, turn: float, hard: bool) -> void:
	var h := hull; since += dt
	if to != Vector2.INF:
		# Down the bank at a walking push, settling onto the water.
		var d := to - Vector2(h.x, h.z); var l := d.length(); var go := minf(l, 1.6 * dt); if l > 1e-4: h.x += d.x / l * go; h.z += d.y / l * go
		var lie := maxf(World.height(h.x, h.z) - .06, level - Rowing.DRAFT); site.y += (lie - site.y) * .2; site.tilt *= .96; site.x = h.x; site.z = h.z
		if l < .02: site.y = level - Rowing.DRAFT; site.tilt = 0.0; moor(); game.heard.append("dip")
		return
	h.step(forward, turn, hard, dt); game.heard.append_array(h.heard); h.heard.clear()
	var top := World.water_level(h.x, h.z); if top > -1e8: level += (top - level) * .1
	site.x = h.x; site.z = h.z; site.y = level - Rowing.DRAFT; site.yaw = h.yaw + PI / 2
	var w := game.walker; var p := Vector3(h.x + sin(h.yaw) * Rowing.SEAT, level + .1, h.z + cos(h.yaw) * Rowing.SEAT); w.global_position = p; w.seat = Vector3(p.x, level + Rowing.EYE, p.z); w.depth = 0; w.swim = false; w.velocity = Vector3.ZERO; w.vy = 0; w.grounded = false
	_ticks += 1; if _ticks % 12 == 0: ashore = h.speed() < 1.2 and _landing() != Vector3.INF

## Ground, a pier or shallows within a stride of the boat; the driest and nearest.
func _landing() -> Vector3:
	var h := hull; var sn := sin(h.yaw); var c := cos(h.yaw); var best := Vector3.INF; var worth := -9.0; var space := game.get_world_3d().direct_space_state
	for q in [[-.7, 1.45], [-.7, -1.45], [.5, 1.5], [.5, -1.5], [-.7, 2.0], [-.7, -2.0], [2.55, 0.0], [2.3, .8], [2.3, -.8], [-2.5, 0.0]]:
		var x: float = h.x + sn * q[0] + c * q[1]; var z: float = h.z + c * q[0] - sn * q[1]; if maxf(absf(x), absf(z)) > World.HALF - 3: continue
		var ray := PhysicsRayQueryParameters3D.create(Vector3(x, level + 1.7, z), Vector3(x, level - 1.7, z), 1, [game.walker.get_rid(), game.truck.get_rid()]); var hit := space.intersect_ray(ray)
		var y := maxf(World.height(x, z), hit.position.y if hit else -1e9); var dry := y - level
		if dry < -.95 or dry > 1.1: continue
		var score := minf(.3, dry) - Vector2(q[0] + .7, q[1]).length() * .12
		if score <= worth or _hits(_stand, Transform3D(Basis.IDENTITY, Vector3(x, y + .97, z))): continue
		worth = score; best = Vector3(x, y, z)
	return best

func _out() -> String:
	var at := _landing() if aboard else Vector3.INF
	if at == Vector3.INF or not game.walker: return "Kıyıya ya da iskeleye yanaş"
	var w := game.walker; w.seat = Vector3.INF; w.global_position = at + Vector3(0, .02, 0); w.vx = 0; w.vz = 0; w.vy = 0; w.velocity = Vector3.ZERO
	moor(); game.heard.append("board"); return ""

## The boat is let lie where it is, a thing of the valley again.
func moor() -> void:
	if not hull: return
	hull = null; aboard = false; ashore = false; to = Vector2.INF; var s := site; site = {}; game.camp.things.out = {}; game.camp.things.put(s, true)

func _read() -> Array:
	if not hull: return []
	var h := hull; var feather := sin(PI * (h.phase - Rowing.DRIVE) / (1 - Rowing.DRIVE)) if h.rowing() and h.phase >= Rowing.DRIVE else 0.0
	return [Transform3D(Basis.from_euler(Vector3(-(h.pitch if aboard else -float(site.tilt)), h.yaw, h.roll if aboard else 0.0)), Vector3(h.x, site.y + (h.bob if aboard else 0.0), h.z)), h.oar(1), h.oar(-1), feather, h.yaw]
## Before each physics step, as the truck's poses are.
func capture() -> void: _was = _now; _now = _read()
func _pose(k: float) -> Transform3D: return _now[0] if _was.is_empty() else (_was[0] as Transform3D).interpolate_with(_now[0], k)
## The eye of the rower, and how far the boat has turned it since the last frame.
func eye(k: float) -> Vector3: return _pose(k) * Vector3(0, Rowing.DRAFT + Rowing.EYE, Rowing.SEAT)
func riding() -> bool: return aboard and not _now.is_empty()
func turn(k: float) -> float:
	var a: float = _now[4] if _was.is_empty() else lerp_angle(_was[4], _now[4], k); var d := 0.0
	if is_nan(_turned): _swing = angle_difference(game.yaw, a) # stepping in, the eye comes round to the bow: pulling on the oars then goes where it looks
	else: d = angle_difference(_turned, a)
	var s := _swing * _ease; _swing -= s; _turned = a; return d + s
## The lean of the boat as the eye feels it.
func lean(k: float) -> Basis: var b := _pose(k).basis; return Basis.IDENTITY.slerp(b * Basis(Vector3.UP, -b.get_euler().y), .65)

func _make() -> void:
	for q in [[oars, "oar", 2 + MOST * 2], [locks, "rowlock", 2]]:
		var p: Array = game.scenery.shapes[q[1]][0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = q[2]; mm.visible_instance_count = 0
		for i in q[2]: mm.set_instance_custom_data(i, Color.WHITE)
		q[0].multimesh = mm; q[0].material_override = p[1]; q[0].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; q[0].custom_aabb = AABB(Vector3.ONE * -1e4, Vector3.ONE * 2e4); q[0].visible = false; add_child(q[0])

func _rest(m: Transform3D, n: int) -> int:
	for z in [-.3, .26]: oars.multimesh.set_instance_transform(n, m * Transform3D(Basis.from_euler(Vector3(PI / 2, PI + z * .16, 0)), Vector3(.42, .655, z))); n += 1
	return n

func update(dt: float, k: float) -> void:
	_ease = 1 - exp(-dt * 6)
	if not oars.multimesh: if not game.scenery or not game.scenery.shapes.has("oar"): return
	if not oars.multimesh: _make()
	var n := 0; _look -= dt
	if _look < 0: _look = .7; var e := game.cam.global_position; idle = game.camp.things.near(e.x, e.z, NEAR).filter(func(s: Dictionary) -> bool: return Things.kind(s) == "boat").slice(0, MOST) if game.walker else []
	if hull and not _now.is_empty():
		var m := _pose(k); if not body: body = game.scenery.loose(site.id, site.tint); add_child(body); for o in body.get_children(): o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		body.visible = true; body.global_transform = m * Transform3D(Basis(Vector3.UP, PI / 2) * Basis.from_scale(Vector3(site.w, site.h, site.d)), Vector3.ZERO)
		if aboard:
			for i in 2:
				var side := 1 - i * 2; var b: Vector2 = _now[1 + i]; var a: Vector2 = _was[1 + i] if _was else b; a = a.lerp(b, k); var f: float = lerpf(_was[3], _now[3], k) if _was else _now[3]; var at := Vector3(side * Rowing.LOCK[1], Rowing.DRAFT + Rowing.LOCK[2], Rowing.LOCK[0])
				var t := m * Transform3D(Basis(Vector3.UP, atan2(-sin(a.x), side * cos(a.x))) * Basis(Vector3.BACK, a.y) * Basis(Vector3.RIGHT, f * 1.25 * side), at); oars.multimesh.set_instance_transform(n, t); n += 1; locks.multimesh.set_instance_transform(i, m * Transform3D(Basis.IDENTITY, at))
				# Rings where the blades go in and come out, drops as they lift.
				if hull.wet() != _wet and absf(hull.right if i else hull.left) > .15:
					var tip := t * Vector3(1.6, 0, 0); var in_ := hull.wet(); game.works.rings.drop(tip.x, level, tip.z, 1.3 if in_ else 1.8, .75 if in_ else .95, 1.7, .12)
					if not in_: for j in 3: game.fx.splash(Vector3(tip.x + randf_range(-.15, .15), level + .03, tip.z + randf_range(-.15, .15)), randf_range(.12, .28))
			_wet = hull.wet(); _way += hull.speed() * dt
			if _way > .9: _way = 0; for s in [-.42, .42]: var p := m * Vector3(s, Rowing.DRAFT, 1.25); game.works.rings.drop(p.x, level, p.z, 1.2 + hull.speed() * .5, minf(.8, .2 + hull.speed() * .28), 1.8, .25)
		else: n = _rest(m * Transform3D(Basis(Vector3.UP, PI / 2), Vector3.ZERO), n)
	elif body: body.queue_free(); body = null
	for s in idle: if game.camp.things.placed.has(s) or not game.camp.things.taken.has(s.get("key", "")): n = _rest(Transform3D(Basis(Vector3.UP, s.yaw) * Basis(Vector3.BACK, s.get("tilt", 0.0)), Vector3(s.x, s.y, s.z)), n)
	oars.visible = n > 0; oars.multimesh.visible_instance_count = n; locks.visible = aboard; locks.multimesh.visible_instance_count = 2 if aboard else 0
