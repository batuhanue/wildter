class_name Herds extends Node3D
## Animals out at grass: src/simulation/herds.ts and src/client/herdView.ts in one. Only the near ones live.
const KINDS := { ## walk, run, stride, how shy, half length
	cow = [.75, 4.6, 1.5, 2.6, 1.1], sheep = [.7, 5.4, .8, 4.5, .6], reindeer = [1.0, 8.0, 1.3, 9.0, .9]}
const REACH := 170.0
const SPARE := 8 ## sheep a shepherd may bring across a road for a while (director.gd): room for them, drawn only when there
class Beast:
	var kind: String; var size: float; var tint: Color; var seed_: float; var spots: Array[Vector2] = []
	var at: Vector2; var yaw := 0.0; var speed := 0.0; var phase := 0.0; var graze := 0.0; var to := 0; var wait := 0.0; var down := false; var fear := 0.0
var all: Array[Beast] = []; var near: Array[Beast] = []; var sets := {}; var look := 0.0
var reach := REACH ## through binoculars the far herds are there as well (K7)

func _ready() -> void:
	var d: Dictionary = (load("res://world/life.res") as Pack).data; var count := {}
	for h in d.herds:
		var b := Beast.new(); b.kind = h.kind; b.size = h.size; b.tint = Color.hex((int(h.tint) << 8) | 255); b.seed_ = h.seed
		for s in h.spots: b.spots.append(Vector2(s[0], s[1]))
		b.at = b.spots[0]; b.yaw = b.seed_ * TAU; b.phase = b.seed_; b.down = b.seed_ > .3; b.graze = 1.0 if b.down else 0.0; b.wait = 2 + b.seed_ * 12; all.append(b); count[b.kind] = count.get(b.kind, 0) + 1
	for k in KINDS:
		var m := ShaderMaterial.new(); m.shader = load("res://shaders/beast.gdshader"); var j: Array = d.joints[k]
		m.set_shader_parameter("hip", Vector3(j[0], j[1], j[2])); m.set_shader_parameter("neck", Vector3(j[3], j[4], j[5]))
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = d.beasts[k]; mm.instance_count = maxi(1, count.get(k, 0) + (SPARE if k == "sheep" else 0)); mm.visible_instance_count = 0
		var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = m; o.custom_aabb = AABB(Vector3.ONE * -5000, Vector3.ONE * 10000); o.visible = false; add_child(o); sets[k] = o

func step(dt: float, game: Game) -> void:
	var eye := game.place(); look -= dt
	if look <= 0:
		look = .5; near.clear()
		for b in all: if b.at.distance_squared_to(Vector2(eye.x, eye.z)) < reach * reach: near.append(b)
	var t := game.truck; var v := t.linear_velocity; var threats := [[Vector2(t.global_position.x, t.global_position.z), Vector2(v.x, v.z), true]]
	if game.walker: threats.append([Vector2(eye.x, eye.z), Vector2(game.walker.speed, 0), false])
	for b in near: one(b, dt, threats)

func one(b: Beast, dt: float, threats: Array) -> void:
	var k: Array = KINDS[b.kind]; var walk: float = k[0]; var run: float = k[1]; var shy: float = k[3]; var goal := NAN; var want := 0.0
	b.fear = maxf(0, b.fear - dt)
	for t in threats:
		var d: Vector2 = b.at - t[0]; var way: Vector2 = t[1]; var v := way.length()
		if t[2] and v > 1:
			# Out of the way of the truck: across its path, to the side the animal already stands on.
			var f := way / v; var along := d.dot(f); var side := d.x * f.y - d.y * f.x
			if along > -3 and along < 6 + v * 2.4 and absf(side) < shy * .6 + 2.6: var s := -1.0 if side < 0 else 1.0; goal = atan2(f.y * s + f.x * .25, -f.x * s + f.y * .25); want = run; b.fear = 1.6
		elif d.length() < (3.4 if t[2] else shy * 1.5 if v > 3.5 else shy * .7): goal = atan2(d.x, d.y); want = run * .7 if t[2] or v > 3.5 or shy > 6 else walk * 1.4; b.fear = maxf(b.fear, 1.2)
	if want > 0: b.down = false; b.wait = 2
	elif b.fear > 0: goal = b.yaw; want = minf(b.speed, run * .5)
	elif b.to >= 0 and b.wait <= 0:
		var d := b.spots[b.to] - b.at; var l := d.length()
		if l < .5: b.to = -1; b.wait = 5 + randf() * 16; b.down = randf() < .75
		else: goal = atan2(d.x, d.y); want = walk * minf(1, .35 + l * .5); b.down = false
	else:
		b.wait -= dt
		if b.wait <= 0:
			if b.down and randf() < .35: b.down = false; b.wait = 2 + randf() * 4
			elif not b.down and randf() < .4: b.down = true; b.wait = 5 + randf() * 9
			else: b.to = randi() % b.spots.size(); b.wait = 0
	b.speed += (want - b.speed) * (1 - exp(-dt * (5 if want > b.speed else 3)))
	if not is_nan(goal):
		var a := angle_difference(b.yaw, goal); var r := (6.0 if want > walk * 1.5 else 1.6) * dt; b.yaw = wrapf(b.yaw + clampf(a, -r, r), -PI, PI)
		if want <= walk and absf(a) > 1: b.speed *= 1 - minf(1, dt * 4)
	if b.speed < .03: b.speed = 0
	# At the last moment an animal jumps straight aside, whatever way it faces.
	b.at += Vector2(sin(goal), cos(goal)) * want * dt if want == run else Vector2(sin(b.yaw), cos(b.yaw)) * b.speed * dt
	b.phase = fmod(b.phase + b.speed * dt / float(k[2]), 1.0)
	b.graze += ((1.0 if b.down and b.speed < .2 else 0.0) - b.graze) * (1 - exp(-dt * 2.2))

func draw() -> void:
	var n := {cow = 0, sheep = 0, reindeer = 0}; var now := Day.clock()
	for b in near:
		var k: Array = KINDS[b.kind]; var mm: MultiMesh = sets[b.kind].multimesh; var l: float = k[4]; var f := Vector2(sin(b.yaw), cos(b.yaw)) * l * .6; var run: bool = b.speed > k[0] * 1.6
		var y := World.height(b.at.x, b.at.y) + (absf(sin(b.phase * TAU)) * .09 * b.size if run else 0.0) - .02
		var lean := -atan2(World.height(b.at.x + f.x, b.at.y + f.y) - World.height(b.at.x - f.x, b.at.y - f.y), l * 1.2); var i: int = n[b.kind]; n[b.kind] += 1
		mm.set_instance_transform(i, Transform3D((Basis(Vector3.UP, b.yaw) * Basis(Vector3.RIGHT, lean)).scaled(Vector3.ONE * b.size), Vector3(b.at.x, y, b.at.y))); mm.set_instance_color(i, b.tint)
		mm.set_instance_custom_data(i, Color(b.phase, minf(.75 if run else .42, b.speed * .55), b.graze, sin(now * (.5 + b.seed_ * .3) + b.seed_ * 40) * .07 + b.graze * sin(now * 2.3 + b.seed_ * 30) * .045))
	for k in n: sets[k].multimesh.visible_instance_count = n[k]; sets[k].visible = n[k] > 0
