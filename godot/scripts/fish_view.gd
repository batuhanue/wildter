class_name FishView extends Node3D
## The rod in the hands (fishView.ts): a blank of fourteen pieces that bends with the pull, the line from its tip to the
## float, the float on the water, and the fish once it is out. Six draw calls while fishing, none otherwise.
const N := 14; const BLANK := 1.95; const LINE_N := 22; const LONG := {perch = .38, trout = .45, carp = .40, pike = .56}
var game: Game; var rings: WaterRings; var aim := Vector3.INF ## where the eye likes to rest while a fish pulls
var blank := MultiMeshInstance3D.new(); var eyes := MultiMeshInstance3D.new(); var grip: Node3D; var bob: Node3D; var line := MeshInstance3D.new(); var thread := ImmediateMesh.new(); var fishes := {}; var fish: Node3D
var was: Angling; var up := 0.0; var bend := 0.0; var draw := 0.0; var twitch := 0.0; var ripple := 0.0; var phase := ""; var since := 0.0; var float_ := Vector3.INF; var tip := Vector3.ZERO; var now := 0.0

func _make() -> void:
	for q in [[blank, "rod_piece", N], [eyes, "rod_ring", 7]]:
		var p: Array = game.scenery.shapes[q[1]][0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = q[2]
		for i in q[2]: mm.set_instance_custom_data(i, Color.WHITE)
		q[0].multimesh = mm; q[0].material_override = p[1]; q[0].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q[0].custom_aabb = AABB(Vector3.ONE * -1e4, Vector3.ONE * 2e4); add_child(q[0])
	grip = game.scenery.loose("rod_grip"); bob = game.scenery.loose("float"); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color("e9e6da9e"); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.render_priority = 12
	line.mesh = thread; line.material_override = m; line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; line.extra_cull_margin = 40; for o in [grip, bob, line]: add_child(o)

## The line, a ribbon turned to the eye that never gets thinner than the eye can hold.
func _thread(eye: Vector3, end: Vector3, sag: float, floor_: float) -> void:
	var at := func(u: float) -> Vector3: var p := tip.lerp(end, u); p.y = maxf(floor_, p.y - sin(u * PI) * sag); return p
	thread.clear_surfaces(); thread.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in LINE_N:
		var u := i / (LINE_N - 1.0); var p: Vector3 = at.call(u); var to := eye - p; var s: Vector3 = (at.call(minf(1, u + .01)) - at.call(maxf(0, u - .01))).cross(to).normalized() * (.0003 + .0005 * to.length()); thread.surface_add_vertex(p + s); thread.surface_add_vertex(p - s)
	thread.surface_end(); line.visible = true

func update(dt: float) -> void:
	var a := game.camp.line; var on := a != null and game.walker != null; aim = Vector3.INF
	if not grip: if not on: return
	if not grip: _make()
	if a != was: was = a; up = 0; bend = 0; draw = 0; phase = ""; float_ = Vector3.INF
	blank.visible = on; eyes.visible = on; grip.visible = on; if not on: bob.visible = false; line.visible = false; if fish: fish.visible = false
	if not on: return
	up = minf(1, up + dt * 3); now += dt
	if a.phase != phase:
		if a.phase == "wait": ripple = 0
		if phase == "fight" and a.phase != "landed": twitch = -.5
		if a.phase == "fight": twitch = .55
		phase = a.phase; since = 0
	var fresh := since == 0; since += dt; twitch *= exp(-dt * 5); var cam := game.cam.global_transform; var eye := cam.origin
	# Where the float is.
	var s := a.spot(); var ground := World.height(s.x, s.y); var level := World.water_level(s.x, s.y); var wet := level > ground; var top := level if wet else ground
	# The swing: back over the shoulder while it loads, forward and through on release.
	var load_ := .45 + .55 * a.power if phase == "load" else 0.0; draw += (load_ - draw) * (1 - exp(-dt * (7.0 if load_ else 22.0))); var swing := sin(minf(1, a.t / .5) * PI) * .55 if phase == "fly" else 0.0
	var pull: float = {fight = .16 + .95 * a.tension + sin(now * 31) * .05 * a.strain(), landed = .32, wait = .035 + .13 * a.dip}.get(phase, .02); bend += (pull - bend) * (1 - exp(-dt * 9))
	var lift: float = {fight = .22 + .12 * a.tension, landed = .26}.get(phase, 0.0); var low := (1 - smoothstep(0, 1, up)) * .7; var g := game.gait
	# Grip in the lower right corner of the picture, tip up and to the middle.
	var held := cam * Transform3D(Basis(Vector3.RIGHT, -1.06 + lift + draw * 1.05 - swing + g.y * 1.2 - twitch * .25) * Basis(Vector3.UP, .10) * Basis(Vector3.BACK, .20 - g.x * 2), Vector3(.44 + g.x, -.40 + g.y - low + lift * .05, -.46)); grip.global_transform = held
	# Its blank, piece by piece, leaning over towards the pull.
	var p := held * Vector3(0, .5, 0); var d := held.basis.y; var back := -held.basis.z; var want := (float_ - p).normalized() if float_ != Vector3.INF else Vector3.DOWN; var long := BLANK / N
	for i in N:
		var u := (i + .5) / N; var turn := bend * (.12 + 2.1 * u * u) / N * 1.9; var r := d.cross(want)
		if r.length() > 1e-4: var by := Basis(r.normalized(), minf(turn, atan2(r.length(), d.dot(want)))); d = (by * d).normalized(); back = by * back
		var v := (back - d * back.dot(d)).normalized(); var f := Basis(d.cross(-v).normalized(), d, -v); var thick := .0085 * (1 - u) + .0016
		blank.multimesh.set_instance_transform(i, Transform3D(Basis(f.x * thick, f.y * long * 1.02, f.z * thick), p))
		if i % 2: var o := .0065 + .0085 * (1 - u); eyes.multimesh.set_instance_transform(i >> 1, Transform3D(Basis(f.x * o, f.y * o, f.z * o), p + d * long))
		p += d * long
	tip = p
	# The float hangs from the tip until it is cast.
	var home := phase in ["ready", "load"]; var big := .075 + .0115 * maxf(0, Vector2(s.x - tip.x, s.y - tip.z).length() - 2); var goal := Vector3(s.x, top, s.y)
	if home: want = tip - Vector3(0, .42, 0); float_ = want if float_ == Vector3.INF or float_.distance_to(want) > 6 else float_.lerp(want, 1 - exp(-dt * 12))
	elif phase == "fly": var u := minf(1, a.t / Angling.LINE.fly); float_ = Vector3(lerpf(tip.x, s.x, u), tip.y + (top - tip.y) * u * u + sin(u * PI) * (1.1 + a.cast * .16) * (1 - u * .4), lerpf(tip.z, s.y, u))
	elif phase == "landed": float_ = goal.lerp(tip - Vector3(0, .55, 0), smoothstep(0, .5, a.t))
	else: float_ = float_.lerp(goal + Vector3(0, sin(now * 2.3) * .012 - a.dip * big * 1.9, 0), 1 - exp(-dt * 16))
	var tug := phase == "fight"; var size := .032 if home else big; bob.visible = phase != "landed"
	bob.global_transform = Transform3D(Basis(Vector3.RIGHT, sin(now * 1.9) * .1 + (.5 if tug else a.dip * .35)) * Basis(Vector3.BACK, sin(now * 2.3 + 1) * .1 + (a.side * .08 if tug else 0.0)) * Basis.from_scale(Vector3.ONE * size), float_)
	# Slack hangs, pull draws it straight.
	if phase != "landed": _thread(eye, float_ + Vector3(0, size * 1.1, 0), {fight = .35 * (1 - minf(1, a.tension * 2.2)), wait = .5, fly = -.3}.get(phase, 0.0), -1e9 if home else top - .1)
	# What the water shows; the eye goes down to the float when it lands, then it is free.
	if phase == "wait":
		if wet and fresh: game.fx.splash(goal + Vector3(0, .05, 0), .22); for i in 3: rings.drop(s.x, top, s.y, 1 + i * .8, 1, 1.7 + i * .5, .1)
		ripple -= dt; if wet and ripple <= 0: ripple = .16 if a.dip > .8 else .22 if a.dip > .1 else 1.7; rings.drop(s.x, top, s.y, 2.0 if a.dip > .8 else 1.1 if a.dip > .1 else 1.9, 1.0 if a.dip > .1 else .75, 1.2 if a.dip > .1 else 3.0, .1)
		if since < 1.6: aim = goal
	if tug:
		ripple -= dt; if ripple <= 0: ripple = .2 + .2 * randf(); rings.drop(s.x, top, s.y, 1 + a.tension, .9, 1.1, .12); if randf() < .4: game.fx.splash(goal + Vector3(0, .04, 0), .25 + .3 * a.tension)
		aim = goal + Vector3(0, .2, 0)
	# The catch, swinging on the line in front of the eyes.
	var out := phase == "landed" and not a.fish.is_empty(); if fish and not out: fish.visible = false
	if not out: return
	if not fishes.has(a.fish.id): fishes[a.fish.id] = game.scenery.loose("fish_" + a.fish.id); add_child(fishes[a.fish.id])
	if fish and fish != fishes[a.fish.id]: fish.visible = false
	fish = fishes[a.fish.id]; fish.visible = true
	if fresh: game.fx.splash(goal + Vector3(0, .1, 0), .5); for i in 3: rings.drop(s.x, top, s.y, 1 + i * .8, 1, 1.4 + i * .4, .2)
	var flap := sin(now * 17) * .24 * exp(-a.t * .8) + sin(now * 2.4) * .1; var metres: float = LONG[a.fish.id] * pow(maxf(.05, a.fish.kg), 1 / 3.0)
	# Always held where it can be seen: out in front, a little below the eyes.
	var at := goal.lerp(cam * Vector3(-.06, .06, -.80 - metres * .25), smoothstep(0, .5, a.t)); fish.global_transform = Transform3D(cam.basis * Basis(Vector3.UP, .25 + sin(now * 1.3) * .35) * Basis(Vector3.BACK, PI / 2 + flap) * Basis.from_scale(Vector3.ONE * metres), at); _thread(eye, at, 0, -1e9)
