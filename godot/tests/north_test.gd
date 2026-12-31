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
	var r := g.residents
	var N = Freight.North
	check(n.available() and n.phase == N.DORMANT, "valley loaded")
	f.start_north()
	check(not f.active, "locked")
	f.deliveries = 2
	f.goods = 1
	f.wood_share = "village"
	f.crossing.plan = "forest"
	f.crossing.crates = 4
	r.evening = "forest"
	s.restore({book="camligol", done=["barinak","su","koy","ilkis","donus"], at="karadere"})
	s.look()
	check(s.now().id == "karadere" and s.turn() == 0, "unlocked")
	sheet.open("jobs", {})
	check(sheet.tab == 2, "project panel")
	sheet._begin_north()
	check(s.turn() == 1 and f.active.from.id == n.mill.id and n.blocked() >= 0, "first leg")
	var a := Vector3(n.market.x,0,n.market.z)
	var b := Vector3(n.camp.x,0,n.camp.z)
	check(Route.net().route(a,b,g.blocked_road(),n.blocked()).get("cut",false), "closed road")
	g.trade.paint = g.scenery.plain()
	g.trade._crossing()
	check(g.trade.barriers[0] != null and g.trade.barriers[1] != null, "independent barriers")
	check(r.station(1,600,f) == "north_site" and "tomruk" in r.dialogue(1,f), "Murat at site")
	var balance := f.till
	stop()
	check(f.logs == 4, "timber")
	stop()
	check(n.phase == N.PARTS and s.turn() == 2 and f.till == balance + 360, "timber payment")
	stop()
	check(f.logs == 2 and f.active.load == "parts", "hardware")
	SaveGame.store(g)
	check(SaveGame.load_into(g) and f.logs == 2 and n.phase == N.PARTS, "loaded parts restored")
	f.abandon()
	check(n.phase == N.PARTS and f.till == balance + 360 and n.blocked() >= 0, "abandon retains timber only")
	f.start_north()
	stop()
	stop()
	check(not s.done.has("erzak") and f.till == balance + 540, "parts are not food")
	check(s.turn() == 3 and n.open() and f.active.from.id == n.market.id, "supply run")
	g.trade._crossing()
	check(g.trade.barriers[0] != null and g.trade.barriers[1] == null, "other bridge still blocked")
	check(not Route.net().route(a,b,g.blocked_road(),n.blocked()).get("cut",false), "camp now reachable")
	var request := r.dialogue(1,f).to_lower()
	check(r.station(1,600,f) == "north_camp" and "erzak" in request and "dört kasa" in request, "Murat at camp")
	stop()
	stop()
	check(s.turn() == 4 and n.phase == N.EXPORT and f.active.from.id == n.camp.id, "backhaul")
	check(s.done.has("erzak") and f.till == balance + 760 + 100, "separate village reward")
	var xp := s.xp
	stop()
	stop()
	check(s.done.has("karadere") and s.xp == xp + 350 + 200 and s.done.has("birikim") and n.cycles == 1, "first shift")
	check(f.till == balance + 1170 + 100 and not f.active, "total payment")
	SaveGame.store(g)
	check(SaveGame.load_into(g) and n.cycles == 1 and f.till == balance + 1170 + 100, "no repeat payment")
	var offers := f.offers.filter(func(o: Dictionary) -> bool: return o.has("north"))
	check(offers.size() == 1 and offers[0].load == "crate", "new supply contract")
	f.accept(offers[0])
	stop()
	stop()
	check(not f.active and n.phase == N.EXPORT and f.offers.back().load == "log" and f.offers.back().has("north"), "return contract")
	f.accept(offers[0])
	check(not f.active, "stale contract refused")
	f.accept(f.offers.back())
	stop()
	stop()
	check(n.cycles == 2 and s.xp == xp + 350 + 200 and s.done.has("birikim") and f.till == balance + 1800 + 100, "repeatable trade without extra mission xp")
	var old := f.snapshot()
	old.erase("north")
	f.restore(old)
	check(n.phase == N.DORMANT and f.crossing.complete(), "legacy saves")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
