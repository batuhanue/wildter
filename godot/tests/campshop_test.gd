extends Node
## The camp shop and the five ways of camping (K6): every piece on the shelf has a price, a model and a use; a way
## opens once when all of it is owned and stays open; the shop takes gear back at half; the keg carries water to the
## camp and the cooler carries the kitchen there. Nothing is lost by a save, and an older save opens without a word.
## godot --headless --path godot --fixed-fps 60 res://tests/campshop_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp; var sheet: Sheet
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
## A mushroom is no obstacle to a camp; the ones on the chosen ground are gathered first, as a camper would, so that none of them is what a look lands on.
func bare(p: Vector2, r: float) -> bool:
	var l: Array = c.things.near(p.x, p.y, r)
	if l.any(func(s: Dictionary) -> bool: return Things.KINDS.get(s.id, "") != "mushroom"): return false
	for s in l: c._bare(s.key, true)
	return true
func meadow(from: Vector3, least := 8) -> Vector2:
	for r in range(least, 400, 4): for a in 16:
		var p := Vector2(from.x + sin(a * PI / 8) * r, from.z + cos(a * PI / 8) * r); var lo := INF; var hi := -INF; var bad_ := false
		for u in range(-9, 13, 3): for v in range(-6, 7, 3): var y := World.height(p.x + u, p.y + v); lo = minf(lo, y); hi = maxf(hi, y); bad_ = bad_ or World.kind(p.x + u, p.y + v) == 6 or c.blocked(p.x + u, p.y + v, .8)
		if hi - lo < .4 and not bad_ and bare(p, 14): return p
	return Vector2.INF
func boot() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5); sheet = main.find_children("*", "Sheet", true, false)[0]
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
func told(kind: String) -> int:
	var k := g.story.news.filter(func(e: Dictionary) -> bool: return e.kind == kind).size()
	for o in main.find_children("*", "", true, false): if o is StoryHud: k += o.queue.filter(func(e: Dictionary) -> bool: return e.kind == kind).size() + int(o.told.get("kind", "") == kind)
	return k
## What of the open sheet does not lie inside the screen, as text.
func outside() -> String:
	var view: Rect2 = sheet.get_viewport_rect().grow(1); var off: Array = sheet.body.find_children("*", "Control", true, false).filter(func(k: Control) -> bool: return not view.encloses(k.get_global_rect()))
	return "" if off.is_empty() else "%d: %s %s %s" % [off.size(), off[0].get_class(), off[0].get("text"), off[0].get_global_rect()]
## A small flat patch away from `from`, free of things: somewhere to set one piece down.
func patch(from: Vector3, least: int) -> Vector2:
	for r in range(least, 300, 3): for a in 16:
		var p := Vector2(from.x + sin(a * PI / 8) * r, from.z + cos(a * PI / 8) * r); var lo := INF; var hi := -INF; var bad_ := false
		for u in range(-3, 4, 3): for v in range(-3, 4, 3): var y := World.height(p.x + u, p.y + v); lo = minf(lo, y); hi = maxf(hi, y); bad_ = bad_ or World.kind(p.x + u, p.y + v) == 6 or c.blocked(p.x + u, p.y + v, .8)
		if hi - lo < .35 and not bad_ and bare(p, 5): return p
	return Vector2.INF
func buttons(text: String) -> Array: return sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text.begins_with(text))
func labels(text: String) -> Array: return sheet.body.find_children("*", "Label", true, false).filter(func(l: Label) -> bool: return l.text.begins_with(text))

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await boot(); g.phase = "RUNNING"
	var f := g.freight; f.till = 9000; var nd := c.needs
	var at := meadow(g.truck.global_position); check("düz bir yer bulunur", at != Vector2.INF); if at == Vector2.INF: print("CAMPSHOP_TEST no ground"); get_tree().quit(1); return
	var x := at.x; var z := at.y; g.reset(Vector3(x + 7, 0, z + 1), 0); await wait(60); print("meadow ", at, " truck ", g.truck.global_position)
	# --- The rules as written: five ways, every mark something real, every ware with a price, a model and a use ---
	check("beş yol", Camping.WAYS.size() == 5 and Camping.WAYS.map(func(w: Dictionary) -> String: return w.id) == ["bare", "kit", "over", "van", "home"])
	for w in Camping.WAYS: for m: Array in w.marks:
		check("%s: %s gerçek" % [w.id, m[0]], m[1] in ["berth", "plot", "house"] or m[1] == "item" and Bag.ITEMS.has(m[2]) or m[1] == "part" and Freight.GEAR.has(m[2]) or m[1] == "any" and (m[2] as Array).all(func(id: String) -> bool: return Bag.ITEMS.has(id) and Freight.SHOP.has(id)))
		check("%s: %s simgesi var" % [w.id, w.icon], Icons.PATHS.has(w.icon))
	for id: String in Camping.WARES:
		check("%s rafta: fiyat, model, simge, kısa kullanım" % id, Freight.SHOP.has(id) and Outfit.model(id) != "" and g.scenery.shapes.has(Outfit.model(id)) and Icons.PATHS.has(Bag.ITEMS[id][2]) and Camping.WARES[id][1].length() <= 40)
		check("%s geri alınır, yarıdan çoğa değil (%d / %d)" % [id, Camping.back(id), Freight.SHOP[id]], Camping.back(id) > 0 and Camping.back(id) * 2 <= Freight.SHOP[id])
	check("marketteki her kamp eşyası rafta", Freight.SHOP.keys().filter(func(id: String) -> bool: return Outfit.model(id) != "").all(func(id: String) -> bool: return Camping.WARES.has(id)))
	check("yeni iki eşyanın modeli var", g.scenery.shapes.has("water_keg") and g.scenery.shapes.has("cooler") and Things.kind({id = "water_keg"}) == "keg" and Things.kind({id = "cooler"}) == "cooler")
	# --- The ladder costs what the shelf says, and rises ---
	c.bag.remove("axe", 9); c.trunk.remove("axe", 9); c.ways.clear(); var st := Camping.state(c)
	check("başta ilkel yolun üç parçası var, balta eksik: %s" % [st[0].got], st[0].got == [true, true, true, false] and not st[0].open and st[0].left == Freight.SHOP.axe)
	check("başta yolcu", Camping.who(c) == "Yolcu"); var t0 := Time.get_ticks_usec(); for k in 400: Camping.look(c)
	print("look: %.1f µs" % ((Time.get_ticks_usec() - t0) / 400.0))
	check("donanımlı yolun tutarı raftaki fiyatların toplamı (%d)" % st[1].left, st[1].left == 140 + 260 + 420 + 90 + 90 and st[1].n == 0)
	check("overlanding tutarı (%d)" % st[2].left, st[2].left == Freight.SHOP.keg + Freight.SHOP.cooler + Freight.GEAR.tank[2])
	var van: int = Cars.table().values().filter(func(v: Dictionary) -> bool: return v.has("berth")).map(func(v: Dictionary) -> int: return int(v.price)).min()
	check("karavan yolu en ucuz yataklı aracın fiyatı (%d)" % st[3].left, st[3].left == van and van > st[1].left)
	check("kendi yerin: en ucuz arsa ve usta ücreti (%d)" % st[4].left, st[4].left == c.plots.list.map(func(p: Dictionary) -> int: return p.price).min() + Plots.FEE and st[4].left > st[1].left)
	check("ilk iki yol sırayla pahalanır", Freight.SHOP.axe < st[1].left and st[1].left < st[2].left)
	# --- A way opens once, when the last piece comes ---
	c.bag.add("axe"); check("balta gelince ilkel yol açılır", Camping.look(c) == ["İlkel kampçılık"] and Camping.who(c) == "İlkel kampçı"); check("ikinci kez söylenmez", Camping.look(c).is_empty())
	c.ways.clear(); var before := told("way"); await wait(40); check("oyun kendisi görür ve bir kez bildirir (%d)" % (told("way") - before), c.ways.has("bare") and told("way") - before == 1)
	for id in ["chair", "table", "stove", "lantern"]: check("%s alınır: %s" % [id, f.buy(id, c.bag, c.trunk)], Camping.count(c, id) == 1)
	st = Camping.state(c); check("donanımlı 4/5, kalan en ucuz kahve takımı", st[1].n == 4 and st[1].left == Freight.SHOP.cezve and not st[1].open)
	f.buy("teapot", c.bag, c.trunk, c.galley); check("demlikle de açılır", Camping.look(c) == ["Donanımlı kampçılık"] and Camping.who(c) == "Donanımlı kampçı" and Camping.state(c)[1].open)
	# --- Set out at the camp, a piece still counts ---
	await stand(x, z - 2.2); out("chair"); g.act(); check("kurulan sandalye sayılır", not piece("camp_chair").is_empty() and Camping.count(c, "chair") == 1 and c.trunk.count("chair") == 0)
	# --- The shop takes back what the truck brings, at half ---
	var till := f.till; check("kuruluyken geri verilmez: " + Camping.give_back(c, "chair"), f.till == till and Camping.count(c, "chair") == 1)
	check("masa geri: " + Camping.give_back(c, "table"), f.till == till + 130 and Camping.count(c, "table") == 0)
	st = Camping.state(c); check("açılan yol açık kalır, eksik görünür", st[1].open and not st[1].got[1] and st[1].left == 260 and Camping.who(c) == "Donanımlı kampçı")
	check("al-sat kâr bırakmaz", f.buy("table", c.bag, c.trunk).contains("bagajda") and f.till == till + 130 - 260)
	check("sandık alınır", f.buy("chest", c.bag, c.trunk).contains("bagajda")); c.store.add("nails"); check("dolu sandık geri verilmez", Camping.give_back(c, "chest") == "Önce sandığı boşalt" and c.trunk.count("chest") == 1)
	c.store.clear(); check("boş sandık geri: " + Camping.give_back(c, "chest"), c.trunk.count("chest") == 0)
	# --- The market sheet: the camp shelf and the notebook ---
	sheet.close(); sheet.page = "shop"; sheet.tab = 2; sheet.visible = true; sheet.draw_(); await wait(2)
	var tabs: Array = ["Raf", "Araç", "Kamp", "Mutfak"].map(func(t: String) -> Button: return buttons(t)[0]); var cross: Button = sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text == "" and b.icon != null)[0]
	check("dört sekme eskisi gibi, kapatmaya değmez", tabs.size() == 4 and tabs[3].position.x + tabs[3].size.x + 8 <= cross.position.x and buttons("Defter").is_empty())
	check("rafta dokuz eşya ve defter", labels("Kamp defteri").size() == 1 and Camping.WARES.keys().all(func(id: String) -> bool: return labels(Bag.ITEMS[id][0]).size() >= 1))
	check("her eşyanın altında ne işe yaradığı yazar", Camping.WARES.values().all(func(w: Array) -> bool: return labels(w[1]).size() == 1))
	check("bagajdaki için geri ver düğmesi: %d" % buttons("Geri ver").size(), buttons("Geri ver").size() == Camping.WARES.keys().filter(func(id: String) -> bool: return c.trunk.count(id) > 0).size() and buttons("Geri ver").size() >= 3)
	check("raf ekrana sığar " + outside(), outside() == "")
	var lamp := c.trunk.count("lantern"); buttons("Geri ver · " + Freight.lira(Camping.back("lantern")))[0].pressed.emit(); await wait(2); check("düğmeyle geri verilir", c.trunk.count("lantern") == lamp - 1); f.buy("lantern", c.bag, c.trunk)
	buttons("Bak")[0].pressed.emit(); await wait(2); check("raftan deftere gidilir", sheet.page == "ways" and labels("Kamp defteri").size() == 1 and Camping.WAYS.all(func(w: Dictionary) -> bool: return labels(w.name).size() == 1))
	check("başlıkta kim olduğu yazar: %s" % sheet._camper(), labels("Donanımlı kampçı · 2/5 yol açık").size() == 1)
	check("defterde iki yol açık, üçü tutarıyla", labels("Açık").size() == 2 and labels(Freight.lira(Camping.state(c)[2].left)).size() == 1)
	await wait(50); check("satırlar yerine oturur ve ekrana sığar " + outside(), outside() == "" and sheet.body.find_children("*", "Control", true, false).all(func(k: Control) -> bool: return k.modulate.a > .99))
	var geri: Button = buttons("Geri")[0]; var x_: Button = sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text == "" and b.icon != null)[0]; check("geri düğmesi kapatmanın solunda", geri.position.x + geri.size.x + 8 <= x_.position.x)
	geri.pressed.emit(); await wait(2); check("geri: marketin kamp rafına döner", sheet.page == "shop" and sheet.tab == 2 and buttons("Bak").size() == 1)
	sheet.close(); await wait(2); sheet.page = "bag"; sheet.visible = true; sheet.draw_(); await wait(2); var book: Array = sheet.body.find_children("*", "Button", true, false).filter(func(b: Button) -> bool: return b.text == "" and b.icon != null and b.position.y < sheet.body.get_child(0).position.y + 60)
	book.sort_custom(func(a: Button, b: Button) -> bool: return a.position.x < b.position.x); check("çantada defter düğmesi, kapatmanın solunda, üst üste binmeden", book.size() == 2 and book[1].position.x >= book[0].position.x + book[0].size.x + 8); book[0].pressed.emit(); await wait(2); check("kamp defteri sayfası", sheet.page == "ways" and labels("Kamp defteri").size() == 1 and labels("Overlanding").size() == 1); buttons("Geri")[0].pressed.emit(); await wait(2); check("geri: çantaya döner", sheet.page == "bag" and labels("Çanta").size() == 1); sheet.close(); await wait(2)
	# --- The keg: filled at a tank, drunk from at the camp, the small can filled from it ---
	check("depo alınır: " + f.buy("keg", c.bag, c.trunk), c.trunk.count("keg") == 1 and c.keg == 0.0)
	c.can = 0.0; await wait(3); check("araç yakındayken depo elin altında", c.keg_near()); check("tanktan bidon da depo da dolar: " + c.use({kind = "tap"}), c.keg == Camp.WATER.keg and c.can == Camp.WATER.can)
	c.keg = 0.0; out("keg"); check("depo elde: %s" % c.hand.get("id", ""), c.hand.get("id", "") == "water_keg" and c.keg_near()); g.pitch = .5; g._aim(); check("elde ne kadar dolu olduğu yazar: %s" % g.aim.get("name", ""), g.aim.get("name", "").begins_with("Su deposu · 0,0 L"))
	c.use({kind = "tap"}); check("elde de dolar", c.keg == Camp.WATER.keg); await stand(x + 1.5, z - 2.2); g.act(); var keg := piece("water_keg"); check("depo kurulur", not keg.is_empty() and c.hand.is_empty())
	if not keg.is_empty():
		await stand(keg.x, keg.z - 1.3); look(Vector3(keg.x, keg.y + .3, keg.z)); check("bakınca: %s / %s / %s" % [g.aim.get("name", ""), g.aim.get("e", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "keg" and g.aim.name == "Su deposu · 20,0 L" and g.aim.e == "İç, doldur" and g.aim.x == "Eline al")
		c.can = 0.0; nd.thirst = 20; g.act(); check("içilir, bidon ondan dolar (%.1f / %.1f)" % [c.keg, c.can], absf(nd.thirst - 50) < .01 and absf(c.can - 5) < .01 and absf(c.keg - 14.5) < .01)
		c.can = 0.0; check("yemeğin suyu depodan", absf(Kitchen.water(c) - 14.5) < .01); check("boş bidon depodan dolar: " + c.drink(), absf(c.can - 4.5) < .01 and absf(c.keg - 9.5) < .01)
		c.keg = .2; g._aim(); check("boş depo düğme vermez: %s" % g.aim.get("e", ""), g.aim.e == "" and c.use({kind = "keg", site = keg}).begins_with("Depo boş"))
		c.keg = 9.5; g.press("alt"); check("elle alınır", c.hand.get("id", "") == "water_keg" and piece("water_keg").is_empty()); c.hand = {}; c.trunk.add("keg")
	# --- The cooler: the kitchen at hand where the truck is not ---
	check("buzluk alınır: " + f.buy("cooler", c.bag, c.trunk), c.trunk.count("cooler") == 1); f.buy("coffee", c.bag, c.trunk, c.galley)
	out("cooler"); var t := g.truck.global_position; var far := Vector2.INF
	for least in range(0, 240, 12): # a quiet patch: nobody of the village standing in the way of the eye
		var q := patch(Vector3(x - 60, 0, z), least); if q == Vector2.INF or Vector2(q.x - t.x, q.y - t.z).length() < Kitchen.NEAR + 6: continue
		await stand(q.x, q.y - 2.2); await wait(4); g._aim(); if g.aim.get("kind", "") == "hand" and g.aim.e == "Buraya kur": far = q; break
	check("araçtan uzak düz bir yer (%.0f m)" % Vector2(far.x - t.x, far.y - t.z).length(), far != Vector2.INF); check("araç uzakta: mutfak yok, depo da yok", not Kitchen.at_hand(c) and not c.keg_near() and Kitchen.stock(c, "coffee") == 0)
	g.act(); var cool := piece("cooler"); check("buzluk kurulur", not cool.is_empty()); check("buzluğun yanında mutfak elinin altında", Kitchen.at_hand(c) and Kitchen.stock(c, "coffee") == 1)
	if not cool.is_empty():
		await stand(cool.x, cool.z - 1.3); look(Vector3(cool.x, cool.y + cool.h, cool.z)); check("bakınca: %s / %s" % [g.aim.get("name", ""), g.aim.get("e", "")], g.aim.get("kind", "") == "gear" and g.aim.name.begins_with("Buzluk") and g.aim.e == "Eline al")
		check("içinden yürünmez", c.blocked(cool.x, cool.z, .2)); g.act(); check("elle alınınca mutfak yine araçta", c.hand.get("id", "") == "cooler" and not Kitchen.at_hand(c)); g.pitch = -atan2(1.62, 2.2); g._aim(); g.act(); check("yeniden kurulur", not piece("cooler").is_empty())
	# --- Overlanding opens with the big tank; the others wait for a van and a plot ---
	check("depo ve buzluk var, yakıt deposu eksik", Camping.state(c)[2].n == 2 and Camping.state(c)[2].left == Freight.GEAR.tank[2] and Camping.look(c).is_empty())
	f.till = 5000; f.upgrade("tank"); check("büyük depoyla overlanding açılır", Camping.look(c) == ["Overlanding"] and Camping.who(c) == "Overlander")
	var bed: String = Cars.table().keys().filter(func(id: String) -> bool: return Cars.of(id).has("berth"))[0]; c.hangar.own(bed); check("yataklı araçla karavan yolu açılır", Camping.look(c) == ["Karavan yaşamı"] and Camping.who(c) == "Karavancı")
	var lot: Dictionary = c.plots.list[0]; lot.owned = true; check("arsa tek başına yetmez", Camping.look(c).is_empty() and Camping.state(c)[4].n == 1 and Camping.state(c)[4].left == Plots.FEE); lot.stage = Plots.DONE
	check("evle son yol açılır", Camping.look(c) == ["Kendi yerin"] and Camping.who(c) == "Yer sahibi" and Camping.state(c).all(func(w: Dictionary) -> bool: return w.open))
	check("üst yol alttakini kapatmaz: eşya hâlâ alınır", f.buy("hammock", c.bag, c.trunk).contains("bagajda") and Camping.count(c, "hammock") == 1); lot.owned = false; lot.stage = 0
	# --- Nothing is lost by a save ---
	c.keg = 7.5; var ways := c.ways.keys(); SaveGame.store(g); main.free(); await wait(3); await boot(); f = g.freight
	check("depo, yollar ve kurulu eşya kayıttan döner: %s" % [c.ways.keys()], absf(c.keg - 7.5) < .01 and ways.all(func(id: String) -> bool: return c.ways.has(id)) and not piece("cooler").is_empty() and not piece("camp_chair").is_empty() and c.trunk.count("keg") == 1)
	check("yüklemede bildirim çıkmaz", told("way") == 0)
	# --- An older save knows nothing of ways or kegs: it opens, and what it owns is open without a word ---
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); d.camp.erase("ways"); d.camp.erase("keg"); var file := FileAccess.open(SaveGame.FILE, FileAccess.WRITE); file.store_string(JSON.stringify(d)); file.close()
	main.free(); await wait(3); await boot(); await wait(30)
	check("eski kayıt açılır: %s" % [c.ways.keys()], c.keg == 0.0 and c.ways.has("bare") and c.ways.has("kit") and c.ways.has("over") and c.ways.has("van") and not c.ways.has("home") and told("way") == 0)
	print("kamp dükkânı: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
