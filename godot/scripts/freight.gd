class_name Freight
## Haulage and the purse (freight.ts): take a job, stop at the yard or the shop to load, stop where it goes to be paid. Hard knocks bruise the load, a rollover or a rescue loses it.
## One agreement per valley. Only a completed timber haul unlocks the offer.
var wood_share := ""
# Active simulation time from the start of Çamlıgöl. Unknown times in older saves stay null.
var chapter_seconds := 0.0
var decision_seconds := -1.0
var interruptions := 0
var returns := 0
var outside := false

func chapter_tick(dt: float, position: Vector3) -> void:
	chapter_seconds += dt
	if not crossing.complete(): return
	var distance := Vector2(position.x, position.z).distance_to(Vector2(101.2,43.4))
	if distance > 35: outside = true
	elif outside and distance < 14:
		returns += 1
		outside = false

func chapter_report() -> Dictionary:
	return {vadi = valley.snapshot(), tunel = tunnel.snapshot(), golhisar = ferry.snapshot(), akdag = peak.snapshot(), karadere = north.snapshot(), sure_sn = roundi(chapter_seconds), ilk_karar_sn = roundi(decision_seconds) if decision_seconds >= 0 else null,
		odun_payi = wood_share, rota = crossing.plan, teslim_kasa = crossing.crates,
		yarim_sefer = interruptions, kampa_donus = returns, acik_is = not active.is_empty()}

func restore_chapter(data: Variant) -> void:
	var d: Dictionary = data if data is Dictionary else {}
	chapter_seconds = maxf(0, d.seconds) if Things.number(d.get("seconds")) else 0.0
	decision_seconds = clampf(d.decision, -1, chapter_seconds) if Things.number(d.get("decision")) else -1.0
	interruptions = maxi(0, int(d.stops)) if Things.number(d.get("stops")) else 0
	returns = maxi(0, int(d.returns)) if Things.number(d.get("returns")) else 0
	outside = d.get("outside") == true

const Crossing = preload("res://scripts/crossing.gd")
var crossing := Crossing.new()
const North = preload("res://scripts/karadere.gd")
var north := North.new()
const Peak = preload("res://scripts/akdag.gd")
var peak := Peak.new()
var today := 1
var minutes := 0.0; var shift := 0 ## the hour, and how many days the shared sky runs ahead (day.gd): the pass reads the weather by them
var _minute := -1
var mouth := 0; var wait := 0.0 ## the open tunnel's mouth the truck stands in with no tunnel manifest to take it through (tunnel.gd), and how long it has waited there, 0 to 1
var valley := preload("res://scripts/valley.gd").new()
var ferry := preload("res://scripts/ferry.gd").new()

var tunnel := preload("res://scripts/tunnel.gd").new()

func travelling() -> bool:
	return ferry.sailing or tunnel.moving

func tunnel_job(detour := false) -> Dictionary:
	var leg := "detour" if detour else tunnel.leg()
	var j: Dictionary
	match leg:
		"repair":
			j = job(peak.market,tunnel.south,2,false,"parts")
			j.pay = 520
		"fish":
			j = job(ferry.market,peak.market,3,false,"crate")
			j.pay = 690
		_:
			j = job(peak.market,ferry.market,4,false,"crate")
			j.pay = 960 if detour else 640
	j.tunnel = leg
	var via := tunnel.west if detour else tunnel.portal()
	var a := Vector3(j.from.x,j.from.y,j.from.z)
	var b := Vector3(via.x,via.y,via.z)
	var c := Vector3(j.to.x,j.to.y,j.to.z)
	var net := Route.net()
	j.distance = net.route(a,b,crossing.closed_node if crossing.plan == "forest" else -1,northern_block()).length
	if detour: j.distance += net.route(b,c).length
	elif leg != "repair":
		var end := tunnel.portal(true)
		j.distance += tunnel.MOUNTAIN.distance_to(tunnel.LAKE) + net.route(Vector3(end.x,end.y,end.z),c,crossing.closed_node if crossing.plan == "forest" else -1,northern_block()).length
	j.par = roundf(j.distance / 6.5 + 60)
	return j

func start_tunnel(detour := false) -> String:
	if active: return "Önce açık işi bitir ya da bırak"
	if ferry.rounds < 1: return "Önce Gölhisar turunu bitir"
	if detour and tunnel.leg() == "fish": return "Önce balıkları yaylaya ulaştır"
	return accept(tunnel_job(detour))

func at_pass() -> bool:
	return logs > 0 and active.has("tunnel") and active.tunnel != "repair" and not tunnel.passed

func ferry_job() -> Dictionary:
	var j: Dictionary
	match ferry.leg():
		"timber":
			j = job(north.mill, ferry.east, 4, false)
			j.pay = 440
		"out":
			j = job(ferry.shop, ferry.market, 4, false, "crate")
			j.pay = 240
		_:
			j = job(ferry.market, ferry.shop, 3, false, "crate")
			j.pay = ferry.rate(today) * 3
	j.ferry = ferry.leg()
	return j

func start_ferry() -> String:
	if active: return "Önce açık işi bitir ya da bırak"
	if not peak.last or not ferry.shop: return "Önce Akdağ seferini tamamla"
	return accept(ferry_job())

func boarding() -> bool:
	return logs > 0 and active.has("ferry") and ferry.built and not ferry.crossed


## The road the north has shut: the unbuilt bridge first (nothing beyond it is reached by road), else what lies on the pass.
func northern_block() -> int:
	var n := north.blocked(); return n if n >= 0 else peak.blocked()
## Looks at the pass again. True: the road changed.
func survey() -> bool: _minute = int(minutes); return peak.look(today + shift, minutes)

func peak_job() -> Dictionary:
	var i := peak.now
	var j := job(north.camp, peak.market, 4, false, "crate")
	j.peak = true
	j.distance = peak.distance(north.camp, i)
	j.pay = Peak.PAY[peak.met if peak.day else i]
	j.par = roundf(j.distance / 6.5 + 60)
	return j

func start_peak() -> String:
	if active: return "Önce açık işi bitir ya da bırak"
	if north.cycles < 1 or peak.market.is_empty(): return "Önce Karadere’de ilk vardiyayı tamamla"
	if today <= peak.last: return "Bugünkü erzak teslim edildi"
	survey(); var j := peak_job()
	if not is_finite(j.distance): return "Yaylaya açık yol yok"
	peak.day = today
	peak.met = peak.now
	peak.passed = false
	return accept(j)


func north_job() -> Dictionary:
	var o := north.order()
	var j := job(o.origin, o.end, o.count, false, o.cargo)
	j.north = maxi(North.TIMBER, north.phase)
	j.pay = o.pay
	j.distance = north.distance(o)
	j.par = roundf(j.distance / 6.5 + 60)
	return j

func start_north() -> String:
	if active: return "Önce açık işi bitir ya da bırak"
	if not north.available() or not crossing.complete(): return "Önce Nehirköy geçidini tamamla"
	if not north.phase: north.phase = North.TIMBER
	return accept(north_job())


const LOAD := 6.0; const UNLOAD := 5.0; const STOP := .7; const LOG := 70.0; const KNOCK := 2.2; const HURT := 9.0; const UPRIGHT := .5; const OFFERS := 3
const SHOP := {canvas = 350, nails = 25, axe = 180, rod = 120, battery = 12, saw = 950, mix = 35, chair = 140, lantern = 90, table = 260, stove = 420, chest = 320, rug = 180, hammock = 480, keg = 380, cooler = 650,
	cezve = 90, moka = 320, dripper = 180, teapot = 240, pan = 210, grate = 160, thermos = 280, coffee = 18, tea = 9, breakfast = 28, meat = 55, veg = 14, tin = 22, binoculars = 540, camera = 720}
const ONCE := ["binoculars", "camera", "rod", "axe", "saw", "chest", "keg", "cooler", "cezve", "moka", "dripper", "teapot", "pan", "grate", "thermos"] ## one is enough
const CATCH := {fish = 18, smokedFish = 45} ## what the shop pays
## What is carried. Logs from a cutting to a sawmill; from the start of the trade also goods between village shops, and
## later glass, which pays best and forgives least. kg a piece, how much a knock hurts, pay, how many trips open it.
const LOADS := {
	log = {kg = 70.0, hurt = 1.0, pay = 1.0, from = 0, few = 3, many = 5, name = "tomruk", icon = "log"},
	parts = {kg = 52.0, hurt = .8, pay = 1.0, from = 0, few = 2, many = 2, name = "parça sandığı", icon = "crate"},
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
## The strip over the road has something to say: a job, or the open tunnel one stands in or rides through.
func shown() -> bool: return not active.is_empty() or mouth > 0 or tunnel.moving
## Where to drive next, or nothing.
func target() -> Dictionary:
	if active.is_empty(): return {}
	if not logs: return active.from
	if at_pass(): return tunnel.west if active.tunnel == "detour" else tunnel.portal(tunnel.moving)
	if boarding(): return ferry.pier(ferry.sailing)
	if active.has("peak") and not peak.passed: return peak.markers[peak.now]
	if active.get("crossing", false) and crossing.plan == "forest" and not crossing.passed_fork:
		return crossing.fork
	return active.to
func goal() -> Vector3: var t := target(); return Vector3(t.x, t.y, t.z) if t else Vector3.INF
static func spec(j: Dictionary) -> Dictionary:
	if j.get("ferry") == "back" or j.get("tunnel") == "fish":
		var fish: Dictionary = LOADS.crate.duplicate()
		fish.name = "balık kasası"
		return fish
	return LOADS[j.get("load", "log")]
## What the parts on the truck make of it.
func fit() -> void: Winch.reach = 45.0 if gear.has("cable") else 28.0; Fuel.size = 120.0 if gear.has("tank") else 80.0

## Three jobs: the first begins close by, so there is always one more on the way; a beginner's are short.
func refresh() -> void:
	offers.clear(); if World.t.yards.is_empty() or World.t.depots.is_empty(): return
	var r := RandomNumberGenerator.new(); r.seed = 7 * 7919 + round_ * 104729; round_ += 1; var used := {}; var kinds := LOADS.keys().filter(func(k: String) -> bool: return k != "parts" and deliveries >= LOADS[k].from); var turn := round_
	for i in 60:
		if offers.size() >= OFFERS: break
		var kind: String = kinds[(turn + offers.size()) % kinds.size()]; var l: Dictionary = LOADS[kind]; var yards: Array = World.t.yards if kind == "log" else World.t.shops; var ends: Array = World.t.depots if kind == "log" else World.t.shops
		if offers.is_empty() and at != Vector3.INF: yards = yards.duplicate(); yards.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return _far(a) < _far(b)); yards = yards.slice(0, 2)
		var from: Dictionary = yards[r.randi() % yards.size()]; var to: Dictionary = ends[r.randi() % ends.size()]; var k: String = from.id + to.id; var long := road(from, to)
		if used.has(k) or from.id == to.id or long < 350 or i < 40 and long > (1500 if deliveries < 2 else 2600 if deliveries < 6 else 9999): continue
		used[k] = true; offers.append(_offer(from, to, r.randi_range(l.few, l.many + (2 if gear.has("rack") else 0)), r.randf() < .3, kind))
	if north.open() and not active.get("north", 0):
		if offers.size() >= OFFERS: offers.pop_back()
		offers.append(north_job())

func _far(s: Dictionary) -> float: return Vector2(s.x - at.x, s.z - at.z).length_squared()

## Metres by road between two stops, measured over the real junctions when the world was made (page.ts).
static func road(a: Dictionary, b: Dictionary) -> float:
	var h: Dictionary = World.t.hauls; return h.get(a.id + "|" + b.id, h.get(b.id + "|" + a.id, Vector2(a.x - b.x, a.z - b.z).length() * 1.42))
static func job(from: Dictionary, to: Dictionary, n: int, express: bool, load_ := "log") -> Dictionary:
	var d := road(from, to); var l: Dictionary = LOADS[load_]
	return {from = from, to = to, logs = n, express = express, load = load_, distance = d, pay = roundi((120 + d / 1000 * 260) * (1 + (n - l.few) * .18) * l.pay * (1.35 if express else 1.0) / 5) * 5, par = roundf(d / (9.0 if express else 6.5) + 60)}

func _offer(origin: Dictionary, end: Dictionary, n: int, express: bool, kind: String) -> Dictionary:
	var offer := job(origin, end, n, express, kind)
	if crossing.complete() and end.id in [crossing.mill.id, crossing.market.id]:
		offer.pay += Crossing.BONUS[crossing.plan]
	return offer

func start_crossing(plan: String) -> String:
	if active or crossing.complete() or not crossing.available(): return "Önce açık işi bitir"
	if wood_share not in ["camp", "village"] or plan not in Crossing.PLANS: return "Önce odun payını seç"
	if crossing.plan and crossing.plan != plan: return "Geçit planı zaten seçildi"
	crossing.plan = plan
	return accept(_crossing_job())

func _crossing_job() -> Dictionary:
	var timber := crossing.needs_timber()
	var end: Dictionary = crossing.site if timber else crossing.mill
	var j := job(crossing.market, end, crossing.count(), false, "log" if timber else "crate")
	j.crossing = true
	j.distance = Route.net().route(Vector3(j.from.x, j.from.y, j.from.z), Vector3(end.x, end.y, end.z), crossing.closed_node if crossing.plan == "forest" else -1).length
	j.pay = Crossing.PAY[crossing.plan]
	return j

func accept(j: Dictionary) -> String:
	if active: return "Önce elindeki işi bitir ya da bırak"
	if j.has("north"):
		if j.north != north.phase: return "Karadere ilanı değişti"
		offers = offers.filter(func(o: Dictionary) -> bool: return not o.has("north"))
		j = north_job()
	elif offers.size() >= OFFERS and not offers.has(j): offers.pop_back()
	var k := valley.premium(j); if k > 1: j.pay = worth(j, k); j.premium = k # what the board promised an empty depot is what the run pays
	active = j; offers.erase(j); progress = 0; elapsed = 0; logs = 0; return "%s: %d %s yükle%s" % [j.from.name, j.logs, spec(j).name, " · kıtlık primi" if k > 1 else ""]
## What the board quotes for a job: more for crates to a place that has none (valley.gd).
func worth(j: Dictionary, k := 0.0) -> int: return j.pay if is_same(j, active) else roundi(j.pay * (k if k else valley.premium(j)) / 5) * 5
## The word the board puts beside such a job.
func wanted(j: Dictionary) -> String: var k: float = j.get("premium", 1.0) if is_same(j, active) else valley.premium(j); return " · kıtlık primi %%%d" % roundi((k - 1) * 100) if k > 1 else ""
func abandon() -> String:
	if travelling(): return "Önce geçişin bitmesini bekle"
	var lost := logs > 0; _clear(); return "İş bırakıldı · yük geri gönderildi" if lost else "İş bırakıldı"
func spill(why: String) -> void: if active and logs: _clear(); said.append(why)
func _clear(delivered := false) -> void:
	if active.has("tunnel"): tunnel.passed = false
	if active.has("ferry"):
		ferry.crossed = false
		if not delivered: said.append("Teslimatlar korundu · İskele sekmesinden sürdür")
	if not delivered and active.has("peak"):
		peak.interrupted += 1
		peak.cancel()
		said.append("Akdağ seferi iptal edildi · Yeni rota panoda")
	if not delivered and active.has("north"): said.append("Karadere · Teslimatlar korundu. Geçit sekmesinden sürdür.")
	if not delivered and active and not crossing.complete(): interruptions += 1
	if active.get("crossing", false):
		crossing.passed_fork = false
		if not crossing.complete(): said.append("İlerleme korundu · Panoda Geçit → Sürdür")
	active = {}
	logs = 0
	progress = 0
	elapsed = 0
	refresh()

func step(dt: float, p: Vector3, v: Vector3, up: float, on_foot: bool) -> void:
	if int(minutes) != _minute and survey() and active.has("peak"): # the sky changed the road under a loaded manifest: it goes the way that is open and is paid for the hardest it met
		active.pay = roundi(Peak.PAY[peak.met] * active.get("premium", 1.0) / 5) * 5; active.distance = peak.distance(north.camp, peak.now)
		if not peak.passed: said.append("Akdağ · %s · %s · %s" % [Peak.TITLES[peak.now], Peak.ROUTES[peak.now], lira(active.pay)])
	if travelling(): return
	# The open tunnel takes anyone through: stopped in a mouth for three seconds, once the truck has been out of it since it last came through.
	var m := tunnel.mouth(p) if tunnel.opened and not on_foot else 0; if not m: tunnel.out = true
	mouth = m if tunnel.out and not at_pass() else 0; wait = minf(1, wait + dt / 3.0) if mouth and Vector2(v.x, v.z).length() < STOP and up > .85 else 0.0
	var was := last; last = v; at = p
	if active.is_empty(): return
	if logs:
		elapsed += dt
		if up < UPRIGHT: spill("Araç devrildi · yük düştü, iş başarısız"); return
		var dv := v.distance_to(was) if was != Vector3.INF else 0.0
		if dv > KNOCK:
			var before := condition; condition = maxf(0, condition - (dv - KNOCK) * HURT * spec(active).hurt)
			if floori(before / 10) != floori(condition / 10): said.append("Sert darbe · yük %%%d" % roundi(condition))
	if logs and (active.has("peak") or active.has("ferry") or active.has("tunnel")) and condition <= 0:
		spill("Yük parçalandı")
		return
	if logs and active.has("peak") and not peak.passed and not on_foot and here(p):
		peak.passed = true
		said.append("Geçidi aştın · Yukarıyayla Marketi’ne devam et")
		return
	if logs and (active.get("crossing", false) or active.has("north")) and condition <= 0.0:
		spill("Yük parçalandı · Geçit sekmesinden kalan sefere dön")
		return
	if logs and active.get("crossing", false) and crossing.plan == "forest" and not crossing.passed_fork and here(p):
		crossing.passed_fork = true
		said.append("Batı virajını geçtin · Kereste deposuna devam et")
		return
	if not here(p) or Vector2(v.x, v.z).length() >= STOP or on_foot or up <= .85: progress = 0; return
	if at_pass() and active.tunnel == "detour":
		tunnel.passed = true
		said.append("Batı yolundan geçtin · Doğuya, pazara in")
		return
	if boarding() or at_pass():
		progress = minf(1, progress + dt / 3.0)
		return
	progress = minf(1, progress + dt / (UNLOAD if logs else LOAD))
	if progress < 1: return
	progress = 0
	if logs: _deliver(); return
	logs = active.logs; condition = 100; elapsed = 0; said.append("%d %s yüklendi · %s" % [logs, spec(active).name, active.to.name])

func here(p: Vector3) -> bool: var s := target(); return not s.is_empty() and Vector2(p.x - s.x, p.z - s.z).length() < s.radius and absf(p.y - s.y) < 8
## What the load would bring now: its state scales the pay, a quick haul earns more, a late express less.
func quote() -> int:
	if active.get("crossing", false) or active.has("north") or active.has("peak") or active.has("ferry") or active.has("tunnel"): return active.pay if logs else 0
	return roundi(active.pay * maxf(.3, condition / 100) * (1.2 if elapsed <= active.par else .6 if active.express else 1.0) / 5) * 5 if active and logs else 0
func _deliver() -> void:
	valley.receive(active,logs)
	if active.has("peak"):
		peak.complete(today)
		said.append("Akdağ’a dört kasa ulaştı. Yarın yeni sefer var.")
	var repaired: bool = active.get("tunnel") == "repair"
	if repaired:
		tunnel.opened = true
		said.append("Tünel açıldı · Yukarıyayla’dan dört kasa erzak al")
	elif active.get("tunnel") == "detour":
		tunnel.detours += 1
		said.append("Batı yolu teslimatı tamamlandı")
	elif active.has("tunnel"):
		tunnel.trips += 1
		said.append("Tünel hattı · Dönüş yükü panoda")
	var onward := active.has("ferry") and ferry.leg() != "back"
	if active.has("ferry"): said.append(ferry.delivered(today))
	var continue_north := active.has("north") and north.cycles == 0 and north.phase != North.EXPORT
	if active.has("north"):
		said.append(north.deliver())
	if active.get("crossing", false):
		if crossing.needs_timber():
			crossing.built = true
			said.append("Köprü onarıldı · Marketten dört kasa al" if crossing.plan == "repair" else "Geçiş açıldı · 2.400 kg sınırı · Marketten iki kasa al")
		else:
			crossing.crates += logs
		if not crossing.complete():
			if crossing.crates: said.append("İki kasa ulaştı · Son iki kasa markette")
			logs = 0
			elapsed = 0
			active = _crossing_job()
			return
		said.append("Nehirköy ekibine dört kasa ulaştı")
	var got := quote(); var early: bool = elapsed <= active.par; var late: bool = active.express and not early; money += got; deliveries += 1; goods += int(active.load != "log"); var state := roundi(condition)
	var first_timber: bool = active.load == "log" and wood_share.is_empty()
	if first_timber: wood_share = "pending"
	_clear(true)
	if repaired: start_tunnel()
	if onward: start_ferry()
	if continue_north: start_north()
	said.append("+%s · yük %%%d%s" % [lira(got), state, " · zamanında" if early else " · ekspres geç kaldı" if late else ""])
	var w := wish(); if w: said.append(w)
	if first_timber:
		said.append("Usta sana odun payı ayırdı · İş panosuna uğra")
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

var cut := 0.0 ## what the shop now stood in takes off for somebody its people know (bonds.gd); nothing anywhere else
func cost(id: String) -> int: return Bonds.price(SHOP[id], cut)
func buy(id: String, bag: Bag, trunk: Bag, galley: Bag = null) -> String:
	var title: String = Bag.ITEMS[id][0]
	if id in Kitchen.TOOLS or id in Kitchen.FOOD: # the kitchen has a box of its own in the truck
		if id in ONCE and galley.count(id): return title + " zaten var"
		if not galley.room(id): return "Mutfak kutusu dolu"
		if money < cost(id): return "Paran yetmiyor · " + lira(cost(id))
		money -= cost(id); galley.add(id); return "%s mutfak kutusunda · -%s" % [title, lira(cost(id))]
	if id in ONCE and bag.count(id) + trunk.count(id): return title + " zaten var"
	var big := Outfit.model(id) != "" # camp gear is too big for a back: it is carried out to the truck
	if not (trunk if big else bag).room(id): return "Bagaj dolu" if big else "Çanta dolu"
	if money < cost(id): return "Paran yetmiyor · " + lira(cost(id))
	money -= cost(id); (trunk if big else bag).add(id); return "%s %s · -%s" % [title, "bagajda" if big else "alındı", lira(cost(id))]

func snapshot() -> Dictionary:
	var d := {tunnel = tunnel.snapshot(), ferry = ferry.snapshot(), peak = peak.snapshot(), north = north.snapshot(), chapter_stats = {seconds = chapter_seconds, decision = decision_seconds, stops = interruptions, returns = returns, outside = outside}, money = till, deliveries = deliveries, round = round_, goods = goods, gear = gear.keys(), wood_share = wood_share, crossing = crossing.snapshot()}
	if active: d.job = [active.from.id, active.to.id, active.logs, active.express, logs > 0, condition, elapsed, active.load, active.get("crossing", false), active.get("north", 0), active.has("peak"), active.get("ferry",""), active.get("tunnel",""), active.get("premium", 1.0)]
	return d
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	restore_chapter(d.get("chapter_stats"))
	if Things.number(d.get("money")) and Things.number(d.get("deliveries")): till = clampi(int(d.money), 0, 99999999); deliveries = maxi(0, int(d.deliveries))
	goods = clampi(int(d.goods), 0, deliveries) if Things.number(d.get("goods")) else 0; gear.clear(); if d.get("gear") is Array: for id in d.gear: if id is String and GEAR.has(id): gear[id] = true
	# Legacy saves count every non-timber trip in goods.
	wood_share = ""
	if deliveries > goods:
		var share: Variant = d.get("wood_share")
		wood_share = share if share is String and share in ["camp", "village"] else "pending"
	crossing.restore(d.get("crossing") if wood_share in ["camp", "village"] else null)
	north.restore(d.get("north") if crossing.complete() else null)
	active = {}
	logs = 0
	progress = 0
	elapsed = 0
	fit(); if Things.number(d.get("round")): round_ = clampi(int(d.round) - 1, 0, 1000000); refresh()
	peak.restore(d.get("peak") if north.cycles > 0 else null)
	ferry.restore(d.get("ferry") if peak.last else null)
	tunnel.restore(d.get("tunnel") if ferry.rounds else null)
	var dispatch := peak.day
	var through := peak.passed; var hardest := peak.met
	peak.cancel(); survey()
	# A job from before 3.0 has no kind: logs.
	var j: Variant = d.get("job"); if not j is Array or j.size() < 7 or not [j[2], j[5], j[6]].all(Things.number): return
	var kind: String = j[7] if j.size() > 7 and j[7] is String and LOADS.has(j[7]) else "log"; var from: Array = (World.t.yards + World.t.shops).filter(func(y: Dictionary) -> bool: return y.id == j[0]); var to: Array = (World.t.depots + World.t.shops).filter(func(y: Dictionary) -> bool: return y.id == j[1])
	if j.size() > 12 and j[12] != "":
		if not ferry.rounds or (j[12] != tunnel.leg() and (j[12] != "detour" or tunnel.leg() == "fish")): return
		var order := tunnel_job(j[12] == "detour")
		if j[0] != order.from.id or j[1] != order.to.id or j[2] != order.logs or kind != order.load: return
		active = order
		tunnel.passed = j[12] != "repair" and j[4] == true and d.get("tunnel") is Dictionary and d.tunnel.get("passed") == true
		if offers.size() >= OFFERS: offers.pop_back()
	elif j.size() > 11 and j[11] != "":
		if not peak.last or not ferry.shop or j[11] != ferry.leg(): return
		var order := ferry_job()
		if j[0] != order.from.id or j[1] != order.to.id or j[2] != order.logs or kind != order.load: return
		active = order
		ferry.crossed = ferry.built and j[4] == true and d.get("ferry") is Dictionary and d.ferry.get("crossed") == true
		if offers.size() >= OFFERS: offers.pop_back()
	elif j.size() > 10 and j[10] == true:
		if dispatch <= 0 or j[0] != north.camp.id or j[1] != peak.market.id or kind != "crate": return
		peak.day = dispatch; peak.met = hardest; survey()
		peak.passed = through and j[4] == true
		active = peak_job()
		if offers.size() >= OFFERS: offers.pop_back()
	elif j.size() > 9 and j[9] != 0:
		if not north.phase or j[9] != north.phase: return
		active = north_job()
		if active.from.id != j[0] or active.to.id != j[1] or active.load != kind:
			active = {}
			return
		offers = offers.filter(func(o: Dictionary) -> bool: return not o.has("north"))
	elif kind == "parts": return
	elif j.size() > 8 and j[8] == true:
		if not crossing.plan or crossing.complete(): return
		active = _crossing_job()
	elif from and to:
		active = _offer(from[0], to[0], clampi(int(j[2]), 2, 8), j[3] == true, kind)
	else: return
	if j.size() > 13 and Things.number(j[13]) and j[13] > 1: active.premium = valley.SHORT if j[13] > 1.4 else valley.EMPTY; active.pay = roundi(active.pay * active.premium / 5) * 5
	logs = active.logs if j[4] == true else 0
	condition = clampf(j[5], 0, 100)
	elapsed = maxf(0, j[6])
	if not logs: crossing.passed_fork = false
