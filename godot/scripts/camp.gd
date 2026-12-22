class_name Camp
## Everything a player does by hand (camp.ts): fires, tents, seats, wood, the axe, stones, water, fishing and
## the trunk. Holds the rules only; camp_view.gd shows them.
const RACK := {full = 12, wood = 2, refill = 90.0}
const ROOF := {max = 12, kg = 8.0, reach = 1.9}
const SWING := {time = .86, hit = .46, round = 3, tree = 7, fall = 2.1}
const FIRE := {initial = 180.0, wood = 90.0, max = 420.0, warm = 7.5}
const REACH := {trunk = 2.55, find = 2.65, fire = 2.75, tent = 3.1}
const COST := 3
const TORCH_MINUTES := 240.0
var plots: Plots; var shops := []; var boards := []
var fuel := Fuel.new(); var things: Things; var needs: Needs; var truck: Truck
var bag := Bag.new(8); var trunk := Bag.new(12); var trunk_open := false
var fires: Array[Dictionary] = []; var tents: Array[Dictionary] = []; var racks: Array[Dictionary] = []; var finds: Array[Dictionary] = []; var taps := []; var fruit: Array[Dictionary] = []
var hand := {}; var roof := 0; var work := {}; var swing := 0.0; var struck := []; var falls := []; var rounds := {}
var clock := 0.0; var fishing := 0.0; var messages: Array[String] = []
var torch_on := false; var charge := 100.0; var torch_clock := -1.0
var seated := {}; var face := NAN; var feet := Vector3.ZERO; var changed := 0 ## counts what the view has to look at again
var fresh := {} ## the finds as the valley first had them

func _init(t: Things, n: Needs, car: Truck) -> void:
	things = t; needs = n; truck = car; trunk.add("matches"); trunk.add("bottle"); trunk.add("rod"); bag.add("flashlight"); bag.add("battery", 2)
	for s in things.all("fire"): fires.append({id = _id(s), x = s.x, y = s.y, z = s.z, lit = false, fuel = FIRE.initial, fixed = true, site = s})
	for s in things.all("tent"): tents.append({id = _id(s), x = s.x, y = s.y, z = s.z, fixed = true, site = s})
	var stands := things.all("rack")
	for q in World.t.services:
		if World.kind(q.x, q.z) == 6: continue
		var at := {x = q.x, y = World.height(q.x, q.z), z = q.z}
		match q.kind:
			"water": taps.append(at)
			"market": shops.append(at)
			"board": boards.append(at)
			"fuel": fuel.pumps.append({at = Vector3(q.x, at.y + Fuel.ISLAND, q.z), yaw = float(q.yaw)})
			"fruit": at.ready = 0.0; fruit.append(at)
			"wood": var s := stands.filter(func(s: Dictionary) -> bool: return Vector2(s.x - q.x, s.z - q.z).length() < 2.5); at.left = RACK.full; at.at = 0.0; at.site = s[0] if s else {}; racks.append(at)
	for i in World.t.pickups.size(): var p: Array = World.t.pickups[i]; _find(p[0], p[1], p[2], p[3], i)

func _id(s: Dictionary) -> String: return "%s@%d,%d" % [s.id, roundi(s.x), roundi(s.z)]
func _find(kind: String, x: float, z: float, yaw: float, i := -1) -> void:
	var s := {id = "pickup_" + kind, home = "", kind = kind, n = i, x = x, y = World.height(x, z), z = z, yaw = yaw, w = 1.0, h = 1.0, d = 1.0, tint = [1.0, 1.0, 1.0]}; finds.append(s)
	if things.scenery: things.scenery.show_thing(s)
func _unfind(s: Dictionary) -> void:
	finds.erase(s); if s.n >= 0: fresh[s.n] = true
	if things.scenery: things.scenery.hide_thing(s, null)

static func clock_text(s: float) -> String: return "%d:%02d" % [ceili(maxf(0, s)) / 60, ceili(maxf(0, s)) % 60]
func hands_full() -> bool: return not hand.is_empty() and hand.id != "oil_lantern"
func beside(x: float, z: float) -> Vector3: return truck.global_position + Basis(Vector3.UP, truck.global_basis.get_euler().y) * Vector3(x, 0, z)
func near_water(p: Vector3) -> bool:
	for k in 8: if World.kind(p.x + cos(k * PI / 4) * 2.6, p.z + sin(k * PI / 4) * 2.6) == 6: return true
	return World.kind(p.x, p.z) == 6
func burning(p: Vector3, r: float) -> bool: return fires.any(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - p.x, f.z - p.z).length() < r)

func step(dt: float, now: float, on_foot: bool) -> void:
	clock = now; _torch(on_foot); _axe(dt)
	for k in racks: if k.left < RACK.full and clock - k.at >= RACK.refill: var n := floori((clock - k.at) / RACK.refill); k.left = mini(RACK.full, k.left + n); k.at += n * RACK.refill; _dress(k)
	for f in fires: if f.lit: f.fuel = maxf(0, f.fuel - dt); if f.fuel <= 0: f.lit = false
	if fishing > 0:
		fishing -= dt
		if fishing <= 0:
			fishing = 0
			if randf() < .55: messages.append("Balık yakaladın! · Ateşte pişir" if bag.add("fish") else "Balık kaçtı · çantada yer yok")
			else: messages.append("Balık oltadan kaçtı · tekrar dene")

func _torch(on_foot: bool) -> void:
	var gone := 0.0 if torch_clock < 0 or clock < torch_clock or clock - torch_clock > 60 else clock - torch_clock; torch_clock = clock
	if not torch_on or not on_foot: return
	if not bag.count("flashlight"): torch_on = false; return
	charge = maxf(0, charge - gone * 100 / TORCH_MINUTES)
	if charge > 0: return
	if bag.remove("battery"): charge = 100; messages.append("Fenerin pili bitti · yedek pil takıldı")
	else: torch_on = false; messages.append("Fenerin pili bitti")
func toggle_torch() -> String:
	if hand.get("id", "") == "oil_lantern": hand.lit = not hand.lit; return ""
	if not bag.count("flashlight"): return "Fener çantanda değil"
	if torch_on: torch_on = false; return ""
	if charge <= 0: if bag.remove("battery"): charge = 100 
	if charge <= 0: return "Fenerin pili bitti"
	torch_on = true; return ""

# --- What the eye is on ---
var _eye: Vector3; var _way: Vector3; var _score: float; var _best: Dictionary
func _see(p: Vector3, reach: float, least: float) -> bool:
	var d := p - _eye; var l := d.length()
	if l > reach: return false
	var dot := 1.0 if l < .001 else d.dot(_way) / l
	if dot < (.05 if l < 1.15 else least): return false
	var s := l * (1 + (1 - dot) * 4)
	if s >= _score: return false
	_score = s; return true
func _take(kind: String, p: Vector3, name_: String, icon: String, e: String, x := "", x_icon := "", more := {}) -> void: _best = {kind = kind, at = p, name = name_, icon = icon, e = e, x = x, x_icon = x_icon}.merged(more)

func target(eye: Vector3, yaw: float, pitch: float) -> Dictionary:
	_eye = eye; _way = Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)); _score = 1e9; _best = {}; var held: String = hand.get("id", ""); var full := hands_full(); var axe := bag.count("axe") > 0; var wood := bag.count("wood")
	var tp := beside(0, -2.08) + Vector3(0, .42, 0)
	if held in ["camp_chair", "oil_lantern"]:
		if _see(tp, REACH.trunk + .3, .2): _take("stow", tp, "Bagaj", "bag", "Bagaja koy")
	elif _see(tp, REACH.trunk, .28): _take("trunk", tp, "Bagaj", "bag", "Bagaja bak")
	_gear(eye, held); _fuel(eye, held)
	if (wood or roof) and not full: for s in [-1, 1]:
		var q := beside(s * .95, -.1) + Vector3(0, 1.15, 0)
		if _see(q, ROOF.reach, .35): _take("roof", q, "Tavan · %d/%d odun" % [roof, ROOF.max], "wood", "Odunu bağla" if wood and roof < ROOF.max else "", "İndir" if roof else "", "wood")
	for f in fires:
		var p := Vector3(f.x, f.y + .35, f.z); if absf(p.x - eye.x) > 4 or absf(p.z - eye.z) > 4 or not _see(p, REACH.fire, .25): continue
		var stoke := "Odun at" if wood and f.fuel < FIRE.max - 1 else ""; var can: bool = f.fixed or bag.count("matches") > 0
		if f.lit: _take("fire", p, "Kamp ateşi · " + clock_text(f.fuel), "fire", "Balık pişir" if bag.count("fish") else "Söndür", stoke, "wood", {fire = f})
		elif f.fuel <= 0: _take("fire", p, "Yakıtı bitmiş", "fire", "", stoke, "wood", {fire = f})
		else: _take("fire", p, "Kamp ateşi" if can else "Kibrit gerek", "fire", "Yak" if can else "", stoke, "wood", {fire = f})
	for t in tents:
		var d := Vector2(eye.x - t.x, eye.z - t.z); var l := maxf(.001, d.length()); if l > 6: continue
		var in_ := minf(l, 1.45) / l if t.fixed else 0.0; var p := Vector3(t.x + d.x * in_, t.y + .65, t.z + d.y * in_)
		if _see(p, REACH.tent - (.6 if t.fixed else 0.0), .24): _take("tent", p, "Çadır", "tent", "Uyu", "" if t.fixed else "Topla", "metal", {tent = t})
	for f in taps: var p := Vector3(f.x, f.y + .8, f.z); if absf(p.x - eye.x) < 4 and _see(p, 2.8, .2): _take("tap", p, "Su tankı", "water", "İç, doldur", "Yıkan", "clean")
	for k in racks: var p := Vector3(k.x, k.y + .9, k.z); if absf(p.x - eye.x) < 4 and _see(p, 2.6, .2): _take("rack", p, "Odunluk · %d odun" % k.left if k.left else "Odunluk boş", "wood", "Odun al" if k.left else "", "", "", {rack = k})
	for s in shops: var p := Vector3(s.x, s.y + 1.1, s.z); if absf(p.x - eye.x) < 4 and _see(p, 3, .2): _take("shop", p, "Market · " + Freight.lira(plots.purse.money), "shop", "Alışveriş")
	for s in boards: var p := Vector3(s.x, s.y + 1.3, s.z); if absf(p.x - eye.x) < 4 and _see(p, 2.8, .25): _take("board", p, "İlan panosu", "board", "İşlere bak")
	for q in plots.list: if absf(q.x - eye.x) < Plots.REACH + 3.1 and absf(q.z - eye.z) < Plots.REACH + 3.1:
		var home: bool = q.stage >= Plots.DONE; var p := Vector3(q.x, q.y + (1.2 if home else .9), q.z); if _see(p, Plots.REACH, .2 if home else .3): var o := plots.offer(q, bag); _take("plot", p, o[0], o[2], o[1], "", "", {plot = q})
	for t in fruit: var p := Vector3(t.x, t.y + 1.6, t.z); if absf(p.x - eye.x) < 5 and _see(p, 3.9, .15): _take("fruit", p, "Elma ağacı" if clock >= t.ready else "Elma ağacı · %d saat sonra" % ceili((t.ready - clock) / 60), "food", "Elma topla" if clock >= t.ready else "", "", "", {tree = t})
	for s in things.near(eye.x, eye.z, 5.5):
		if s == seated: continue
		var kind := Things.kind(s); var r := maxf(s.w, s.d) / 2
		match kind:
			"tree": if axe and not full and not _is_fruit(s): var p := Vector3(s.x, s.y + 1.2, s.z); if _see(p, 2.1, .45): _take("chop", p, "Ağaç", "axe", "Kes", "", "", {site = s})
			"timber":
				if full: continue
				var c := cos(s.yaw); var n := sin(s.yaw); var u := clampf((eye.x - s.x) * c - (eye.z - s.z) * n, -s.w / 2, s.w / 2) * .8; var p := Vector3(s.x + u * c, minf(s.y + s.h, s.y + .7), s.z - u * n)
				if _see(p, 2.4, .3): _take("chop", p, Things.NAMES[s.id] if axe else Things.NAMES[s.id] + " · balta gerek", "axe", "Kır" if axe else "", "", "", {site = s})
			"stone":
				if hand or s.h < .16: continue
				var p := Vector3(s.x, s.y + s.h * .6, s.z); var kg := Things.kg(s)
				if _see(p, 2 + r, .55): _take("stone", p, "Taş" if kg < Things.LIFT.hand else "Kaya", "stone", "Kaldır" if kg < Things.LIFT.hand else "Yuvarla" if kg < Things.LIFT.roll else "", "", "", {site = s})
			"seat": if not full: var p := Vector3(s.x, s.y + .5, s.z); if _see(p, 1.9 + r, .3): _take("seat", p, Things.NAMES[s.id], "chair", "Otur", "Eline al" if s.id == "camp_chair" and hand.is_empty() else "", "hand", {site = s})
			"lantern": if hand.is_empty(): var p := Vector3(s.x, s.y + .2, s.z); if _see(p, 2.6, .3): _take("lantern", p, "Gaz lambası", "lantern", "Eline al", "Söndür" if s.lit else "Yak", "fire", {site = s})
			"block": if s.id == "chop_block" and not axe and not trunk.count("axe"): var p := Vector3(s.x, s.y + .7, s.z); if _see(p, 2.4, .3): _take("axe", p, "Balta", "axe", "Baltayı al", "", "", {site = s})
	for s in finds:
		if absf(s.x - eye.x) > 2.7 or absf(s.z - eye.z) > 2.7: continue
		var p := Vector3(s.x, s.y + .18, s.z); if _see(p, REACH.find, .22): _take("find", p, {wood = "Odun", metal = "Metal parça", pallet = "Palet"}[s.kind], "metal" if s.kind == "metal" else "wood", "Kır" if s.kind == "pallet" else "Topla", "", "", {find = s})
	if _best.is_empty() and hand:
		var lamp: bool = held == "oil_lantern"; _take("hand", Vector3.INF, "Gaz lambası" if lamp else "Levhalar" if held == "boards" else "Bidon %s L" % Fuel.litres(fuel.can) if held == "jerrycan" else "Mazot tabancası" if held == "nozzle" else "Sandalye" if held == "camp_chair" else "Taş", "down", "" if held == "nozzle" else "Yere bırak" if held != "camp_chair" else "Buraya kur", ("Söndür" if hand.lit else "Yak") if lamp else "", "fire")
	if _best.is_empty() and near_water(eye): _take("water", Vector3.INF, "Olta suda…" if fishing > 0 else "Su", "water", "İç, doldur" if fishing <= 0 else "", "" if fishing > 0 else "Olta at" if bag.count("rod") else "Yıkan", "rod" if bag.count("rod") else "clean")
	return _best

func _is_fruit(s: Dictionary) -> bool: return fruit.any(func(t: Dictionary) -> bool: return absf(t.x - s.x) < .1 and absf(t.z - s.z) < .1)

## The tyres, and the boards on the truck, in the hands or in the mud.
func _gear(eye: Vector3, held: String) -> void:
	var k := truck.kit; var mine := held == "boards"; var o := truck.global_position
	if Vector2(o.x - eye.x, o.z - eye.z).length() < 4.5 and (mine or not held):
		var ahead := Basis(Vector3.UP, truck.global_basis.get_euler().y).z
		for i in 4:
			var h := Gear.HUBS[i]; var p := beside(h.x * 1.15, h.y); p.y = minf(o.y, World.height(p.x, p.z) + .36)
			if not _see(p, 1.9, .6): continue
			# Which end of the tyre the player stands at says where the boards go; beside it, outwards from the truck.
			var along := (eye - p).dot(ahead); var side := int(signf(along if absf(along) > .35 else h.y)); var more := {wheel = i, side = side}; var name_: String = Gear.WHERE[i]
			if mine: _take("wheel", p, name_ + " lastik", "boards", "Önüne koy" if side > 0 else "Arkasına koy", "", "", more)
			elif k.mending: _take("wheel", p, "Delik kapatılıyor…", "tyre", "", "", "", more)
			elif k.hole[i]: _take("wheel", p, name_ + " · patlak", "tyre", "Onar", "", "", more)
			else: _take("wheel", p, "%s · %s psi%s" % [name_, ("%.1f" % k.cold[i]).replace(".", ","), " → %d" % k.pump.goal if k.blowing() else ""], "minus", "İndir", "Şişir", "plus", more)
		if mine or k.stowed: var p := beside(-.95, -1.05) + Vector3(0, .75, 0); if _see(p, 2, .62): _take("boards", p, "Kurtarma levhası", "boards", "Yerine tak" if mine else "Al")
	if not held: for b in k.boards: if absf(b.x - eye.x) < 3 and absf(b.z - eye.z) < 3: var p := Vector3(b.x, World.height(b.x, b.z) + .05, b.z); if _see(p, 2.4, .5): _take("boards", p, "Kurtarma levhası", "boards", "Al")

## The diesel pump, the filler and the can beside it on the left rear panel.
func _fuel(eye: Vector3, held: String) -> void:
	if held and held != "nozzle" and held != "jerrycan": return
	var o := truck.global_position; var put := func(what: String, p: Vector3, i := 0) -> void: var s := fuel.offer(what, held); _take("fuel", p, s[0], "can" if what == "can" else "fuel", s[1], "", "", {what = what, pump = i})
	if held != "jerrycan": for i in fuel.pumps.size():
		var p: Vector3 = fuel.pumps[i].at; if absf(p.x - eye.x) < 4 and absf(p.z - eye.z) < 4 and fuel.nozzle.get("pump", i) == i and _see(p + Vector3(0, 1.2, 0), 2.7, .45): put.call("pump", p + Vector3(0, 1.2, 0), i)
	if Vector2(o.x - eye.x, o.z - eye.z).length() < 4.5:
		# The neck and the shelf above it are a hand apart: the one the eye points at, not the nearer.
		var q := beside(.95, Fuel.FILLER.z); var a := q + Vector3(0, Fuel.FILLER.y, 0); var b := q + Vector3(0, .78, 0); var shelf: bool = (fuel.at is String and fuel.at == "truck" or held == "jerrycan") and (b - eye).normalized().dot(_way) > (a - eye).normalized().dot(_way)
		if _see(b if shelf else a, 2.1, .72): put.call("can" if shelf else "filler", b if shelf else a)
	if not held and fuel.at is Array: var p := Vector3(fuel.at[0], World.height(fuel.at[0], fuel.at[1]) + .25, fuel.at[1]); if _see(p, 2.4, .45): put.call("can", p)

## The main action. Sitting, sleeping and the trunk window belong to the game (it asks for `kind`).
func use(t: Dictionary) -> String:
	match t.get("kind", ""):
		"fuel":
			var was: String = hand.get("id", ""); var got := fuel.use(t.what, t.pump, was)
			if got[0] != was: hand = {id = got[0], w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false} if got[0] else {}
			return got[1]
		"wheel":
			var k := truck.kit
			if hand: k.lay(truck.global_position, truck.global_basis.get_euler().y, t.wheel, t.side); hand = {}; return "Levhalar yerinde · yavaşça gaz ver"
			if k.mending: return ""
			if k.hole[t.wheel]: k.mend(t.wheel); return ""
			return k.turn(t.wheel, false)
		"boards":
			if hand: hand = {}; truck.kit.stowed = true; return "Levhalar yerine takıldı"
			truck.kit.stowed = false; truck.kit.boards.clear(); hand = {id = "boards", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}
		"stow":
			var id := "chair" if hand.id == "camp_chair" else "lantern"
			if not trunk.add(id): return "Bagaj dolu"
			hand = {}; return "Sandalye bagajda" if id == "chair" else "Gaz lambası bagajda"
		"roof":
			var n := mini(bag.count("wood"), ROOF.max - roof); if n <= 0: return "Tavan dolu" if roof >= ROOF.max else "Çantada odun yok"
			bag.remove("wood", n); roof += n; return "%d odun tavana bağlandı" % n
		"fire":
			var f: Dictionary = t.fire
			if f.lit and bag.count("fish"): var n := bag.count("fish"); bag.remove("fish", n); bag.add("cookedFish", n); return "%d balık pişti" % n
			if f.lit: f.lit = false; return "Ateş söndü"
			if f.fuel <= 0: return "Yakıtı bitti · odun at"
			if not f.fixed and not bag.count("matches"): return "Kibrit bagajda"
			f.lit = true; return "Ateş yandı"
		"tap", "water": if fishing > 0: return ""; needs.thirst = minf(100, needs.thirst + 60); return "Su içtin" + _fill()
		"rack":
			var k: Dictionary = t.rack; if k.left <= 0: return "Odunluk boş · zamanla dolar"
			var got := bag.add("wood", mini(RACK.wood, k.left)); if not got: return "Çanta dolu · odunu bagaja ya da tavana koy"
			if k.left == RACK.full: k.at = clock
			k.left -= got; _dress(k); return "+%d odun" % got
		"fruit":
			if clock < t.tree.ready: return "Olgun elma kalmadı"
			var got := bag.add("fruit", 3); if not got: return "Çanta dolu"
			t.tree.ready = clock + 1440; return "+%d elma" % got
		"chop":
			if not bag.count("axe"): return "Balta bagajda" if trunk.count("axe") else "Baltan yok · kamptaki kütükte bir tane var"
			if work.is_empty(): work = {site = t.site, hits = 0}; swing = 0
		"axe":
			if not bag.add("axe"): return "Çanta dolu"
			things.swap(t.site, "chop_block_bare"); return "Balta çantanda"
		"stone", "lantern":
			if t.kind == "stone" and Things.kg(t.site) >= Things.LIFT.roll: return "Bu kaya elle oynamaz"
			_pick(t.site); if t.kind == "lantern": hand.lit = true
		"find":
			var id: String = "wood" if t.find.kind == "pallet" else t.find.kind; var got := bag.add(id, 4 if t.find.kind == "pallet" else 1); if not got: return "Çanta dolu"
			_unfind(t.find); return "+%d %s" % [got, "odun" if id == "wood" else "metal"]
		"hand": return put_down(feet, atan2(_way.x, _way.z))
	return ""

func alt(t: Dictionary) -> String:
	match t.get("kind", ""):
		"seat": if hand.is_empty() and t.site.id == "camp_chair": _pick(t.site)
		"wheel": if hand.is_empty() and truck.kit.mending.is_empty() and not truck.kit.hole[t.wheel]: return truck.kit.turn(t.wheel, true)
		"lantern": t.site.lit = not t.site.lit; changed += 1
		"hand": hand.lit = not hand.lit
		"roof": var got := bag.add("wood", mini(6, roof)); roof -= got; return "%d odun indirildi" % got if got else "Çanta dolu"
		"fire":
			if not bag.count("wood"): return "Çantada odun yok"
			if t.fire.fuel >= FIRE.max - 1: return "Ateş zaten harlı"
			bag.remove("wood"); t.fire.fuel = minf(FIRE.max, t.fire.fuel + FIRE.wood); return "Ateşe odun atıldı · " + clock_text(t.fire.fuel)
		"tent":
			if bag.room("metal") < COST: return "Çantada yer yok"
			bag.add("metal", COST); tents.erase(t.tent); _unbuild(t.tent); return "Çadır toplandı"
		"tap": needs.hygiene = 100; return "Yıkandın"
		"water":
			if not bag.count("rod"): needs.hygiene = 100; return "Yıkandın"
			fishing = 6; return "Olta suda, bekle"
	return ""

func _pick(s: Dictionary) -> void: things.take(s); hand = {id = s.id, w = s.w, h = s.h, d = s.d, yaw = s.yaw, tint = s.tint, lit = s.lit}; changed += 1
func _fill() -> String:
	var n := bag.remove("bottle", bag.count("bottle")); var got := bag.add("water", n); if got < n: bag.add("bottle", n - got)
	return " · %d matara doldu" % got if got else ""
func _dress(k: Dictionary) -> void: if k.site: things.swap(k.site, "wood_rack" if k.left >= RACK.full else "wood_rack_%d" % (ceili(k.left / 2.0) * 2))
func eat() -> String:
	var id := "cookedFish" if bag.count("cookedFish") else "fruit" if bag.count("fruit") else ""
	if not id: return "Çiğ balık yenmez · ateşte pişir" if bag.count("fish") else "Yiyecek yok"
	bag.remove(id); needs.hunger = minf(100, needs.hunger + (38 if id == "cookedFish" else 10)); needs.thirst = minf(100, needs.thirst + (0 if id == "cookedFish" else 6)); return "Afiyet olsun"
func drink() -> String:
	if not bag.count("water"): return "Matara boş" if bag.count("bottle") else "Matara bagajda"
	bag.remove("water"); bag.add("bottle"); needs.thirst = minf(100, needs.thirst + 45); return "Su içtin"

func sit(s: Dictionary, p: Vector3) -> Vector3:
	var c := cos(s.yaw); var n := sin(s.yaw); var dx: float = p.x - s.x; var dz: float = p.z - s.z; var u := dx * c - dz * n; var side := -1 if dx * n + dz * c < 0 else 1; var at := .02; var look: float = s.yaw
	if s.id == "log_seat": look += PI if side < 0 else 0.0
	elif s.id == "picnic_table": at = side * .74; look += PI if side > 0 else 0.0
	var along := 0.0 if s.id == "camp_chair" else clampf(u, minf(0, -s.w / 2 + .35), maxf(0, s.w / 2 - .35)); seated = s; face = wrapf(look, -PI, PI)
	return Vector3(s.x + along * c + at * n, s.y + Things.SEAT[s.id] + .76, s.z - along * n + at * c)

func blocked(x: float, z: float, r: float) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); var s := SphereShape3D.new(); s.radius = maxf(.05, r); q.shape = s; q.transform.origin = Vector3(x, World.height(x, z) + r + .3, z); q.collision_mask = 3
	return truck.is_inside_tree() and not truck.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()

func put_down(p: Vector3, yaw: float) -> String:
	if hand.is_empty(): return ""
	if hand.id == "boards": truck.kit.drop(p, yaw); hand = {}; return ""
	if hand.id == "nozzle": return "Tabancayı pompadaki yerine as"
	if hand.id == "jerrycan": fuel.at = [p.x + sin(yaw) * .7, p.z + cos(yaw) * .7, yaw]; fuel.pouring = false; hand = {}; return ""
	var h := hand; var r := .75 + maxf(h.w, h.d) / 2; var x := p.x + sin(yaw) * r; var z := p.z + cos(yaw) * r; var stone := Things.kind(h) == "stone"
	if maxf(absf(x), absf(z)) > World.HALF - 4: return "Buraya bırakılmaz"
	if blocked(x, z, maxf(h.w, h.d) * .3): return "Burada yer yok"
	things.put({id = h.id, x = x, y = World.height(x, z) - (h.h * .12 if stone else 0.0), z = z, yaw = h.yaw if stone else yaw, w = h.w, h = h.h, d = h.d, tint = h.tint, lit = h.lit}); hand = {}; changed += 1; return ""

func _axe(dt: float) -> void:
	for f in falls: f.t += dt
	while falls and falls[0].t >= SWING.fall: var f: Dictionary = falls.pop_front(); for s in Things.felled(f.site, f.dx, f.dz): things.put(s)
	if work.is_empty(): return
	var s: Dictionary = work.site; var tree := Things.kind(s) == "tree"
	if Vector2(s.x - feet.x, s.z - feet.z).length() > 3.4 + (0.0 if tree else maxf(s.w, s.d) / 2): work = {}; swing = 0; return
	var before := swing; swing += dt
	if before < SWING.hit and swing >= SWING.hit: work.hits += 1; struck.append([Vector3(s.x, s.y + (.9 if tree else s.h * .7), s.z), tree])
	if swing < SWING.time: return
	swing = 0; if work.hits < (SWING.tree if tree else SWING.round): return
	work = {}; needs.hygiene = maxf(0, needs.hygiene - 3)
	if tree: var d := Vector2(s.x - feet.x, s.z - feet.z).normalized(); things.take(s); falls.append({site = s, dx = d.x, dz = d.y, t = 0.0}); messages.append("Ağaç devriliyor!"); return
	var done: int = rounds.get(s.get("key", str(s.x)), 0) + 1; var wood: int = Things.TIMBER[s.id][1]
	if done >= Things.TIMBER[s.id][0]: rounds.erase(s.get("key", str(s.x))); things.take(s)
	else: rounds[s.get("key", str(s.x))] = done
	var got := bag.add("wood", wood)
	for i in range(got, wood): var a: float = i * 2.1 + s.x; _find("wood", feet.x + (s.x - feet.x) * .5 + cos(a) * .35, feet.z + (s.z - feet.z) * .5 + sin(a) * .35, a)
	messages.append("Çanta dolu · odunlar yere düştü" if got < wood else "+%d odun" % got)

# --- Trunk window ---
func swap_slot(from_bag: bool, i: int) -> String:
	if from_bag: return "" if bag.move(i, trunk) or not bag.slots[i] else "Bagaj dolu"
	if not trunk.slots[i]: return ""
	var id: String = trunk.slots[i][0]
	if id in ["chair", "lantern"]:
		if hand: return "Elin dolu"
		trunk.remove(id); var one := {id = "camp_chair", w = .68, h = .94, d = .62} if id == "chair" else {id = "oil_lantern", w = .2, h = .38, d = .18}; hand = one.merged({yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = id == "lantern"}); return ""
	return "" if trunk.move(i, bag) else "Çanta dolu"

# --- Building ---
func _look(of: String, id: String) -> Dictionary:
	var l := things.all(of).filter(func(s: Dictionary) -> bool: return s.id == id); return l[0] if l else {w = 1.2, h = .4, d = 1.2}
func build(what: String, p: Vector3, yaw: float) -> String:
	var tent := what == "tent"; var item := "metal" if tent else "wood"; var r := 3.1 if tent else 2.2; var x := p.x + sin(yaw) * r; var z := p.z + cos(yaw) * r; var size := 1.45 if tent else .65
	if bag.count(item) < COST: return "%d %s gerek (%d/%d)" % [COST, "metal" if tent else "odun", bag.count(item), COST]
	if World.kind(x, z) == 6: return "Suyun içine kurulmaz"
	if World.normal(x, z).y < .887: return "Zemin çok dik"
	if blocked(x, z, size): return "Burada yer yok"
	for q in plots.list: if q.stage and Vector2(q.x - x, q.z - z).length() < size + 4.2: return "Evin dibine kurulmaz"
	for f in fires: if Vector2(f.x - x, f.z - z).length() < size + 1.1: return "Ateşe çok yakın"
	for t in tents: if Vector2(t.x - x, t.z - z).length() < size + 1.9: return "Çadıra çok yakın"
	bag.remove(item, COST); _built(what, x, z, yaw + PI, FIRE.initial, false); return "Çadır kuruldu" if tent else "Ateş hazır"
func _built(what: String, x: float, z: float, yaw: float, fuel: float, lit: bool) -> void:
	var tent := what == "tent"; var id := "camp_tent" if tent else "fire_pit"; var k := _look(what, id); var y := World.height(x, z); var s := {id = id, home = "", x = x, y = y, z = z, yaw = yaw, w = k.w, h = k.h, d = k.d, tint = [1.0, 1.0, 1.0]}
	if things.scenery: things.scenery.show_thing(s)
	if things.ground: things.ground.put([2, x, y + (.75 if tent else .2), z, 2.1 if tent else .9, 1.5 if tent else .4, 2.6 if tent else .9, yaw])
	(tents if tent else fires).append({id = "own%d" % Time.get_ticks_usec(), x = x, y = y, z = z, yaw = yaw, fixed = false, site = s, lit = lit, fuel = fuel})
func _unbuild(t: Dictionary) -> void:
	if things.scenery: things.scenery.hide_thing(t.site, null)
	if things.ground: things.ground.lift(t.x, t.z)

## Until an hour of the next day (or the same one, later), or for some hours.
func sleep(day: Day, tent: Dictionary, until: float, hours := 0.0) -> float:
	var gone := hours * 60 if hours > 0 else until * 60 - day.minutes
	if gone <= 15: gone += 1440
	day.minutes += gone
	while day.minutes >= 1440: day.minutes -= 1440; day.day += 1
	var h := gone / 60; var warm := fires.any(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - tent.x, f.z - tent.z).length() < 10); for f in fires: if f.lit: f.fuel = maxf(0, f.fuel - h * 60); f.lit = f.fuel > 0
	needs.hunger = maxf(0, needs.hunger - 100 * h / 30 * .6); needs.thirst = maxf(0, needs.thirst - 100 * h / 16 * .6); needs.energy = minf(100, needs.energy + h * 12.5); needs.warmth = 100.0 if warm or tent.has("look") else maxf(needs.warmth, 80); needs.last = -1; torch_clock = -1; return h

func snapshot() -> Dictionary:
	var racks_ := []; for i in racks.size(): if racks[i].left < RACK.full: racks_.append([i, racks[i].left, clock - racks[i].at])
	return {bag = bag.save(), trunk = trunk.save(), things = things.snapshot(), hand = hand, gear = truck.kit.snapshot(), fuel = fuel.snapshot(), roof = roof, racks = racks_, charge = charge,
		fires = fires.filter(func(f: Dictionary) -> bool: return not f.fixed).map(func(f: Dictionary) -> Array: return [f.x, f.z, f.yaw, f.fuel, int(f.lit)]), tents = tents.filter(func(f: Dictionary) -> bool: return not f.fixed).map(func(f: Dictionary) -> Array: return [f.x, f.z, f.yaw]),
		camps = fires.filter(func(f: Dictionary) -> bool: return f.fixed and (f.lit or f.fuel != FIRE.initial)).map(func(f: Dictionary) -> Array: return [f.id, f.fuel, int(f.lit)]), found = fresh.keys(), drops = finds.filter(func(s: Dictionary) -> bool: return s.n < 0).map(func(s: Dictionary) -> Array: return [s.x, s.z, s.yaw]),
		axe = things.all("block").filter(func(s: Dictionary) -> bool: return s.id == "chop_block_bare").map(func(s: Dictionary) -> Array: return [s.x, s.z]), fruit = fruit.map(func(t: Dictionary) -> float: return maxf(0, t.ready - clock)), needs = [needs.hunger, needs.thirst, needs.hygiene, needs.energy, needs.warmth]}

## Into a fresh valley only: the game is started again for another save.
func restore(d: Dictionary, now: float) -> void:
	clock = now; bag.restore(d.get("bag")); trunk.restore(d.get("trunk")); things.restore(d.get("things")); truck.kit.restore(d.get("gear"), truck.setup); fuel.restore(d.get("fuel")); roof = clampi(int(d.get("roof", 0)), 0, ROOF.max); charge = clampf(float(d.get("charge", 100)), 0, 100)
	var ok := func(e: Variant, n: int) -> bool: return e is Array and e.size() == n and e.slice(1 if e[0] is String else 0).all(Things.number)
	var h: Variant = d.get("hand"); if h is Dictionary and Things.KINDS.has(h.get("id", "")) and [h.get("w"), h.get("h"), h.get("d"), h.get("yaw")].all(Things.number) and h.get("tint") is Array and h.tint.size() == 3: hand = {id = h.id, w = h.w, h = h.h, d = h.d, yaw = h.yaw, tint = h.tint, lit = bool(h.get("lit", false))}
	for e in d.get("racks", []): if ok.call(e, 3) and int(e[0]) < racks.size(): var k := racks[int(e[0])]; k.left = clampi(int(e[1]), 0, RACK.full); k.at = clock - e[2]; _dress(k)
	for e in d.get("fires", []): if ok.call(e, 5): _built("fire", e[0], e[1], e[2], clampf(e[3], 0, FIRE.max), e[4] == 1 and e[3] > 0)
	for e in d.get("tents", []): if ok.call(e, 3): _built("tent", e[0], e[1], e[2], 0, false)
	for e in d.get("camps", []): if ok.call(e, 3): for f in fires: if f.id == e[0]: f.fuel = clampf(e[1], 0, FIRE.max); f.lit = e[2] == 1 and f.fuel > 0
	var gone := {}; for n in d.get("found", []): gone[int(n)] = true
	for s in finds.duplicate(): if s.n >= 0 and gone.has(s.n): _unfind(s)
	for e in d.get("drops", []): if ok.call(e, 3): _find("wood", e[0], e[1], e[2])
	for e in d.get("axe", []): if ok.call(e, 2): for s in things.all("block"): if absf(s.x - e[0]) < .02 and absf(s.z - e[1]) < .02: things.swap(s, "chop_block_bare")
	var t: Variant = d.get("fruit"); if t is Array: for i in mini(t.size(), fruit.size()): fruit[i].ready = clock + minf(1440, t[i]) if t[i] > 0 else 0.0
	var n: Variant = d.get("needs"); if n is Array and n.size() == 5 and n.all(Things.number): needs.hunger = clampf(n[0], 0, 100); needs.thirst = clampf(n[1], 0, 100); needs.hygiene = clampf(n[2], 0, 100); needs.energy = clampf(n[3], 0, 100); needs.warmth = clampf(n[4], 5, 100)
	needs.last = -1; changed += 1
