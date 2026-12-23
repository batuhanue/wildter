class_name Campsite
## The camp the player founds where they like and builds up piece by piece (campsite.ts). A place is chosen once for
## all of it; every piece stands there as a plan, takes its material, and is nailed or put up by hand. Finished pieces
## are ordinary things of the valley (things.gd), so sleeping, sitting, the fire and the wood rack work by themselves.
## u to the left, v to the back; how: laid by hand, put up while the button is held, or nailed on the arc.
static func _part(id: String, thing: String, name_: String, level: int, at: Array, size: Array, need: Dictionary, how: String, blows := 0, solid := true) -> Dictionary:
	return {id = id, thing = thing, name = name_, level = level, u = float(at[0]), v = float(at[1]), turn = float(at[2]), w = float(size[0]), h = float(size[1]), d = float(size[2]), need = need, how = how, blows = blows, solid = solid}
static var PARTS: Array[Dictionary] = [
	_part("hearth", "camp_fire", "Ocak", 2, [0, 0, .3], [1.74, 1.71, 1.71], {stone = 4}, "lay"),
	_part("tent", "camp_tent", "Çadır", 2, [0, 5.1, PI], [4.1, 2.46, 3.8], {canvas = 1, metal = 4}, "raise"),
	_part("rack", "wood_rack_0", "Odunluk", 2, [-4.6, 1.4, 1.87], [2.1, 1.8, 1.02], {wood = 6, nails = 1}, "nail", 4),
	_part("table", "camp_table", "Masa", 3, [4.2, -.9, .2], [1.9, .98, 1.72], {wood = 8, nails = 1}, "nail", 5),
	_part("lamp", "lantern_post", "Fener direği", 3, [2.6, 2.7, 2.6], [.8, 2.33, .38], {wood = 2, metal = 1, nails = 1}, "nail", 3),
	_part("smoke", "smoke_rack", "Tütsü rafı", 3, [-3.3, -2.5, .92], [1.5, 1.75, .95], {wood = 6, nails = 1}, "nail", 4),
	_part("deck", "camp_deck", "Teras", 4, [0, 2.55, 0], [3.6, .16, 1.5], {wood = 12, nails = 2}, "nail", 6, false),
	_part("barrel", "water_barrel", "Su fıçısı", 4, [3.05, 4.7, 2.4], [.92, 1.4, .74], {wood = 4, metal = 2, nails = 1}, "nail", 4),
	_part("awning", "camp_awning", "Tente", 4, [4.2, -.9, .2], [3.5, 2.45, 3.1], {canvas = 1, metal = 4}, "raise", 0, false)]
static var PART := _by_id()
static func _by_id() -> Dictionary:
	var d := {}
	for p in PARTS: d[p.id] = p
	return d
## The board at the way in, and the log by the fire: they come with the place and with the hearth.
const SIGN := {thing = "camp_sign", u = -1.7, v = -3.9, turn = PI, w = .9, h = 1.35, d = .12}
const LOG := {thing = "log_seat", u = 0.0, v = -2.0, turn = 0.0, w = 1.95, h = .61, d = .61}
const LEVELS := ["", "Barınak", "Yeni kamp", "Yerleşik kamp", "Ana kamp"]
const AHEAD := 6.6; const RAISE := 2.6; const TOP := 4; const BARREL := 40.0; const FIRST := 12.0; const SMOKE := 8; const CURE := 240.0

var at := {} ## x, z, yaw; empty before there is a camp
var done := {}; var put := {}; var nails := {} ## what stands; what lies at each plan, and the nails driven so far
var ghost := {} ## where it would go, while the player looks for a place: x, z, yaw, ok, why
var work := {} ## a piece being put up: id, t from 0 to 1
var water := 0.0; var fish := 0; var hung := 0.0; var lit := false ## the barrel, the rack and its minute, the lantern
var sites := {} ## id -> the thing it became

## 0 before there is a camp; 1 while the first pieces are missing.
func level() -> int:
	if at.is_empty(): return 0
	var l := 1
	while l < TOP and PARTS.all(func(p: Dictionary) -> bool: return p.level > l + 1 or done.has(p.id)): l += 1
	return l
## Pieces of the level being built; later ones are not shown yet.
func open() -> Array:
	if at.is_empty(): return []
	var n := mini(TOP, level() + 1); return PARTS.filter(func(p: Dictionary) -> bool: return p.level <= n and not done.has(p.id))
func laid(p: Dictionary, n: String) -> int: return put.get(p.id, {}).get(n, 0)
## Material still to come: [what, how many].
func lack(p: Dictionary) -> Array:
	var out := []
	for n in p.need: var k: int = p.need[n] - laid(p, n); if k > 0: out.append([n, k])
	return out
func lay(p: Dictionary, n: String, k: int) -> void:
	if not put.has(p.id): put[p.id] = {}
	put[p.id][n] = laid(p, n) + k
## How much of a piece stands, 0 to 1.
func part(p: Dictionary) -> float:
	if done.has(p.id): return 1
	var have := 0.0; var all := 0.0
	for n in p.need: have += laid(p, n); all += p.need[n]
	if p.how == "lay": return have / all * .99
	if p.how == "raise": return work.t if work.get("id", "") == p.id else 0.0
	return have / all * .3 + float(nails.get(p.id, 0)) / p.blows * .69

static func place(o: Dictionary, s: Dictionary) -> Dictionary:
	var c := cos(s.yaw); var n := sin(s.yaw); return {x = s.x + o.u * c + o.v * n, z = s.z - o.u * n + o.v * c, yaw = s.yaw + o.turn}
## The middle of a piece's ground and its corners.
static func foot(o: Dictionary, s: Dictionary, grow := 0.0) -> Array:
	var c := cos(s.yaw); var n := sin(s.yaw); var a := cos(o.turn); var b := sin(o.turn); var out := []
	for k in [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]:
		var p: float = k[0] * (o.w / 2 + grow); var q: float = k[1] * (o.d / 2 + grow); var u: float = o.u + p * a + q * b; var v: float = o.v - p * b + q * a
		out.append(Vector2(s.x + u * c + v * n, s.z - u * n + v * c))
	return out
## The thing a piece becomes. A deck lies on its highest corner, everything else sits in the ground a little.
static func site(o: Dictionary, s: Dictionary) -> Dictionary:
	var p := place(o, s); var h := foot(o, s).map(func(q: Vector2) -> float: return World.height(q.x, q.y))
	return {id = o.thing, x = p.x, y = h.max() - .1 if o.thing == "camp_deck" else h[0] - .04, z = p.z, yaw = p.yaw, w = o.w, h = o.h, d = o.d, tint = [1.0, 1.0, 1.0], lit = false, tilt = 0.0, own = true}
## Trodden ground: nothing grows in the pieces nor round the fire.
static func bare(s: Dictionary, x: float, z: float) -> bool:
	if s.is_empty() or Vector2(x - s.x, z - s.z).length() > 8: return false
	var c := cos(s.yaw); var n := sin(s.yaw); var u: float = (x - s.x) * c - (z - s.z) * n; var v: float = (x - s.x) * n + (z - s.z) * c
	if Vector2(u, v).length() < 1.9: return true
	for p in PARTS + [LOG]:
		var a := cos(p.turn); var b := sin(p.turn); var i: float = (u - p.u) * a - (v - p.v) * b; var j: float = (u - p.u) * b + (v - p.v) * a
		if absf(i) < p.w / 2 + .1 and absf(j) < p.d / 2 + .1: return true
	return false

## Under the awning: dry in the rain.
func roofed(x: float, z: float) -> bool:
	if at.is_empty() or not done.has("awning"): return false
	var p: Dictionary = PARTS.filter(func(q: Dictionary) -> bool: return q.id == "awning")[0]; var o := place(p, at); var c := cos(o.yaw); var n := sin(o.yaw)
	return absf((x - o.x) * c - (z - o.z) * n) < p.w / 2 and absf((x - o.x) * n + (z - o.z) * c) < p.d / 2

func clear() -> void: at = {}; done = {}; put = {}; nails = {}; ghost = {}; work = {}; water = 0; fish = 0; hung = 0; lit = false; sites = {}
func snapshot() -> Variant:
	if at.is_empty() and put.is_empty(): return null
	return {at = [at.x, at.z, at.yaw] if at else [], done = done.keys(), put = put, nails = nails, water = water, fish = fish, hung = hung, lit = int(lit)}
func restore(d: Variant) -> void:
	clear()
	if not d is Dictionary: return
	var num := func(v: Variant, most: float) -> bool: return Things.number(v) and v >= 0 and v <= most
	var a: Variant = d.get("at"); if a is Array and a.size() == 3 and a.all(Things.number) and maxf(absf(a[0]), absf(a[1])) < World.HALF - 10: at = {x = a[0], z = a[1], yaw = a[2]}
	var dn: Variant = d.get("done"); var pt: Variant = d.get("put"); var nl: Variant = d.get("nails")
	for p in PARTS:
		var q: Variant = pt.get(p.id) if pt is Dictionary else null
		if q is Dictionary: for n in p.need: if num.call(q.get(n), p.need[n]): lay(p, n, int(q[n]))
		if nl is Dictionary and num.call(nl.get(p.id), p.blows): nails[p.id] = int(nl[p.id])
		if at and dn is Array and dn.has(p.id): done[p.id] = true
	if num.call(d.get("water"), BARREL): water = d.water
	if num.call(d.get("fish"), SMOKE): fish = int(d.fish)
	if num.call(d.get("hung"), 1e9): hung = d.hung
	var l: Variant = d.get("lit"); lit = Things.number(l) and l == 1
