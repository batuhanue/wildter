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
	var p := f.peak
	f.start_peak()
	check(not f.active, "locked before first shift")
	f.deliveries = 6
	f.goods = 3
	f.wood_share = "camp"
	f.crossing.plan = "forest"
	f.crossing.crates = 4
	g.residents.evening = "forest"
	n.phase = Freight.North.SUPPLY
	n.cycles = 1
	s.restore({book="camligol", done=["barinak","su","koy","ilkis","donus","karadere","erzak","birikim","nakliye"], at="akdag"})
	s.look()
	g.trade.paint = g.scenery.plain()
	check(s.now().id == "akdag" and not p.market.is_empty(), "unlocked")
	var balance := f.till
	var xp := s.xp
	var a := Vector3(n.camp.x,n.camp.y,n.camp.z)
	var b := Vector3(p.market.x,p.market.y,p.market.z)
	for day in [1,2,3]:
		g.day.day = day
		f.today = day
		var i: int = day % 3
		var mode_name: String = p.TITLES[i]
		if day == 1:
			sheet.open("jobs", {})
			check(sheet.tab == 4, "board")
			sheet._begin_peak()
		else: f.start_peak()
		check(f.active.has("peak") and p.mode(day) == i, "accepted " + mode_name)
		g.trade._crossing()
		check((g.trade.slide != null) == (i != 0) and g.trade.barriers[0] != null, "independent road closures")
		var path := Route.net().route(a,b,g.blocked_road(),f.northern_block())
		check(not path.get("cut",false) and absf(path.length-f.active.distance)<1, "price route " + mode_name)
		var point: Dictionary = p.markers[i]
		check(path.points.has(Vector2(point.x,point.z)), "route contains marker")
		if i: check(not path.points.has(Route.net().p[p.blocked()]), "avoids closure")
		stop()
		check(f.logs == 4 and f.target().id == point.id, "loaded")
		f.step(7,b,Vector3.ZERO,1,false)
		check(not p.passed and f.till == balance, "no bypass")
		if day == 1:
			f.today = 2
			check(p.mode(2) == i and f.quote() == 920, "price locked overnight")
			f.today = 1
			stop()
			f.abandon()
			g.trade._crossing()
			check(not p.day and not p.passed and not g.trade.slide and not p.last, "cancel clears block")
			f.start_peak()
			stop()
		stop()
		check(p.passed and f.target().id == p.market.id, "checkpoint")
		SaveGame.store(g)
		check(SaveGame.load_into(g) and p.day == day and p.passed and f.logs == 4 and f.active.pay == p.PAY[i], "restore")
		stop()
		balance += p.PAY[i]
		check(f.till == balance and p.last == day and p.trips[i] == 1, "payout " + mode_name)
		check(s.done.has("akdag") and s.xp == xp + 400, "mission reward once")
		f.start_peak()
		check(not f.active and f.northern_block() == -1, "daily lock")
		SaveGame.store(g)
		check(SaveGame.load_into(g) and p.last == day and f.till == balance, "reload after delivery")
	check(p.interrupted == 1 and p.trips == [1,1,1], "trip report")
	# Dispatch on a snow day, reload on a rockfall day, and finish at the agreed price.
	g.day.day = 4
	f.today = 4
	f.start_peak()
	stop()
	g.day.day = 5
	f.today = 5
	SaveGame.store(g)
	check(SaveGame.load_into(g) and p.day == 4 and f.today == 5 and f.northern_block() == p.blocks[1], "overnight reload")
	check(f.target().id == p.markers[1].id and f.quote() == 920, "original price and checkpoint")
	stop()
	stop()
	check(p.last == 5 and f.till == balance + 920 and p.trips == [1,2,1], "overnight payout")
	f.start_peak()
	check(not f.active, "delivery day used")
	var legacy := f.snapshot()
	legacy.erase("peak")
	f.restore(legacy)
	check(not p.day and not p.last and n.cycles == 1, "legacy")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
