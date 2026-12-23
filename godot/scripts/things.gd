class_name Things
## The placed things a player can use by hand (things.ts): stones, timber, seats, camp fires, tents, lanterns,
## wood racks. They are the instances the scenery draws; taking or putting one tells the view and the colliders.
const KINDS := {mossy_rock = "stone", boulder = "stone", pebble = "stone", fallen_log = "timber", log_stack = "timber", tree_stump = "timber", log_pile = "timber",
	spruce = "tree", fir = "tree", scots_pine = "tree", larch = "tree", birch = "tree", birch_bent = "tree", oak = "tree", bench = "seat", camp_chair = "seat", log_seat = "seat", picnic_table = "seat",
	camp_fire = "fire", fire_pit = "fire", camp_tent = "tent", oil_lantern = "lantern", wood_rack = "rack", chop_block = "block", chop_block_bare = "block"}
const RACKS := ["wood_rack_10", "wood_rack_8", "wood_rack_6", "wood_rack_4", "wood_rack_2", "wood_rack_0"]
const FINDS := ["pickup_brush", "pickup_wood", "pickup_metal", "pickup_pallet"]
const SEAT := {bench = .47, camp_chair = .43, log_seat = .55, picnic_table = .46}
const TIMBER := {fallen_log = [2, 3], log_stack = [4, 3], tree_stump = [1, 2], log_pile = [10, 3]}
const NAMES := {fallen_log = "Devrik kütük", log_stack = "Kütük yığını", tree_stump = "Ağaç kütüğü", log_pile = "Tomruk istifi", bench = "Bank", camp_chair = "Kamp sandalyesi", log_seat = "Kütük", picnic_table = "Piknik masası"}
const LIFT := {hand = 45.0, roll = 1600.0}
var scenery: Scenery; var ground: Ground; var brush: Brush ## what has to know; tests may leave them out
var sites := {} ## id -> the world's own instances
var live := {} ## "id/i" -> thing, for those looked at so far
var taken := {}; var gone := []; var placed: Array[Dictionary] = []

static func kg(s: Dictionary) -> float: return 2500 * .45 * s.w * s.h * s.d
static func kind(s: Dictionary) -> String: return "rack" if s.id in RACKS else KINDS.get(s.id, "")
static func spot(x: float, z: float) -> Vector2i: return Vector2i(roundi(x * 20), roundi(z * 20))

func _init() -> void: for s in World.t.sites: if KINDS.has(s.id): sites[s.id] = s

func _site(id: String, i: int) -> Dictionary:
	var key := "%s/%d" % [id, i]
	if not live.has(key):
		var b: PackedFloat32Array = sites[id].buffer; var o := i * 16; var w := Vector2(b[o], b[o + 8]).length(); var d := Vector2(b[o + 2], b[o + 10]).length()
		live[key] = {id = id, home = id, i = i, key = key, x = b[o + 3], y = b[o + 7], z = b[o + 11], yaw = atan2(b[o + 2] / maxf(d, 1e-6), b[o] / maxf(w, 1e-6)), w = w, h = b[o + 5], d = d, tint = [b[o + 12], b[o + 13], b[o + 14]], lit = false}
	return live[key]

func near(x: float, z: float, r: float) -> Array:
	var out := []; var q := r * r
	for id in sites:
		var b: PackedFloat32Array = sites[id].buffer
		for a in range(floori((x - r) / 32), floori((x + r) / 32) + 1): for c in range(floori((z - r) / 32), floori((z + r) / 32) + 1):
			var at = sites[id].cells.get(Vector2i(a, c))
			if at == null: continue
			for i in range(at.x, at.x + at.y):
				var dx := b[i * 16 + 3] - x; var dz := b[i * 16 + 11] - z
				if dx * dx + dz * dz < q and not (taken and taken.has("%s/%d" % [id, i])): out.append(_site(id, i))
	for s in placed: if (s.x - x) ** 2 + (s.z - z) ** 2 < q: out.append(s)
	if brush: out.append_array(brush.loose(x, z, r))
	return out

func all(of: String) -> Array:
	var out := []
	for id in sites: if KINDS[id] == of: for i in sites[id].buffer.size() / 16: if not taken.has("%s/%d" % [id, i]): out.append(_site(id, i))
	for s in placed: if kind(s) == of: out.append(s)
	return out

## Out of the world: into a hand, or chopped up.
func take(s: Dictionary) -> void:
	var i := placed.find(s)
	if i >= 0: placed.remove_at(i)
	else: gone.append([s.home, s.x, s.z]); if s.has("i"): taken[s.key] = true
	if ground: ground.lift(s.x, s.z)
	if scenery: scenery.hide_thing(s, brush)

func put(s: Dictionary) -> void:
	s.erase("i"); s.erase("key"); s.erase("loose"); s.home = s.id; placed.append(s)
	if ground and kind(s) in ["stone", "timber"]: ground.put([1, s.x, s.y + s.h * .455, s.z, s.w * .88, s.h * .91, s.d * .88, s.yaw])
	if scenery: scenery.show_thing(s)

## Same thing, another look (a rack with less wood on it).
func swap(s: Dictionary, id: String) -> void:
	if s.id == id: return
	if scenery: scenery.hide_thing(s, null)
	s.id = id
	if scenery: scenery.show_thing(s)

func snapshot() -> Dictionary:
	return {gone = gone.map(func(g: Array) -> Array: return [g[0], snappedf(g[1], .001), snappedf(g[2], .001)]), placed = placed.map(func(s: Dictionary) -> Array: return [s.id, s.x, s.y, s.z, s.yaw, s.w, s.h, s.d, s.tint, int(s.lit)])}

static func number(v: Variant) -> bool: return (v is float or v is int) and is_finite(v) and absf(v) <= 1e7
func restore(q: Variant) -> void:
	if not q is Dictionary: return
	for e in q.get("gone", []).slice(0, 5000):
		if not (e is Array and e.size() == 3 and KINDS.has(e[0]) and number(e[1]) and number(e[2])): continue
		var hit: Array = near(e[1], e[2], .1).filter(func(s: Dictionary) -> bool: return s.home == e[0] and s.has("i") or s.has("loose") and s.id == e[0])
		if hit: take(hit[0])
	for e in q.get("placed", []).slice(0, 3000):
		if not (e is Array and e.size() == 10 and KINDS.has(e[0]) and e.slice(1, 8).all(number)) or maxf(absf(e[1]), absf(e[3])) > World.HALF or maxf(e[5], maxf(e[6], e[7])) > 12 or minf(e[5], minf(e[6], e[7])) < .02 or absf(e[2] - World.height(e[1], e[3])) > 4: continue
		if e[8] is Array and e[8].size() == 3 and e[8].all(number): put({id = e[0], x = e[1], y = e[2], z = e[3], yaw = e[4], w = e[5], h = e[6], d = e[7], tint = e[8], lit = e[9] == 1})

## What a felled tree leaves: its stump and two or three logs along the line it fell.
static func felled(t: Dictionary, dx: float, dz: float) -> Array:
	var r := clampf(t.h * .045, .42, .62); var yaw := atan2(-dz, dx); var out := []; var rng := RandomNumberGenerator.new(); rng.seed = absi(roundi(t.x * 71 + t.z * 37)) + 1; var white := [1.0, 1.0, 1.0]
	out.append({id = "tree_stump", x = t.x, y = World.height(t.x, t.z) - .08, z = t.z, yaw = rng.randf() * 6.28, w = r * 1.7, h = .5, d = r * 1.7, tint = white, lit = false})
	for i in 3 if t.h > 11 else 2:
		var s := 1.9 + i * 2.15; var x: float = t.x + dx * s + (rng.randf() - .5) * .3; var z: float = t.z + dz * s + (rng.randf() - .5) * .3; var k := r * (1 - i * .12)
		if World.kind(x, z) != 6: out.append({id = "fallen_log", x = x, y = World.height(x, z) - .05, z = z, yaw = yaw + (rng.randf() - .5) * .16, w = 1.95, h = k, d = k, tint = white, lit = false})
	return out
