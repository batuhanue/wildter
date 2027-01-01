class_name Things
## The placed things a player can use by hand (things.ts): stones, timber, seats, camp fires, tents, lanterns,
## wood racks. They are the instances the scenery draws; taking or putting one tells the view and the colliders.
const KINDS := {mossy_rock = "stone", mossy_rock_2 = "stone", mossy_rock_3 = "stone", boulder = "stone", pebble = "stone", fallen_log = "timber", fallen_log_2 = "timber", log_stack = "timber", tree_stump = "timber", tree_stump_2 = "timber", log_pile = "timber",
	spruce = "tree", fir = "tree", scots_pine = "tree", larch = "tree", birch = "tree", birch_bent = "tree", oak = "tree", felled_trunk = "trunk", felled_birch = "trunk", bough_fir = "bough", bough_leaf = "bough", bench = "seat", camp_chair = "seat", log_seat = "seat", picnic_table = "seat",
	camp_fire = "fire", fire_pit = "fire", camp_tent = "tent", oil_lantern = "lantern", wood_rack = "rack", chop_block = "block", chop_block_bare = "block",
	camp_table = "seat", lantern_post = "lamp", smoke_rack = "smoker", smoke_rack_full = "smoker", water_barrel = "barrel", camp_sign = "sign", camp_deck = "part", camp_awning = "part", tyre_stack = "tyres", rowboat = "boat",
	fold_table = "table", camp_stove = "stove", camp_chest = "chest", camp_rug = "seat", hammock = "hammock", water_keg = "keg", cooler = "cooler", mushroom_pine = "mushroom", mushroom_field = "mushroom", mushroom_fly = "mushroom"}
const RACKS := ["wood_rack_10", "wood_rack_8", "wood_rack_6", "wood_rack_4", "wood_rack_2", "wood_rack_0"]
const FINDS := ["pickup_brush", "pickup_wood", "pickup_metal", "pickup_pallet"]
const SEAT := {bench = .47, camp_chair = .43, log_seat = .55, picnic_table = .46, camp_table = .44, camp_rug = .05}
const TIMBER := {fallen_log = 3, fallen_log_2 = 3, log_stack = 6, tree_stump = 1, tree_stump_2 = 1, log_pile = 15} ## clean strokes each piece takes; a single log loses a length of CUT.long with each
const CUT := {long = .65, wood = 2}
const NAMES := {fallen_log = "Devrik kütük", fallen_log_2 = "Devrik kütük", log_stack = "Kütük yığını", tree_stump = "Ağaç kütüğü", tree_stump_2 = "Ağaç kütüğü", log_pile = "Tomruk istifi", felled_trunk = "Devrilen gövde", felled_birch = "Devrilen gövde", bough_fir = "Dal", bough_leaf = "Dal",
	spruce = "Ladin", fir = "Köknar", scots_pine = "Sarıçam", larch = "Karaçam", birch = "Huş", birch_bent = "Huş", oak = "Meşe", bench = "Bank", camp_chair = "Kamp sandalyesi", camp_rug = "Kilim", log_seat = "Kütük", picnic_table = "Piknik masası", camp_table = "Masa"}
const LIFT := {hand = 45.0, roll = 1600.0}
var scenery: Scenery; var ground: Ground; var brush: Brush ## what has to know; tests may leave them out
var sites := {} ## id -> the world's own instances
var live := {} ## "id/i" -> thing, for those looked at so far
var taken := {}; var gone := []; var placed: Array[Dictionary] = []; var out := {} ## `out`: in use and drawn by itself (the boat under way), lost to nobody when the game is saved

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

## The things within `r`; with `of`, only those kinds or ids. A wide search must name what it is after: the
## valley's trees and stones are among these, and going over all of them takes longer than a frame.
func near(x: float, z: float, r: float, of := []) -> Array:
	var out := []; var q := r * r; var want := func(id: String) -> bool: return of.is_empty() or id in of or KINDS.get(id, "") in of
	for id in sites:
		if not want.call(id): continue
		var b: PackedFloat32Array = sites[id].buffer
		for a in range(floori((x - r) / 32), floori((x + r) / 32) + 1): for c in range(floori((z - r) / 32), floori((z + r) / 32) + 1):
			var at = sites[id].cells.get(Vector2i(a, c))
			if at == null: continue
			for i in range(at.x, at.x + at.y):
				var dx := b[i * 16 + 3] - x; var dz := b[i * 16 + 11] - z
				if dx * dx + dz * dz < q and not (taken and taken.has("%s/%d" % [id, i])): out.append(_site(id, i))
	for s in placed: if (s.x - x) ** 2 + (s.z - z) ** 2 < q and (of.is_empty() or s.id in of or kind(s) in of): out.append(s)
	if brush and of.is_empty(): out.append_array(brush.loose(x, z, r))
	return out

func all(of: String) -> Array:
	var out := []
	for id in sites: if KINDS[id] == of: for i in sites[id].buffer.size() / 16: if not taken.has("%s/%d" % [id, i]): out.append(_site(id, i))
	for s in placed: if kind(s) == of: out.append(s)
	return out

## Out of the world: into a hand, or chopped up.
func take(s: Dictionary) -> void:
	var i := placed.find(s)
	if i >= 0: placed.remove_at(i); _uncover()
	else: gone.append([s.home, s.x, s.z]); if s.has("i"): taken[s.key] = true
	if ground and not s.id in Outfit.SMALL: ground.lift(s.x, s.z) # a lamp on a table has no body of its own, and must not take the table's
	if scenery: scenery.hide_thing(s, brush)

## `solid`: a piece of the player's camp the truck stops at (campsite.gd); such pieces are saved by the camp itself.
func put(s: Dictionary, solid := false) -> void:
	s.erase("i"); s.erase("key"); s.erase("loose"); s.home = s.id; placed.append(s)
	if ground and kind(s) in ["stone", "timber", "trunk"]: ground.put([1, s.x, s.y + s.h * .455, s.z, s.w * .88, s.h * .91, s.d * .88, s.yaw], s.get("tilt", 0.0))
	if ground and solid: ground.put([2, s.x, s.y + s.h * .455, s.z, s.w * .88, s.h * .91, s.d * .88, s.yaw])
	if scenery: scenery.show_thing(s)
	for m in near(s.x, s.z, Vector2(s.w, s.d).length() * .5 + .2, ["mushroom"]):
		if m.has("i") and under(m.x, m.z): taken[m.key] = "under"; if scenery: scenery.hide_thing(m, null)

## Nothing grows through a groundsheet: a mushroom under what was put down is not there while that stands, and is
## back when it is lifted. Whether something stands on this spot of ground:
func under(x: float, z: float) -> bool:
	for p in placed:
		var dx: float = x - p.x; var dz: float = z - p.z; var c := cos(p.yaw); var n := sin(p.yaw)
		if absf(dx * c - dz * n) < p.w * .5 + .15 and absf(dx * n + dz * c) < p.d * .5 + .15: return true
	return false
func _uncover() -> void:
	for k: String in taken.keys():
		if not taken[k] is String: continue
		var at := k.rsplit("/", true, 1); var m := _site(at[0], int(at[1]))
		if not under(m.x, m.z): taken.erase(k); if scenery: scenery.show_thing(m)

## The same thing where it stands, drawn again: its look has changed (wet, dry).
func redraw(s: Dictionary) -> void:
	if scenery and placed.has(s): scenery.hide_thing(s, null); scenery.show_thing(s)

## Same thing, another look (a rack with less wood on it).
func swap(s: Dictionary, id: String) -> void:
	if s.id == id: return
	if scenery: scenery.hide_thing(s, null)
	s.id = id
	if scenery: scenery.show_thing(s)

func snapshot() -> Dictionary:
	return {gone = gone.map(func(g: Array) -> Array: return [g[0], snappedf(g[1], .001), snappedf(g[2], .001)]), placed = (placed.filter(func(s: Dictionary) -> bool: return not s.has("own") and not s.has("land") and not s.has("guest") and not s.has("world")) + ([out] if out else [])).map(func(s: Dictionary) -> Array: return [s.id, s.x, s.y, s.z, s.yaw, s.w, s.h, s.d, s.tint, int(s.lit), snappedf(s.get("tilt", 0.0), .001)])}

static func number(v: Variant) -> bool: return (v is float or v is int) and is_finite(v) and absf(v) <= 1e7
func restore(q: Variant) -> void:
	if not q is Dictionary: return
	for e in q.get("gone", []).slice(0, 5000):
		if not (e is Array and e.size() == 3 and KINDS.has(e[0]) and number(e[1]) and number(e[2])): continue
		# Saves from before 3.0.2 know one shape of each stone and trunk.
		var hit: Array = near(e[1], e[2], .1).filter(func(s: Dictionary) -> bool: return (s.home == e[0] or s.home.begins_with(e[0] + "_") and KINDS.get(s.home) == KINDS[e[0]]) and s.has("i") or s.has("loose") and s.id == e[0])
		if hit: take(hit[0])
	for e in q.get("placed", []).slice(0, 3000):
		if not (e is Array and e.size() in [10, 11] and KINDS.has(e[0]) and e.slice(1, 8).all(number)) or maxf(absf(e[1]), absf(e[3])) > World.HALF or maxf(e[5], maxf(e[6], e[7])) > 12 or minf(e[5], minf(e[6], e[7])) < .02 or absf(e[2] - World.height(e[1], e[3])) > 4: continue
		if e[8] is Array and e[8].size() == 3 and e[8].all(number): put({id = e[0], x = e[1], y = e[2], z = e[3], yaw = e[4], w = e[5], h = e[6], d = e[7], tint = e[8], lit = e[9] == 1, tilt = clampf(e[10], -1, 1) if e.size() > 10 and number(e[10]) else 0.0}, e[0] in Outfit.SOLID and absf(e[2] - World.height(e[1], e[3])) < .1)

## Lays a thing `long` metres long along the ground: how high it lies and how it leans.
static func lay(x: float, z: float, yaw: float, long: float) -> Vector2:
	var c := cos(yaw) * long * .42; var n := -sin(yaw) * long * .42; var a := World.height(x - c, z - n); var b := World.height(x + c, z + n)
	return Vector2(maxf((a + b) / 2, World.height(x, z) - .12), clampf(atan2(b - a, long * .84), -.6, .6))
static func piece(id: String, x: float, y: float, z: float, yaw: float, size: Vector3, tilt := 0.0) -> Dictionary: return {id = id, x = x, y = y, z = z, yaw = yaw, w = size.x, h = size.y, d = size.z, tint = [1.0, 1.0, 1.0], lit = false, tilt = tilt}
const LOG := 2.1
## What a felled tree leaves: its stump, and the trunk along the line it fell with its lower boughs still on.
static func felled(t: Dictionary, dx: float, dz: float) -> Array:
	var r := clampf(t.h * .045, .42, .62); var n := 3 if t.h > 11 else 2; var yaw := atan2(-dz, dx); var out := []; var rng := RandomNumberGenerator.new(); rng.seed = absi(roundi(t.x * 71 + t.z * 37)) + 1; var leaf: bool = t.id in ["birch", "birch_bent", "oak"]
	out.append(piece("tree_stump", t.x, World.height(t.x, t.z) - .08, t.z, rng.randf() * 6.28, Vector3(r * 1.7, .5, r * 1.7)))
	var long := n * LOG; var s := .75 + long / 2; var x: float = t.x + dx * s; var z: float = t.z + dz * s; var at := lay(x, z, yaw, long)
	var trunk := piece("felled_birch" if leaf and t.id != "oak" else "felled_trunk", x, at.x - .06, z, yaw, Vector3(long, r, r), at.y)
	if [-.5, 0.0, .5].any(func(k: float) -> bool: return World.kind(x + dx * long * k, z + dz * long * k) == 6): return out + logs(trunk)
	out.append(trunk)
	# Boughs left and right by turns, pointing on towards the crown.
	for i in n * 2:
		var side := 1 if i % 2 else -1; var u := -long * .36 + long * .8 * (i + rng.randf() * .3) / (n * 2); var a := yaw + side * (1.05 + rng.randf() * .2); var l := 1.25 + rng.randf() * .35 - i * .05; var q := .12 + l * .44
		out.append(piece("bough_leaf" if leaf else "bough_fir", x + dx * u + cos(a) * q, at.x + u * tan(at.y) + r * .42, z + dz * u - sin(a) * q, a, Vector3(l, l * .52, l * .72)))
	return out
## The cleared trunk cut to lengths a man can work on.
static func logs(t: Dictionary) -> Array:
	var n := maxi(1, roundi(t.w / LOG)); var out := []
	for i in n:
		var u := (i - (n - 1) / 2.0) * LOG; var x: float = t.x + cos(t.yaw) * u; var z: float = t.z - sin(t.yaw) * u; var d: float = t.d * (1 - i * .1); var yaw: float = t.yaw + (.05 if i % 2 else -.04); var at := lay(x, z, yaw, 1.95)
		if World.kind(x, z) != 6: out.append(piece("fallen_log", x, at.x - .05, z, yaw, Vector3(1.95, d, d), at.y))
	return out
## What is left of a log after a length is cut off the end nearer to the player; nothing when that was the last.
static func shorter(s: Dictionary, from: Vector3) -> Dictionary:
	if s.w < CUT.long * 1.5: return {}
	var c := cos(s.yaw); var n := -sin(s.yaw); var end := -1 if (from.x - s.x) * c + (from.z - s.z) * n > 0 else 1; var k: float = end * CUT.long / 2; var tilt: float = s.get("tilt", 0.0)
	return piece(s.id, s.x + c * k, s.y + k * tan(tilt), s.z + n * k, s.yaw, Vector3(s.w - CUT.long, s.h, s.d), tilt).merged({tint = s.tint}, true)
## The boughs still on a trunk, and the trunk a bough is on.
func boughs(s: Dictionary) -> Array: return placed.filter(func(b: Dictionary) -> bool: return kind(b) == "bough" and Vector2(b.x - s.x, b.z - s.z).length() < s.w / 2 + 1.6)
func trunk_of(b: Dictionary) -> Dictionary: return Guide.near(placed, Vector3(b.x, 0, b.z), func(s: Dictionary) -> bool: return kind(s) == "trunk" and Vector2(b.x - s.x, b.z - s.z).length() < 5)
