class_name Cars
## The fifty other vehicles as numbers: how each one is built and drives (data/cars.json, written by tools/godot/art/cars/fleet.mjs).
## The Wildter is not in the list: it is what every constant of the game stands for.
const FIRST := "wildter"
static var all: Dictionary = {}

static func table() -> Dictionary:
	if all.is_empty():
		var d: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/cars.json"))
		if d is Dictionary: all = d
	return all
static func has(id: String) -> bool: return id == FIRST or table().has(id)
static func of(id: String) -> Dictionary: return table().get(id, {})
static func title(id: String) -> String: var c := of(id); return "%s %s" % [c.brand, c.name] if c else "Wildter"

## Where things are on the vehicle in use, in its own frame: for the hands, the camera and the effects. The Wildter's first.
const WILDTER := {eye = [.355, .79, -.30], fill = [.886, .08, -.64], shelf = [-.340, -.096, -1.815], shown = true, hook = [0, .05, 2.05], jack = [.56, -.36, 1.98, -.36, 1.98], spare = [-.245, .300, -2.25], out = [0, 0, -1],
	carried = true, boards = [-.735, 1.40, -.92], load = [0, 1.235, -.80], tip = [-.58, -.336, -2.21], ends = [2.06, -2.40], wide = .98, flank = .89, door = .05, head = [.61, .18, 1.87], stop = [.800, .152, -2.05]}
static var id := FIRST
static var at := {roost = Vector3.ZERO, bed = "", berth = Vector3.ZERO, cabin = "", aisle = Vector3.ZERO, lamp = Vector3.ZERO, rest = Vector2.ZERO, hood = Vector3(0, .34, 1.72), trunk = Vector3(0, .42, -2.08), lidded = false, boot = Vector3(0, .92, -2.08), board = Vector3(-.95, .75, -1.05), rail = Vector3(.95, 1.15, -.1), side = Vector3(.92, .55, .1), reach = 3.2, doors = Game.DOORS, load = Vector3.ZERO,
	boards = Transform3D(Basis(Vector3.BACK, PI / 2), Vector3(-.735, 1.40, -.92)), shown = true, head = Vector3(.61, .18, 1.87), stop = Vector3(.800, .152, -2.05), tip = Vector3(-.58, -.336, -2.21), under = Vector2(2.45, 4.75), chair = Vector3(.42, .16, -1.42), rear = -2.60, shut = true}
static var _first := {}
static func v(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])

## The hands learn where the tank, the hook, the bonnet and the rest are on this one.
static func use(id_: String) -> void:
	id = id_ if has(id_) else FIRST; var c := of(id); var s: Dictionary = c.spots if c else WILDTER
	if _first.is_empty(): _first = at
	Game.EYE = v(s.eye); Fuel.FILLER = v(s.fill); Fuel.SHELF = v(s.shelf); Winch.HOOK = v(s.hook); Spare.HOME = v(s.spare); var heavy: float = c.kg / 2250.0 if c else 1.0
	Spare.JACK.merge({x = s.jack[0], y = s.jack[1], z = s.jack[2], yb = s.jack[3], zb = s.jack[4], k = 150000.0 * heavy, c = 14000.0 * heavy, max = 16000.0 * heavy}, true); Spare.OUT = v(s.out)
	if c.is_empty(): at = _first; return
	var f: float = s.flank; var front: float = s.ends[0]; var back: float = s.ends[1]; var tall: bool = s.high > 1.15; var load := v(s.load) - Vector3(0, 1.235, -.80); var door: float = s.door
	at = {hood = Vector3(0, s.head[1] + .16, front - .34), lidded = s.has("boot"), trunk = Vector3(0, .42 if tall else .30, back + .15), boot = Vector3(0, .92 if tall else .62, back + .15), board = Vector3(-f - .06, .30, s.boards[2]) if s.bed else Vector3(-.52, .30 if tall else .22, back + .10), side = Vector3(f + .03, .55 if tall else .35, door), rail = Vector3(f + .05, s.load[1] + .1 if s.bed else minf(1.35, s.high - .12), s.load[2]),
		reach = maxf(3.2, maxf(front, -back) + .9), doors = [[f + .66, door], [-f - .66, door], [f + .72, door - 1.25], [-f - .72, door - 1.25], [0.0, back - .9], [0.0, front + 1.0]], load = load, boards = Transform3D(Basis(), v(s.boards)), shown = s.shown, head = v(s.head), stop = v(s.stop), tip = v(s.tip),
		under = Vector2(2.45 * s.wide / .98, 4.75 * (front - back) / 4.29), chair = Vector3(.30, s.boards[1] + .12, back + .75), rear = back - .25, shut = not s.bed, roost = Vector3(f, c.camp[0], c.camp[1]) if c.has("camp") else Vector3.ZERO, bed = c.camp[2] if c.has("camp") else "",
		berth = Vector3(0, c.berth[0], c.berth[1]) if c.has("berth") else Vector3.ZERO, cabin = c.berth[2] if c.has("berth") else "", ## berth: the floor of a bed inside, where one sleeps without going up
		aisle = Vector3(c.berth[3], c.berth[4], c.berth[5]) if c.has("berth") else Vector3.ZERO, lamp = Vector3(0, c.berth[6], c.berth[1]) if c.has("berth") else Vector3.ZERO, rest = Vector2(c.berth[7], c.berth[8]) if c.has("berth") else Vector2.ZERO} ## measured on the model (room.mjs). aisle: how far one moves inside, half across, then from the back to the front; lamp: the bulb under the roof; rest: where one lies, and how high over the floor (a mattress)
