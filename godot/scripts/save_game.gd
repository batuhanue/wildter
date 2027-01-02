class_name SaveGame
## Where the player left off, in user://save.json. A damaged file changes nothing it cannot read.
const FILE := "user://save.json"
## The test mode plays a game of its own; the player's is not touched by it.
static func path() -> String: return "user://save-test.json" if Bot.on else FILE
## The valley's own number. In 3 the villages grew and some now lie on slopes; in 4 the hangar came to Çamlıgöl.
const WORLD := 4

## A save from an earlier valley: what stands where a house is now steps aside, what lay on the ground lies on it again.
## Doing it twice changes nothing.
static func migrate(d: Dictionary) -> void:
	if Things.number(d.get("world")) and d.world >= WORLD: return
	var before := int(d.world) if Things.number(d.get("world")) else 0; d.world = WORLD; var c: Dictionary = d.camp if d.get("camp") is Dictionary else {}
	for l in [[d.get("truck"), 0, 3.2], [d.get("foot"), 0, .8], [c.get("shelter"), 0, 3.0]] + [[c.campsite.get("at"), 0, 9.0] if c.get("campsite") is Dictionary else [null, 0, 0]]: _aside(l[0], l[1], l[2])
	for k in [["fires", 0, 1.2], ["tents", 0, 2.4], ["drops", 1, .5]]: if c.get(k[0]) is Array: for e in c[k[0]]: _aside(e, k[1], k[2])
	if c.get("things") is Dictionary and c.things.get("placed") is Array: for e in c.things.placed: if e is Array and e.size() > 4 and [e[1], e[2], e[3]].all(Things.number): _flat(e)
	# These were counted by their place in a list that is another one now: they are full again.
	c.erase("fruit"); if before < 3: c.erase("racks")
static func _flat(e: Array) -> void:
	var p := clear_of(e[1], e[3], .6); e[1] = p.x; e[3] = p.y; e[2] = World.height(p.x, p.y)
static func _aside(e: Variant, i: int, room: float) -> void:
	if e is Array and e.size() > i + 1 and Things.number(e[i]) and Things.number(e[i + 1]): var p := clear_of(e[i], e[i + 1], room); e[i] = p.x; e[i + 1] = p.y
## The nearest place to x, z with `room` metres clear of every house.
static func clear_of(x: float, z: float, room: float) -> Vector2:
	var near_: Array[Vector4] = []; var b: PackedFloat32Array = World.t.blocks; var o: Array[Vector2] = []
	for q in range(0, b.size(), 8): if b[q] == 3 and absf(b[q + 1] - x) < 90 and absf(b[q + 3] - z) < 90: near_.append(Vector4(b[q + 1], b[q + 3], b[q + 4] * .5, b[q + 6] * .5)); o.append(Vector2(cos(b[q + 7]), sin(b[q + 7])))
	var ok := func(p: Vector2) -> bool:
		for k in near_.size():
			var d := p - Vector2(near_[k].x, near_[k].y); var u := absf(d.x * o[k].x - d.y * o[k].y) - near_[k].z; var v := absf(d.x * o[k].y + d.y * o[k].x) - near_[k].w
			if maxf(u, v) < room: return false
		return true
	var here := Vector2(x, z); if ok.call(here): return here
	for r in range(1, 60): for a in 24: var p := here + Vector2.from_angle(a * TAU / 24) * r; if ok.call(p) and World.kind(p.x, p.y) != 6: return p
	return here
static func store(g: Game) -> void:
	if g.freight.travelling(): return
	if g.fresh: return # nothing has been played yet
	g.freight.valley.sync(g.day.day,g.day.minutes,g.freight)
	var t := g.truck.global_position; var p := g.place(); var f := FileAccess.open(path() + ".new", FileAccess.WRITE)
	if not f: return
	f.store_string(JSON.stringify({v = 1, world = WORLD, truck = [t.x, t.z, g.truck.global_basis.get_euler().y, g.truck.box.mode, g.truck.handbrake], foot = [p.x, p.z, g.yaw] if g.walker else [], time = [g.day.day, g.day.minutes], valley = g.freight.valley.snapshot(), camp = g.camp.snapshot(), mark = [g.mark.x, g.mark.z] if g.mark != Vector3.INF else [], work = g.freight.snapshot(), conversations = g.residents.conversations(), evening = g.residents.evening, driver_trip = g.residents.driver_trip, land = g.plots.snapshot(), sights = g.sights.snapshot(), retreats = g.retreats.snapshot(), leisure = g.leisure.snapshot(), story = g.story.snapshot(), chance = g.director.snapshot(), bonds = g.bonds.snapshot(), troubles = g.troubles.snapshot(), hearth = g.hearth.snapshot(), chatter = g.chatter.snapshot(), car = g.truck.id, garage = g.garage, setup = g.truck.setup, box = [g.truck.box.auto, g.truck.box.lock_front, g.truck.box.lock_rear, g.truck.box.lock_centre]})); f.close(); DirAccess.rename_absolute(path() + ".new", path())

## A game begun anew keeps the old one beside it.
static func forget() -> void:
	if FileAccess.file_exists(path()): DirAccess.rename_absolute(path(), path() + ".old")
static func load_into(g: Game) -> bool:
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(path())) if FileAccess.file_exists(path()) else null
	if not d is Dictionary or d.get("v") != 1.0 or not d.get("truck") is Array or d.truck.size() != 5 or not d.truck.slice(0, 3).all(Things.number) or not d.get("time") is Array or d.time.size() != 2 or not d.time.all(Things.number): return false
	migrate(d); if d.get("garage") is Dictionary: g.garage = d.garage
	if d.get("car") is String and d.car != g.truck.id and Cars.has(d.car): g.drive(d.car)
	g.day.day = maxi(1, int(d.time[0])); g.day.minutes = clampf(d.time[1], 0, 1439.9); g.freight.today = g.day.day; g.freight.minutes = g.day.minutes; g.freight.shift = g.day.shift; g.freight.restore(d.get("work")) # first: the parts it has fitted decide how much the tank holds
	g.freight.valley.restore(d.get("valley"),g.day.day,g.day.minutes,g.freight)
	g.residents.restore(d.get("conversations"), d.get("evening"))
	g.residents.restore_trip(d.get("driver_trip"), (g.day.day - 1) * 1440 + g.day.minutes, g.freight)
	if d.get("camp") is Dictionary: g.camp.restore(d.camp, (g.day.day - 1) * 1440 + g.day.minutes)
	var lim := World.HALF - 8
	if maxf(absf(d.truck[0]), absf(d.truck[1])) < lim: g.reset(Vector3(d.truck[0], 0, d.truck[1]), d.truck[2])
	if d.truck[3] in g.truck.box.modes: g.truck.box.mode = d.truck[3]
	g.truck.handbrake = d.truck[4] == true; var f: Variant = d.get("foot")
	if f is Array and f.size() == 3 and f.all(Things.number) and maxf(absf(f[0]), absf(f[1])) < lim: g.phase = "OFF"; g.leave_walk(); g.stand(Vector3(f[0], World.road_height(f[0], f[1]) + .05, f[1]), f[2])
	g.sights.restore(d.get("sights")); g.retreats.restore(d.get("retreats")); g.leisure.restore(d.get("leisure")); g.camp.picked(); g.plots.restore(d.get("land")); g.story.restore(d.get("story")); g.director.restore(d.get("chance")); g.bonds.restore(d.get("bonds")); g.troubles.restore(d.get("troubles")); g.chatter.restore(d.get("chatter")); g.hearth.restore(d.get("hearth")); g.refit(d.get("box"), d.get("setup"))
	var m: Variant = d.get("mark"); if m is Array and m.size() == 2 and m.all(Things.number): g.mark = Vector3(m[0], World.height(m[0], m[1]), m[1])
	Camping.look(g.camp) # what an older save already owns is open without a word (K6)
	return true
