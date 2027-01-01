extends Node
## Free time (K7): binoculars and a camera from the market, the animals they tell, the album, the valley's own
## constellations on clear nights, mushrooms where they grow and what the pan makes of them, rain caught in the keg,
## and the notebook that keeps it all through a save. Nothing of it is a task.
## godot --headless --path godot --fixed-fps 60 res://tests/leisure_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp; var sheet: Sheet; var l: Leisure
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func stand(x: float, z: float) -> void: g.stand(Vector3(x, World.height(x, z) + .1, z), 0); await wait(4); g._aim()
func look(p: Vector3) -> void: var e := g.walker.eye(); g.yaw = atan2(p.x - e.x, p.z - e.z); g.pitch = atan2(p.y - e.y, Vector2(p.x - e.x, p.z - e.z).length()); g._aim()
func face(d: Vector3) -> void: g.yaw = atan2(d.x, d.z); g.pitch = asin(clampf(d.y, -1, 1))
func sky(cloud: float, rain: float) -> void: g.day.hold = Vector4(cloud, rain, rain, 0); g.day.weather = g.day.hold
func hour(h: float) -> void: g.day.minutes = h * 60; g.day.state = g.day.calc()
func boot() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; l = g.leisure; await wait(5); sheet = main.find_children("*", "Sheet", true, false)[0]
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
func outside() -> String:
	var view: Rect2 = sheet.get_viewport_rect().grow(1); var off: Array = sheet.body.find_children("*", "Control", true, false).filter(func(k: Control) -> bool: return not view.encloses(k.get_global_rect()))
	return "" if off.is_empty() else "%d: %s %s %s" % [off.size(), off[0].get_class(), off[0].get("text"), off[0].get_global_rect()]
func labels(s: String) -> Array: return sheet.body.find_children("*", "Label", true, false).filter(func(k: Label) -> bool: return k.text == s)
func buttons(s: String) -> Array: return sheet.body.find_children("*", "Button", true, false).filter(func(k: Button) -> bool: return k.text == s)
func page(leaf: int) -> void: sheet.close(); sheet.page = "ways"; sheet.leaf = leaf; sheet.turn = 0; sheet.big = -1; sheet.visible = true; sheet.draw_(); await wait(2)
func mushrooms(id: String) -> Array: return c.things.all("mushroom").filter(func(s: Dictionary) -> bool: return s.id == id)

func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); await boot(); var f := g.freight
	# --- The rules by themselves ---
	check("iki eşyanın fiyatı, çantada yeri ve ikonu var", Leisure.WARES.keys().all(func(id: String) -> bool: return Freight.SHOP.has(id) and Bag.ITEMS.has(id) and id in Freight.ONCE and Ui.icon(Bag.ITEMS[id][2], 32) != null))
	var apart := 99.0
	for a: Dictionary in Leisure.SKY:
		var mid := Leisure.dir(a.az, a.alt); var st := Leisure.stars_of(a)
		check(a.name + ": yıldızları ufkun üstünde ve bir arada, çizgileri geçerli", st.size() == a.stars.size() and st.all(func(d: Vector3) -> bool: return d.y > .3 and rad_to_deg(d.angle_to(mid)) < 13) and a.lines.all(func(p: Array) -> bool: return p[0] != p[1] and maxi(p[0], p[1]) < st.size()) and absf(a.alt) < 80)
		for b: Dictionary in Leisure.SKY: if a.id != b.id: apart = minf(apart, rad_to_deg(mid.angle_to(Leisure.dir(b.az, b.alt))))
	check("takımyıldızlar birbirine karışmaz: en yakın ikisi %.0f derece" % apart, apart > 28)
	check("gökyüzü: gündüz, bulut ve yağmur okutmaz", Leisure.clear(0, Vector4.ZERO) == 0 and Leisure.clear(1, Vector4.ZERO) == 1 and Leisure.clear(1, Vector4(.1, .4, 0, 0)) == 0 and Leisure.clear(1, Vector4(.8, 0, 0, 0)) == 0 and Leisure.clear(1, Vector4(.2, 0, 0, 0)) > .6)
	var r := Leisure.new(); var tent: Dictionary = Leisure.SKY[1]; var way := Leisure.dir(tent.az, tent.alt); var got := {}
	for k in 30: got = r.gaze(.1, way, 0.0, Vector4.ZERO, 2, 600)
	check("gündüz yıldız okunmaz", got.is_empty() and r.sky.is_empty())
	for k in 8: got = r.gaze(.1, way, 1.0, Vector4.ZERO, 2, 1380)
	check("bakmaya başlayınca şekil çizilir, daha yazılmaz: %.2f" % got.get("t", -1.0), got.get("of", {}).get("id", "") == "cadir" and got.t > .4 and got.t < .7 and not got.known and r.sky.is_empty())
	for k in 10: got = r.gaze(.1, way, 1.0, Vector4.ZERO, 2, 1380)
	check("bir nefes bakınca deftere yazılır, bir kez söylenir", r.sky.get("cadir", 0) == 2 and r.news.size() == 1 and r.news[0].text == "Çadır" and r.diary.size() == 1 and r.diary[0][2] == "star")
	for k in 30: r.gaze(.1, way, 1.0, Vector4.ZERO, 3, 1380)
	check("bilinen şekil yeniden yazılmaz", r.news.size() == 1 and r.diary.size() == 1 and r.sky.cadir == 2)
	r = Leisure.new(); var cow := ["cow", Vector3(0, 1, 100)]
	for k in 8: got = r.watch(.1, Vector3(0, 1.6, 0), Vector3.BACK, [cow], .09, 1, 600)
	check("dürbün hayvanı bulur, adı daha bilinmez: %s %d m" % [got.get("name", ""), got.get("far", 0)], got.get("kind", "") == "cow" and got.name == "?" and absf(got.far - 100) < 1 and r.seen.is_empty())
	for k in 6: got = r.watch(.1, Vector3(0, 1.6, 0), Vector3.BACK, [cow], .09, 1, 600)
	check("bakınca yazılır: %s" % got.get("name", ""), r.seen.get("cow", [0, 0]) == [1, 1] and got.name == "İnek" and r.news.size() == 1 and r.diary.size() == 1)
	check("arkadaki, çok uzaktaki ve tepenin ardındaki görünmez", r.watch(.1, Vector3(0, 1.6, 0), Vector3.FORWARD, [cow], .09, 1, 600).is_empty() and r.watch(.1, Vector3(0, 1.6, 0), Vector3.BACK, [["cow", Vector3(0, 1, Leisure.FAR + 20)]], .09, 1, 600).is_empty() and r.watch(.1, Vector3(0, 1.6, 0), Vector3.BACK, [cow], .09, 1, 600, func(_p: Vector3) -> bool: return false).is_empty())
	for k in 14: r.watch(.1, Vector3(0, 1.6, 0), Vector3.BACK, [cow], .09, 4, 600)
	check("ikinci gözlem sayılır, yeniden haber olmaz", r.seen.cow == [1, 2] and r.news.size() == 1)
	check("yenen mantar yerinden eksilir, zehirli kalır", r.pick("mushroom_pine", "mushroom_pine/3", 2, 600, "Orman") == "Çam mantarı" and r.grown.has("mushroom_pine/3") and r.pick("mushroom_fly", "mushroom_fly/1", 2, 610, "Orman") == "Sinek mantarı" and not r.grown.has("mushroom_fly/1") and r.found.size() == 2)
	check("üç gün sonra yeniden çıkar", r.regrown(1440 + 600 + Leisure.REGROW - 1).is_empty() and r.regrown(1440 + 600 + Leisure.REGROW) == ["mushroom_pine/3"] and r.grown.is_empty())
	var old := ""; for k in Leisure.KEPT + 1: old = r.keep("f%d.jpg" % k, 3, 700 + k, "Kır", "Açık")
	check("albüm dolunca en eski kare yerini bırakır", r.photos.size() == Leisure.KEPT and old == "f0.jpg" and r.photos[0].file == "f1.jpg" and r.caption(r.photos[0]) == "Kır · Gün 3 · 11:41")
	var back := Leisure.new(); back.restore(JSON.parse_string(JSON.stringify(r.snapshot())))
	check("defter kayıttan aynen döner", back.seen == r.seen and back.found == r.found and back.sky == r.sky and back.photos.size() == r.photos.size() and back.diary.size() == r.diary.size() and back.photos[3].file == r.photos[3].file)
	back.restore({seen = {wolf = [1, 1], cow = "x"}, found = {mushroom_gold = 3}, sky = {orion = 1}, photos = [{file = "../a.jpg", day = 1, minutes = 1, place = "x", air = "y"}, 7], diary = [[1, 2, 3], "x"], grown = {a = "b"}})
	check("bozuk kayıt deftere girmez", back.seen.is_empty() and back.found.is_empty() and back.sky.is_empty() and back.photos.is_empty() and back.diary.is_empty() and back.grown.is_empty())
	back.restore(null); check("defteri olmayan eski kayıt boş defterle açılır", back.tally() == "0 hayvan · 0 mantar · 0 takımyıldız · 0 fotoğraf")
	var town: Dictionary = World.t.towns[0]; var camp_: Dictionary = Retreat.list()[0]
	check("yer adı: kasaba, kamp yeri, kır: %s / %s / %s" % [Leisure.where(town.x, town.z), Leisure.where(camp_.x, camp_.z), Leisure.where(900, -1300)], Leisure.where(town.x, town.z) == town.name and Leisure.where(camp_.x, camp_.z) == camp_.name and Leisure.where(900, -1300) != "")
	check("hava sözü", Leisure.air(Vector4(.2, .6, 0, 0), 0, 0, 0) == "Yağmur" and Leisure.air(Vector4(.2, .6, 0, 0), 0, 1, 0) == "Kar" and Leisure.air(Vector4.ZERO, 1, 0, 0) == "Yıldızlı gece" and Leisure.air(Vector4.ZERO, 0, 0, 0) == "Açık" and Leisure.air(Vector4(.9, 0, 0, 0), 0, 0, 0) == "Kapalı")

	# --- The market: a shelf of its own ---
	f.money = 2000; var start := g.place(); await stand(start.x + 3, start.z + 3); check("yaya", g.walker != null)
	# --- Washing the truck: the keg's water, or the lake ---
	for k in 240: # the truck settles on its springs first: the bonnet is offered on a standing truck only
		await wait(1)
		if g.truck.linear_velocity.length() < .05 and k > 20: break
	var hp: Vector3 = c.spot(Cars.at.hood); var out_ := ((hp - g.truck.global_position) * Vector3(1, 0, 1)).normalized(); await stand(hp.x + out_.x * 1.3, hp.z + out_.z * 1.3); g.fx.dirt = .8; await wait(3); look(hp)
	check("kirli araç, su yok: yıkama düğmesi çıkmaz: %s / %s" % [g.aim.get("kind", ""), g.aim.get("x", "")], g.aim.get("kind", "") == "hood" and g.aim.x == "" and absf(c.grime - .8) < .05 and c.wash().begins_with("Yıkamak için su gerek"))
	c.trunk.add("keg"); c.keg = 10.0; look(hp); check("depoda su varken çıkar: %s" % g.aim.get("x", ""), g.aim.get("kind", "") == "hood" and g.aim.x == "Yıka")
	g.press("alt"); check("dört litre gider", absf(c.keg - 6.0) < .01); for k in 200: await wait(1)
	check("kir birkaç saniyede akar: %.2f" % g.fx.dirt, g.fx.dirt > .2 and g.fx.dirt < .36 and g.fx.rinse == 0.0 and l.diary.any(func(e: Array) -> bool: return e[2] == "wash"))
	g.fx.dirt = .05; await wait(3); look(hp); check("temiz araçta düğme yok", g.aim.get("x", "") == "" and c.wash() == "Araç temiz"); c.trunk.remove("keg"); c.keg = 0.0; l.diary.clear()
	check("dürbün alınır: " + f.buy("binoculars", c.bag, c.trunk), c.bag.count("binoculars") == 1 and f.money == 2000 - 540)
	check("ikincisi alınmaz", f.buy("binoculars", c.bag, c.trunk) == "Dürbün zaten var" and f.money == 1460)
	check("fotoğraf makinesi alınır: " + f.buy("camera", c.bag, c.trunk), c.bag.count("camera") == 1 and f.money == 740)
	sheet.close(); sheet.page = "shop"; sheet.tab = 4; sheet.visible = true; sheet.draw_(); await wait(2)
	check("Gezi rafı: iki eşya, ikisi de sende, defter kartı: %s" % outside(), outside() == "" and labels("Dürbün").size() == 1 and labels("Fotoğraf Makinesi").size() == 1 and buttons("Var").size() == 2 and buttons("Bak").size() == 1)
	sheet.tab = 0; sheet.draw_(); await wait(2); check("Raf sekmesi taşmaz, dürbün orada durmaz: %s" % outside(), outside() == "" and labels("Dürbün").is_empty())
	buttons("Gezi")[0].pressed.emit(); await wait(2); buttons("Bak")[0].pressed.emit(); await wait(2)
	check("raftan defterin gözlem yaprağına gidilir", sheet.page == "ways" and sheet.leaf == 2 and labels("Hayvanlar").size() == 1 and labels("?").size() == Leisure.ANIMALS.size() + Leisure.MUSHROOMS.size() + Leisure.SKY.size() and outside() == "")
	sheet.close(); await wait(2)

	# --- Binoculars: up, narrow, far herds are there, down again ---
	var beast: Herds.Beast = g.herds.all.filter(func(b: Herds.Beast) -> bool: return b.kind == "cow")[0]; var from := Vector2.INF
	for a in 24: # a place some sixty metres off from which the land lets the cow be seen
		var p := beast.at + Vector2(sin(a * PI / 12), cos(a * PI / 12)) * 62; var free := World.kind(p.x, p.y) != 6
		for k in range(1, 12): var q := p.lerp(beast.at, k / 12.0); free = free and World.height(q.x, q.y) < lerpf(World.height(p.x, p.y) + 1.7, World.height(beast.at.x, beast.at.y) + .7, k / 12.0) + .3
		if free and not g.ground.hides(Vector3(p.x, World.height(p.x, p.y) + 1.7, p.y), Vector3(beast.at.x, World.height(beast.at.x, beast.at.y) + 1.0, beast.at.y)): from = p; break
	check("ineğin görüldüğü bir yer var", from != Vector2.INF); await stand(from.x, from.y); g.frozen = false
	var wide: float = g.cam.fov; check("dürbün yokken hayvan yazılmaz", l.seen.is_empty() and g.herds.reach == Herds.REACH)
	sheet.close(); for o in main.find_children("*", "", true, false): if o is StoryHud: o.use("binoculars")
	check("çantadan seçilince göze kalkar", l.tool == "glass" and g.herds.reach == Leisure.FAR and g.aim.get("kind", "") == "glass" and g.aim.e == "İndir")
	for k in 40: look(Vector3(beast.at.x, World.height(beast.at.x, beast.at.y) + .7 * beast.size, beast.at.y)); await wait(1)
	check("görüş daralır: %.1f -> %.1f derece" % [wide, g.cam.fov], g.raised == 1.0 and absf(g.cam.fov - rad_to_deg(2 * atan(tan(deg_to_rad(35.0)) / 8))) < .3 and wide > 60)
	for k in 90: look(Vector3(beast.at.x, World.height(beast.at.x, beast.at.y) + .7 * beast.size, beast.at.y)); await wait(1)
	check("inek adı ve uzaklığıyla görünür, deftere yazılır: %s" % [g.seeing], l.seen.has("cow") and g.seeing.get("name", "") == "İnek" and absf(g.seeing.far - 62) < 12)
	var told: int = g.story.news.filter(func(e: Dictionary) -> bool: return e.text == "İnek").size(); for o in main.find_children("*", "", true, false): if o is StoryHud: told += o.queue.filter(func(e: Dictionary) -> bool: return e.text == "İnek").size() + int(o.told.get("text", "") == "İnek")
	check("ekrana bir kez haber düşer, günlüğe bir satır", told == 1 and l.diary.filter(func(e: Array) -> bool: return e[2] == "beast").size() == 1)
	var slow := g.yaw; g.look(Vector2(100, 0), .004); check("dürbünle bakış yavaş döner", absf(absf(g.yaw - slow) - .4 * g.cam.fov / 70.0) < .02)
	g.press("act"); for k in 40: await wait(1)
	check("iner: görüş eski açısına döner, uzak sürüler bırakılır", l.tool == "" and absf(g.cam.fov - wide) < .01 and g.herds.reach == Herds.REACH and g.aim.get("kind", "") != "glass" and g.seeing.is_empty())
	c.hand = {id = "camp_chair"}; g.raise("glass"); check("eli doluyken kalkmaz", l.tool == ""); c.hand = {}
	var wall := [3.0, (from.x + beast.at.x) * .5, World.height((from.x + beast.at.x) * .5, (from.y + beast.at.y) * .5) + 3, (from.y + beast.at.y) * .5, 12.0, 6.0, 12.0, 0.3]; var eye_ := Vector3(from.x, World.height(from.x, from.y) + 1.7, from.y); var cow_ := Vector3(beast.at.x, World.height(beast.at.x, beast.at.y) + 1.0, beast.at.y)
	g.ground.put(wall); check("araya bir ambar girince hayvan görülmez", g.ground.hides(eye_, cow_)); wall[5] = 1.0; wall[2] -= 2.5; g.ground.lift(wall[1], wall[3]); g.ground.put(wall); check("alçak bir çitin üstünden görülür", not g.ground.hides(eye_, cow_)); g.ground.lift(wall[1], wall[3])
	var lot: Dictionary = World.t.lots.filter(func(q: Dictionary) -> bool: return q.h > 4)[0]; var gy: float = World.height(lot.x, lot.z) + 1.6; var across: Vector3 = Vector3(sin(lot.yaw), 0, cos(lot.yaw)) * (float(lot.d) * .5 + 6)
	var glassy: Array = World.t.sites.filter(func(q: Variant) -> bool: return q.id == "greenhouse"); var gb: PackedFloat32Array = glassy[0].buffer if glassy else PackedFloat32Array()
	check("sera da görüşü keser: %d yapı kutusu" % (g.ground.walls.size() / 8), gb.size() >= 16 and g.ground.hides(Vector3(gb[3] - 9, gb[7] + 1.2, gb[11] - 9), Vector3(gb[3] + 9, gb[7] + 1.2, gb[11] + 9)) and g.ground.walls.size() / 8 > 400 and g.ground.walls.size() / 8 < 3000)
	g.ground.walls = PackedFloat32Array(); g.ground.walled = {}; g.ground._walls = false
	var eye0 := Vector3(gb[3] - 150, gb[7] + 1.7, gb[11] - 150) if gb.size() >= 16 else Vector3.ZERO; var far0 := eye0 + Vector3(300, 0, 300)
	var t0 := Time.get_ticks_usec(); g.ground.hides(eye0, far0); var first := Time.get_ticks_usec() - t0
	t0 = Time.get_ticks_usec(); for k in 200: g.ground.hides(eye0 + Vector3(k * .1, 0, 0), far0)
	var each := (Time.get_ticks_usec() - t0) / 200.0
	print("ölçü: görüş hesabı ilk çağrı %.1f ms (%d yapı kutusu kurulur), sonraki her çağrı %.0f µs (424 m bakış)" % [first / 1000.0, g.ground.walls.size() / 8, each])
	check("görüş hesabı bir karenin küçük bir parçasıdır", first < 60000 and each < 4000)
	check("bir evin arkası görülmez; ev bütün bir kutudur", g.ground.hides(Vector3(lot.x, gy, lot.z) - across, Vector3(lot.x, gy, lot.z) + across) and not g.ground.hides(Vector3(lot.x, gy + 40, lot.z) - across, Vector3(lot.x, gy + 40, lot.z) + across))

	# --- The camera ---
	g.raise("camera"); for k in 40: await wait(1)
	check("makine göze kalkar: %.1f derece" % g.cam.fov, l.tool == "camera" and absf(g.cam.fov - Leisure.LENS) < .3 and g.aim.e == "Çek" and g.aim.x == "İndir")
	g.press("act"); check("çekerken ekranın işaretleri karede yok", not g.hud.visible); await wait(6)
	check("kare albüme girer, ekran geri gelir: %s" % [l.photos], l.photos.size() == 1 and g.hud.visible and l.photos[0].place == Leisure.where(g.place().x, g.place().z) and l.photos[0].day == g.day.day and l.diary.any(func(e: Array) -> bool: return e[2] == "photo"))
	g.press("act"); await wait(6); check("art arda basınca tek kare", l.photos.size() == 1)
	g.press("alt"); for k in 40: await wait(1)
	check("ikinci düğme indirir", l.tool == "" and absf(g.cam.fov - wide) < .01)
	await page(3); check("albüm yaprağı: kare yerinde, taşma yok: %s" % outside(), outside() == "" and labels(l.photos[0].place).size() == 1 and buttons("Bak").size() == 1)
	buttons("Bak")[0].pressed.emit(); await wait(2); check("kareye yakından bakılır", sheet.big == 0 and buttons("Albüme dön").size() == 1 and buttons("Sil").size() == 1 and outside() == "")
	buttons("Albüme dön")[0].pressed.emit(); await wait(2); check("albüme dönülür", sheet.big == -1); sheet.close(); await wait(2)

	# --- The stars: one batch of cards on clear nights; a shape is read by resting the eye on it ---
	var view: LeisureView = g.hud.free_time; var total := 0; for s: Dictionary in Leisure.SKY: total += s.stars.size()
	sky(0, 0); hour(13); await wait(4); check("gündüz yıldız çizilmez", not view.stars.visible and view.stars.multimesh.instance_count == total)
	hour(23.5); await wait(4); check("açık gecede tek çizimle çizilir: %d yıldız" % total, view.stars.visible and g.day.state.night > .9)
	sky(.9, 0); await wait(4); check("kapalı gecede çizilmez", not view.stars.visible); sky(0, 0); await wait(2)
	var hook: Dictionary = Leisure.SKY[4]; g.frozen = false
	for k in 30: face(Leisure.dir(hook.az, hook.alt)); await wait(1)
	check("göze gelen şekil çizilmeye başlar: %s" % [g.reading.get("t", -1.0)], g.reading.get("of", {}).get("id", "") == "kanca")
	for k in 90: face(Leisure.dir(hook.az, hook.alt)); await wait(1)
	check("Kanca bulunur, günlüğe geçer", l.sky.has("kanca") and l.diary.any(func(e: Array) -> bool: return e[2] == "star") and g.reading.known)
	g.raise("glass")
	for k in 60: face(Leisure.dir(hook.az, hook.alt)); await wait(1)
	check("dürbünle şekil okunmaz, çizgisi de kalmaz: %s %.2f" % [l.tool, view.drawn], l.tool == "glass" and g.reading.is_empty() and view.drawn == 0.0)
	g.lower(); await wait(2)
	face(Vector3(0, 0, 1)); await wait(4); check("ufka bakınca hiçbiri okunmaz", g.reading.is_empty())
	sky(0, 0); hour(11); await wait(4)

	# --- Mushrooms: where they grow ---
	var pine := mushrooms("mushroom_pine"); var field := mushrooms("mushroom_field"); var fly := mushrooms("mushroom_fly")
	check("haritada mantar var: çam %d, çayır %d, sinek %d" % [pine.size(), field.size(), fly.size()], pine.size() > 300 and field.size() > 40 and fly.size() > 150)
	var wrong := []; for s: Dictionary in pine + field + fly: if not World.kind(s.x, s.z) in ([5] if s.id == "mushroom_field" else [2, 3, 5]) or World.water_level(s.x, s.z) > s.y or absf(s.y - World.height(s.x, s.z)) > .12: wrong.append("%s %.1f %.1f zemin %d su %.2f y %.2f/%.2f" % [s.id, s.x, s.z, World.kind(s.x, s.z), World.water_level(s.x, s.z), s.y, World.height(s.x, s.z)])
	check("hiçbiri yolda, suda ya da havada değil: %s" % [wrong], wrong.is_empty())
	var lone := 0; for i in range(0, pine.size(), maxi(1, pine.size() / 60)): if c.things.near(pine[i].x, pine[i].z, 2.4, ["spruce", "fir", "scots_pine"]).is_empty(): lone += 1
	var bare := 0; for i in range(0, fly.size(), maxi(1, fly.size() / 60)): if c.things.near(fly[i].x, fly[i].z, 2.4, ["birch", "birch_bent", "spruce"]).is_empty(): bare += 1
	var herd := 0; for s: Dictionary in field: if not g.herds.all.any(func(b: Herds.Beast) -> bool: return b.kind != "reindeer" and b.spots.any(func(p: Vector2) -> bool: return p.distance_to(Vector2(s.x, s.z)) < 10)): herd += 1
	check("çam mantarı iğne yapraklının, sinek mantarı huşun ya da ladinin dibinde, çayır mantarı otlakta: %d %d %d" % [lone, bare, herd], lone == 0 and bare == 0 and herd == 0)
	check("üçünün de modeli var, hiçbiri çarpmaz", ["mushroom_pine", "mushroom_field", "mushroom_fly"].all(func(id: String) -> bool: return g.scenery.shapes.has(id)) and not c.blocked(pine[0].x, pine[0].z, .2))
	var f0: Dictionary = field[0]; var rug := Things.piece("camp_rug", f0.x + .3, f0.y, f0.z, .7, Vector3(1.8, .05, 1.2)); c.things.put(rug)
	var kept := field.filter(func(s: Dictionary) -> bool: return Vector2(s.x - f0.x, s.z - f0.z).length() > 2.5).size(); var left := mushrooms("mushroom_field")
	check("kilimin altındaki mantar görünmez, yanındakiler durur: %d / %d" % [left.size(), field.size()], not left.any(func(s: Dictionary) -> bool: return s.key == f0.key) and left.size() >= kept and c.things.taken.get(f0.key) is String)
	c._bare(f0.key, false); check("yeniden çıkma günü gelse de kilimin altından çıkmaz", c.things.taken.has(f0.key))
	c.things.take(rug); check("kilim kalkınca mantar yerindedir", mushrooms("mushroom_field").size() == field.size() and not c.things.taken.has(f0.key))
	var m: Dictionary = pine[0]; await stand(m.x + .9, m.z + .9); look(Vector3(m.x, m.y + m.h * .5, m.z))
	check("bilinmeyen mantar adını söylemez: %s / %s" % [g.aim.get("name", ""), g.aim.get("e", "")], g.aim.get("kind", "") == "mushroom" and g.aim.name == "Mantar" and g.aim.e == "Topla")
	g.act(); await wait(3); look(Vector3(m.x, m.y + m.h * .5, m.z))
	check("toplanır: çantaya girer, yerinde kalmaz, deftere yazılır", c.bag.count("mushroom") == 1 and l.found.get("mushroom_pine", 0) == 1 and l.grown.has(m.key) and g.aim.get("site", {}).get("key", "") != m.key and not mushrooms("mushroom_pine").any(func(s: Dictionary) -> bool: return s.key == m.key))
	var red: Dictionary = fly[0]; await stand(red.x + .9, red.z + .9); look(Vector3(red.x, red.y + red.h * .5, red.z)); check("kırmızı olana önce bakılır", g.aim.get("kind", "") == "mushroom" and g.aim.e == "Bak")
	g.act(); await wait(3); look(Vector3(red.x, red.y + red.h * .5, red.z))
	check("zehirli olan toplanmaz, yerinde kalır, adı öğrenilir: %s" % g.aim.get("name", ""), c.bag.count("mushroom") == 1 and l.found.has("mushroom_fly") and not l.grown.has(red.key) and g.aim.get("name", "") == "Sinek mantarı · zehirli" and g.aim.e == "")
	var now := (g.day.day - 1) * 1440 + g.day.minutes; c.regrow(l.regrown(now + 100)); check("üç gün dolmadan çıkmaz", l.grown.has(m.key))
	c.regrow(l.regrown(now + Leisure.REGROW + 1)); check("üç gün sonra yerinde yeniden çıkar", not l.grown.has(m.key) and mushrooms("mushroom_pine").any(func(s: Dictionary) -> bool: return s.key == m.key))
	# --- The pan ---
	check("tarif ilk yenir mantarla öğrenilir", Kitchen.shown(c, "saute") and Kitchen.shown(c, "tea") and not Kitchen.shown(Camp.new(c.things, c.needs, c.truck), "saute"))
	c.bag.add("mushroom", 2); c.galley.add("pan"); var heat := {x = g.place().x, z = g.place().z, lit = true, id = "camp_stove"}
	check("mantar sote: üç mantar ve tava ister", Kitchen.MENU.has("saute") and Kitchen.GOOD.has("saute") and Kitchen.takes("saute").contains("3 mantar"))
	var box := {id = "cooler", x = g.place().x, z = g.place().z, lit = false}; c.kit.append(box) # the kitchen box is at hand
	check("üç mantarla pişer: " + Kitchen.lacks(c, "saute", heat), Kitchen.at_hand(c) and Kitchen.lacks(c, "saute", heat) == ""); var said := Kitchen.start(c, "saute", heat)
	check("mantar çantadan gider: " + said, said == "Mantar sote ocakta" and c.bag.count("mushroom") == 0 and heat.has("brew") and heat.brew.of == "saute")
	check("mantarsız pişmez: " + Kitchen.lacks(c, "saute", {lit = true}), Kitchen.lacks(c, "saute", {lit = true}) == "3 mantar gerek"); 
	sheet.close(); sheet.heat = heat; sheet.page = "kitchen"; sheet.visible = true; sheet.draw_(); await wait(2); var put := buttons("Koy"); var off: Button = buttons("Söndür")[0]
	check("mutfak penceresinde onuncu tarif: %d, taşma ve üst üste binme yok: %s" % [put.size(), outside()], put.size() == 10 and labels("Mantar sote").size() == 1 and outside() == "" and put.all(func(b: Button) -> bool: return b.get_global_rect().end.y + 10 <= off.get_global_rect().position.y) and off.get_global_rect().end.y < labels(Kitchen.shelf(c))[0].get_global_rect().position.y + 4)
	sheet.close(); await wait(2); heat.erase("brew"); c.kit.erase(box)

	# --- Rain in the keg ---
	var p := g.place(); var keg := {id = "water_keg", x = p.x + 2, z = p.z, y = p.y, lit = false}; c.kit.append(keg); c.keg = 0.0; c.rain = 0.0; c._catch(10)
	check("yağmur yokken depo dolmaz", c.keg == 0.0 and not c.catching)
	c.rain = .8; c.snowy = 0.0; c.messages.clear(); c._catch(10); check("yağmurda açıktaki depo dolar: %.2f L" % c.keg, absf(c.keg - .8 * 10 * Camp.CATCH[0]) < .001 and c.catching and c.messages.size() == 1)
	c._catch(10); check("haber bir kez verilir", c.messages.size() == 1)
	c.snowy = 1.0; var was := c.keg; c._catch(10); check("karda dolmaz", c.keg == was)
	c.snowy = 0.0; c.keg = Camp.WATER.keg - .01; c.catching = true; c._catch(10); check("dolunca durur ve söyler", c.keg == Camp.WATER.keg and c.messages.any(func(s: String) -> bool: return s.contains("doldu")) and l.diary.any(func(e: Array) -> bool: return e[2] == "rain"))
	check("tentenin ucunda dört kat çabuk", Camp.CATCH[1] == Camp.CATCH[0] * 4); c.kit.erase(keg); c.rain = 0.0; c.keg = 3.0

	# --- The notebook: its leaves, and what a save keeps ---
	await page(1); check("günlük yaprağı: satırlar yerinde: %s" % outside(), outside() == "" and labels("İnek gözledin").size() == 1 and labels("Kanca takımyıldızını buldun").size() == 1)
	await page(2); check("gözlem yaprağı: bilinenler adıyla: %s" % outside(), outside() == "" and labels("İnek").size() == 1 and labels("Çam mantarı").size() == 1 and labels("Sinek mantarı").size() == 1 and labels("Kanca").size() == 1 and labels("?").size() == 3 + 1 + 6)
	await page(0); check("yollar yaprağı yerinde", Camping.WAYS.all(func(w: Dictionary) -> bool: return labels(w.name).size() == 1) and buttons("Günlük").size() == 1 and outside() == "")
	buttons("Albüm")[0].pressed.emit(); await wait(2); check("yapraklar arasında geçilir", sheet.leaf == 3); sheet.close(); await wait(2)
	var m2: Dictionary = mushrooms("mushroom_pine")[1]; c.gather(m2); var tally := l.tally(); SaveGame.store(g)
	main.free(); await wait(3); await boot(); await wait(20)
	check("defter kayıttan döner: %s" % l.tally(), l.tally() == tally and l.seen.has("cow") and l.sky.has("kanca") and l.found.size() == 2 and l.photos.size() == 1 and l.diary.size() >= 4)
	check("toplanan mantar yüklemeden sonra da yerinde yok, dürbün çantada", l.grown.has(m2.key) and not mushrooms("mushroom_pine").any(func(s: Dictionary) -> bool: return s.key == m2.key) and c.bag.count("binoculars") == 1 and c.bag.count("camera") == 1)
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); d.erase("leisure"); var file := FileAccess.open(SaveGame.FILE, FileAccess.WRITE); file.store_string(JSON.stringify(d)); file.close()
	main.free(); await wait(3); await boot(); await wait(20)
	check("defteri olmayan eski kayıt açılır, mantarlar yerinde", l.tally() == "0 hayvan · 0 mantar · 0 takımyıldız · 0 fotoğraf" and mushrooms("mushroom_pine").any(func(s: Dictionary) -> bool: return s.key == m2.key) and c.bag.count("binoculars") == 1)
	print("serbest zaman: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
