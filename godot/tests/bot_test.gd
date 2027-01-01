extends Node
## Run with -- --bot-manual so the autonomous mission loop cannot override the test inputs.
## Integration: real movement, recovery, checkpoint and report, in an isolated user data directory.
var checks := 0; var bad := 0
var main: Node; var bot: Bot
func check(what: String, ok: bool) -> void:
	checks += 1
	if not ok: bad += 1; printerr("FAIL: ", what)
func frames(n: int) -> void:
	for i in n: await get_tree().physics_frame
func _ready() -> void:
	Bot.on = true; Bot.again = false; Prefs.file = ConfigFile.new()
	main = load("res://main.tscn").instantiate(); add_child(main)
	await frames(5)
	for n in main.find_children("*", "", true, false):
		if n is Bot: bot = n
	check("bot mounted and recording", bot != null and bot.active and bot.report.tele == bot.tele)
	var g: Game = main.game
	g.cinema.clock = 1; g.cinema.skip(); await frames(60)
	check("cinematic ended before movement probe", not g.cinema.on)
	check("test owns a separate save", SaveGame.path() == "user://save-test.json")
	g.story.start("camligol"); g.camp.hangar.own(Cars.FIRST)
	g.reset(Vector3(Game.HOME.truck[0], 0, Game.HOME.truck[1])); g.go_home()
	await frames(10)
	var p := g.place(); var to := p + Vector3(0, 0, 4); to.y = World.height(to.x, to.z) + .1
	var walked := await bot._travel(to, true, 1.0)
	check("walk controller reaches a real point", walked and Vector2(g.place().x - to.x, g.place().z - to.z).length() < 1.1)
	var cells := bot.visited.size()
	bot.walking = false; bot.destination = Vector3.INF; bot.rescue_clock = 0; bot._recover(true)
	await frames(15)
	check("replacement is upright and finite", g.truck.global_position.is_finite() and g.truck.global_basis.y.y > .8)
	check("replacement is coded", bot.tele.counts.get("AR-04", 0) == 1 and bot.tele.counts.get("NV-02", 0) >= 1)
	check("recovery does not claim a visited destination", bot.reached.is_empty())
	check("coverage only counts actual occupied cells", bot.visited.size() >= cells)
	bot._save()
	check("checkpoint written", FileAccess.file_exists(Bot.STATE) and FileAccess.file_exists("user://save-test.json"))
	bot.stage = "dolaşım"; bot._tour_targets()
	check("endurance covers map and roads", bot.targets.size() > 100)
	var original_fps := Quality.fps
	bot.report.measure(false)
	check("layer probe cannot disable the active recorder", Lap.on)
	g.story.start("camligol")
	var counts: PackedFloat64Array = g.story.counts["barinak"]; counts[0] = 4; g.story.counts["barinak"] = counts; g.story.look()
	bot.results = [{id = "barinak", ad = "Barınak", durum = "sürüyor", baslangic_sn = 0, sure_sn = 0, zorla = 0, adimlar = [{adim = 1, baslangic_sn = 0, metin = "Branda", sonuc = "sürüyor"}]}]
	bot.current = {}; bot.current_step = ""; bot.stage = "görevler"
	await bot._mission()
	check("resumed step has no duplicate or fictitious completion", bot.results[0].adimlar.size() == 1 and g.story.full(1) and bot.results[0].adimlar[0].sonuc == "eylemle tamamlandı")
	var c := g.camp; var fire := bot._near(c.fires)
	fire.lit = false; fire.fuel = 0.0; fire.erase("pot"); c.bag.add("fish", 2); c.bag.add("brush"); c.bag.add("matches")
	await bot._perform({on = "cook"})
	check("cooking relights an exhausted fire and consumes raw fish", fire.lit and c.bag.count("cookedFish") >= 2 and c.bag.count("fish") == 0)
	bot.tele.keep(); await frames(10)
	check("measurement leaves player frame cap intact", Quality.fps == original_fps)
	bot.tele.ear._log_error("integration", "res://tests/bot_test.gd", 1, "TEST-PROBE", "expected injected probe", false, 0, [])
	await frames(60)
	bot.tour.rest = 1; bot.tour.take = 1; bot.tour.start(); await frames(2)
	await bot.stop()
	check("stop cancels layer profiling and restores its layers", not bot.tour.busy and not bot.report.touring and g.frozen)
	check("stop detaches recorder and clears input", not bot.active and g.held.is_empty() and bot.report.tele == null)
	check("report saved with coded diagnostics", not bot.last_path.is_empty() and bot.last_report.hata_toplam >= 1 and bot.last_report.has("pil_ve_isi"))
	check("report includes chapter observations", bot.last_report.camligol.has("ilk_karar_sn") and bot.last_report.camligol.has("kampa_donus"))
	check("no stale resume marker", not FileAccess.file_exists(Bot.FLAG))
	check("report includes frame and coverage data", bot.last_report.ozet.toplam_kare > 0 and bot.last_report.kapsama.gezilen_hucre > 0)
	check("report names what the game's own work cost: %d parts, %d physics parts" % [bot.last_report.oyun_isleri.size(), bot.last_report.fizik_isleri.size()], bot.last_report.oyun_isleri.size() > 3 and bot.last_report.fizik_isleri.size() > 0 and bot.last_report.oyun_isleri[0].kare_basina_ms > 0)
	print("BOT_TEST ", checks, " checks, ", bad, " failures")
	main.queue_free(); await frames(3)
	get_tree().quit(1 if bad else 0)
