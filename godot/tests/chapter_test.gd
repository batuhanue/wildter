extends Node3D
## Run with an empty XDG_DATA_HOME. Exercise the actual story, job panels and reload.
var checks := 0
var failures := 0
var g: Game
var sheet: Sheet

func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures += 1
		push_error(label)

func stop() -> void:
	var f := g.freight
	f.step(7, f.goal(), Vector3.ZERO, 1, false)
	g.story.look()

func _ready() -> void:
	if FileAccess.file_exists(SaveGame.FILE):
		get_tree().quit(2)
		return
	Prefs.file = ConfigFile.new()
	var main = load("res://main.tscn").instantiate()
	add_child(main)
	g = main.game
	for node in main.find_children("*", "", true, false):
		if node is Menu: node.close()
		if node is Sheet: sheet = node
	g.fresh = false
	g.day.speed = 0
	var s := g.story
	var f := g.freight
	s.start("camligol")
	for key in ["metal", "tarp", "plant", "tie"]: s.tell(key, 4)
	check(s.now().id == "su" and s.news.any(func(n: Dictionary) -> bool: return "Cem" in n.get("note", "")), "early request")
	for key in ["brush","light","scoop","boil","pour"]: s.tell(key, 4)
	check(s.now().id == "koy", "to village")
	for key in ["start", "fuel", "board"]: s.tell(key, 5)
	check(s.now().id == "ilkis", "first order")
	check(s.open().any(func(m: Dictionary) -> bool: return m.id == "aksam"), "fishing optional")
	f.accept(f.offers[0])
	s.look()
	check(s.turn() == 1, "accept timber")
	stop()
	check(s.turn() == 2, "load timber")
	stop()
	check(s.now().id == "donus" and s.turn() == 0, "return mission")
	f.chapter_tick(120, Vector3.ZERO)
	sheet.open("jobs", {})
	sheet._choose_share("village")
	sheet.close()
	check(s.turn() == 1 and f.chapter_report().ilk_karar_sn == 120, "decision time")
	sheet.open("jobs", {})
	check(sheet.tab == 2, "leads to crossing")
	sheet._begin_crossing("light")
	check(s.turn() == 2, "chosen plan")
	check("2 tomruk" in g.hud.story._pass_hint(), "show timber count")
	stop()
	stop()
	stop()
	stop()
	check(s.count[2] == 2, "two crates")
	check("2 kasa" in g.hud.story._pass_hint(), "second shipment hint")
	f.abandon()
	check("Sürdür" in g.hud.story._pass_hint(), "restart hint")
	SaveGame.store(g)
	check(SaveGame.load_into(g) and f.interruptions == 1 and s.count[2] == 2, "restore interrupted")
	f.start_crossing("light")
	stop()
	stop()
	check(s.turn() == 3 and f.crossing.complete(), "delivery done")
	f.chapter_tick(2, Vector3(390,0,-500))
	f.chapter_tick(2, Vector3(101,0,43))
	f.chapter_tick(2, Vector3(101,0,43))
	check(f.returns == 1 and f.interruptions == 1, "one return")
	check(Guide.find(g).distance_to(Vector3(101,World.height(101,43),43)) < 3, "camp guide")
	g.residents.update_stops(700, f, Vector3.ZERO)
	g.residents.dialogue(0, f)
	s.look()
	check(not s.done.has("donus"), "daytime does not count")
	g.day.minutes = 1170
	g.residents.update_stops(1170, f, Vector3(101,0,43))
	var before := s.xp
	sheet.open("resident", {resident=0})
	check(s.done.has("donus") and s.xp == before + 300 and "Murat" in sheet.speech, "evening conclusion")
	sheet.close()
	check(SaveGame.load_into(g) and g.residents.evening == "light", "journal saved")
	s.look()
	check(s.xp == before + 300 and f.decision_seconds == 120 and f.returns == 1, "once only")
	var legacy := f.snapshot()
	legacy.erase("chapter_stats")
	f.restore(legacy)
	check(f.chapter_report().ilk_karar_sn == null and f.crossing.complete(), "older save")
	for plan in ["forest", "repair"]:
		f.crossing.plan = plan
		f.crossing.built = plan == "repair"
		g.residents.evening = ""
		g.residents.update_stops(g.day.minutes, f, Vector3(101,0,43), g.day.day)
		check(g.residents.actors[0].visible and g.residents.stations[0] == "camp", "Cem at camp " + plan)
		s.restore({book="camligol", done=["barinak","su","koy","ilkis"], at="donus"})
		s.look()
		check(s.turn() == 3 and s.now().id == "donus", "retroactive progress " + plan)
		sheet.open("resident", {resident=0})
		check(s.done.has("donus") and sheet.speech == g.residents.CAMP_NOTES[plan], "ending " + plan)
		sheet.close()
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
