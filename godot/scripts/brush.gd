class_name Brush extends Node3D
## What the truck touches in the undergrowth: loose boulders are solid under the tyres and the belly,
## bushes and flowers brush the body, drag a little and shed leaves (cover.gd holds the plants).
const BED := 8.0
const LEAF := {heather = [0x8a7291, 0x6d6f4a], berry_bush = [0x59683c, 0x6f7d46], fern_plant = [0x66793f, 0x7d8a4b], tall_grass = [0x9a9a5c, 0xb3aa6e], bell_spikes = [0x8d7ba0, 0x6f7a48], daisies = [0xddd8c2, 0x7c8848], arnica = [0xcba24a, 0x7c8848], sapling = [0x5a6938, 0x8a964e], grass_clump = [0x8d9457, 0xa3a262]}
var cover := Cover.new(); var cells := {}; var beds := {}
var beat := 0; var jobs := {} ## cell on its way -> [task, [what it holds]]

## The cells round a place are told on the workers before a wheel or a hand gets there; a whole one takes 8 ms.
func ready_(x: float, z: float) -> void:
	for k in jobs.keys(): if WorkerThreadPool.is_task_completed(jobs[k][0]): _cell(k)
	var h := BED * 4; var here := Vector2i(floori(x / h), floori(z / h))
	for i in range(-2, 3): for j in range(-2, 3):
		var k := here + Vector2i(i, j); if cells.has(k) or jobs.has(k): continue
		var out := [{}]; jobs[k] = [WorkerThreadPool.add_task(func() -> void: out[0] = cover.low(k), true), out]
func _cell(k: Vector2i) -> Dictionary:
	if jobs.has(k): WorkerThreadPool.wait_for_task_completion(jobs[k][0]); cells[k] = jobs[k][1][0]; jobs.erase(k)
	elif not cells.has(k): cells[k] = cover.low(k)
	return cells[k]
func _settle() -> void: for k in jobs.keys(): _cell(k)
func _exit_tree() -> void: _settle()

func _bed(k: Vector2i) -> Dictionary:
	var c := Vector2i(k.x >> 2, k.y >> 2)
	var d: Dictionary = _cell(c).get(k, {}); var o := {bushes = d.get("bushes", []), body = null, hit = {}}
	if d.has("stones"):
		var b := StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0; b.set_meta("stone", true)
		for s in d.stones: b.add_child(Ground.rock(Vector3(s[2], s[3], s[4]), Transform3D(Basis(Vector3.UP, s[5]), Vector3(s[0], World.height(s[0], s[1]) - s[3] * .26, s[1]))))
		add_child(b); o.body = b
	return o

## Loose stones a hand can reach, as Things knows them.
func loose(x: float, z: float, r: float) -> Array:
	var out := []
	for a in range(floori((x - r) / BED), floori((x + r) / BED) + 1): for b in range(floori((z - r) / BED), floori((z + r) / BED) + 1):
		var k := Vector2i(a, b); var c := Vector2i(a >> 2, b >> 2)
		var d: Dictionary = _cell(c).get(k, {})
		for n in ["stones", "pebbles"]: for s in d.get(n, []):
			if (s[0] - x) ** 2 + (s[1] - z) ** 2 < r * r: var id := "boulder" if n == "stones" else "pebble"; out.append({id = id, home = id, loose = true, x = s[0], y = World.height(s[0], s[1]) - s[3] * (.26 if n == "stones" else .3), z = s[1], yaw = s[5], w = s[2], h = s[3], d = s[4], tint = [1.0, 1.0, 1.0], lit = false})
	return out

func lose(at: Vector2i, c: Vector2i) -> void:
	_settle(); cover.lost[at] = true; cells.erase(c) # no worker may be reading `lost` as it changes
	for k in beds.keys(): if Vector2i(k.x >> 2, k.y >> 2) == c: if beds[k].body: beds[k].body.process_mode = PROCESS_MODE_DISABLED; beds[k].body.queue_free()
	for k in beds.keys(): if Vector2i(k.x >> 2, k.y >> 2) == c: beds.erase(k)

## Call before each physics step.
func step(t: Truck, fx: Effects, sound: Sound, driving: bool, me: Vector3, all := false) -> void:
	ready_(me.x, me.z)
	beat += 1; var p := t.global_position; var here := Vector2i(floori(p.x / BED), floori(p.z / BED)); var ahead := t.linear_velocity * .5; var next := Vector2i(floori((p.x + ahead.x) / BED), floori((p.z + ahead.z) / BED)); var made := false
	for at in [here, next]: for i in range(-1, 2): for j in range(-1, 2):
		var k: Vector2i = at + Vector2i(i, j)
		if beds.has(k) or (made and not all): continue
		var c := Vector2i(k.x >> 2, k.y >> 2)
		if not all and at != here and not cells.has(c):
			if not jobs.has(c): ready_(k.x * BED, k.y * BED)
			if jobs.has(c) and not WorkerThreadPool.is_task_completed(jobs[c][0]): continue
		beds[k] = _bed(k); made = true
	if beat % 30 == 0:
		for k in beds.keys():
			if maxi(absi(k.x - here.x), absi(k.y - here.y)) <= 4: continue
			if beds[k].body: beds[k].body.queue_free()
			beds.erase(k)
		var near := Vector2i(floori(me.x / BED), floori(me.z / BED)) # on foot the player may be far from the truck
		for k in cells.keys(): if maxi(absi(k.x * 4 - here.x), absi(k.y * 4 - here.y)) > 14 and maxi(absi(k.x * 4 - near.x), absi(k.y * 4 - near.y)) > 14: cells.erase(k)
	var v := t.linear_velocity.length()
	if beat % 2 or not driving or v < .5: return
	var inv := t.global_transform.affine_inverse(); var slow := 0.0
	for i in range(-1, 2): for j in range(-1, 2):
		var b: Dictionary = beds.get(here + Vector2i(i, j), {})
		if b.is_empty(): continue
		for n in b.bushes.size():
			if b.hit.has(n): continue
			var s: Array = b.bushes[n]; var y := World.height(s[0], s[1]); var q := inv * Vector3(s[0], y, s[1])
			if absf(q.x) > 1.12 or absf(q.z) > 2.2 or q.y < -1.3 or q.y > .2: continue
			b.hit[n] = true; var h: float = s[2]; slow += h; sound.leaves = minf(.7, sound.leaves + h * minf(1, v / 8) * .5)
			fx.leaves(Vector3(s[0], y + h * .5, s[1]), LEAF[s[3]], t.linear_velocity, h)
	if slow > 0: t.apply_central_impulse(-t.linear_velocity * t.mass * minf(.05, slow * .008))
