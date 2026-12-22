class_name Brush extends Node3D
## What the truck touches in the undergrowth: loose boulders are solid under the tyres and the belly,
## bushes and flowers brush the body, drag a little and shed leaves (cover.gd holds the plants).
const BED := 8.0
const LEAF := {heather = [0x8a7291, 0x6d6f4a], berry_bush = [0x59683c, 0x6f7d46], fern_plant = [0x66793f, 0x7d8a4b], tall_grass = [0x9a9a5c, 0xb3aa6e], bell_spikes = [0x8d7ba0, 0x6f7a48], daisies = [0xddd8c2, 0x7c8848], grass_clump = [0x8d9457, 0xa3a262]}
var cover := Cover.new(); var cells := {}; var beds := {}
var beat := 0

func _bed(k: Vector2i) -> Dictionary:
	var c := Vector2i(k.x >> 2, k.y >> 2)
	if not cells.has(c): cells[c] = cover.low(c)
	var d: Dictionary = cells[c].get(k, {}); var o := {bushes = d.get("bushes", []), body = null, hit = {}}
	if d.has("stones"):
		var b := StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0; b.set_meta("stone", true)
		for s in d.stones: b.add_child(Ground.rock(Vector3(s[2], s[3], s[4]), Transform3D(Basis(Vector3.UP, s[5]), Vector3(s[0], World.height(s[0], s[1]) - s[3] * .26, s[1]))))
		add_child(b); o.body = b
	return o

## Call before each physics step.
func step(t: Truck, fx: Effects, sound: Sound, driving: bool, all := false) -> void:
	beat += 1; var p := t.global_position; var here := Vector2i(floori(p.x / BED), floori(p.z / BED)); var ahead := t.linear_velocity * .5; var next := Vector2i(floori((p.x + ahead.x) / BED), floori((p.z + ahead.z) / BED)); var made := false
	for at in [here, next]: for i in range(-1, 2): for j in range(-1, 2):
		var k: Vector2i = at + Vector2i(i, j)
		if not beds.has(k) and not (made and not all): beds[k] = _bed(k); made = true
	if beat % 30 == 0:
		for k in beds.keys():
			if maxi(absi(k.x - here.x), absi(k.y - here.y)) <= 4: continue
			if beds[k].body: beds[k].body.queue_free()
			beds.erase(k)
		for k in cells.keys(): if maxi(absi(k.x * 4 - here.x), absi(k.y * 4 - here.y)) > 14: cells.erase(k)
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
