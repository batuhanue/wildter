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

const P := Freight.Peak
## The first quarter hour from a day on at which the pass is in a state: [day, minutes].
func when(state: int, from: int, after := 0.0) -> Array:
	for q in range((from - 1) * 96 + ceili(after / 15), 96 * 90):
		if P.left(q / 96 + 1, q % 96 * 15.0) == state: return [q / 96 + 1, q % 96 * 15.0]
	return []
func clock(day: int, minutes: float, look := true) -> void:
	g.day.day = day; g.day.minutes = minutes; g.freight.today = day; g.freight.minutes = minutes
	if look: g.freight.survey()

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
	var day := 1
	for i: int in [P.SNOW, P.ROCK, P.CLEAR]: # the road is what the sky left on it, whatever the day's number
		var at := when(i, day + 1); day = at[0]; clock(day, at[1])
		var mode_name: String = p.TITLES[i]
		f.start_peak() if i != P.SNOW else sheet.open("jobs", {})
		if i == P.SNOW:
			check(sheet.tab == 4, "board")
			sheet._begin_peak()
		check(f.active.has("peak") and p.now == i and p.met == i, "accepted " + mode_name)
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
		if i == P.SNOW:
			stop()
			f.abandon()
			g.trade._crossing()
			check(not p.day and not p.passed and not p.last and g.trade.slide != null and f.northern_block() == p.blocks[P.SNOW], "a dropped job leaves the road shut")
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
		check(not f.active and f.northern_block() == p.blocks[i], "daily lock, and the road stays as the sky left it")
		SaveGame.store(g)
		check(SaveGame.load_into(g) and p.last == day and f.till == balance, "reload after delivery")
	check(p.interrupted == 1 and p.trips == [1,1,1], "trip report")
	# The sky shuts the road under a loaded manifest: it goes the way that is open and is paid for the hardest it met.
	var open_ := when(P.CLEAR, day + 1); clock(open_[0], open_[1]); day = open_[0]
	f.start_peak()
	stop()
	check(f.active.pay == 480 and f.target().id == p.markers[P.CLEAR].id, "sent by the open ridge")
	var shut := when(P.SNOW, day, open_[1]); clock(shut[0], shut[1], false); f.said.clear()
	f.step(.1, Vector3.ZERO, Vector3.ZERO, 1, false)
	check(p.now == P.SNOW and p.met == P.SNOW and f.active.pay == 920 and f.target().id == p.markers[P.SNOW].id and f.said.size() == 1 and "Batı orman yolu" in f.said[0], "snow on the way: the west road, at its price")
	g.trade._crossing()
	check(g.trade.slide != null and f.northern_block() == p.blocks[P.SNOW], "the ridge is shut for real")
	SaveGame.store(g)
	check(SaveGame.load_into(g) and p.day == day and p.met == P.SNOW and f.quote() == 920 and f.target().id == p.markers[P.SNOW].id, "reload keeps the harder price")
	var melted := when(P.CLEAR, shut[0], shut[1]); clock(melted[0], melted[1], false)
	f.step(.1, Vector3.ZERO, Vector3.ZERO, 1, false)
	check(p.now == P.CLEAR and f.active.pay == 920 and f.target().id == p.markers[P.CLEAR].id, "the snow went: the ridge again, the pay stays")
	stop()
	stop()
	check(p.last == melted[0] and melted[0] * 1440 + melted[1] > shut[0] * 1440 + shut[1] and shut[0] >= day and f.till == balance + 920 and p.trips == [1,2,1], "paid for the hardest way met") # the snow may come and go within the day it was taken
	f.start_peak()
	check(not f.active, "delivery day used")
	var legacy := f.snapshot()
	legacy.erase("peak")
	f.restore(legacy)
	check(not p.day and not p.last and n.cycles == 1, "legacy")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
