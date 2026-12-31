class_name Director
extends Node3D
## The valley's chance meetings. One person at a time stands by a road with a small trouble of their own; nobody sends
## the player there, and nothing is lost by driving past. No dice of the machine: the day, the half hour and what has
## already happened pick who and where, so the same game always meets the same people. After each one the valley is quiet.
const QUIET := 240.0 ## game minutes of peace after a meeting ends
const STAY := 360.0 ## how long somebody waits
const NEAR := 260.0 ## from how far the map shows them
const CHANCE := .4 ## of a meeting in a free half hour
const RING := Vector2(170, 520) ## how far from the player one may appear
const NAMES := {fuel = "L mazot", water = "L su", wood = "odun", fruit = "elma", cookedFish = "pişmiş balık", brush = "çalı çırpı", metal = "metal boru"}
static var cases: Array = []
var now := {} ## the one who waits: {id, x, y, z, until, seen, told, done}
var quiet_until := -1.0; var tried := -1; var history: Array = []; var helped := 0
var actor := Node3D.new(); var built := ""

func _ready() -> void:
	if cases.is_empty(): cases = JSON.parse_string(FileAccess.get_file_as_string("res://data/encounters.json"))
	actor.visible = false; add_child(actor)
static func dice(a: int, b: int) -> float: return float(hash(Vector2i(a * 7919 + 13, b * 104729 + 7)) % 10007) / 10007.0
func case(id: String) -> Dictionary:
	for c in cases: if c.id == id: return c
	return {}
func title() -> String: var c := case(now.get("id", "")); return "%s · %s" % [c.who, c.trouble] if c else ""
func at() -> Vector3: return Vector3(now.x, now.y, now.z) if now else Vector3.INF
## What the hand would do, and what is still missing for it.
func offer(g: Game) -> String:
	var c := case(now.get("id", "")); if c.is_empty() or now.get("done", false): return ""
	if not now.get("told", false): return "Konuş"
	var need: Dictionary = c.need; if need.is_empty(): return "Dinle"
	var k: String = need.keys()[0]; return "Ver · %d %s" % [int(need[k]), NAMES.get(k, k)]
func lack(g: Game) -> String:
	var need: Dictionary = case(now.id).need
	for k in need:
		var n := float(need[k])
		match k:
			"fuel":
				if g.truck.global_position.distance_to(at()) > 18: return "Aracını yanına getir"
				if g.camp.fuel.tank < n + 3: return "Depon bunun için fazla boş"
			"water": if g.camp.can < n: return "Bidonunda su yok"
			_: if g.camp.bag.count(k) < int(n): return "Çantanda %d %s yok" % [int(n), NAMES.get(k, k)]
	return ""

## The hand: first the trouble is heard, then, if the player has it and wants to, it is given.
func talk(g: Game) -> void:
	var c := case(now.get("id", "")); if c.is_empty() or now.get("done", false): return
	if not now.get("told", false): now.told = true; g.say(c.ask, 6.0); _sync(g); return
	var miss := lack(g); if miss: g.say(miss, 3.0); return
	for k in c.need:
		var n := float(c.need[k])
		match k:
			"fuel": g.camp.fuel.tank -= n
			"water": g.camp.can -= n
			_: g.camp.bag.remove(k, int(n))
	var note := ""
	for k in c.gift:
		match k:
			"money": g.freight.money += int(c.gift[k]); note = " · +" + Freight.lira(int(c.gift[k]))
			"rumour":
				var s := Guide.near(g.sights.left() + g.retreats.left(), at()) # a view, or a quiet place to camp
				if s: g.mark = Vector3(s.x, World.height(s.x, s.z), s.z); note = " · Haritana bir yer işaretlendi"
				else: g.freight.money += 120; note = " · +" + Freight.lira(120)
			_: var got: int = g.camp.bag.add(k, int(c.gift[k])); note = " · +%d %s" % [got, NAMES.get(k, k)] if got else ""
	helped += 1; now.done = true; now.until = minf(now.until, _clock(g) + 25); g.say(c.thanks + note, 6.0); g.story.tell("help"); g.heard.append("done")
	var v = g.freight.valley; if v.minute >= 0: v._log(v.minute, c.log)
	_sync(g)

func _clock(g: Game) -> float: return (g.day.day - 1) * 1440.0 + g.day.minutes
func _sync(g: Game) -> void:
	var e := offer(g); g.camp.strangers = [{at = at(), title = title(), e = e}] if now and e else []
func _end(g: Game) -> void:
	if now: history.append(now.id); history = history.slice(-4)
	quiet_until = _clock(g) + QUIET; now = {}; actor.visible = false; _sync(g)

## Once a second. Free roaming only: the prologue, a film and the test driver are left alone.
func tick(g: Game) -> void:
	var t := _clock(g)
	if now:
		var d := Vector2(now.x - g.place().x, now.z - g.place().z).length()
		if d < NEAR: now.seen = true
		if t > now.until and (d > 45 or now.get("done", false) or t > now.until + 120):
			if now.get("seen", false) and not now.get("done", false):
				var v = g.freight.valley; if v.minute >= 0: v._log(v.minute, "%s yoluna devam etti." % case(now.id).who)
			_end(g)
		else: _show(g)
		return
	if not g.story.roam or g.story.guided() or g.cinema.on or g.freight.travelling(): return
	if quiet_until < 0: quiet_until = t + 45 # a fresh game or a save from before: a little peace first
	var hour := g.day.minutes / 60.0; var slot := int(t / 30); if t < quiet_until or hour < 7 or hour >= 20.5 or slot == tried: return
	tried = slot; if dice(slot, 1) > CHANCE: return
	var spot := place(g.place(), slot); if spot == Vector3.INF: return
	var pool := cases.filter(func(c: Dictionary) -> bool: return not c.id in history); if pool.is_empty(): pool = cases
	var c: Dictionary = pool[int(dice(slot, 2) * pool.size()) % pool.size()]
	now = {id = c.id, x = spot.x, y = spot.y, z = spot.z, until = t + STAY, seen = false, told = false, done = false}; _sync(g); _show(g)

## A place beside a road, a walk off the crown, in the ring around the player. INF when the valley has none there.
static func place(me: Vector3, slot: int) -> Vector3:
	var net := Route.net(); var ring: Array = []
	for i in net.p.size():
		var d := net.p[i].distance_to(Vector2(me.x, me.z)); if d > RING.x and d < RING.y and net.links[i].size() > 0: ring.append(i)
	for k in mini(12, ring.size()):
		var i: int = ring[int(dice(slot, 3 + k) * ring.size()) % ring.size()]; var a := net.p[i]; var b := net.p[net.links[i][0]]
		var along := (b - a).normalized(); var side := Vector2(-along.y, along.x) * (1.0 if dice(slot, 40 + k) > .5 else -1.0); var q := a + side * 6.5
		if World.kind(q.x, q.y) == 6 or absf(World.height(q.x, q.y) - World.height(a.x, a.y)) > 1.6: continue
		return Vector3(q.x, World.height(q.x, q.y), q.y)
	return Vector3.INF

## The figure: a greybox like every other neighbour, built once for whoever waits, turned to whoever comes.
func _show(g: Game) -> void:
	var c := case(now.id); var p := at(); var eye := g.place()
	actor.visible = eye.distance_to(p) < 240
	if not actor.visible: return
	if built != now.id:
		for o in actor.get_children(): o.queue_free()
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var coat := Color(c.coat); var dark := Color("424958"); var skin := Color("d4cabe"); var scarf := Color(c.scarf) if c.scarf else Color("5a4632")
		for b in [[Vector3(.42, .62, .28), Vector3(0, 1.12, 0), coat], [Vector3(.46, .5, .32) if c.scarf else Vector3(.4, .1, .3), Vector3(0, .62 if c.scarf else .9, 0), coat if c.scarf else dark], [Vector3(.27, .31, .26), Vector3(0, 1.61, 0), skin],
			[Vector3(.32, .2, .31) if c.scarf else Vector3(.3, .1, .3), Vector3(0, 1.74 if c.scarf else 1.79, -.01), scarf], [Vector3(.17, .5, .2), Vector3(-.115, .25 if c.scarf else .45, 0), dark], [Vector3(.17, .5, .2), Vector3(.115, .25 if c.scarf else .45, 0), dark],
			[Vector3(.14, .52, .19), Vector3(-.29, 1.18, 0), coat], [Vector3(.14, .3, .19), Vector3(.29, 1.56, 0), coat], [Vector3(.13, .15, .14), Vector3(.29, 1.78, 0), skin]]: TradeView._box(st, b[0], b[1], b[2])
		var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = g.scenery.plain(); actor.add_child(m); built = now.id
	actor.position = p; var to := eye - p; if Vector2(to.x, to.z).length() > .5: actor.rotation.y = atan2(to.x, to.z)
	_sync(g)

func snapshot() -> Dictionary: return {now = now.duplicate(), quiet = quiet_until, tried = tried, history = history.duplicate(), helped = helped}
func restore(d: Variant) -> void:
	now = {}; quiet_until = -1.0; tried = -1; history = []; helped = 0; actor.visible = false; built = ""
	if not d is Dictionary: return
	if Things.number(d.get("quiet")): quiet_until = float(d.quiet)
	if Things.number(d.get("tried")): tried = int(d.tried)
	if Things.number(d.get("helped")): helped = maxi(0, int(d.helped))
	if d.get("history") is Array: history = d.history.filter(func(x: Variant) -> bool: return x is String).slice(-4)
	var n: Variant = d.get("now")
	if n is Dictionary and n.get("id") is String and ["x", "y", "z", "until"].all(func(k: String) -> bool: return Things.number(n.get(k))):
		if cases.is_empty(): cases = JSON.parse_string(FileAccess.get_file_as_string("res://data/encounters.json"))
		if case(n.id): now = {id = n.id, x = float(n.x), y = float(n.y), z = float(n.z), until = float(n.until), seen = n.get("seen") == true, told = n.get("told") == true, done = n.get("done") == true}
