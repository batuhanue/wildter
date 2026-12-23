class_name Freight
## Timber haulage and the purse (freight.ts): take a job, stop in the logging yard to load, stop at the sawmill to
## be paid. Hard knocks bruise the load, a rollover or a rescue loses it.
const LOAD := 6.0; const UNLOAD := 5.0; const STOP := .7; const LOG := 70.0; const KNOCK := 2.2; const HURT := 9.0; const UPRIGHT := .5; const OFFERS := 3
const SHOP := {canvas = 350, nails = 25, axe = 180, rod = 120, battery = 12, saw = 950, mix = 35}
const ONCE := ["rod", "axe", "saw"] ## one is enough
const CATCH := {fish = 18, smokedFish = 45} ## what the shop pays
var money := 0; var deliveries := 0; var offers: Array[Dictionary] = []; var active := {}; var logs := 0; var condition := 100.0; var progress := 0.0; var elapsed := 0.0; var said: Array[String] = []
var round_ := 0; var last := Vector3.INF

func _init() -> void: refresh()
## Where to drive next, or nothing.
func target() -> Dictionary: return {} if active.is_empty() else active.to if logs else active.from
func goal() -> Vector3: var t := target(); return Vector3(t.x, t.y, t.z) if t else Vector3.INF

func refresh() -> void:
	offers.clear(); var yards: Array = World.t.yards; var depots: Array = World.t.depots; if yards.is_empty() or depots.is_empty(): return
	var r := RandomNumberGenerator.new(); r.seed = 7 * 7919 + round_ * 104729; round_ += 1; var used := {}
	for i in OFFERS * 4:
		if offers.size() >= OFFERS: break
		var from: Dictionary = yards[r.randi() % yards.size()]; var to: Dictionary = depots[r.randi() % depots.size()]; var k: String = from.id + to.id
		if used.has(k): continue
		used[k] = true; offers.append(job(from, to, r.randi_range(3, 5), r.randf() < .3))

static func job(from: Dictionary, to: Dictionary, n: int, express: bool) -> Dictionary:
	var d := Vector2(from.x - to.x, from.z - to.z).length() * 1.35
	return {from = from, to = to, logs = n, express = express, distance = d, pay = roundi((120 + d / 1000 * 260) * (1 + (n - 3) * .18) * (1.35 if express else 1.0) / 5) * 5, par = roundf(d / (9.0 if express else 6.5) + 60)}

func accept(j: Dictionary) -> String:
	if active: return "Önce elindeki işi bitir ya da bırak"
	active = j; offers.erase(j); progress = 0; elapsed = 0; logs = 0; return "%s alanına git, %d tomruk yükle" % [j.from.name, j.logs]
func abandon() -> String: var lost := logs > 0; _clear(); return "İş bırakıldı · tomruklar geri gönderildi" if lost else "İş bırakıldı"
func spill(why: String) -> void: if active and logs: _clear(); said.append(why)
func _clear() -> void: active = {}; logs = 0; progress = 0; elapsed = 0; refresh()

func step(dt: float, p: Vector3, v: Vector3, up: float, on_foot: bool) -> void:
	var was := last; last = v
	if active.is_empty(): return
	if logs:
		elapsed += dt
		if up < UPRIGHT: spill("Araç devrildi · tomruklar düştü, iş başarısız"); return
		var dv := v.distance_to(was) if was != Vector3.INF else 0.0
		if dv > KNOCK:
			var before := condition; condition = maxf(0, condition - (dv - KNOCK) * HURT)
			if floori(before / 10) != floori(condition / 10): said.append("Sert darbe · yük %%%d" % roundi(condition))
	if not here(p) or Vector2(v.x, v.z).length() >= STOP or on_foot or up <= .85: progress = 0; return
	progress = minf(1, progress + dt / (UNLOAD if logs else LOAD))
	if progress < 1: return
	progress = 0
	if logs: _deliver(); return
	logs = active.logs; condition = 100; elapsed = 0; said.append("%d tomruk yüklendi · %s" % [logs, active.to.name])

func here(p: Vector3) -> bool: var s := target(); return not s.is_empty() and Vector2(p.x - s.x, p.z - s.z).length() < s.radius and absf(p.y - s.y) < 8
## What the load would bring now: its state scales the pay, a quick haul earns more, a late express less.
func quote() -> int: return roundi(active.pay * maxf(.3, condition / 100) * (1.2 if elapsed <= active.par else .6 if active.express else 1.0) / 5) * 5 if active and logs else 0
func _deliver() -> void:
	var got := quote(); var early: bool = elapsed <= active.par; var late: bool = active.express and not early; money += got; deliveries += 1; var state := roundi(condition); _clear()
	said.append("+%s · yük %%%d%s" % [lira(got), state, " · zamanında" if early else " · ekspres geç kaldı" if late else ""])

static func lira(n: int) -> String:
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
	var d := {money = money, deliveries = deliveries, round = round_}
	if active: d.job = [active.from.id, active.to.id, active.logs, active.express, logs > 0, condition, elapsed]
	return d
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	if Things.number(d.get("money")) and Things.number(d.get("deliveries")): money = clampi(int(d.money), 0, 99999999); deliveries = maxi(0, int(d.deliveries))
	if Things.number(d.get("round")): round_ = clampi(int(d.round) - 1, 0, 1000000); refresh()
	var j: Variant = d.get("job"); if not j is Array or j.size() != 7 or not [j[2], j[5], j[6]].all(Things.number): return
	var from: Array = World.t.yards.filter(func(y: Dictionary) -> bool: return y.id == j[0]); var to: Array = World.t.depots.filter(func(y: Dictionary) -> bool: return y.id == j[1])
	if from and to: active = job(from[0], to[0], clampi(int(j[2]), 3, 5), j[3] == true); logs = active.logs if j[4] == true else 0; condition = clampf(j[5], 0, 100); elapsed = maxf(0, j[6])
