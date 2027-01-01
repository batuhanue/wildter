class_name Kitchen
## The camp kitchen (docs/gameplay/KAMPCILIK.md, K3): what is brewed and cooked on the stove or over the fire, what it
## takes, and what a cup or a plate of it gives. None of it is needed: whoever skips the coffee loses nothing.
## dish -> [name, the pot it is made in, what goes in, litres from the can, seconds over the heat, servings, what it is served in, only over an open fire]
const MENU := {
	turk = ["Türk kahvesi", "cezve", {coffee = 1}, .1, 16.0, 1, "camp_mug", false],
	moka = ["Moka", "moka", {coffee = 1}, .2, 20.0, 2, "camp_mug", false],
	filter = ["Filtre kahve", "dripper", {coffee = 1}, .3, 18.0, 2, "camp_mug", false],
	tea = ["Çay", "teapot", {tea = 1}, .5, 26.0, 4, "tea_glass", false],
	breakfast = ["Kahvaltı", "pan", {breakfast = 1}, 0.0, 18.0, 1, "breakfast_plate", false],
	grill = ["Izgara", "grate", {meat = 1, veg = 1}, 0.0, 22.0, 1, "grill_plate", true],
	soup = ["Çorba", "pot", {veg = 2}, 1.0, 34.0, 3, "camp_bowl", false],
	stew = ["Güveç", "pot", {meat = 1, veg = 1}, .5, 42.0, 3, "camp_bowl", false],
	tin = ["Konserve", "", {tin = 1}, 0.0, 10.0, 1, "camp_bowl", false],
	saute = ["Mantar sote", "pan", {mushroom = 3}, 0.0, 20.0, 1, "grill_plate", false]}
const WILD := ["mushroom"] ## what is gathered, not bought: it is in the bag, not in the kitchen box (K7)
## What a whole serving gives: hunger, thirst, warmth, energy.
const GOOD := {turk = [0, 8, 10, 10], moka = [0, 8, 10, 8], filter = [0, 12, 10, 7], tea = [0, 14, 14, 3], breakfast = [55, 0, 4, 5], grill = [62, 0, 4, 0], soup = [34, 16, 14, 0], stew = [58, 0, 10, 0], tin = [40, 0, 8, 0], saute = [46, 4, 8, 4]}
## The pot on the heat, as a model; and what is carried away: model -> [width, height, depth, how it is called, the button that fills it, the word for one, a drink]
const POTS := {"cezve": "cezve", "moka": "moka_pot", "dripper": "drip_jug", "teapot": "tea_pot", "pan": "fry_pan", "grate": "grill_grate", "pot": "pot", "": "food_tin"}
const SIZE := {cezve = Vector3(.25, .1, .09), moka_pot = Vector3(.15, .2, .1), tea_pot = Vector3(.29, .21, .18), drip_jug = Vector3(.16, .2, .125), fry_pan = Vector3(.46, .06, .25), grill_grate = Vector3(.43, .06, .3), food_tin = Vector3(.08, .13, .08), pot = Vector3.ONE}
const SERVE := {camp_mug = [.115, .09, .085, "Fincana al", "fincan", true], tea_glass = [.095, .1, .095, "Bardağa al", "bardak", true], breakfast_plate = [.25, .05, .25, "Tabağa al", "tabak", false], grill_plate = [.25, .05, .25, "Tabağa al", "tabak", false], camp_bowl = [.18, .09, .18, "Kâseye al", "kâse", false]}
const SIPS := 4; const FIRST := 1.4; const PACE := 4.6 ## a cup or a plate goes in so many goes, the first after a breath, the rest unhurried
const FLASK := 3; const KEEPS := 720.0 ## cups in the thermos, and the game minutes it keeps them hot
const NEAR := 16.0 ## the kitchen box in the truck is at hand this close to the cook
const TOOLS := ["cezve", "moka", "dripper", "teapot", "pan", "grate", "thermos"]; const FOOD := ["coffee", "tea", "breakfast", "meat", "veg", "tin"]
const COLD := 28.0 ## a tin eaten cold, out of the bag

static func drink(of: String) -> bool: return SERVE[MENU[of][6]][5]
## The kitchen box rides in the truck: the cook reaches it from a few steps away. The thermos goes along on foot, and
## the pot is the one the truck was packed with. A cooler set out at the camp is the same box carried there (K6).
static func at_hand(c: Camp) -> bool: return c.feet.distance_to(c.truck.global_position) < NEAR or c.kit.any(func(t: Dictionary) -> bool: return t.id == "cooler" and Vector2(t.x - c.feet.x, t.z - c.feet.z).length() < NEAR)
## Water for a dish: the small can, and the keg when it is at hand.
static func water(c: Camp) -> float: return c.can + (c.keg if c.keg_near() else 0.0)
static func stock(c: Camp, id: String) -> int: return c.bag.count(id) if id in WILD else c.bag.count(id) + c.trunk.count(id) if id == "pot" else c.galley.count(id) if id == "thermos" or at_hand(c) else 0
## A dish of gathered things is not on the list until one has gathered some: the pan learns it from the first mushroom.
static func shown(c: Camp, of: String) -> bool: return not MENU[of][2].keys().any(func(id: String) -> bool: return id in WILD) or c.bag.count("mushroom") > 0 or Leisure.MUSHROOMS.keys().any(func(id: String) -> bool: return Leisure.MUSHROOMS[id][1] and c.leisure.found.has(id))
static func stocked(c: Camp) -> bool: return at_hand(c) and FOOD.any(func(id: String) -> bool: return c.galley.count(id) > 0)
static func heats(c: Camp) -> Array: return c.fires + c.kit.filter(func(t: Dictionary) -> bool: return t.id == "camp_stove")
## The one cezve cannot stand on two fires.
static func busy(c: Camp, pot: String) -> bool: return heats(c).any(func(h: Dictionary) -> bool: return h.has("brew") and MENU[h.brew.of][1] == pot)
## What stands in the way of a dish here: nothing, when it can go on.
static func lacks(c: Camp, of: String, heat: Dictionary) -> String:
	var m: Array = MENU[of]
	if not at_hand(c): return "mutfak kutusu araçta kaldı"
	if m[7] and not heat.has("fuel"): return "kamp ateşi ister"
	if m[1] and not stock(c, m[1]): return low(Bag.ITEMS[m[1]][0]) + " yok"
	if m[1] and busy(c, m[1]): return low(Bag.ITEMS[m[1]][0]) + " kullanımda"
	for id in m[2]: if stock(c, id) < m[2][id]: return (low(Bag.ITEMS[id][0]) + " yok") if m[2][id] == 1 else "%d %s gerek" % [m[2][id], low(Bag.ITEMS[id][0])]
	if water(c) < m[3] - .001: return "su yok"
	return ""
static func start(c: Camp, of: String, heat: Dictionary) -> String:
	if heat.has("pot") or heat.has("brew"): return "Üstü dolu"
	if not heat.lit: return "Önce yak"
	var why := lacks(c, of, heat); if why: return why[0].to_upper() + why.substr(1)
	var m: Array = MENU[of]; for id in m[2]: (c.bag if id in WILD else c.galley).remove(id, m[2][id])
	var own := minf(c.can, m[3]); c.can -= own; c.keg = maxf(0, c.keg - (m[3] - own)); heat.brew = {of = of, t = 0.0, left = m[5]}; c.changed += 1; c.sounds.append("glance"); return "%s %s" % [m[0], "ateşte" if heat.has("fuel") else "ocakta"]
static func ready(heat: Dictionary) -> bool: return heat.has("brew") and heat.brew.t >= MENU[heat.brew.of][4]
static func step(c: Camp, heat: Dictionary, dt: float) -> void:
	if not heat.has("brew") or not heat.lit or ready(heat): return
	heat.brew.t += dt
	if ready(heat): c.messages.append(MENU[heat.brew.of][0] + " hazır"); c.tell.call("brewed")
## What the eye reads on a fire or a stove with something on it: name, icon, the button, the second button.
static func prompt(c: Camp, heat: Dictionary) -> Array:
	var b: Dictionary = heat.brew; var m: Array = MENU[b.of]; var s: Array = SERVE[m[6]]
	if not ready(heat): return ["%s · %%%d" % [m[0], roundi(100 * b.t / m[4])] if heat.lit else m[0] + " · ateş söndü", "pot", "", ""]
	var many: String = " · %d %s" % [b.left, s[4]] if m[5] > 1 else " hazır"
	return [m[0] + many, "mug" if s[5] else "plate", "" if c.hand else s[3], "Termosa doldur" if s[5] and c.galley.count("thermos") and c.flask.is_empty() else ""]
static func cup(of: String, warm := true) -> Dictionary: var id: String = MENU[of][6]; var s: Array = SERVE[id]; return {id = id, of = of, w = s[0], h = s[1], d = s[2], yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false, left = SIPS, warm = warm}
static func _less(heat: Dictionary, n: int) -> void: heat.brew.left -= n; if heat.brew.left <= 0: heat.erase("brew")
## One serving off the heat, into the hand.
static func take(c: Camp, heat: Dictionary) -> String:
	if not ready(heat): return "Daha olmadı" if heat.lit else "Ateş söndü · yeniden yak"
	if c.hand: return "Elin dolu"
	var of: String = heat.brew.of; c.hand = cup(of); _less(heat, 1); c.changed += 1; c.tell.call("serve"); return ""
## What is left of a drink goes into the thermos, for the road.
static func fill(c: Camp, heat: Dictionary) -> String:
	if not ready(heat) or not drink(heat.brew.of): return ""
	if not c.galley.count("thermos"): return "Termos yok"
	if c.flask: return "Termos dolu"
	var of: String = heat.brew.of; var n := mini(FLASK, heat.brew.left); c.flask = {of = of, n = n, at = c.clock}; _less(heat, n); c.changed += 1; c.tell.call("pour"); return "Termosta %d %s %s" % [n, SERVE[MENU[of][6]][4], MENU[of][0].to_lower()]
static func low(s: String) -> String: return s.replace("I", "ı").replace("İ", "i").to_lower()
## What a dish takes and what comes of it, in a line; and what the box holds.
static func takes(of: String) -> String:
	var m: Array = MENU[of]; var l := []
	for id: String in m[2]: l.append("%d %s" % [m[2][id], low(Bag.ITEMS[id][0])])
	if m[3] > 0: l.append(Camp.litres(m[3]) + " L su")
	return "%s · %d %s çıkar" % [", ".join(l), m[5], SERVE[m[6]][4]]
static func shelf(c: Camp) -> String:
	if not at_hand(c): return "Mutfak kutusu araçta kaldı · araç yakında olmalı"
	var l := FOOD.filter(func(id: String) -> bool: return c.galley.count(id) > 0).map(func(id: String) -> String: return "%d %s" % [c.galley.count(id), low(Bag.ITEMS[id][0])])
	return "Kutuda: %s · bidonda %s L su%s" % [", ".join(l) if l else "yiyecek yok", Camp.litres(c.can), " · depoda %s L" % Camp.litres(c.keg) if c.keg > 0 and c.keg_near() else ""]
static func hot(c: Camp) -> bool: return not c.flask.is_empty() and c.clock - c.flask.at < KEEPS
static func flask_text(c: Camp) -> String: return "" if c.flask.is_empty() else "%d %s %s%s" % [c.flask.n, SERVE[MENU[c.flask.of][6]][4], MENU[c.flask.of][0].to_lower(), "" if hot(c) else " · ılık"]
## A cup out of the thermos, into the hand.
static func pour(c: Camp) -> String:
	if c.flask.is_empty(): return "Termos boş"
	if c.hand: return "Elin dolu"
	var of: String = c.flask.of; var warm := hot(c); c.flask.n -= 1; if c.flask.n <= 0: c.flask = {}
	c.changed += 1; c.hand = cup(of, warm); return ""
static func _give(c: Camp, of: String, part: float, warm: bool) -> void:
	var g: Array = GOOD[of]; var n := c.needs; n.hunger = minf(100, n.hunger + g[0] * part); n.thirst = minf(100, n.thirst + g[1] * part); n.energy = minf(100, n.energy + g[3] * part)
	if warm: n.warmth = minf(100, n.warmth + g[2] * part)
## The first sip: the eye is offered the widest view there is from here.
static func begin(c: Camp, yaw: float) -> String:
	if c.sip or not SERVE.has(c.hand.get("id", "")): return ""
	c.sip = {t = FIRST}; if c.den.is_empty(): var q := Retreat.at(c.feet.x, c.feet.z); c.gaze = q.yaw if q else vista(c.feet.x, c.feet.z, yaw) # a quiet place has a view of its own
	return ""
static func sip(c: Camp, dt: float) -> void:
	if c.sip.is_empty(): return
	if not SERVE.has(c.hand.get("id", "")): c.sip = {}; c.gaze = NAN; return
	c.sip.t -= dt; if c.sip.t > 0: return
	var of: String = c.hand.of; _give(c, of, 1.0 / SIPS, c.hand.warm); c.hand.left -= 1; c.sip.t = PACE
	if c.hand.left <= 0: c.hand = {}; c.sip = {}; c.gaze = NAN; c.changed += 1; c.messages.append("Afiyet olsun"); c.tell.call("sip" if drink(of) else "meal")
## How far the cup is on its way to the mouth, 0 to 1, from the time left to the next sip.
static func raise(c: Camp) -> float: return 0.0 if c.sip.is_empty() else maxf(smoothstep(1.3, .45, c.sip.t), smoothstep(PACE - .8, PACE - .1, c.sip.t))
## The widest view from here: the direction in which the eye carries furthest before the land stands in its way, over
## water where there is any. Of two as good, the one that takes less turning.
static func vista(x: float, z: float, yaw: float) -> float:
	var eye := World.height(x, z) + 1.5; var best := yaw; var top := -1e9
	for i in 24:
		var a := i * TAU / 24; var s := sin(a); var c := cos(a); var open := 0.0; var wet := 0
		for d: float in [8.0, 16.0, 30.0, 50.0, 80.0, 120.0, 170.0, 240.0, 320.0, 400.0]:
			var px := x + s * d; var pz := z + c * d; if absf(px) > World.HALF - 4 or absf(pz) > World.HALF - 4 or World.height(px, pz) > eye + d * .07: break
			open = d; wet += int(World.kind(px, pz) == 6)
		var score := open / 100 + wet * .7 - absf(angle_difference(yaw, a)) * .2
		if score > top: top = score; best = a
	return best
