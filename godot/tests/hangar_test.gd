extends Node
## The hangar and its book in a game that already has the truck: doors that hold and let through, the roof, the pages
## with keys, a finger and a controller, fetching the truck, the tune that is never the same twice, and the save.
## godot --headless --path godot --fixed-fps 60 res://tests/hangar_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var h: Hangar; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func gate() -> int:
	var p := h.at(0, 2, Hangar.OUT); var q := PhysicsShapeQueryParameters3D.new(); var s := BoxShape3D.new(); s.size = Vector3(1, 1, .1); q.shape = s; q.transform = Transform3D(Basis(Vector3.UP, h.site.yaw), p); return g.get_world_3d().direct_space_state.intersect_shape(q, 8).size()
func go(p: Vector3, to: Vector3) -> void:
	if g.walker: g.leave_walk()
	g.stand(Vector3(p.x, World.height(p.x, p.z) + .1, p.z), 0); await wait(8); var d := to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g.eye_next = g.walker.eye(); g._aim()
func touch(b: Catalogue, x0: float, x1: float) -> void: # a finger over the page, slow enough to be a drag
	var y := b.size.y * .5; var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = true; e.position = Vector2(x0, y); b._gui_input(e) # Godot hands a finger on as a mouse
	for i in 12: var d := InputEventMouseMotion.new(); d.position = Vector2(lerpf(x0, x1, (i + 1) / 12.0), y); b._gui_input(d); await wait(2)
	e = InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.position = Vector2(x1, y); await wait(20); b._gui_input(e); await wait(130)

func tap(b: Catalogue, u: float, v: float, page: int, then := 130) -> void: # a point of a page, found on the screen
	var w := b._spot(u, v, page); var at := b.eye.unproject_position(w) / Vector2(b.view.size) * b.size
	for down in [true, false]: var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = down; e.position = at; b._gui_input(e)
	await wait(then)
func enter() -> void: await go(h.at(Hangar.DESK.x - .1, 0, Hangar.DESK.z + 1.25), h.at(Hangar.DESK.x, Hangar.DESK.y, Hangar.DESK.z))

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; h = c.hangar; await wait(5)
	var l := main.find_children("*", "", true, false); for o in l: if o is Menu: o.close()
	var b: Catalogue = l.filter(func(o: Node) -> bool: return o is Catalogue)[0]; var joy: Joy = l.filter(func(o: Node) -> bool: return o is Joy)[0]
	check("hangar var", not h.site.is_empty() and h.has("wildter")); check("prolog dışında", not Prologue.on(g)); await go(h.at(1.4, 0, Hangar.OUT + 1.6), h.at(1.4, 1.5, Hangar.OUT)); await wait(40); g._aim(); check("kapalı", gate() >= 1 and h.open == 0)
	check("kapı %s" % [g.aim], g.aim.get("kind", "") == "hangar" and g.aim.e == "Aç"); g.act(); await wait(230); check("açıldı", h.open == 1.0 and gate() == 0); check("çatı", c.roofed(h.at(0, 0, 0).x, h.at(0, 0, 0).z) and not c.roofed(h.at(0, 0, 12).x, h.at(0, 0, 12).z))
	await go(h.at(0, 0, Hangar.OUT + 2), h.at(0, 1.5, 0)); g.stick = Vector2(0, -1); await wait(130); g.stick = Vector2.ZERO; var p := h.inside(g.walker.global_position.x, g.walker.global_position.z); check("içeri yürünür %s" % p, p.y < 6)
	var kept: Variant = JSON.parse_string(JSON.stringify(h.snapshot())); h.put(0); await wait(3); check("kapandı", gate() >= 1); h.restore(kept); await wait(3); check("kayıttan açık", h.open == 1.0 and gate() == 0); h.restore("x"); check("bozuk kayıt", h.has("wildter")); h.restore({owned = [1, {}, "wildter"], open = "a"}); check("bozuk liste", h.owned == ["wildter"])
	# The book: keys, a finger, a controller.
	await go(h.at(Hangar.DESK.x - .1, 0, Hangar.DESK.z + 1.25), h.at(Hangar.DESK.x, Hangar.DESK.y, Hangar.DESK.z)); check("katalog", g.aim.get("kind", "") == "catalogue"); g.act(); await wait(60); check("açık", b.pic.visible and g.frozen and b.spread == 0); check("Hangara getir", b.buys[0].visible and b.buys[0].text == "Hangara getir")
	b._go(-1); await wait(5); check("baştan geri gidilmez", b.way == 0); await touch(b, b.size.x * .8, b.size.x * .15); check("parmakla ileri %d" % b.spread, b.spread == 1); await touch(b, b.size.x * .8, b.size.x * .74); check("az çekince geri düşer %d" % b.spread, b.spread == 1 and b.way == 0)
	await touch(b, b.size.x * .2, b.size.x * .85); check("parmakla geri %d" % b.spread, b.spread == 0); check("kol", joy._in_window(b, JOY_BUTTON_DPAD_RIGHT)); await wait(130); check("kolla ileri", b.spread == 1); check("içindekiler", b.spread == Catalogue.CONTENTS and not b.buys[0].visible and not b.buys[1].visible and not b.names.visible)
	for k in 3: b._go(1); await wait(130)
	check("üç sayfa ileri", b.spread == 4)
	joy._in_window(b, JOY_BUTTON_Y); await wait(130); check("kolla içindekiler", b.spread == Catalogue.CONTENTS)
	# A name in the contents opens its page; every vehicle has a page, a price and a model, and every row leads to one.
	var rows := {}
	for r in Catalogue.BOOK.index: rows[Catalogue.who(int(r[5]))] = r
	check("içindekilerde 50 araç %d" % rows.size(), rows.size() == 50 and not rows.has(""))
	for id: String in Cars.table(): check("sayfası " + id, Catalogue.who(Catalogue.place_of(id)) == id and int(Cars.of(id).price) > 0 and ResourceLoader.exists("res://world/cars/%s.res" % id) and (Cars.of(id).voice[0] == "" or ResourceLoader.exists("res://world/voices/%s.res" % Cars.of(id).voice[0])))
	var r: Array = rows["36"]; await tap(b, (r[1] + r[3]) * .5, (r[2] + r[4]) * .5, int(r[0]) % 2); check("ada dokununca sayfası", b.spread == Catalogue.place_of("36") / 2)
	b._open_at(Catalogue.SPREADS - 1); await wait(130)
	check("son sayfa %d" % b.spread, b.spread == Catalogue.SPREADS - 1); check("bellekte az sayfa %d" % b.pages.size(), b.pages.size() <= 4); joy._in_window(b, JOY_BUTTON_B); await wait(70); check("kapandı", not b.visible and not g.frozen and b.pages.is_empty() and main.hud.visible)
	# Fetched: the truck stands in the bay whatever became of it.
	b.open(); await wait(60); b.take(); await wait(60); p = h.inside(g.truck.global_position.x, g.truck.global_position.z); check("getirildi %s" % p, absf(p.x) < .5 and absf(p.y - Hangar.BAY.y) < .8 and g.cinema.on); g.cinema.skip(); g.cinema.clock = 1; g.cinema.skip(); await wait(60); check("film biter", not g.cinema.on and g.walker != null)
	# Bought: too little money, enough of it on the right page, then driven, saved, and the first one fetched back.
	var id := "03"; var s := Catalogue.place_of(id); var price := int(Cars.of(id).price); await enter(); b.open(); await wait(60); g.freight.money = price - 1; b._open_at(s / 2); await wait(130)
	check("para yetmez " + b.buys[s % 2].text, b.buys[s % 2].visible and b.buys[s % 2].disabled and "eksik" in b.buys[s % 2].text); b.take(s % 2); await wait(5); check("parasız olmaz", b.sign_ < 0 and not h.has(id))
	g.freight.money = price + 25; b._buttons(); check("Al " + b.buys[s % 2].text, not b.buys[s % 2].disabled and b.buys[s % 2].text.begins_with("Al")); var box := Catalogue._box(s); await tap(b, box.x, box.y, s % 2, 70); check("kalem gelir", b.sign_ > 0 and b.side == s % 2)
	await wait(300); check("alındı, kalan %d" % g.freight.money, h.has(id) and g.freight.money == 25); g.cinema.skip(); g.cinema.clock = 1; g.cinema.skip(); await wait(60); check("yeni araç %s" % g.truck.id, g.truck.id == id and not b.visible and not g.cinema.on)
	check("sesi %s" % g.sound.family, g.sound.family == Cars.of(id).voice[0] and (g.sound.engine.size() >= 16 or g.sound.family == "")); p = h.inside(g.truck.global_position.x, g.truck.global_position.z); check("yerinde %s" % p, absf(p.x) < .5 and absf(p.y) < 3)
	SaveGame.store(g); var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); g.change("wildter"); h.owned.assign(["wildter"]); check("kayıt okunur", SaveGame.load_into(g)); await wait(5); check("kayıttan aynı araç %s %s" % [g.truck.id, h.owned], g.truck.id == id and h.has(id) and h.has("wildter")); check("para kaldı", g.freight.money == 25)
	await enter(); b.open(); await wait(60); check("ilk araç geri istenir", b.buys[0].visible and b.buys[0].text == "Hangara getir"); b.take(0); await wait(60); g.cinema.skip(); g.cinema.clock = 1; g.cinema.skip(); await wait(60); check("Wildter geldi %s" % g.truck.id, g.truck.id == "wildter" and g.sound.family == "" and h.has(id))
	# The tunes.
	var heard := {}; var was := -1; var twice := false
	for k in 120: g.sound.cheer(); twice = twice or g.sound.cheered == was; was = g.sound.cheered; heard[was] = true
	check("ezgiler %d" % heard.size(), heard.size() == 6 and g.sound.clips.cheer0 is AudioStreamOggVorbis and not twice)
	print("hangar: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
