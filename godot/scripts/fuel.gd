class_name Fuel
## Diesel (fuel.ts): burnt by the work the engine does, bought by the litre at the three stations, carried in
## a can in the back of the truck. The nozzle, its hose and the can are all handled by hand.
static var size := 80.0 ## a larger tank can be bought
const RESERVE := 12.0; const START := 60.0; const CAN := 20.0; const TOW := 10.0; const PRICE := 4; const FLOW := 2.4; const POUR := 1.6; const HOSE := 7.0
static var FILLER := Vector3(.886, .08, -.64); static var SHELF := Vector3(-.340, -.096, -1.815) ## on the vehicle in use (Cars.use)
const ROOT := Vector3(.03, .7, -.24); const ISLAND := .34
var tank := START; var can := CAN; var pouring := false; var clicks := 0; var due := 0.0
var at: Variant = "truck" ## "truck", "hand" or [x, z, yaw] on the ground
var pumps: Array[Dictionary] = []; var nozzle := {}; var purse: Freight; var messages: Array[String] = []

func reset() -> void: tank = START; can = CAN; at = "truck"; pouring = false; nozzle = {}; due = 0
func rescue() -> void: nozzle = {}; pouring = false; tank = maxf(tank, TOW)
static func litres(v: float) -> String: return ("%.1f" % v if v < 10 else "%.0f" % v).replace(".", ",")
static func _near(a: Vector3, b: Vector3) -> float: return Vector2(a.x - b.x, a.z - b.z).length()

func burn(dt: float, kw: float) -> void:
	var was := tank; if was <= 0: return
	tank = maxf(0, was - (1.1 + .3 * maxf(0, kw)) * 12 / 3600 * dt)
	if was >= RESERVE and tank < RESERVE: messages.append("Yakıt azaldı · en yakın benzinlik haritada")
	if tank <= 0: messages.append("Yakıt bitti · bidondan doldur" if can > 0 else "Yakıt bitti · aracı kurtar")
## Air in the line: the last drops reach the engine in gulps.
func gulp(clock: float) -> float: return 1.0 if tank > .4 or sin(clock * 9) + sin(clock * 3.7) < .3 else 0.0
func _hang(why := "") -> void:
	nozzle = {}; due = 0
	if why: messages.append(why)
func _receipt(what: String) -> void:
	nozzle.flow = false
	if due > .5 and _pay(): nozzle.paid += 1
	due = 0; clicks += 1; messages.append("%s · %s L · %d₺" % [what, litres(nozzle.litres), nozzle.paid])
func _pay() -> bool:
	if not purse or purse.money < 1: return false
	purse.money -= 1; return true

## `feet` is Vector3.INF while the player sits in the truck.
func step(dt: float, feet: Vector3, filler: Vector3, speed: float) -> void:
	if pouring:
		var l := minf(minf(POUR * dt, can), size - tank); can -= l; tank += l
		if feet == Vector3.INF or _near(feet, filler) > 2.2 or speed > .5: pouring = false
		elif can < 1e-6: can = 0; pouring = false; messages.append("Bidon boşaldı · depoda %s L" % litres(tank))
		elif tank > size - 1e-6: pouring = false; messages.append("Depo doldu")
	if nozzle.is_empty(): return
	var p: Vector3 = pumps[nozzle.pump].at
	if nozzle.to == "hand":
		if feet == Vector3.INF or _near(feet, p) > HOSE: _hang("Hortum buraya yetişmiyor · tabanca yerine asıldı")
		return
	if speed > .6 or _near(filler, p) > HOSE + .8: _hang("Tabanca depoda kalmıştı · yerine asıldı"); return
	if not nozzle.flow: return
	var into: bool = nozzle.to == "tank"; var room := size - tank if into else CAN - can; var l := minf(FLOW * dt, room); due += l * PRICE
	while due >= 1:
		if not _pay(): due = 0; _receipt("Paran bitti"); return
		due -= 1; nozzle.paid += 1
	nozzle.litres += l
	if into: tank += l
	else: can += l
	if room - l < 1e-6: _receipt("Depo doldu" if into else "Bidon doldu")

## What a press does at the pump, the filler or the can: [what the hands hold after it, what to say].
func use(what: String, i: int, held: String) -> Array:
	var mine: bool = not nozzle.is_empty() and nozzle.to == ("tank" if what == "filler" else "can")
	if what == "pump":
		if held == "nozzle": _hang(); return ["", ""]
		if held or nozzle: return [held, "Tabanca depoda" if nozzle else ""]
		nozzle = {pump = i, to = "hand", flow = false, litres = 0.0, paid = 0}; return ["nozzle", "Tabancayı depoya ya da bidona tak"]
	if held == "nozzle" and nozzle:
		var room := size - tank if what == "filler" else CAN - can; var cash := purse.money if purse else 0
		if what == "can" and not at is String: return [held, ""]
		if room < .5: return [held, "Depo zaten dolu" if what == "filler" else "Bidon zaten dolu"]
		if cash < PRICE: return [held, "Mazot %d₺/L · paran yetmiyor (%d₺)" % [PRICE, cash]]
		nozzle = {pump = nozzle.pump, to = "tank" if what == "filler" else "can", flow = true, litres = 0.0, paid = 0}; return ["", ""]
	if not held and mine:
		if nozzle.flow: _receipt("Durduruldu"); return ["", ""]
		nozzle.to = "hand"; return ["nozzle", ""]
	if what == "filler":
		if held != "jerrycan": return [held, ""]
		if pouring: pouring = false; return [held, ""]
		if can <= 0: return [held, "Bidon boş · benzinlikte doldur"]
		if tank > size - .5: return [held, "Depo zaten dolu"]
		pouring = true; return [held, ""]
	if held == "jerrycan": at = "truck"; pouring = false; return ["", "Bidon yerinde"]
	if held or at is String and at == "hand": return [held, ""]
	at = "hand"; return ["jerrycan", ""]

## The name and the action shown at each: [name, action].
func offer(what: String, held: String) -> Array:
	if what == "pump": return ["Mazot", "Yerine as"] if held == "nozzle" else ["Mazot · %s L · %d₺" % [litres(nozzle.litres), nozzle.paid], ""] if nozzle else ["Mazot %d₺/L" % PRICE, "Tabancayı al"]
	var name_ := "Depo %s/%d L" % [litres(tank), int(size)] if what == "filler" else "Bidon %s/%d L" % [litres(can), int(CAN)]
	if nozzle and nozzle.to == ("tank" if what == "filler" else "can"): return ["%s · %d₺" % [name_, nozzle.paid], "Durdur" if nozzle.flow else "Çıkar"]
	if held == "nozzle": return [name_, "Doldur"]
	if what == "filler": return [name_, ("Durdur" if pouring else "Bidondan doldur") if held == "jerrycan" else ""]
	return [name_, "Yerine tak" if held == "jerrycan" else "Al"]

func snapshot() -> Dictionary: return {tank = snappedf(tank, .001), can = snappedf(can, .001), at = at}
## A can that was being carried is back on its shelf.
func restore(d: Variant) -> void:
	reset()
	if not d is Dictionary: return
	if Things.number(d.get("tank")): tank = clampf(d.tank, 0, size)
	if Things.number(d.get("can")): can = clampf(d.can, 0, CAN)
	var a: Variant = d.get("at"); if a is Array and a.size() == 3 and a.all(Things.number) and maxf(absf(a[0]), absf(a[1])) < World.HALF - 4: at = a

static func at_pump(p: Dictionary, o: Vector3) -> Vector3: return p.at + Basis(Vector3.UP, p.yaw) * o
## The hose from the pump to the nozzle: it sags to the ground and goes round the back of a truck in between.
static func hose(p: Dictionary, end: Vector3, truck: Variant) -> PackedVector3Array:
	var root := at_pump(p, ROOT); var clear := at_pump(p, Vector3(.3, 0, -.05)); var way := PackedVector2Array([Vector2(root.x, root.z), Vector2(clear.x, clear.z)])
	if truck is Transform3D:
		var q: Vector3 = truck.affine_inverse() * Vector3(root.x, truck.origin.y, root.z)
		if q.x < .9 and q.z > -2.4 and q.z < 2.6: for o in ([Vector3(-1.15, 0, -2.35)] if q.x < -.6 else []) + [Vector3(1.2, 0, -2.4)]: var w: Vector3 = truck * o; way.append(Vector2(w.x, w.z))
	way.append(Vector2(end.x, end.z)); var all := 0.0; for i in way.size() - 1: all += way[i].distance_to(way[i + 1])
	var n := 28 if way.size() > 3 else 20; var sag := minf(2.5, sqrt(maxf(.15, HOSE - all) * maxf(.4, all) * .375)); var out := PackedVector3Array(); var front := Vector2(sin(p.yaw), cos(p.yaw))
	for i in n + 1:
		var t := float(i) / n; var d := t * all; var k := 0
		while k < way.size() - 2 and d > way[k].distance_to(way[k + 1]): d -= way[k].distance_to(way[k + 1]); k += 1
		var l := way[k].distance_to(way[k + 1]); var v := way[k].lerp(way[k + 1], minf(1, d / l) if l > 1e-6 else 0.0); var floor_ := World.height(v.x, v.y) + .02
		if (v - Vector2(p.at.x, p.at.z)).dot(front) < .6: floor_ = maxf(p.at.y + .06, floor_)
		var y := root.y + (end.y - root.y) * t - 4 * t * (1 - t) * sag; out.append(Vector3(v.x, maxf(floor_, y) if i > 0 and i < n else y, v.y))
	return out
