extends Node
## The prologue from the first press to the changed tyre: on foot and with no car, the locked doors, the book and its
## tick, the film before the hangar, out through the doors, the tyre near the camp, the jack, and saves in between.
## godot --headless --path godot --fixed-fps 60 res://tests/prologue_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var h: Hangar; var main: Node3D; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
	elif OS.has_environment("TRACE"): print(Time.get_ticks_msec(), " ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func start() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; h = c.hangar; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
func menu() -> Menu: return main.find_children("*", "", true, false).filter(func(o: Node) -> bool: return o is Menu)[0]
func book() -> Catalogue: return main.find_children("*", "", true, false).filter(func(o: Node) -> bool: return o is Catalogue)[0]
func film(most := 1200) -> int: # until the running film is over
	var k := 0
	while g.cinema.on and k < most: await wait(1); k += 1
	return k
func go(p: Vector3, to: Vector3) -> void:
	if g.walker: g.leave_walk()
	g.stand(Vector3(p.x, World.height(p.x, p.z) + .1, p.z), 0); await wait(6); var d := to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g.eye_next = g.walker.eye(); g._aim()

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await start(); var m := menu(); check("yeni oyun", g.fresh); SaveGame.store(g); check("başlamadan kayıt yok", not FileAccess.file_exists(SaveGame.FILE))
	m._begin(); await wait(3); var s := g.story; check("açılış filmi", g.cinema.on and not g.fresh); check("araç yok", h.owned.is_empty() and g.walker != null); check("prolog " + s.step().text, Prologue.on(g) and s.now().id == "ilk_arac" and s.turn() == 0)
	var t := g.truck.global_position; check("araç kapalı hangarda", h.roofed(t.x, t.z) and h.open == 0 and h.to == 0); var at := g.walker.global_position; check("oyuncu kampta", Vector2(at.x - Game.HOME.x, at.z - Game.HOME.z).length() < 3)
	g.stick = Vector2(0, -1); await wait(60); check("film sırasında yürünmüyor", g.walker.global_position.distance_to(at) < .3); var k := await film(); check("film biter %d" % k, not g.cinema.on); await wait(30); check("gösterge geri gelir", main.hud.visible)
	check("ilk görev katalog masasına çağırır " + s.step().text, g.guide.distance_to(h.at(Hangar.DESK.x, 1.5, Hangar.DESK.z)) < .5 and g.goal() != Vector3.INF and s.step().text.contains("katalo"))
	# Everything about the car is out of reach until it is theirs.
	g.rescue(); await wait(2); check("kurtarma aracı getirmez", h.roofed(g.truck.global_position.x, g.truck.global_position.z))
	SaveGame.store(g); var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); check("kayıtta araçsız", d.camp.hangar.owned == [] and d.story.book == "prolog"); check("kayıt okunur", SaveGame.load_into(g)); await wait(3); check("araçsız kaldı", h.owned.is_empty() and Prologue.on(g) and h.roofed(g.truck.global_position.x, g.truck.global_position.z) and g.walker != null)
	await go(h.at(1.2, 0, Hangar.OUT + 1.6), h.at(1.2, 1.5, Hangar.OUT)); check("kapı %s" % [g.aim], g.aim.get("kind", "") == "hangar"); g.act(); await wait(2); check("kilitli", h.to == 0 and g.aim.get("name", "").contains("kilitli")); check("kapı görevi ilerletmez", s.turn() == 0)
	# The book.
	await go(h.at(Hangar.DESK.x - .1, 0, Hangar.DESK.z + 1.25), h.at(Hangar.DESK.x, Hangar.DESK.y, Hangar.DESK.z)); check("sıra katalogda " + s.step().text, s.turn() == 1); check("katalog %s" % [g.aim], g.aim.get("kind", "") == "catalogue"); var b := book(); g.act(); await wait(60); check("kitap açık", b.pic.visible and g.frozen)
	for q in 3: b._go(1); await wait(130)
	check("sayfa %d" % b.spread, b.spread == 3); b.take(); await wait(200); check("öteki araçlar alınmaz", h.owned.is_empty() and b.sign_ < 0)
	for q in 3: b._go(-1); await wait(130)
	check("ilk sayfa", b.spread == 0 and b.buys[0].visible); b.take()
	k = 0
	while (h.owned.is_empty() or b.pic.visible) and k < 900: await wait(1); k += 1
	check("aldı %d" % k, h.owned == ["wildter"] and not b.pic.visible and not g.frozen); await wait(2); check("film başladı", g.cinema.on and h.to == 0)
	await wait(110); check("kapılar kayıyor", h.to == 1 and h.open > 0 and h.open < 1); k = await film(); check("film %d" % k, k > 500 and h.open == 1.0); at = g.walker.global_position; var i := h.inside(at.x, at.z); check("kapının önünde %s" % i, i.y > Hangar.OUT + 1 and i.y < Hangar.OUT + 4)
	check("binmeyi bekler " + s.step().text, s.turn() == 2); t = h.at(1.4, 0, Hangar.BAY.y); await go(t, g.truck.global_position); g.toggle_seat(); await wait(200); check("bindi " + s.step().text, g.walker == null and s.turn() == 3 and g.phase == "RUNNING")
	g.truck.handbrake = false; g.held.gas = .5; await wait(300); g.held.erase("gas"); var o := h.inside(g.truck.global_position.x, g.truck.global_position.z); check("hangardan çıktı %s" % o, o.y > Hangar.OUT + 2); g.held.brake = 1.0; await wait(90); g.held.erase("brake"); check("yolda bozulmaz", not g.truck.kit.hole.has(true))
	# Home, a stone's throw off.
	g.reset(Vector3(Game.HOME.truck[0] + 12, 0, Game.HOME.truck[1]), Game.HOME.truck[2]); g.phase = "RUNNING"; g.truck.handbrake = false; await wait(10); check("önce sağlam", g.cinema.on and not g.truck.kit.spare.torn.has(true) and g.view.cut == Vector4.ZERO); await wait(85); check("lastik gitti", g.cinema.on and g.truck.kit.spare.torn == [false, true, false, false] and g.view.cut.y > .9 and g.view.cut.x == 0)
	await wait(20); check("hangisi olduğu yazar", g.cinema.under.text == "Sol ön lastik" and g.view.is_node_ready()); var e := g.cam.global_position; var hub := g.drawn[0] * Prologue.hub(g); check("göz tekerleğe bakar", (hub - e).normalized().dot(-g.cam.global_basis.z) > .97 and e.distance_to(hub) < 3); await wait(200)
	t = g.truck.global_position; check("kampta durur %s" % t, Vector2(t.x - Game.HOME.truck[0], t.z - Game.HOME.truck[1]).length() < 1.5); await film(); var j := g.truck.kit.spare.job; check("krikoda bekler %s" % [j], j.get("stage", -1) == 1 and j.wait and g.walker != null); await wait(60)
	check("kalktı %.2f" % g.truck.global_basis.y.y, g.truck.kit.spare.job.size() > 0 and g.truck.global_basis.y.y < .9995); check("ikinci görev " + s.step().text, s.now().id == "patlak" and s.turn() == 0)
	SaveGame.store(g); d = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); check("kayıtta lastik", d.story.at == "patlak" and d.camp.hangar.owned == ["wildter"])
	g._aim(); check("tekerlek görünür %s" % [g.aim], g.aim.get("kind", "") == "wheel" and g.aim.e == "Stepneyi tak"); g.act(); await wait(400); check("takıldı", not g.truck.kit.spare.torn.has(true) and g.view.cut == Vector4.ZERO and s.turn() == 1); g._aim(); g.act(); await wait(420)
	check("indi", g.truck.kit.spare.job.is_empty()); check("prolog bitti", Story.book[s.chapter].id == "camligol" and s.now().id == "barinak"); check("sıradaki " + s.step().text, s.turn() == 0)
	# Loaded in the middle of the work the tyre is still torn and can be begun again.
	FileAccess.open(SaveGame.FILE, FileAccess.WRITE).store_string(JSON.stringify(d)); check("geri", SaveGame.load_into(g)); await wait(5); check("yeniden", g.truck.kit.spare.torn[Prologue.WHEEL] and s.now().id == "patlak")
	# A game from before the hangar: it has its truck and is past the prologue.
	d.story = {chapter = 0, xp = 420, done = ["barinak"], at = "su", count = [1, 0, 0, 0, 0]}; d.camp.erase("hangar"); FileAccess.open(SaveGame.FILE, FileAccess.WRITE).store_string(JSON.stringify(d)); var g2 := Story.new(); g2.restore(d.story); check("eski kayıt bölümü", Story.book[g2.chapter].id == "camligol" and g2.now().id == "su"); check("eski kayıt", SaveGame.load_into(g) and h.owned == ["wildter"])
	# Passed over at once a film leaves the same behind it.
	h.put(0); Prologue.ordered(g, "wildter"); await wait(40); g.cinema.skip(); await wait(60); check("geçilen film", not g.cinema.on and h.open == 1.0 and g.walker != null and g.hall.burn == 1.0)
	s.start("prolog"); g.leave_walk(); Prologue.arrive(g); await wait(40); g.cinema.skip(); await wait(60); check("geçilen lastik", not g.cinema.on and g.truck.kit.spare.job.get("wait", false) and g.walker != null)
	print("prolog: %d kontrol, %d hata" % [n, bad]); DirAccess.remove_absolute(SaveGame.FILE); get_tree().quit(1 if bad else 0)
