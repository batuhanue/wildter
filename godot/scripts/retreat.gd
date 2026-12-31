class_name Retreat
## The quiet places to camp (data/camps.json): each alone with a view of its own and out of sight of every house, with a
## ring of stones and a log somebody left there. Halt at one and it is found: on the map for good, and counted. Which
## there are is the world's; which are found is the player's. Here too is the measure they were chosen by, the houses
## that can be seen from a spot, which whoever looks for a place of their own is told as well.
const REACH := 14.0; const STAY := 1.4; const NEAR := 26.0; const FAR := 900.0; const EYE := 1.6; const PACE := 200
static var places: Array = []; static var houses: Array = []; static var tops := PackedByteArray(); static var side := 1440
var found := {}; var there := 0.0; var count := {} ## `count`: the houses being looked for from one spot, a little each frame

static func list() -> Array:
	if places.is_empty():
		for q: Dictionary in JSON.parse_string(FileAccess.get_file_as_string("res://data/camps.json")): q.y = World.height(q.x, q.z); places.append(q)
	return places
func left() -> Array: return list().filter(func(q: Dictionary) -> bool: return not found.has(q.id))
## The place somebody stands at, or nothing: its fire is a few steps off at most.
static func at(x: float, z: float, r := NEAR) -> Dictionary:
	for q in list():
		if Vector2(q.x - x, q.z - z).length() < r: return q
	return {}
## What waits at a place: the stones the fire goes in, and a log on the side of it away from the view.
static func ring(q: Dictionary) -> Dictionary: return _piece(Campsite.PART.hearth, q)
static func seat(q: Dictionary) -> Dictionary: return _piece(Campsite.LOG, q)
## A piece laid as a camp of one's own lays it, but the land's: it is not saved and no camp takes it along when it moves.
static func _piece(o: Dictionary, q: Dictionary) -> Dictionary: var s := Campsite.site(o, q); s.erase("own"); s.land = true; return s
## Found just now, or nothing. `speed`: how fast the player goes.
func step(dt: float, p: Vector3, speed: float) -> Dictionary:
	var q := at(p.x, p.z, REACH)
	if q.is_empty() or found.has(q.id) or absf(p.y - q.y) > 6: there = 0; return {}
	there = there + dt if speed < 2.5 else 0.0
	if there < STAY: return {}
	there = 0; found[q.id] = true; return q
func snapshot() -> Array: return found.keys()
func restore(d: Variant) -> void:
	found.clear()
	if d is Array:
		for q in list():
			if d.has(q.id): found[q.id] = true

## How high the trees and roofs stand over the land there, in metres (the map the far shadows are cast from).
static func top(x: float, z: float) -> float:
	if tops.is_empty(): var im: Image = (World.maps.tops as Texture2D).get_image(); im.convert(Image.FORMAT_R8); side = im.get_width(); tops = im.get_data()
	var s := side / (World.HALF * 2); return tops[clampi(int((z + World.HALF) * s), 0, side - 1) * side + clampi(int((x + World.HALF) * s), 0, side - 1)] / 5.0
## The houses of the valley, each with the ground it stands on.
static func lots() -> Array:
	if houses.is_empty():
		for l in World.t.lots:
			if l.h > 2.2: houses.append({x = l.x, z = l.z, y = World.height(l.x, l.z), h = l.h, r = maxf(l.w, l.d) / 2})
	return houses
## Whether a house shows to an eye at that height: neither the land nor twelve metres of leaves stand in between.
static func shows(l: Dictionary, x: float, z: float, eye: float) -> bool:
	var dx: float = l.x - x; var dz: float = l.z - z; var d := sqrt(dx * dx + dz * dz); var ty: float = l.y + l.h * .8; var stop: float = d - l.r - 2.0; var t := 6.0; var leaf := 0
	while t < stop:
		var px := x + dx * t / d; var pz := z + dz * t / d; var y := eye + (ty - eye) * t / d; var g := World.height(px, pz)
		if y < g: return false
		if y < g + top(px, pz):
			leaf += 1
			if leaf >= 3: return false
		t += 4.0
	return true
## The houses in sight of somebody standing there, as far as `far`.
static func seen(x: float, z: float, far := FAR) -> int:
	var eye := World.height(x, z) + EYE; var n := 0
	for l in lots():
		if Vector2(l.x - x, l.z - z).length() <= far and shows(l, x, z, eye): n += 1
	return n
## The same for a spot the player is choosing, without costing a frame its time: -1 until every house has been looked for.
func alone(x: float, z: float) -> int:
	if count.is_empty() or Vector2(count.x - x, count.z - z).length() > 3: count = {x = x, z = z, eye = World.height(x, z) + EYE, i = 0, n = 0, t = 6.0, leaf = 0}
	var all := lots(); var c := count; var left := PACE
	while c.i < all.size() and left > 0:
		var l: Dictionary = all[c.i]; var dx: float = l.x - c.x; var dz: float = l.z - c.z; var d := sqrt(dx * dx + dz * dz); var ty: float = l.y + l.h * .8; var stop: float = d - l.r - 2.0; var hid := d > FAR
		while not hid and c.t < stop and left > 0:
			var px: float = c.x + dx * c.t / d; var pz: float = c.z + dz * c.t / d; var y: float = c.eye + (ty - c.eye) * c.t / d; var g := World.height(px, pz)
			if y < g: hid = true
			elif y < g + top(px, pz): c.leaf += 1; hid = c.leaf >= 3
			c.t += 4.0; left -= 1
		if not hid and c.t < stop: break # the rest of the way to this one next frame
		c.n += int(not hid); c.i += 1; c.t = 6.0; c.leaf = 0
	return c.n if c.i >= all.size() else -1
static func word(n: int) -> String: return "ev görünmüyor" if n == 0 else "%d ev görünüyor" % n
