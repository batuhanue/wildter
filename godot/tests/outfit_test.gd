extends Node
## Camp gear set out by hand (K2): bought into the trunk, carried one piece at a time, stood where the eye rests,
## turned, taken up again; a lamp stands on the table, the stove boils and cooks, the chest keeps things, one sits on
## the rug and lies in the hammock; the layout is still there after a save.
## godot --headless --path godot --fixed-fps 60 res://tests/outfit_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Stands at a place, looking down at the ground `far` metres ahead.
func stand(x: float, z: float, far := 2.2) -> void: g.stand(Vector3(x, World.height(x, z) + .1, z), 0); await wait(4); g.yaw = 0; g.pitch = -atan2(1.62, far); g._aim()
func look(p: Vector3) -> void: var e := g.walker.eye(); g.yaw = atan2(p.x - e.x, p.z - e.z); g.pitch = atan2(p.y - e.y, Vector2(p.x - e.x, p.z - e.z).length()); g._aim()
func out(item: String) -> void:
	var side := c.store if c.chest_open else c.trunk
	for i in side.slots.size(): if side.slots[i] and side.slots[i][0] == item: c.swap_slot(false, i); break
	g._aim()
func piece(id: String) -> Dictionary: var l := c.kit.filter(func(t: Dictionary) -> bool: return t.id == id); return l[0] if l else {}
## A dry, level patch with nothing standing on it.
## A mushroom is no obstacle to a camp; the ones on the chosen ground are gathered first, as a camper would, so that none of them is what a look lands on.
func bare(p: Vector2, r: float) -> bool:
	var l: Array = c.things.near(p.x, p.y, r)
	if l.any(func(s: Dictionary) -> bool: return Things.KINDS.get(s.id, "") != "mushroom"): return false
	for s in l: c._bare(s.key, true)
	return true
func meadow(from: Vector3) -> Vector2:
	for r in range(8, 400, 4): for a in 16:
		var p := Vector2(from.x + sin(a * PI / 8) * r, from.z + cos(a * PI / 8) * r); var lo := INF; var hi := -INF; var bad_ := false
		for u in range(-9, 10, 3): for v in range(-6, 7, 3): var y := World.height(p.x + u, p.y + v); lo = minf(lo, y); hi = maxf(hi, y); bad_ = bad_ or World.kind(p.x + u, p.y + v) == 6 or c.blocked(p.x + u, p.y + v, .8)
		if hi - lo < .4 and not bad_ and bare(p, 12): return p
	return Vector2.INF

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g.phase = "RUNNING"
	# --- The market: camp gear goes out to the truck ---
	var f := g.freight; f.till = 5000; var was := f.till
	for id in ["chair", "lantern", "table", "stove", "chest", "rug", "hammock"]:
		var say := f.buy(id, c.bag, c.trunk); check("%s bagaja gider: %s" % [id, say], c.trunk.count(id) == 1 and c.bag.count(id) == 0 and say.contains("bagajda")); check("%s modeli var" % id, Outfit.model(id) != "" and g.scenery.shapes.has(Outfit.model(id)))
	check("para düşer %d" % (was - f.till), was - f.till == 140 + 90 + 260 + 420 + 320 + 180 + 480); check("ikinci sandık satılmaz", f.buy("chest", c.bag, c.trunk).contains("zaten var"))
	var at := meadow(g.truck.global_position); check("düz bir yer bulunur", at != Vector2.INF); if at == Vector2.INF: print("OUTFIT_TEST no ground"); get_tree().quit(1); return
	var x := at.x; var z := at.y; print("meadow ", at, " truck ", g.truck.global_position)
	# --- The table: where the eye rests, turned in the hand, set down ---
	await stand(x, z - 2.2); out("table"); check("masa elde", c.hand.get("id", "") == "fold_table" and c.trunk.count("table") == 0); g._aim()
	check("ipucu: %s / %s / %s" % [g.aim.get("name", ""), g.aim.get("e", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "hand" and g.aim.e == "Buraya kur" and g.aim.x == "Döndür")
	var q: Dictionary = c.setting; var e := g.walker.eye(); check("bakılan yerde durur %.2f m" % Vector2(q.x - e.x, q.z - e.z).length(), absf(Vector2(q.x - e.x, q.z - e.z).length() - 2.2) < .25 and absf(q.x - e.x) < .05)
	g.pitch = -1.3; g._aim(); var near: float = Vector2(c.setting.x - e.x, c.setting.z - e.z).length(); g.pitch = 0; g._aim(); var far: float = Vector2(c.setting.x - e.x, c.setting.z - e.z).length()
	check("ayak dibine değil %.2f, kol boyundan uzağa değil %.2f" % [near, far], near > 1.1 and near < 1.5 and absf(far - Outfit.FAR) < .01); g.pitch = -atan2(1.62, 2.2); g._aim()
	g.press("alt"); g.press("alt"); check("elde döner %.2f" % c.hand.turn, absf(c.hand.turn - PI / 3) < .001 and absf(angle_difference(c.setting.yaw, PI / 3)) < .001)
	g.act(); var table := piece("fold_table"); check("masa kurulur", c.hand.is_empty() and not table.is_empty() and absf(table.x - x) < .1 and absf(table.z - z) < .3 and absf(angle_difference(table.yaw, PI / 3)) < .001)
	check("masa yerde durur", absf(table.y - World.height(table.x, table.z)) < .01 and c.things.placed.has(table)); await wait(60); check("masanın gövdesi var", c.blocked(table.x, table.z, .2))
	# --- Where it may not stand ---
	out("chair"); check("sandalye elde", c.hand.get("id", "") == "camp_chair")
	check("masanın içine girmez", Outfit.why(c, {x = table.x, y = table.y, z = table.z + .1, yaw = 0.0, on = {}}) == "Burada yer yok"); check("masanın yanına sığar", Outfit.why(c, {x = table.x + 1.2, y = table.y, z = table.z, yaw = 0.0, on = {}}) == "")
	var wet := Vector2.INF; var steep := Vector2.INF
	for i in range(-80, 81, 2): for j in range(-80, 81, 2):
		var p := Vector2(x + i * 3, z + j * 3); if maxf(absf(p.x), absf(p.y)) > World.HALF - 10: continue
		if wet == Vector2.INF and World.kind(p.x, p.y) == 6: wet = p
		if steep == Vector2.INF and World.kind(p.x, p.y) != 6 and absf(World.height(p.x + .3, p.y) - World.height(p.x - .3, p.y)) > .5: steep = p
	check("suya konmaz", wet != Vector2.INF and Outfit.why(c, {x = wet.x, y = 0.0, z = wet.y, yaw = 0.0, on = {}}) == "Suya konmaz")
	check("yamaca konmaz", steep != Vector2.INF and Outfit.why(c, {x = steep.x, y = World.height(steep.x, steep.y), z = steep.y, yaw = 0.0, on = {}}) == "Zemin eğimli")
	check("harita dışına konmaz", Outfit.why(c, {x = World.HALF, y = 0.0, z = 0.0, yaw = 0.0, on = {}}) == "Buraya bırakılmaz")
	await stand(table.x + 1.4, table.z - 2.2); g.act(); var chair := piece("camp_chair"); check("sandalye kurulur", not chair.is_empty() and c.hand.is_empty())
	await stand(chair.x, chair.z - 1.3); look(Vector3(chair.x, chair.y + .5, chair.z)); check("sandalye: %s / %s" % [g.aim.get("e", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "seat" and g.aim.e == "Otur" and g.aim.x == "Eline al")
	# --- A lamp on the table ---
	await stand(table.x, table.z - 1.5); out("lantern"); check("lamba elde yanar", c.hand.get("id", "") == "oil_lantern" and c.hand.lit)
	look(Vector3(table.x, table.y + Outfit.TOP.fold_table, table.z)); check("masanın üstünü bulur: %s" % g.aim.get("e", ""), c.setting.get("on", {}) == table and g.aim.e == "Üstüne koy")
	g.act(); var lamp := piece("oil_lantern"); check("lamba masada %.2f" % (lamp.get("y", 0.0) - table.y), not lamp.is_empty() and absf(lamp.y - table.y - .72) < .001 and lamp.lit)
	await wait(3); check("masa yerinde kalır", c.take_up(table) == "Önce üstündekileri al" and c.kit.has(table))
	c.use({kind = "lantern", site = lamp}); check("lamba alınır", c.hand.get("id", "") == "oil_lantern" and piece("oil_lantern").is_empty()); await wait(3); check("masanın gövdesi duruyor", c.blocked(table.x, table.z, .2))
	check("lamba bagaja: " + c.use({kind = "stow"}), c.hand.is_empty() and c.trunk.count("lantern") == 1)
	# --- The stove: a match, a pot, a fish ---
	await stand(table.x - 2.5, table.z - 2.2); out("stove"); g.act(); var stove := piece("camp_stove"); check("ocak kurulur", not stove.is_empty())
	await stand(stove.x, stove.z - 1.3); look(Outfit.world(stove, Vector3(0, .15, 0))); check("ocak: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "stove" and g.aim.e == "Yak")
	c.bag.remove("matches", 9); check("kibritsiz yanmaz", c._stove(stove) == "Kibrit bagajda" and not stove.lit); c.bag.add("matches"); check("ocak yanar", c._stove(stove) == "Ocak yandı" and stove.lit)
	c.bag.remove("pot", 9); c.trunk.remove("pot", 9); c.hand = {id = "pot", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}; g._aim(); check("tencere için: %s" % g.aim.get("e", ""), g.aim.get("e", "") == "Ocağa koy")
	check("tencere ocakta", c._stove(stove) == "Tencere ocakta" and c.hand.is_empty() and stove.pot == 0.0); for i in 12: c.step(1.0, c.clock, true)
	g._aim(); check("ısınır: %s" % g.aim.get("name", ""), stove.pot > 11 and stove.pot < Camp.WATER.boil and g.aim.get("name", "").begins_with("Su ısınıyor")); for i in 14: c.step(1.0, c.clock, true)
	c.bag.add("can"); c.can = 1.0; var say := c._stove(stove); check("kaynar ve bidona dolar: %s" % say, say.begins_with("Kaynamış su") and c.can > 3.9 and not stove.has("pot") and c.bag.count("pot") + c.trunk.count("pot") == 1)
	c.bag.add("fish", 2); check("balık pişer", c._stove(stove) == "2 balık pişti" and c.bag.count("cookedFish") == 2); check("ocak söner", c._stove(stove) == "Ocak söndü" and not stove.lit)
	c._stove(stove); c.hand = {id = "pot", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}; c._stove(stove); c.bag.remove("pot", 9); c.trunk.remove("pot", 9)
	check("tencereyle toplanırsa su dökülür", c.take_up(stove).begins_with("Su döküldü") and c.hand.get("id", "") == "camp_stove" and not c.hand.lit and c.bag.count("pot") == 1)
	look(Vector3(table.x, table.y + .72, table.z)); await stand(table.x, table.z - 1.5); look(Vector3(table.x, table.y + .72, table.z)); g.act(); stove = piece("camp_stove"); check("ocak masaya da konur", not stove.is_empty() and absf(stove.y - table.y - .72) < .001)
	# --- The chest keeps things ---
	await stand(table.x + 3.2, table.z - 2.2); out("chest"); g.act(); var chest := piece("camp_chest"); check("sandık kurulur", not chest.is_empty())
	await stand(chest.x, chest.z - 1.4); look(Vector3(chest.x, chest.y + chest.h, chest.z)); check("sandık: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "chest" and g.aim.e == "Aç"); g.act(); check("sandık açılır", c.chest_open)
	var torch := -1; for i in c.bag.slots.size(): if c.bag.slots[i] and c.bag.slots[i][0] == "flashlight": torch = i
	c.swap_slot(true, torch); check("çantadan sandığa", c.store.count("flashlight") == 1 and c.bag.count("flashlight") == 0 and c.trunk.count("flashlight") == 0)
	for o in main.find_children("*", "Sheet", true, false): o.close()
	check("kapanınca bagaj yine bagaj", not c.chest_open); c.chest_open = true; out("flashlight"); c.chest_open = false; check("sandıktan çantaya", c.store.count("flashlight") == 0 and c.bag.count("flashlight") == 1)
	c.chest_open = true; c.swap_slot(true, torch); c.chest_open = false
	# --- The rug and the hammock ---
	await stand(table.x - 5.5, table.z - 2.6); out("rug"); g.act(); var rug := piece("camp_rug"); check("kilim serilir", not rug.is_empty()); await stand(rug.x, rug.z - 1.5); look(Vector3(rug.x, rug.y + .5, rug.z))
	check("kilim: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "seat" and g.aim.e == "Otur"); g.act(); await wait(20); var low := g.walker.eye().y - World.height(rug.x, rug.z); check("kilimde alçak oturulur %.2f" % low, low > .7 and low < .95)
	g.act(); await wait(3); c.hand = Outfit.one("camp_chair"); check("kilimin üstüne eşya konur", Outfit.why(c, {x = rug.x, y = rug.y, z = rug.z, yaw = 0.0, on = {}}) == ""); c.hand = {}
	await stand(table.x + 7.5, table.z - 2.8); out("hammock"); g.act(); var ham := piece("hammock"); check("hamak kurulur", not ham.is_empty()); look(Vector3(ham.x, ham.y + .6, ham.z))
	check("hamak: %s" % g.aim.get("e", ""), g.aim.get("kind", "") == "hammock" and g.aim.e == "Uzan"); g.act(); await wait(30)
	var up: float = g.walker.eye().y - ham.y; check("hamakta uzanılır %.2f" % up, c.den.get("id", "") == "hammock" and c.lying and absf(up - Outfit.LIE) < .01)
	var sway := 0.0; var mid := Vector3(ham.x, ham.y + Outfit.LIE, ham.z) - Vector3(cos(ham.yaw), 0, -sin(ham.yaw)) * Outfit.HEAD; for i in 400: await get_tree().physics_frame; sway = maxf(sway, g.walker.eye().distance_to(mid))
	check("hafifçe sallanır %.3f" % sway, sway > .02 and sway < .04); check("hamak çatı değildir", not c.roofed(ham.x, ham.z)); g._aim(); check("ipucu: %s / %s" % [g.aim.get("name", ""), g.aim.get("x", "")], g.aim.get("name", "") == "Hamak" and g.aim.e == "Uyu" and g.aim.x == "Otur")
	g.press("alt"); await wait(20); check("oturulur %.2f" % (g.walker.eye().y - ham.y), not c.lying and absf(g.walker.eye().y - ham.y - Outfit.SIT) < .01); g.walker.seat = Vector3.INF; await wait(4); check("kalkınca hamaktan çıkılır", c.den.is_empty())
	# --- The layout is still there after a save ---
	var count := c.kit.size(); check("beş eşya kurulu %d" % count, count == 6) # table, chair, stove, chest, rug, hammock
	SaveGame.store(g); main.free(); await wait(3); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	check("kayıttan sonra eşya yerinde %d" % c.kit.size(), c.kit.size() == count); var t2 := piece("fold_table"); check("masa aynı yerde, aynı yönde", not t2.is_empty() and absf(t2.x - table.x) < .01 and absf(t2.z - table.z) < .01 and absf(angle_difference(t2.yaw, PI / 3)) < .01)
	var s2 := piece("camp_stove"); check("ocak masanın üstünde kalır", not s2.is_empty() and absf(s2.y - t2.y - .72) < .01); check("sandığın içi kalır", c.store.count("flashlight") == 1)
	g.stand(Vector3(t2.x, World.height(t2.x, t2.z - 3) + .1, t2.z - 3), 0); await wait(80); check("masanın gövdesi geri gelir", c.blocked(t2.x, t2.z, .2))
	# --- Everything goes back into the trunk ---
	check("üstü doluyken masa alınmaz", c.take_up(t2) == "Önce üstündekileri al")
	for id in ["camp_stove", "fold_table", "camp_chair", "camp_chest", "camp_rug", "hammock"]: var s := piece(id); check("%s toplanır: %s" % [id, c.take_up(s)], c.hand.get("id", "") == id); check("bagaja: " + c.use({kind = "stow"}), c.hand.is_empty())
	check("kamp toplandı", c.kit.is_empty() and not c.things.placed.any(func(s: Dictionary) -> bool: return Outfit.KIT.has(s.id)) and c.trunk.count("table") == 1 and c.trunk.count("hammock") == 1)
	print("eşya: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
