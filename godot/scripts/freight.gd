class_name Freight
## Haulage and the purse (freight.ts): take a job, stop at the yard or the shop to load, stop where it goes to be paid. Hard knocks bruise the load, a rollover or a rescue loses it.
const LOAD := 6.0; const UNLOAD := 5.0; const STOP := .7; const LOG := 70.0; const KNOCK := 2.2; const HURT := 9.0; const UPRIGHT := .5; const OFFERS := 3
const SHOP := {canvas = 350, nails = 25, axe = 180, rod = 120, battery = 12, saw = 950, mix = 35}
const ONCE := ["rod", "axe", "saw"] ## one is enough
const CATCH := {fish = 18, smokedFish = 45} ## what the shop pays
## What is carried. Logs from a cutting to a sawmill; from the start of the trade also goods between village shops, and
## later glass, which pays best and forgives least. kg a piece, how much a knock hurts, pay, how many trips open it.
const LOADS := {
	log = {kg = 70.0, hurt = 1.0, pay = 1.0, from = 0, few = 3, many = 5, name = "tomruk", icon = "log"},
	crate = {kg = 28.0, hurt = .7, pay = .85, from = 1, few = 4, many = 6, name = "erzak kasası", icon = "crate"},
	glass = {kg = 22.0, hurt = 2.4, pay = 1.45, from = 3, few = 2, many = 4, name = "cam kasası", icon = "glass"}}
## What the shop fits to the truck, once each, and what it changes.
const GEAR := {rack = ["Güçlü tavan rafı", "her seferde 2 parça fazla", 900, "log"], cable = ["Uzun vinç halatı", "28 yerine 45 m", 1600, "hook"], tank = ["Büyük yakıt deposu", "80 yerine 120 L", 2400, "fuel"]}
## Demo mode: the till never runs dry. What was really earned waits in `till`, and only that is saved.
const FULL := 999999999
static var demo := false
var till := 0
var money: int:
	get: return FULL if demo else till
	set(v): till = till + maxi(0, v - FULL) if demo else v
var deliveries := 0; var offers: Array[Dictionary] = []; var active := {}; var logs := 0; var condition := 100.0; var progress := 0.0; var elapsed := 0.0; var said: Array[String] = []
var round_ := 0; var last := Vector3.INF; var at := Vector3.INF; var goods := 0; var gear := {}

func _init() -> void: refresh(); fit()
## Where to drive next, or nothing.
func target() -> Dictionary: return {} if active.is_empty() else active.to if logs else active.from
func goal() -> Vector3: var t := target(); return Vector3(t.x, t.y, t.z) if t else Vector3.INF
static func spec(j: Dictionary) -> Dictionary: return LOADS[j.get("load", "log")]
## What the parts on the truck make of it.
func fit() -> void: Winch.reach = 45.0 if gear.has("cable") else 28.0; Fuel.size = 120.0 if gear.has("tank") else 80.0

## Three jobs: the first begins close by, so there is always one more on the way; a beginner's are short.
func refresh() -> void:
	offers.clear(); if World.t.yards.is_empty() or World.t.depots.is_empty(): return
	var r := RandomNumberGenerator.new(); r.seed = 7 * 7919 + round_ * 104729; round_ += 1; var used := {}; var kinds := LOADS.keys().filter(func(k: String) -> bool: return deliveries >= LOADS[k].from); var turn := round_
	for i in 60:
		if offers.size() >= OFFERS: break
		var kind: String = kinds[(turn + offers.size()) % kinds.size()]; var l: Dictionary = LOADS[kind]; var yards: Array = World.t.yards if kind == "log" else World.t.shops; var ends: Array = World.t.depots if kind == "log" else World.t.shops
		if offers.is_empty() and at != Vector3.INF: yards = yards.duplicate(); yards.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return _far(a) < _far(b)); yards = yards.slice(0, 2)
		var from: Dictionary = yards[r.randi() % yards.size()]; var to: Dictionary = ends[r.randi() % ends.size()]; var k: String = from.id + to.id; var long := road(from, to)
		if used.has(k) or from.id == to.id or long < 350 or i < 40 and long > (1500 if deliveries < 2 else 2600 if deliveries < 6 else 9999): continue
		used[k] = true; offers.append(job(from, to, r.randi_range(l.few, l.many + (2 if gear.has("rack") else 0)), r.randf() < .3, kind))
func _far(s: Dictionary) -> float: return Vector2(s.x - at.x, s.z - at.z).length_squared()

## Metres by road between two stops, measured over the real junctions when the world was made (page.ts).
static func road(a: Dictionary, b: Dictionary) -> float:
	var h: Dictionary = World.t.hauls; return h.get(a.id + "|" + b.id, h.get(b.id + "|" + a.id, Vector2(a.x - b.x, a.z - b.z).length() * 1.42))
static func job(from: Dictionary, to: Dictionary, n: int, express: bool, load_ := "log") -> Dictionary:
	var d := road(from, to); var l: Dictionary = LOADS[load_]
	return {from = from, to = to, logs = n, express = express, load = load_, distance = d, pay = roundi((120 + d / 1000 * 260) * (1 + (n - l.few) * .18) * l.pay * (1.35 if express else 1.0) / 5) * 5, par = roundf(d / (9.0 if express else 6.5) + 60)}

func accept(j: Dictionary) -> String:
	if active: return "Önce elindeki işi bitir ya da bırak"
	active = j; offers.erase(j); progress = 0; elapsed = 0; logs = 0; return "%s: %d %s yükle" % [j.from.name, j.logs, spec(j).name]
func abandon() -> String: var lost := logs > 0; _clear(); return "İş bırakıldı · yük geri gönderildi" if lost else "İş bırakıldı"
func spill(why: String) -> void: if active and logs: _clear(); said.append(why)
func _clear() -> void: active = {}; logs = 0; progress = 0; elapsed = 0; refresh()

func step(dt: float, p: Vector3, v: Vector3, up: float, on_foot: bool) -> void:
	var was := last; last = v; at = p
	if active.is_empty(): return
	if logs:
		elapsed += dt
		if up < UPRIGHT: spill("Araç devrildi · yük düştü, iş başarısız"); return
		var dv := v.distance_to(was) if was != Vector3.INF else 0.0
		if dv > KNOCK:
			var before := condition; condition = maxf(0, condition - (dv - KNOCK) * HURT * spec(active).hurt)
			if floori(before / 10) != floori(condition / 10): said.append("Sert darbe · yük %%%d" % roundi(condition))
	if not here(p) or Vector2(v.x, v.z).length() >= STOP or on_foot or up <= .85: progress = 0; return
	progress = minf(1, progress + dt / (UNLOAD if logs else LOAD))
	if progress < 1: return
	progress = 0
	if logs: _deliver(); return
	logs = active.logs; condition = 100; elapsed = 0; said.append("%d %s yüklendi · %s" % [logs, spec(active).name, active.to.name])

func here(p: Vector3) -> bool: var s := target(); return not s.is_empty() and Vector2(p.x - s.x, p.z - s.z).length() < s.radius and absf(p.y - s.y) < 8
## What the load would bring now: its state scales the pay, a quick haul earns more, a late express less.
func quote() -> int: return roundi(active.pay * maxf(.3, condition / 100) * (1.2 if elapsed <= active.par else .6 if active.express else 1.0) / 5) * 5 if active and logs else 0
func _deliver() -> void:
	var got := quote(); var early: bool = elapsed <= active.par; var late: bool = active.express and not early; money += got; deliveries += 1; goods += int(active.load != "log"); var state := roundi(condition); _clear()
	said.append("+%s · yük %%%d%s" % [lira(got), state, " · zamanında" if early else " · ekspres geç kaldı" if late else ""])
	var w := wish(); if w: said.append(w)
## The next thing worth driving for: a part for the truck that the money nearly reaches or already does.
func wish() -> String:
	for id in GEAR: if not gear.has(id): var left: int = GEAR[id][2] - money; return "%s alabilirsin · market" % GEAR[id][0] if left <= 0 else "%s için %s kaldı" % [GEAR[id][0], lira(left)]
	return ""
func upgrade(id: String) -> String:
	if gear.has(id): return GEAR[id][0] + " takılı"
	if money < GEAR[id][2]: return "Paran yetmiyor · " + lira(GEAR[id][2])
	money -= GEAR[id][2]; gear[id] = true; fit(); if id == "rack" and active.is_empty(): refresh()
	return GEAR[id][0] + " takıldı"

static func lira(n: int) -> String:
	if n == FULL: return "Sınırsız ₺"
	var s := str(absi(n)); var i := s.length() - 3
	while i > 0: s = s.insert(i, "."); i -= 3
	return ("-" if n < 0 else "") + s + " ₺"
static func clock(s: float) -> String: return "%d:%02d" % [int(s) / 60, int(s) % 60]

func buy(id: String, bag: Bag, trunk: Bag) -> String:
	var title: String = Bag.ITEMS[id][0]
	if id in ONCE and bag.count(id) + trunk.count(id): return title + " zaten var"
	if not bag.room(id): return "Çanta dolu"
	if money < SHOP[id]: return "Paran yetmiyor · " + lira(SHOP[id])
	money -= SHOP[id]; bag.add(id); return "%s alındı · -%s" % [title, lira(SHOP[id])]

func snapshot() -> Dictionary:
	var d := {money = till, deliveries = deliveries, round = round_, goods = goods, gear = gear.keys()}
	if active: d.job = [active.from.id, active.to.id, active.logs, active.express, logs > 0, condition, elapsed, active.load]
	return d
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	if Things.number(d.get("money")) and Things.number(d.get("deliveries")): till = clampi(int(d.money), 0, 99999999); deliveries = maxi(0, int(d.deliveries))
	goods = clampi(int(d.goods), 0, deliveries) if Things.number(d.get("goods")) else 0; gear.clear(); if d.get("gear") is Array: for id in d.gear: if id is String and GEAR.has(id): gear[id] = true
	fit(); if Things.number(d.get("round")): round_ = clampi(int(d.round) - 1, 0, 1000000); refresh()
	# A job from before 3.0 has no kind: logs.
	var j: Variant = d.get("job"); if not j is Array or j.size() < 7 or not [j[2], j[5], j[6]].all(Things.number): return
	var kind: String = j[7] if j.size() > 7 and j[7] is String and LOADS.has(j[7]) else "log"; var from: Array = (World.t.yards + World.t.shops).filter(func(y: Dictionary) -> bool: return y.id == j[0]); var to: Array = (World.t.depots + World.t.shops).filter(func(y: Dictionary) -> bool: return y.id == j[1])
	if from and to: active = job(from[0], to[0], clampi(int(j[2]), 2, 8), j[3] == true, kind); logs = active.logs if j[4] == true else 0; condition = clampf(j[5], 0, 100); elapsed = maxf(0, j[6])
