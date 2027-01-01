extends Node
## The camp kitchen (K3): bought into the box in the truck, brewed on the stove and cooked over the fire, taken into
## the hand a cup or a plate at a time, drunk in sips while the eye is offered the view; what is left of a drink goes
## along in the thermos. None of it is needed, and nothing is lost by a save.
## godot --headless --path godot --fixed-fps 60 res://tests/kitchen_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func stand(x: float, z: float, far := 2.2) -> void: g.stand(Vector3(x, World.height(x, z) + .1, z), 0); await wait(4); g.yaw = 0; g.pitch = -atan2(1.62, far); g._aim()
func look(p: Vector3) -> void: var e := g.walker.eye(); g.yaw = atan2(p.x - e.x, p.z - e.z); g.pitch = atan2(p.y - e.y, Vector2(p.x - e.x, p.z - e.z).length()); g._aim()
func out(item: String) -> void:
	for i in c.trunk.slots.size(): if c.trunk.slots[i] and c.trunk.slots[i][0] == item: c.swap_slot(false, i); break
	g._aim()
func piece(id: String) -> Dictionary: var l := c.kit.filter(func(t: Dictionary) -> bool: return t.id == id); return l[0] if l else {}
func pass_(seconds: float) -> void: for i in int(seconds * 2): c.step(.5, c.clock, true)
## A mushroom is no obstacle to a camp; the ones on the chosen ground are gathered first, as a camper would, so that none of them is what a look lands on.
func bare(p: Vector2, r: float) -> bool:
	var l: Array = c.things.near(p.x, p.y, r)
	if l.any(func(s: Dictionary) -> bool: return Things.KINDS.get(s.id, "") != "mushroom"): return false
	for s in l: c._bare(s.key, true)
	return true
func meadow(from: Vector3) -> Vector2:
	for r in range(8, 400, 4): for a in 16:
		var p := Vector2(from.x + sin(a * PI / 8) * r, from.z + cos(a * PI / 8) * r); var lo := INF; var hi := -INF; var bad_ := false
		for u in range(-9, 13, 3): for v in range(-6, 7, 3): var y := World.height(p.x + u, p.y + v); lo = minf(lo, y); hi = maxf(hi, y); bad_ = bad_ or World.kind(p.x + u, p.y + v) == 6 or c.blocked(p.x + u, p.y + v, .8)
		if hi - lo < .4 and not bad_ and bare(p, 14): return p
	return Vector2.INF
func boot() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await boot(); g.phase = "RUNNING"
	var f := g.freight; f.till = 6000; for id in ["fruit", "cookedFish", "smokedFish", "fish"]: c.bag.remove(id, 99)
	var at := meadow(g.truck.global_position); check("düz bir yer bulunur", at != Vector2.INF); if at == Vector2.INF: print("KITCHEN_TEST no ground"); get_tree().quit(1); return
	var x := at.x; var z := at.y; g.reset(Vector3(x + 7, 0, z + 1), 0); await wait(60); print("meadow ", at, " truck ", g.truck.global_position)
	for id: String in Kitchen.SIZE.keys() + Kitchen.SERVE.keys(): check("%s modeli var" % id, g.scenery.shapes.has(id))
	# --- A stove with nothing to cook is the stove it was ---
	check("ocak alınır: " + f.buy("stove", c.bag, c.trunk), c.trunk.count("stove") == 1); await stand(x, z - 2.2); out("stove"); g.act(); var stove := piece("camp_stove"); check("ocak kurulur", not stove.is_empty())
	if not c.bag.count("matches"): c.trunk.remove("matches"); c.bag.add("matches")
	check("ocak yanar", c._stove(stove) == "Ocak yandı"); await stand(stove.x, stove.z - 1.3); look(Outfit.world(stove, Vector3(0, .15, 0)))
	check("mutfak boşken ocak eskisi gibi: %s" % g.aim.get("e", ""), not Kitchen.stocked(c) and g.aim.get("kind", "") == "stove" and g.aim.e == "Söndür")
	# --- The market: the kitchen has a box of its own ---
	var was := f.till
	for id: String in Kitchen.TOOLS + Kitchen.FOOD: var say := f.buy(id, c.bag, c.trunk, c.galley); check("%s kutuya gider: %s" % [id, say], c.galley.count(id) == 1 and c.bag.count(id) + c.trunk.count(id) == 0 and say.contains("mutfak kutusunda"))
	check("para düşer %d" % (was - f.till), was - f.till == 90 + 320 + 180 + 240 + 210 + 160 + 280 + 18 + 9 + 28 + 55 + 14 + 22); check("ikinci cezve satılmaz", f.buy("cezve", c.bag, c.trunk, c.galley).contains("zaten var"))
	for id in ["coffee", "coffee", "coffee", "tea", "veg", "veg", "veg", "meat", "tin", "tin", "breakfast"]: f.buy(id, c.bag, c.trunk, c.galley)
	check("kahve üst üste durur", c.galley.count("coffee") == 4 and c.galley.slots.filter(func(s: Variant) -> bool: return s != null and s[0] == "coffee").size() == 1)
	g._aim(); check("artık ocak: %s" % g.aim.get("e", ""), Kitchen.stocked(c) and g.aim.e == "Pişir")
	var sheet: Sheet = main.find_children("*", "Sheet", true, false)[0]; g.act(); check("mutfak penceresi açılır", sheet.visible and sheet.page == "kitchen" and is_same(sheet.heat, stove))
	var put := sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text == "Koy"); check("dokuz tarif %d, ızgara ocakta olmaz" % put.size(), put.size() == 9 and put.filter(func(b: Button) -> bool: return b.disabled).size() == 1)
	sheet.close(); sheet.page = "shop"; sheet.tab = 3; sheet.visible = true; sheet.draw_(); check("markette mutfak rafı: 13 mal", sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text == "Var" or b.text.contains("₺") or b.text.contains("TL")).size() >= 13); sheet.close(); sheet.tab = 0
	# --- Turkish coffee: a cezve, a spoon of coffee, a little water ---
	check("ızgara ocakta olmaz", Kitchen.lacks(c, "grill", stove) == "kamp ateşi ister"); c.can = 3.0
	check("cezve ocağa: " + Kitchen.start(c, "turk", stove), stove.has("brew") and c.galley.count("coffee") == 3 and absf(c.can - 2.9) < .001 and c.galley.count("cezve") == 1)
	check("üstü doluyken ikincisi konmaz", Kitchen.start(c, "moka", stove) == "Üstü dolu"); check("dolu ocak toplanmaz", c.take_up(stove) == "Önce üstündekini al")
	pass_(8); g._aim(); check("pişerken: %s" % g.aim.get("name", ""), g.aim.name.contains("%") and g.aim.e == "" and c._stove(stove) == "Daha olmadı")
	await wait(4); var view: CampView = main.find_children("*", "CampView", true, false)[0]; check("cezve ocağın üstünde görünür", view.vessels.cezve.visible and view.vessels.cezve.global_position.distance_to(Outfit.world(stove, Outfit.BURNER)) < .05)
	c.messages.clear(); pass_(9); g._aim(); check("hazır: %s / %s / %s" % [g.aim.name, g.aim.e, g.aim.x], Kitchen.ready(stove) and c.messages.has("Türk kahvesi hazır") and g.aim.e == "Fincana al" and g.aim.x == "Termosa doldur")
	g.act(); check("fincan elde", c.hand.get("id", "") == "camp_mug" and c.hand.of == "turk" and c.hand.left == Kitchen.SIPS and not stove.has("brew")); check("fincan otur­maya engel değil", c.hands_full() and not c.loaded())
	await wait(3); check("fincan görünür", view.held.get_child_count() == 1 and not view.vessels.cezve.visible)
	g.pitch = .5; g._aim(); check("elde: %s / %s / %s" % [g.aim.get("name", ""), g.aim.get("e", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "hand" and g.aim.name == "Türk kahvesi" and g.aim.e == "İç" and g.aim.x == "Bırak")
	var nd := c.needs; nd.hunger = 50; nd.thirst = 50; nd.warmth = 50; nd.energy = 50; g.act(); check("ilk yudumla bakış manzaraya çağrılır", not c.sip.is_empty() and not is_nan(c.gaze))
	g._aim(); check("içerken düğme yok", g.aim.get("e", "") == ""); pass_(1); check("ilk yudum bir nefes sonra", c.hand.left == Kitchen.SIPS); pass_(1); check("yudum", c.hand.left == Kitchen.SIPS - 1 and absf(nd.thirst - 52) < .01)
	pass_(16); check("fincan biter: susuzluk %.1f sıcaklık %.1f enerji %.1f" % [nd.thirst, nd.warmth, nd.energy], c.hand.is_empty() and c.sip.is_empty() and absf(nd.thirst - 58) < .01 and absf(nd.warmth - 60) < .01 and absf(nd.energy - 60) < .01 and nd.hunger == 50)
	# --- Moka: two cups, one in the chair with the view, one in the thermos ---
	f.buy("chair", c.bag, c.trunk); await stand(stove.x + 1.6, stove.z - 2.2); out("chair"); g.act(); var chair := piece("camp_chair"); check("sandalye kurulur", not chair.is_empty())
	check("moka ocağa: " + Kitchen.start(c, "moka", stove), stove.get("brew", {}).get("of", "") == "moka"); pass_(21); check("iki fincan", Kitchen.ready(stove) and stove.brew.left == 2); check("fincana", Kitchen.take(c, stove) == "" and c.hand.id == "camp_mug" and stove.brew.left == 1)
	await stand(chair.x, chair.z - 1.3); look(Vector3(chair.x, chair.y + .5, chair.z)); check("fincanla oturulur: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "seat" and g.aim.e == "Otur"); g.act(); check("oturdu", g.walker.seat != Vector3.INF)
	await wait(20); g.pitch = .3; g._aim(); check("otururken: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "hand" and g.aim.e == "İç"); g.act(); var to := c.gaze; check("manzara yönü bulunur", not is_nan(to))
	var off := absf(angle_difference(g.yaw, to)); await wait(50); check("bakış yavaşça döner %.2f -> %.2f" % [off, absf(angle_difference(g.yaw, to))], off < .03 or absf(angle_difference(g.yaw, to)) < off * .8)
	c.gaze = to; g.look(Vector2(40, 0), .01); check("dokununca bakış oyuncunundur", is_nan(c.gaze)); check("oturuyorken kalkmaz", g.walker.seat != Vector3.INF)
	check("bırak: " + c.alt({kind = "hand"}), c.hand.is_empty() and c.sip.is_empty()); g.walker.seat = Vector3.INF
	await stand(stove.x, stove.z - 1.3); look(Outfit.world(stove, Vector3(0, .15, 0))); check("kalan: %s / %s" % [g.aim.get("e", ""), g.aim.get("x", "")], g.aim.e == "Fincana al" and g.aim.x == "Termosa doldur")
	g.press("alt"); check("termosa: " + Kitchen.flask_text(c), c.flask.get("of", "") == "moka" and c.flask.n == 1 and not stove.has("brew") and Kitchen.flask_text(c) == "1 fincan moka")
	check("termostan fincan", Kitchen.pour(c) == "" and c.hand.get("id", "") == "camp_mug" and c.hand.warm and c.flask.is_empty()); c.alt({kind = "hand"})
	# --- Tea: four glasses, three for the road; it cools in half a day ---
	check("çay demlenir: " + Kitchen.start(c, "tea", stove), stove.has("brew") and absf(c.can - 2.2) < .001); pass_(27); check("dört bardak", stove.brew.left == 4); check("termos üç bardak alır: " + Kitchen.fill(c, stove), c.flask.n == 3 and stove.brew.left == 1)
	check("dolu termos yeniden dolmaz", Kitchen.fill(c, stove) == "Termos dolu"); Kitchen.take(c, stove); check("çay bardağı", c.hand.get("id", "") == "tea_glass" and not stove.has("brew")); c.alt({kind = "hand"})
	c.flask.at -= Kitchen.KEEPS + 5; check("yarım gün sonra ılık: " + Kitchen.flask_text(c), not Kitchen.hot(c) and Kitchen.flask_text(c).ends_with("ılık")); Kitchen.pour(c); nd.thirst = 50; nd.warmth = 50; Kitchen.begin(c, 0); pass_(18)
	check("ılık çay susuzluğu alır, ısıtmaz", c.hand.is_empty() and absf(nd.thirst - 64) < .01 and nd.warmth == 50 and c.flask.n == 2)
	# --- The fire: a grate over the embers, a pot of soup ---
	c.bag.add("brush", 3); await stand(stove.x - 3.5, stove.z - 2); check("ateş kurulur: " + c.build(g.walker.global_position, 0), c.fires.any(func(q: Dictionary) -> bool: return not q.fixed))
	var fire: Dictionary = c.fires.filter(func(q: Dictionary) -> bool: return not q.fixed)[0]; c.use({kind = "fire", fire = fire}); check("ateş yanar", fire.lit); fire.fuel = 400
	check("ızgara ateşe: " + Kitchen.start(c, "grill", fire), fire.has("brew") and c.galley.count("meat") == 1 and c.galley.count("veg") == 3); pass_(23); nd.hunger = 30; check("tabak", Kitchen.take(c, fire) == "" and c.hand.id == "grill_plate")
	await wait(4); look(Vector3(fire.x, fire.y + .35, fire.z)); check("tabak elde, ateşe bakınca: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "fire" and g.aim.e == "Pişir"); g.yaw += PI; g.pitch = .5; g._aim(); check("tabak: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "hand" and g.aim.e == "Ye"); g.act(); pass_(18); check("ızgara doyurur %.1f" % nd.hunger, c.hand.is_empty() and absf(nd.hunger - 92) < .01)
	check("çorba ateşe: " + Kitchen.start(c, "soup", fire), fire.has("brew") and c.galley.count("veg") == 1 and absf(c.can - 1.2) < .001); check("tencere bir ateşte: " + Kitchen.lacks(c, "stew", stove), Kitchen.lacks(c, "stew", stove) == "tencere kullanımda")
	pass_(10); fire.lit = false; pass_(40); check("ateş sönünce pişmez", not Kitchen.ready(fire) and absf(fire.brew.t - 10) < .6); look(Vector3(fire.x, fire.y + .35, fire.z)); check("sönmüş ateş: %s / %s" % [g.aim.get("name", ""), g.aim.get("e", "")], g.aim.get("kind", "") == "fire" and g.aim.e == "Yak")
	g.act(); check("yeniden yanar", fire.lit); pass_(25); check("üç kâse", Kitchen.ready(fire) and fire.brew.left == 3); Kitchen.take(c, fire); check("kâse elde", c.hand.id == "camp_bowl" and fire.brew.left == 2)
	nd.hunger = 20; nd.thirst = 20; nd.warmth = 20; Kitchen.begin(c, 0); pass_(18); check("çorba: açlık %.0f susuzluk %.0f sıcaklık %.0f" % [nd.hunger, nd.thirst, nd.warmth], absf(nd.hunger - 54) < .01 and absf(nd.thirst - 36) < .01 and absf(nd.warmth - 34) < .01)
	# --- A tin: cold out of the bag, better warmed ---
	nd.hunger = 10; check("konserve soğuk: " + c.eat(), c.galley.count("tin") == 2 and absf(nd.hunger - 38) < .01); check("konserve ocağa: " + Kitchen.start(c, "tin", stove), stove.has("brew") and c.galley.count("tin") == 1); await wait(4); check("teneke ocakta görünür", view.vessels.food_tin.visible)
	pass_(11); nd.hunger = 10; Kitchen.take(c, stove); Kitchen.begin(c, 0); pass_(18); check("ısıtılmış konserve %.0f" % nd.hunger, absf(nd.hunger - 50) < .01)
	# --- What is missing is said ---
	c.can = 0.0; check("susuz çay olmaz", Kitchen.lacks(c, "tea", stove) == "su yok"); c.can = 2.0; c.galley.remove("coffee", 9); check("kahvesiz kahve olmaz", Kitchen.lacks(c, "filter", stove) == "kahve yok")
	check("sönük ocağa konmaz", (func() -> bool: stove.lit = false; var s := Kitchen.start(c, "tin", stove); stove.lit = true; return s == "Önce yak").call())
	# --- A brew that will not be finished is poured out, so the stove can be packed again ---
	c.galley.add("tin"); Kitchen.start(c, "tin", stove); pass_(3); stove.lit = false; c.hand = {}; await stand(stove.x, stove.z - 1.3); look(Outfit.world(stove, Vector3(0, .15, 0))); check("yarım kalan dökülür: %s / %s" % [g.aim.get("e", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "stove" and g.aim.e == "Yak" and g.aim.x == "Dök")
	check("dökünce ocak boşalır", c.alt(g.aim) == "Döküldü" and not stove.has("brew")); stove.lit = true
	await stand(stove.x - 40, stove.z); check("araçtan uzakta kutu yok: " + Kitchen.lacks(c, "tin", stove), not Kitchen.stocked(c) and Kitchen.lacks(c, "tin", stove) == "mutfak kutusu araçta kaldı" and c.eat() == "Yiyecek yok")
	# --- The widest view: over water where there is any ---
	var lake := Vector2.INF
	for i in range(-60, 61, 3): for j in range(-60, 61, 3):
		var p := Vector2(x + i * 8, z + j * 8); if lake == Vector2.INF and maxf(absf(p.x), absf(p.y)) < World.HALF - 60 and World.kind(p.x, p.y) != 6 and World.kind(p.x + 40, p.y) == 6 and World.kind(p.x + 90, p.y) == 6 and World.kind(p.x - 40, p.y) != 6 and World.height(p.x, p.y) < World.height(p.x - 40, p.y) + 2: lake = p
	if lake != Vector2.INF:
		var a := Kitchen.vista(lake.x, lake.y, PI); var wet := false
		for d: float in [12.0, 30.0, 60.0, 110.0, 180.0]: wet = wet or World.kind(lake.x + sin(a) * d, lake.y + cos(a) * d) == 6
		check("göl kıyısında bakış suya döner (%.2f)" % a, wet)
	check("göl kıyısı bulunur", lake != Vector2.INF)
	# --- Nothing is lost by a save: the box and the thermos stay, a cup in the hand is not kept ---
	Kitchen.pour(c); check("elde bardak", c.hand.get("id", "") == "tea_glass" and c.flask.n == 1); var box := Kitchen.TOOLS + Kitchen.FOOD; var had: Array = box.map(func(id: String) -> int: return c.galley.count(id)); SaveGame.store(g); main.free(); await wait(3); await boot()
	check("kutu kayıttan döner %s" % [had], box.map(func(id: String) -> int: return c.galley.count(id)) == had and c.galley.count("cezve") == 1 and c.galley.count("thermos") == 1 and c.galley.count("tin") == 1 and c.galley.count("veg") == 1); check("termos kayıttan döner: " + Kitchen.flask_text(c), c.flask.get("of", "") == "tea" and c.flask.n == 1 and not Kitchen.hot(c))
	check("eldeki bardak saklanmaz", c.hand.is_empty()); check("ocak yerinde, üstü boş", not piece("camp_stove").is_empty() and not piece("camp_stove").has("brew"))
	print("mutfak: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
