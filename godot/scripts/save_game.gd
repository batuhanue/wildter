class_name SaveGame
## Where the player left off, in user://save.json. A damaged file changes nothing it cannot read.
const FILE := "user://save.json"
static func store(g: Game) -> void:
	var t := g.truck.global_position; var p := g.place(); var f := FileAccess.open(FILE + ".new", FileAccess.WRITE)
	if not f: return
	f.store_string(JSON.stringify({v = 1, truck = [t.x, t.z, g.truck.global_basis.get_euler().y, g.truck.box.mode, g.truck.handbrake], foot = [p.x, p.z, g.yaw] if g.walker else [], time = [g.day.day, g.day.minutes], camp = g.camp.snapshot(), mark = [g.mark.x, g.mark.z] if g.mark != Vector3.INF else [], work = g.freight.snapshot(), land = g.plots.snapshot(), story = g.story.snapshot(), setup = g.truck.setup, box = [g.truck.box.auto, g.truck.box.lock_front, g.truck.box.lock_rear]})); f.close(); DirAccess.rename_absolute(FILE + ".new", FILE)

static func load_into(g: Game) -> bool:
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(FILE)) if FileAccess.file_exists(FILE) else null
	if not d is Dictionary or d.get("v") != 1.0 or not d.get("truck") is Array or d.truck.size() != 5 or not d.truck.slice(0, 3).all(Things.number) or not d.get("time") is Array or d.time.size() != 2 or not d.time.all(Things.number): return false
	g.day.day = maxi(1, int(d.time[0])); g.day.minutes = clampf(d.time[1], 0, 1439.9); if d.get("camp") is Dictionary: g.camp.restore(d.camp, (g.day.day - 1) * 1440 + g.day.minutes)
	var lim := World.HALF - 8
	if maxf(absf(d.truck[0]), absf(d.truck[1])) < lim: g.reset(Vector3(d.truck[0], 0, d.truck[1]), d.truck[2])
	if d.truck[3] in Game.RANGES: g.truck.box.mode = d.truck[3]
	g.truck.handbrake = d.truck[4] == true; var f: Variant = d.get("foot")
	if f is Array and f.size() == 3 and f.all(Things.number) and maxf(absf(f[0]), absf(f[1])) < lim: g.phase = "OFF"; g.leave_walk(); g.stand(Vector3(f[0], World.height(f[0], f[1]) + .05, f[1]), f[2])
	g.freight.restore(d.get("work")); g.plots.restore(d.get("land")); g.story.restore(d.get("story")); var b: Variant = d.get("box"); if b is Array and b.size() == 3: g.truck.box.auto = b[0] != false; g.truck.box.lock_front = b[1] == true; g.truck.box.lock_rear = b[2] == true
	var s: Variant = d.get("setup")
	if s is Dictionary: for k in Truck.STOCK: if typeof(s.get(k)) == typeof(Truck.STOCK[k]): g.truck.setup[k] = s[k]
	var m: Variant = d.get("mark"); if m is Array and m.size() == 2 and m.all(Things.number): g.mark = Vector3(m[0], World.height(m[0], m[1]), m[1])
	return true
