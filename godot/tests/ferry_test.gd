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
	var n := f.north
	var line := f.ferry
	f.start_ferry()
	check(not f.active, "locked")
	f.deliveries = 10
	f.goods = 4
	f.wood_share = "camp"
	f.crossing.plan = "repair"
	f.crossing.built = true
	f.crossing.crates = 4
	n.phase = Freight.North.SUPPLY
	n.cycles = 1
	f.peak.last = 1
	g.day.day = 2
	f.today = 2
	s.restore({book="camligol",done=["barinak","su","koy","ilkis","donus","karadere","erzak","birikim","nakliye","akdag"],at="golhisar"})
	s.look()
	check(s.now().id == "golhisar" and not line.shop.is_empty(), "available")
	var xp := s.xp
	var balance := f.till
	sheet.open("jobs",{})
	check(sheet.tab == 5, "board")
	sheet._begin_port()
	check(f.active.get("ferry") == "timber", "repair")
	stop()
	stop()
	check(line.built and f.active.ferry == "out" and f.till == balance+440, "built")
	g.trade.paint = g.scenery.plain()
	g.trade._port()
	check(g.trade.vessel.visible, "ferry appears")
	for back in [false,true]:
		stop()
		var origin := f.goal()
		var count := f.logs
		f.step(7,Vector3(f.active.to.x,f.active.to.y,f.active.to.z),Vector3.ZERO,1,false)
		check(f.boarding() and f.logs == count and not f.progress, "no shortcut")
		f.step(4,origin,Vector3.ZERO,1,true)
		check(not f.progress, "no pedestrian")
		g.reset(origin)
		f.step(2,origin,Vector3.ZERO,1,false)
		check(f.progress < 1, "boarding delay")
		f.progress = .9999
		g._physics_process(1.0/60)
		check(line.sailing and not f.progress, "physics boarding")
		g._sail(9)
		check(g.truck.freeze and absf(g.truck.position.x-985)<.01, "vehicle on deck")
		SaveGame.store(g)
		var saved: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.path()))
		check(absf(saved.truck[0]-origin.x) < 1, "safe shore retained")
		f.abandon()
		check(f.logs == count, "no cancellation while aboard")
		g._sail(9)
		check(line.crossed and not g.truck.freeze and f.logs == count, "arrival")
		check(SaveGame.load_into(g) and line.crossed and f.logs == count and not f.boarding(), "arrival reload")
		if back: xp = s.xp
		stop()
		if not back:
			check(line.supplied and f.active.ferry == "back" and Freight.spec(f.active).name == "balık kasası", "fish")
			f.abandon()
			g.day.day = 3
			f.today = 3
			f.start_ferry()
			check(f.active.pay == 345, "locked rate")
	check(line.rounds == 1 and f.till == balance+1025 and not f.active, "paid")
	check(s.xp == xp+350, "mission xp")
	f.start_ferry()
	check(f.active.ferry == "out" and line.rate(3) == 140, "repeat")
	var old := f.snapshot()
	old.erase("ferry")
	f.restore(old)
	check(not f.active and not line.built, "legacy")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
