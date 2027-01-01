extends Node
## Puts a finger on every control and checks what the game does:
## godot --headless --path godot res://tests/hud_test.tscn
var bad := 0; var n := 0
var main: Node3D; var hud: Hud; var game: Game

func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)

func finger(at: Vector2, down: bool, i := 0) -> void:
	var e := InputEventScreenTouch.new(); e.index = i; e.position = at; e.pressed = down; Input.parse_input_event(e.xformed_by(get_viewport().get_final_transform())); Input.flush_buffered_events()
func pull(at: Vector2, by: Vector2, i := 0) -> void:
	var e := InputEventScreenDrag.new(); e.index = i; e.position = at; e.relative = by; Input.parse_input_event(e.xformed_by(get_viewport().get_final_transform())); Input.flush_buffered_events()
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func real(ms: int) -> void: # what the game times by the clock on the wall (the report, the touch that opened the map): frames alone pass in no time on a fast machine
	var till := Time.get_ticks_msec() + ms
	while Time.get_ticks_msec() < till: await wait(1)
func mid(p: String) -> Vector2: return hud.pads[p].position + hud.pads[p].size * .5
func tap(p: String) -> void: finger(mid(p), true); await wait(2); finger(mid(p), false); await wait(2)
func button(menu: Menu, text: String) -> void:
	for b in menu.body.find_children("*", "Button", true, false):
		if b.text.strip_edges() == text: b.pressed.emit(); await wait(2); return
	check("düğme yok: " + text, false)

func draft_report(menu: Menu, v: bool) -> void: menu.draft.report = v; menu.apply()

func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); Prefs.file = ConfigFile.new() # start from defaults, whatever this machine has saved
	main = load("res://main.tscn").instantiate(); add_child(main); hud = main.hud; game = main.game; await wait(5); var first: Menu; for o in main.find_children("*", "", true, false): if o is Menu: first = o
	check("ana menüyle açılır", first.visible and first.page == "main" and not hud.visible and game.frozen); await button(first, "Ayarlar"); first.back_key(); check("ayardan ana menüye döner", first.page == "main"); await button(first, "Oyuna başla"); await wait(6); check("prolog araçsız başlar", Prologue.on(game) and game.cinema.on and not game.near_truck())
	game.cinema.skip(); game.cinema.clock = 1; game.cinema.skip(); await wait(60); game.camp.hangar.own("wildter"); game.story.start("camligol"); game.leave_walk(); game.reset(Vector3(NAN, 0, 0)); game.go_home(); await wait(20) # past the prologue (prologue_test.gd)
	check("oyun başlar", hud.visible and not game.frozen)
	check("kampta yaya başlar", game.walker != null and game.phase == "OFF" and game.near_truck()); await tap("enter"); await wait(130); check("binince motor çalışır", game.walker == null and game.phase == "RUNNING")
	game.reset(Vector3(-17.3, 0, -93)); await wait(60)
	for size in [Vector2(1600, 720), Vector2(1280, 720), Vector2(1707, 720)]:
		get_window().content_scale_size = size; await wait(2); var screen := Rect2(Vector2.ZERO, hud.get_viewport_rect().size); var seen := hud.pads.values().filter(func(p: Control) -> bool: return p.visible)
		for p: Hud.Pad in seen:
			check("%s ekran dışında" % p.name_, screen.encloses(p.get_rect()))
			for q: Hud.Pad in seen: if p != q: check("%s ile %s çakışıyor" % [p.name_, q.name_], not p.get_rect().intersects(q.get_rect()))
	get_window().content_scale_size = Vector2(1600, 720); await wait(2)
	for m in ["2H", "4L", "4H"]: await tap(m); check("çekiş " + m, game.truck.box.mode == m)
	# R is a place of the same lever: no second press to leave it, and the knob keeps inside its gate.
	await tap("reverse"); check("R seçilir", game.reverse and game.lever() == "reverse"); await tap("reverse"); check("R'de kalır", game.reverse); await get_tree().create_timer(.8).timeout; check("topuz R'de %s" % hud.gate.knob, hud.gate.knob.distance_to(Gate.AT.reverse) < 1 and hud.gate.home)
	await tap("4L"); check("R'den çıkar", not game.reverse and game.truck.box.mode == "4L"); await get_tree().create_timer(.8).timeout; check("topuz 4L'de", hud.gate.knob.distance_to(Gate.AT["4L"]) < 1)
	finger(mid("4L"), true); await wait(2); pull(mid("4H"), mid("4H") - mid("4L")); pull(mid("reverse"), mid("reverse") - mid("4H")); await wait(2); finger(mid("reverse"), false); await wait(2); check("kol sürüklenir", game.reverse); await tap("4H"); check("4H", not game.reverse and game.truck.box.mode == "4H")
	for a in Gate.AT: for b in Gate.AT: for q in Gate.path(Gate.AT[a], b): check("yol kapının içinde %s %s" % [a, b], Geometry2D.is_point_in_polygon(q, hud.gate.shape))
	await tap("cam"); check("kamera", game.mode == 1); await tap("cam"); await tap("cam"); check("kamera başa döner", game.mode == 0)
	await tap("lights"); check("far", game.lamps_on()); await tap("lights"); check("far kapanır", not game.lamps_on())
	var brake: bool = game.truck.handbrake; await tap("park"); check("el freni", game.truck.handbrake != brake)
	if game.truck.handbrake: await tap("park")
	finger(mid("gas"), true); await wait(150); check("gaz: %.1f" % game.truck.speed, game.truck.speed > 2); finger(mid("gas"), false)
	finger(mid("brake"), true); await wait(150); check("fren: %.1f" % game.truck.speed, absf(game.truck.speed) < .3); finger(mid("brake"), false)
	await tap("reverse"); finger(mid("gas"), true); await wait(150); check("geri: %.1f" % game.truck.speed, game.truck.speed < -.8); finger(mid("gas"), false); await tap("4H")
	finger(mid("brake"), true); await wait(150); finger(mid("brake"), false)
	var c := hud.wheel.position + hud.wheel.size * .5; var r := hud.wheel.size.x * .42; finger(c + Vector2(0, -r), true); var was := c + Vector2(0, -r)
	for k in 18: var p := c + Vector2.from_angle(-PI / 2 + (k + 1) * .15) * r; pull(p, p - was); was = p
	await wait(2); check("direksiyon sağa: %.2f" % game.wheel, game.wheel < -.2); finger(was, false); await wait(2); check("direksiyon bırakılır", is_nan(game.wheel))
	await tap("ignition"); await wait(40); check("kontak kapanır", game.phase == "OFF"); await tap("ignition"); await wait(130); check("motor çalışır", game.phase == "RUNNING")
	await tap("seat"); await wait(5); check("araçtan iner", game.walker != null and hud.walking); check("araca bin düğmesi", hud.pads.enter.visible)
	for size in [Vector2(1600, 720), Vector2(1280, 720)]:
		get_window().content_scale_size = size; await wait(2); var box := hud.story.goal_box(); check("görev satırı var: " + hud.story.text, hud.story.text != "" and hud.story.goal.visible); for p: Hud.Pad in hud.pads.values(): if p.visible: check("görev satırı %s ile çakışıyor" % p.name_, not p.get_rect().intersects(box))
		check("ihtiyaçlar haritanın altında", not hud.bars.get_rect().intersects(hud.map.get_rect()) and not hud.bars.get_rect().intersects(Rect2(hud.knob.position, hud.knob.size)))
	get_window().content_scale_size = Vector2(1600, 720); await wait(2)
	# Every sign that lies straight on the picture has a dark edge, or it is lost against the sun.
	for q in ["pause", "seat", "ignition", "cam", "lights", "torch", "bag", "quests"]:
		var im := (Ui.icon(hud.pads[q].name_, 57, 2.2, "#fff", true) as ImageTexture).get_image(); var dark := 0; var pale := 0
		for y in im.get_height(): for x in im.get_width(): var dot := im.get_pixel(x, y); dark += int(dot.a > .4 and dot.v < .2); pale += int(dot.a > .8 and dot.v > .9)
		check("%s simgesinin koyu kenarı var: %d koyu, %d açık" % [q, dark, pale], dark > 150 and pale > 100)
	await tap("bag"); check("çanta şeridi açılır", hud.story.strip.visible and not hud.knob.visible); var had := game.camp.can; await wait(20); var cell := hud.story._cell(); finger(Vector2(hud.story.size.x * .5 - cell * hud.story.ids.size() * .5 + cell * (hud.story.ids.find("can") + .5), hud.story.size.y - 110), true); await wait(2); check("şeritten su içilir", game.camp.can < had); await tap("bag"); check("şerit kapanır", not hud.story.strip.visible and hud.knob.visible)
	await tap("quests"); check("görev listesi açılır", hud.story.list.visible); finger(Vector2(400, 400), true); finger(Vector2(400, 400), false); await wait(2); check("dokununca kapanır", not hud.story.list.visible); var gb := hud.story.goal_box().get_center(); finger(gb, true); finger(gb, false); await wait(2); check("satırdan da açılır", hud.story.list.visible); hud.story.show_list(false); await wait(2)
	var from := game.walker.global_position; var k := hud.knob.position + hud.knob.size * .5; await tap("run"); check("koş", game.sprint)
	finger(k, true); pull(k + Vector2(0, -70), Vector2(0, -70)); await wait(50); check("yürür: %.1f m" % from.distance_to(game.walker.global_position), from.distance_to(game.walker.global_position) > 1.5); finger(k, false)
	var y := game.yaw; finger(Vector2(900, 300), true); pull(Vector2(960, 300), Vector2(60, 0)); await wait(2); check("bakar", game.yaw != y); finger(Vector2(960, 300), false)
	finger(mid("jump"), true); await wait(5); check("zıplar", not game.walker.grounded); finger(mid("jump"), false); await wait(60)
	game.walker.global_position = from; await wait(5); await tap("enter"); check("araca biner", game.walker == null)
	await tap("pause"); await get_tree().create_timer(.3).timeout; var menu: Menu = main.find_children("*", "Menu", true, false)[0] if main.find_children("*", "Menu", true, false) else null
	if not menu: for o in main.find_children("*", "", true, false): if o is Menu: menu = o
	check("menü açılır", menu.visible and game.frozen)
	check("varsayılan tam çözünürlük", Quality.lines == 0 and is_equal_approx(get_viewport().scaling_3d_scale, 1.0))
	check("2K ekran seçenekleri", Quality.resolutions(1440) == [[720, "720p"], [1080, "1080p"], [0, "2K"]] and Quality.resolutions(1080) == [[720, "720p"], [0, "1080p"]] and Quality.resolutions(2160) == [[720, "720p"], [1080, "1080p"], [1440, "2K"], [0, "Tam"]])
	await button(menu, "Ayarlar"); await button(menu, "Orta"); check("uygulanmadan değişmez", Quality.name_ != "medium" or menu.draft.quality == "medium"); await button(menu, "30"); await button(menu, "Uygula"); check("görüntü ayarı", Quality.name_ == "medium" and Quality.fps == 30 and Quality.lines == 0 and Prefs.read("preset", "video") == "medium")
	Quality.lines = 1080; check("1080p ölçeği", is_equal_approx(Quality.scale_3d(1440), .75) and is_equal_approx(Quality.scale_3d(1080), 1.0)); Quality.lines = 720; check("720p ölçeği", is_equal_approx(Quality.scale_3d(1440), .5)); Quality.lines = 0
	await button(menu, "Oyun"); await button(menu, "40 dk"); await button(menu, "Uygula"); check("gün süresi", is_equal_approx(game.day.speed, .6))
	# The report: switched on in the settings, it fills while the game runs and comes out as one JSON file.
	var rp: Report = menu.report; check("rapor kapalı başlar", not rp.on); draft_report(menu, true); await wait(2); check("rapor açılır", rp.on); menu.close(); rp._sum = 9; await real(2400)
	rp._jolt(80, 1, 1); var told := rp.whole(); var line_: Dictionary = told.satirlar[0] if told.satirlar else {}; check("rapor satırı", line_.get("fps", 0) > 0 and line_.has("cizim") and line_.has("nerede") and line_.has("ayar")); check("ayar özeti", told.ayarlar.size() == 1 and told.ayarlar[0].fps_dusuk1 <= told.ayarlar[0].fps_ortalama * 1.05 and told.takilmalar.size() >= 1)
	# Why a frame was late, in words: once for real, then every kind by its figures.
	rp.calm = 5; await get_tree().process_frame; Lap.start(); OS.delay_msec(130); Lap.mark("deneme işi"); await wait(3)
	check("takılmanın nedeni: " + rp.why, rp.why.contains("deneme işi") and told.has("dusme_nedenleri") and rp.blame().any(func(d_: Dictionary) -> bool: return d_.neden == "oyun: deneme işi" and d_.en_uzun_ms > 120) and rp.jolts.any(func(d_: Dictionary) -> bool: return d_.neden.contains("deneme işi") and d_.oyun_ms > 120))
	var kept := [Lap.frame.duplicate(), Lap.step.duplicate()]; Lap.clear(); Lap.frame["kayık"] = 41000; Lap.step["kamp"] = 21000
	for q_ in [[[60, 45, 2, 2, 10, 0, 16.7, 0], "oyun: kayık"], [[40, 3, 25, 2, 10, 0, 16.7, 0], "fizik: kamp"], [[60, 3, 55, 1, 1, 0, 16.7, 0], "fizik: çarpışma motoru"], [[34, 4, 3, 2, 30, 0, 16.7, 1], "ekran kartı yetişemedi"], [[34, 4, 3, 2, 30, 0, 16.7, 2], "ekran kartı yetişemedi (telefon sıcak)"], [[90, 4, 3, 2, 9, 3, 16.7, 0], "yeni gölgelendirici derlendi"], [[50, 4, 3, 2, 9, 0, 16.7, 0], "sistem ya da ekran bekletti"]]:
		check("neden: " + q_[1], Report.reason.callv(q_[0])[0] == q_[1])
	Lap.frame = kept[0]; Lap.step = kept[1]
	var tour: Tour = menu.tour; tour.rest = 1; tour.take = 1; var seen_ := func() -> Array: return tour.layers().map(func(l: Array) -> Array: return l[1].map(func(n: Node) -> bool: return n.visible))
	var was_: Array = seen_.call(); tour.start(); await wait(4); check("tur bir katmanı söndürür, dünya durur", tour.busy and game.frozen); while tour.busy: await wait(1)
	check("tur bütün katmanları ölçer ve her şeyi geri verir", rp.layers.size() == 1 and rp.layers[0].katmanlar.size() == 15 and not game.frozen and not rp.touring and Engine.max_fps == Quality.fps and seen_.call().map(func(l: Array) -> int: return l.count(true)) == was_.map(func(l: Array) -> int: return l.count(true)))
	var to := rp.save(); check("rapor yazılır: " + to, to != ""); var out := Array(DirAccess.get_files_at("user://")).filter(func(f: String) -> bool: return f.begins_with("wildter-rapor-")); check("JSON okunur", out.is_empty() or JSON.parse_string(FileAccess.get_file_as_string("user://" + out[-1])) is Dictionary); for f in out: DirAccess.remove_absolute("user://" + f)
	rp.set_on(false); rp.set_on(true); check("önceki oturum saklanır", rp.whole().onceki_oturum.size() >= 3); rp.set_on(false); menu.open(); await get_tree().create_timer(.3).timeout; menu.go("settings")
	await button(menu, "Kontroller"); check("kontrol sayfası", hud.edit); menu._change("arrows", "steer"); await wait(2); check("oklar görünür", hud.pads.left.visible)
	var g := hud.get_transform() * mid("gas"); finger(g, true); pull(g + Vector2(-90, -60), Vector2(-90, -60)); finger(g, false); await wait(2); await button(menu, "Uygula"); check("tuş yeri saklanır", (Prefs.read("spots") as Dictionary).has("gas")); check("ölçek geri döner", hud.scale == Vector2.ONE)
	menu.back_key(); await wait(2); menu.back_key(); await wait(4); check("oyuna döner", not menu.visible and not game.frozen and hud.visible)
	finger(mid("left"), true); await wait(20); check("sol ok", game.wheel > .3); finger(mid("left"), false); await wait(40); check("ok bırakılır", is_nan(game.wheel))
	var before := _look(main); finger(hud.map.position + Vector2(90, 70), true); finger(hud.map.position + Vector2(90, 70), false); await wait(2); var chart: BigMap; for o in main.find_children("*", "", true, false): if o is BigMap: chart = o
	check("harita açılır", game.frozen and chart.visible and main.above.on and get_viewport().get_camera_3d() == main.above.cam); await real(200); chart.settle(); await wait(4)
	check("gerçek dünya görünür", main.above.lists.any(func(l: Dictionary) -> bool: return l.tree and l.node.visible and l.mm.instance_count > 50) and not main.scenery.visible)
	# A clear bit of ground: a tap close to a sign would mean the sign.
	var free_ := Vector2(700, 300); for u_ in range(300, 1300, 50): for v_ in range(150, 600, 50): if chart.shown.all(func(m: Array) -> bool: return chart.on_screen(Vector2(m[1], m[2])).distance_to(Vector2(u_, v_)) > 120): free_ = Vector2(u_, v_)
	var spot := chart.on_map(free_); finger(free_, true); await wait(2); finger(free_, false); await wait(2); check("işaret konur", game.mark != Vector3.INF and Vector2(game.mark.x, game.mark.z).distance_to(spot) < 2); check("yol çizilir: " + chart.foot.text, chart.way.size() > 0 and chart.way.length > 20 and chart.line.size() > 1)
	check("işaret dokunulan yerde", chart.on_screen(Vector2(game.mark.x, game.mark.z)).distance_to(free_) < 3)
	var there := chart.on_map(Vector2(800, 360), true); finger(Vector2(800, 360), true); pull(Vector2(860, 390), Vector2(60, 30)); await wait(2); finger(Vector2(860, 390), false); check("sürüklenir", chart.on_map(Vector2(860, 390), true).distance_to(there) < 2); var keep := game.mark
	var pinch := chart.on_map(Vector2(800, 300), true); var z := chart.zoom; finger(Vector2(700, 300), true, 0); finger(Vector2(900, 300), true, 1); pull(Vector2(600, 300), Vector2(-100, 0), 0); pull(Vector2(1000, 300), Vector2(100, 0), 1); await wait(2); finger(Vector2(600, 300), false, 0); finger(Vector2(1000, 300), false, 1); check("iki parmakla yakınlaşır %.2f" % (chart.zoom / z), chart.zoom / z > 1.8 and chart.on_map(Vector2(800, 300), true).distance_to(pinch) < 2); check("işaret yerinde", game.mark == keep)
	finger(Vector2(700, 300), true, 0); finger(Vector2(900, 300), true, 1); pull(Vector2(800, 200), Vector2(100, -100), 0); pull(Vector2(800, 400), Vector2(-100, 100), 1); await wait(2); finger(Vector2(800, 200), false, 0); finger(Vector2(800, 400), false, 1); check("iki parmakla döner %.2f" % chart.turn, absf(absf(chart.turn) - PI / 2) < .02 and chart.tools[1].visible); chart.tools[1].pressed.emit(); chart.settle(); check("kuzeye döner", chart.turn == 0.0)
	chart._mark(Vector3.INF); check("işaret kalkar", game.mark == Vector3.INF); chart.close(); await wait(3); check("harita kapanır", not game.frozen and hud.visible and get_viewport().get_camera_3d() == main.cam)
	var after := _look(main); for w_ in before: if before[w_] != after[w_]: print("  fark ", w_, ": ", before[w_], " -> ", after[w_])
	check("oyunun görüntü ayarı aynen döner", before == after); check("kare hızı geri gelir", Engine.max_fps == Quality.fps)
	DirAccess.remove_absolute(Prefs.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)

## Everything the big map borrows from the game's picture.
func _look(main: Node) -> Dictionary:
	var s: DirectionalLight3D = main.day.sun; var l: Land = main.land; return {reach = s.directional_shadow_max_distance, pancake = s.directional_shadow_pancake_size, scenery = main.scenery.visible, dome = main.day.dome.visible, vista = main.day.clouds.all(func(c: Node3D) -> bool: return c.visible), patch = l.patch.visible, wire = l.wire.visible, squares = l.squares.any(func(o: Node3D) -> bool: return o.visible), aloft = main.day.aloft, air = main.game.air.visible, ground = l.chunks.filter(func(o: Node3D) -> bool: return o.visible).size(), fine = l.chunks.filter(func(o: MeshInstance3D) -> bool: return o.visible and o.mesh == l.lods[0]).size(), exposure = snappedf(main.day.env.tonemap_exposure, .001), grass = l.grass_chunks.values().all(func(o: Node3D) -> bool: return o.visible)}
