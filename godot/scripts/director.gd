class_name Director
extends Node3D
## The valley's chance meetings. One person at a time stands by a road with a small trouble of their own; nobody sends
## the player there, and nothing is lost by driving past. No dice of the machine: the day, the half hour and what has
## already happened pick who and where, so the same game always meets the same people. After each one the valley is quiet.
## Adım 2: the valley also looks at how the player is doing. After a truck had to be rescued or a tank ran dry nobody new
## waits for half an hour of play. And three meetings are not people asking for something: a tree fallen across the road
## (axe or saw), a neighbour's car stuck in the mud (the winch) and a flock crossing (patience).
const QUIET := 240.0 ## game minutes of peace after a meeting ends
const STAY := 360.0 ## how long somebody waits
const NEAR := 260.0 ## from how far the map shows them
const CHANCE := .4 ## of a meeting in a free half hour
const RING := Vector2(170, 520) ## how far from the player one may appear
const BREATH := 1800.0 ## seconds of play without a new trouble after the player's own
const MIRE := 1500.0; const GIVE := 2000.0; const DRAG := .55; const OUT := 3.0; const SHORT := 1.5 ## the stuck car: the pull it gives way to (N) and how much more brings it at full pace; that pace (m/s, the winch's own); how far until it is free (m), or this far when the line is all in. Measured: a braked truck on a track creeps at 5 kN, so the car must come well below that.
const FLOCK := 7; const LANE := 8.0 ## sheep in a crossing flock; how far either side of the crown they graze
const NAMES := {fuel = "L mazot", water = "L su", wood = "odun", fruit = "elma", cookedFish = "pişmiş balık", brush = "çalı çırpı", metal = "metal boru"}
static var cases: Array = []
var now := {} ## the one who waits: {id, x, y, z, until, seen, told, done}
var quiet_until := -1.0; var tried := -1; var history: Array = []; var helped := 0
var hard_until := -1.0; var dry := true ## nobody new before this hour; the tank was empty at the last look (an empty tank counts once)
var actor := Node3D.new(); var built := ""
var wreck: Node3D; var body: StaticBody3D; var flock: Array = []; var pen: Herds ## the stuck car and its collider; the sheep (Herds.Beast) and the valley's herds they walk among

func _ready() -> void:
	if cases.is_empty(): cases = JSON.parse_string(FileAccess.get_file_as_string("res://data/encounters.json"))
	actor.visible = false; add_child(actor)
static func dice(a: int, b: int) -> float: return float(hash(Vector2i(a * 7919 + 13, b * 104729 + 7)) % 10007) / 10007.0
func case(id: String) -> Dictionary:
	for c in cases: if c.id == id: return c
	return {}
func title() -> String: var c := case(now.get("id", "")); return "%s · %s" % [c.who, c.trouble] if c else ""
func at() -> Vector3: return Vector3(now.x, now.y, now.z) if now else Vector3.INF
func kind() -> String: return case(now.get("id", "")).get("kind", "person") if now else ""
## The road there: along it, and to the side the meeting is on.
func along() -> Vector2: var a: float = now.get("dir", 0.0); return Vector2(sin(a), cos(a))
func aside() -> Vector2: var f := along(); return Vector2(-f.y, f.x) * float(now.get("side", 1.0))
## Where the one to talk to stands: beside the car, with the flock, or simply there.
func stand() -> Vector3:
	var p := at(); var q := Vector2(p.x, p.z)
	match kind():
		"car": q -= aside() * 2.4
		"herd": q += aside() * 5.5
		_: return p
	return Vector3(q.x, World.height(q.x, q.y), q.y)
## The player's own bad luck (a rescue, an empty tank): half an hour of play in which the valley asks nothing new.
func hardship(g: Game) -> void: hard_until = maxf(hard_until, _clock(g) + BREATH * (g.day.speed if g.day.speed > 0 else 1.2))
## What the hand would do, and what is still missing for it.
func offer(g: Game) -> String:
	var c := case(now.get("id", "")); if c.is_empty() or now.get("done", false) or c.get("kind", "person") == "tree": return ""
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
	if not now.get("told", false) or c.get("kind", "person") != "person": now.told = true; g.say(c.ask, 6.0); _face(g, c, c.ask); _sync(g); return # a car is pulled and a flock waited for: talking only says so
	var miss := lack(g); if miss: g.say(miss, 3.0); return
	for k in c.need:
		var n := float(c.need[k])
		match k:
			"fuel": g.camp.fuel.tank -= n
			"water": g.camp.can -= n
			_: g.camp.bag.remove(k, int(n))
	_thank(g, c)
## What they say, they say to the player's face: the eye goes over to them for as long as the words take to read.
func _face(g: Game, c: Dictionary, text: String) -> void:
	if actor.visible: g.cinema.line(actor.position + Vector3.UP * 1.35, c.who, c.trouble, text, clampf(1.6 + text.length() * .055, 3.2, 6.0))
## The trouble is over: thanks, what is given for it, a line in the valley's diary.
func _thank(g: Game, c: Dictionary) -> void:
	var note := ""
	for k in c.gift:
		match k:
			"money": g.freight.money += int(c.gift[k]); note = " · +" + Freight.lira(int(c.gift[k]))
			"rumour":
				var s := Guide.near(g.sights.left() + g.retreats.left(), at()) # a view, or a quiet place to camp
				if s: g.mark = Vector3(s.x, World.height(s.x, s.z), s.z); note = " · Haritana bir yer işaretlendi"
				else: g.freight.money += 120; note = " · +" + Freight.lira(120)
			_: var got: int = g.camp.bag.add(k, int(c.gift[k])); note = " · +%d %s" % [got, NAMES.get(k, k)] if got else ""
	helped += 1; now.done = true; now.until = minf(now.until, _clock(g) + 25); g.say(c.thanks + note, 6.0); _face(g, c, c.thanks); g.story.tell("help"); g.heard.append("done")
	var v = g.freight.valley; if v.minute >= 0: v._log(v.minute, c.log)
	_sync(g)

func _clock(g: Game) -> float: return (g.day.day - 1) * 1440.0 + g.day.minutes
func _sync(g: Game) -> void:
	var e := offer(g); g.camp.strangers = [{at = stand(), title = title(), e = e}] if now and e else []
func _end(g: Game) -> void:
	if now:
		history.append(now.id); history = history.slice(-4)
		if kind() == "tree" and not now.get("done", false): for s in _timber(g, 7.0, true): g.camp.things.take(s) # the village has cleared it
	_clear(g); quiet_until = _clock(g) + QUIET; now = {}; actor.visible = false; _sync(g)
## What was built for the one who waited goes with them.
func _clear(g: Game) -> void:
	if body and g.winch.attached() and g.winch.anchor.distance_to(body.global_position) < 4: g.winch.release()
	if wreck: wreck.queue_free(); wreck = null; body = null
	_fold(); built = ""
func _fold() -> void:
	for b in flock: pen.all.erase(b); pen.near.erase(b)
	flock = []
## What is left of the fallen tree on the road; with `all`, its boughs as well.
func _timber(g: Game, r: float, all := false) -> Array:
	return g.camp.things.placed.filter(func(s: Dictionary) -> bool: return Things.kind(s) in (["trunk", "timber", "bough"] if all else ["trunk", "timber"]) and Vector2(s.x - now.x, s.z - now.z).length() < r)

## Once a second. Free roaming only: the prologue, a film and the test driver are left alone.
func tick(g: Game) -> void:
	var t := _clock(g)
	var empty: bool = g.camp.fuel.tank <= 0; if empty and not dry: hardship(g)
	dry = empty
	if now:
		var d := Vector2(now.x - g.place().x, now.z - g.place().z).length(); var c := case(now.id); var what: String = c.get("kind", "person")
		if d < NEAR: now.seen = true
		if not now.get("done", false): _work(g, c, what, d)
		# People walk on when their time is up; a car, a flock or a tree is not taken away before the player's eyes.
		if t > now.until and (d > 45 or (now.get("done", false) if what in ["person", "tree"] else false) or (what == "person" and t > now.until + 120)):
			if now.get("seen", false) and not now.get("done", false):
				var v = g.freight.valley; if v.minute >= 0: v._log(v.minute, c.get("left", "%s yoluna devam etti." % c.who))
			_end(g)
		else: _show(g)
		return
	if not g.story.roam or g.story.guided() or g.cinema.on or g.freight.travelling(): return
	if quiet_until < 0: quiet_until = t + 45 # a fresh game or a save from before: a little peace first
	var hour := g.day.minutes / 60.0; var slot := int(t / 30); if t < quiet_until or t < hard_until or hour < 7 or hour >= 20.5 or slot == tried: return
	tried = slot; if dice(slot, 1) > CHANCE: return
	var l := lane(g.place(), slot); if l.is_empty(): return
	var pool := cases.filter(func(c: Dictionary) -> bool: return not c.id in history); if pool.is_empty(): pool = cases
	var c: Dictionary = pool[int(dice(slot, 2) * pool.size()) % pool.size()]; var what: String = c.get("kind", "person")
	var a: Vector2 = l[0]; var f: Vector2 = l[1]; var side: float = l[2]; var off := Vector2(-f.y, f.x) * side; var q := a + off * (0.0 if what in ["tree", "herd"] else 6.5)
	# A tree and a flock need a road with dry ground on both sides; where there is none, nobody is met this half hour.
	if what in ["tree", "herd"] and (not World.kind(a.x, a.y) in [0, 1, 2, 3] or [-1.0, 1.0].any(func(s: float) -> bool: var w := a + off * s * LANE; return World.kind(w.x, w.y) == 6 or absf(World.height(w.x, w.y) - World.height(a.x, a.y)) > 2.2)): return
	now = {id = c.id, x = q.x, y = World.height(q.x, q.y), z = q.y, until = t + STAY, seen = false, told = false, done = false, dir = atan2(f.x, f.y), side = side}
	if what == "tree": _fell(g)
	_sync(g); _show(g)

## A place on a road in the ring around the player: [the crown, the way the road runs, the side (1 or -1) with dry, level
## ground a walk off]. Empty when the valley has none there.
static func lane(me: Vector3, slot: int) -> Array:
	var net := Route.net(); var ring: Array = []
	for i in net.p.size():
		var d := net.p[i].distance_to(Vector2(me.x, me.z)); if d > RING.x and d < RING.y and net.links[i].size() > 0: ring.append(i)
	for k in mini(12, ring.size()):
		var i: int = ring[int(dice(slot, 3 + k) * ring.size()) % ring.size()]; var a := net.p[i]; var b := net.p[net.links[i][0]]
		var along := (b - a).normalized(); var side := 1.0 if dice(slot, 40 + k) > .5 else -1.0; var q := a + Vector2(-along.y, along.x) * side * 6.5
		if World.kind(q.x, q.y) == 6 or absf(World.height(q.x, q.y) - World.height(a.x, a.y)) > 1.6: continue
		return [a, along, side]
	return []
## A place beside a road, a walk off the crown, in the ring around the player. INF when the valley has none there.
static func place(me: Vector3, slot: int) -> Vector3:
	var l := lane(me, slot); if l.is_empty(): return Vector3.INF
	var f: Vector2 = l[1]; var q: Vector2 = l[0] + Vector2(-f.y, f.x) * float(l[2]) * 6.5; return Vector3(q.x, World.height(q.x, q.y), q.y)

## The tree: it stood beside the road and lies across it now, boughs and all. The axe and the saw know what to do with it.
func _fell(g: Game) -> void:
	var off := aside(); var foot := Vector2(now.x, now.z) + off * 4.4
	for s in Things.felled({id = "spruce", x = foot.x, z = foot.y, h = 12.0}, -off.x, -off.y): if s.id != "tree_stump": g.camp.things.put(s)
## Once a second while the trouble lasts: is the road clear, has the flock crossed.
func _work(g: Game, c: Dictionary, what: String, d: float) -> void:
	match what:
		"tree":
			if _timber(g, 5.0).is_empty(): _thank(g, c)
		"herd":
			if flock.is_empty(): return
			if not now.has("go"):
				if d < 130: now.go = 0
				return
			now.go += 1; var over := 0; var off := aside(); var crown := Vector2(now.x, now.z)
			for k in flock.size():
				var b: Herds.Beast = flock[k]
				if (b.at - crown).dot(off) < -LANE + 2.5:
					over += 1; b.spots[0] = b.spots[1] - off * 3.0 # across: from now on it grazes on that side
				elif now.go > k * 3 and b.to != 1: b.to = 1; b.wait = 0; b.down = false
			var v := g.truck.linear_velocity; var fast: bool = g.walker == null and Vector2(v.x, v.z).length() > 3.0 and Vector2(g.truck.global_position.x, g.truck.global_position.z).distance_to(crown) < 22
			if fast and over < flock.size() and not now.get("scared", false): now.scared = true; g.say("%s · Yavaş! Koyunlar ürktü." % c.who, 4.0)
			if over < flock.size(): return
			if d < 80 and not now.get("scared", false): _thank(g, c); return
			now.done = true; now.until = minf(now.until, _clock(g) + 25); _sync(g) # nobody waited, or somebody drove through
			var log = g.freight.valley; if now.get("scared", false) and log.minute >= 0: log._log(log.minute, "%s sürüsünü yoldan zor topladı." % c.who)
## Every physics frame: the stuck car gives way to a winch line pulled taut, and comes with it.
func step(g: Game, dt: float) -> void:
	if not body or now.get("done", false) or not g.winch.attached(): return
	var w := g.winch; var hold := body.global_position + Vector3.UP * .6; if w.anchor.distance_to(hold) > 3.2 or w.tension < MIRE: return
	var to := g.truck.global_position - body.global_position; to.y = 0; var l := to.length(); if l < .1: return
	var m := minf(1, (w.tension - MIRE) / GIVE) * DRAG * dt; var move := to / l * m; var y := World.height(now.x + move.x, now.z + move.z)
	w.anchor += Vector3(move.x, y - now.y, move.z); now.x += move.x; now.z += move.z; now.y = y; now.pull = float(now.get("pull", 0.0)) + m; _seat()
	if now.pull >= OUT or (now.pull >= SHORT and w.length <= 1.55): _thank(g, case(now.id)) # hooked from very near the line is all in before three metres: that counts
## The car where it is now: askew to the road, lying as the ground lies, down to its axles until it has come out.
func _seat() -> void:
	if not wreck: return
	var p := at(); var deep := 1 - clampf(float(now.get("pull", 0.0)) / OUT, 0, 1)
	wreck.transform = Transform3D(_lie(p, float(now.get("dir", 0.0)) + .35) * Basis.from_euler(Vector3(-.07 * deep, 0, .05 * deep)), p - Vector3.UP * .22 * deep)
## Turned so about the upright, then tipped as the ground is there.
static func _lie(p: Vector3, yaw: float) -> Basis:
	var n := Vector3(World.height(p.x - 1.5, p.z) - World.height(p.x + 1.5, p.z), 3.0, World.height(p.x, p.z - 1.5) - World.height(p.x, p.z + 1.5)).normalized()
	return Basis(Quaternion(Vector3.UP, n)) * Basis(Vector3.UP, yaw)

## The figure: a greybox like every other neighbour, built once for whoever waits, turned to whoever comes.
func _show(g: Game) -> void:
	var c := case(now.id); var p := stand(); var eye := g.place(); var what: String = c.get("kind", "person")
	actor.visible = eye.distance_to(p) < 240 and what != "tree"
	if wreck: wreck.visible = actor.visible
	if not actor.visible: return
	if built != now.id:
		_clear(g)
		if what == "car": _car(g, c)
		if what == "herd": _sheep(g)
		for o in actor.get_children(): o.queue_free()
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var coat := Color(c.coat); var dark := Color("424958"); var skin := Color("d4cabe"); var scarf := Color(c.scarf) if c.scarf else Color("5a4632")
		for b in [[Vector3(.42, .62, .28), Vector3(0, 1.12, 0), coat], [Vector3(.46, .5, .32) if c.scarf else Vector3(.4, .1, .3), Vector3(0, .62 if c.scarf else .9, 0), coat if c.scarf else dark], [Vector3(.27, .31, .26), Vector3(0, 1.61, 0), skin],
			[Vector3(.32, .2, .31) if c.scarf else Vector3(.3, .1, .3), Vector3(0, 1.74 if c.scarf else 1.79, -.01), scarf], [Vector3(.17, .5, .2), Vector3(-.115, .25 if c.scarf else .45, 0), dark], [Vector3(.17, .5, .2), Vector3(.115, .25 if c.scarf else .45, 0), dark],
			[Vector3(.14, .52, .19), Vector3(-.29, 1.18, 0), coat], [Vector3(.14, .3, .19), Vector3(.29, 1.56, 0), coat], [Vector3(.13, .15, .14), Vector3(.29, 1.78, 0), skin]]: TradeView._box(st, b[0], b[1], b[2])
		var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = g.scenery.plain(); actor.add_child(m); built = now.id
	actor.position = p; var to := eye - p; if Vector2(to.x, to.z).length() > .5: actor.rotation.y = atan2(to.x, to.z)
	_sync(g)

## The neighbour's car: a greybox up to its axles in a dark patch, a body the winch hook finds and the truck stops at.
func _car(g: Game, c: Dictionary) -> void:
	wreck = Node3D.new(); add_child(wreck); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var paint := Color(c.get("paint", "8c98a2")); var dark := Color("2c2f36"); var glass := Color("3d4a55")
	for b in [[Vector3(1.78, .5, 4.2), Vector3(0, .72, 0), paint], [Vector3(1.62, .52, 2.1), Vector3(0, 1.22, -.25), paint], [Vector3(1.66, .36, 2.16), Vector3(0, 1.2, -.25), glass], [Vector3(1.84, .16, .3), Vector3(0, .5, 2.12), dark], [Vector3(1.84, .16, .3), Vector3(0, .5, -2.12), dark],
		[Vector3(.26, .68, .68), Vector3(-.86, .36, 1.32), dark], [Vector3(.26, .68, .68), Vector3(.86, .36, 1.32), dark], [Vector3(.26, .68, .68), Vector3(-.86, .36, -1.32), dark], [Vector3(.26, .68, .68), Vector3(.86, .36, -1.32), dark]]: TradeView._box(st, b[0], b[1], b[2])
	var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = g.scenery.plain(); wreck.add_child(m)
	var mud := SurfaceTool.new(); mud.begin(Mesh.PRIMITIVE_TRIANGLES); TradeView._box(mud, Vector3(3.4, .08, 5.6), Vector3(0, .03, 0), Color("4a3b2c")); var patch := MeshInstance3D.new(); patch.mesh = mud.commit(); patch.material_override = m.material_override; patch.top_level = true; wreck.add_child(patch)
	var p := at(); patch.global_transform = Transform3D(_lie(p, float(now.get("dir", 0.0)) + .35), p) # the mud stays where the car stood
	body = StaticBody3D.new(); var shape := CollisionShape3D.new(); var box := BoxShape3D.new(); box.size = Vector3(1.8, 1.3, 4.2); shape.shape = box; shape.position.y = .75; body.add_child(shape); wreck.add_child(body); _seat()
## The flock: sheep of the valley's own kind, grazing on the shepherd's side until somebody comes.
func _sheep(g: Game) -> void:
	var off := aside(); var f := along(); var crown := Vector2(now.x, now.z); var seed_ := int(now.until); pen = g.herds
	for k in FLOCK:
		var b := Herds.Beast.new(); b.kind = "sheep"; b.size = .86 + dice(seed_, 70 + k) * .22; var pale := .78 + dice(seed_, 80 + k) * .2; b.tint = Color(pale, pale * .97, pale * .9); b.seed_ = dice(seed_, 90 + k)
		var u := (k - (FLOCK - 1) / 2.0) * 1.7; var deep := LANE + dice(seed_, 100 + k) * 3.0; b.at = crown + off * deep + f * u; b.spots.append(b.at); b.spots.append(crown - off * deep + f * u * .8)
		b.yaw = atan2(-off.x, -off.y); b.phase = b.seed_; b.to = -1; b.wait = 1e9; b.down = true; b.graze = 1.0; flock.append(b); g.herds.all.append(b)

func snapshot() -> Dictionary: return {now = now.duplicate(), quiet = quiet_until, tried = tried, history = history.duplicate(), helped = helped, hard = hard_until}
func restore(d: Variant) -> void:
	now = {}; quiet_until = -1.0; tried = -1; history = []; helped = 0; hard_until = -1.0; dry = true; actor.visible = false; built = ""; _fold()
	if wreck: wreck.queue_free(); wreck = null; body = null
	if not d is Dictionary: return
	if Things.number(d.get("quiet")): quiet_until = float(d.quiet)
	if Things.number(d.get("hard")): hard_until = float(d.hard)
	if Things.number(d.get("tried")): tried = int(d.tried)
	if Things.number(d.get("helped")): helped = maxi(0, int(d.helped))
	if d.get("history") is Array: history = d.history.filter(func(x: Variant) -> bool: return x is String).slice(-4)
	var n: Variant = d.get("now")
	if n is Dictionary and n.get("id") is String and ["x", "y", "z", "until"].all(func(k: String) -> bool: return Things.number(n.get(k))):
		if cases.is_empty(): cases = JSON.parse_string(FileAccess.get_file_as_string("res://data/encounters.json"))
		if case(n.id):
			now = {id = n.id, x = float(n.x), y = float(n.y), z = float(n.z), until = float(n.until), seen = n.get("seen") == true, told = n.get("told") == true, done = n.get("done") == true, scared = n.get("scared") == true}
			for k in ["dir", "side", "pull"]: if Things.number(n.get(k)): now[k] = float(n[k])
			if not now.has("side") or absf(now.side) != 1: now.side = 1.0
