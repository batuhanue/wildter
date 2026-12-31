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
	var bore := f.tunnel
	f.start_tunnel()
	check(not f.active,"locked until round")
	line.built = true
	line.rounds = 1
	s.restore({book="camligol",done=["barinak","su","koy","ilkis","donus","karadere","erzak","birikim","nakliye","akdag","golhisar"],at="tunel"})
	s.look()
	check(s.now().id == "tunel","unlocked")
	var balance := f.till
	sheet.open("jobs",{})
	check(sheet.tab == 6, "board")
	g.trade.paint = g.scenery.plain()
	g.trade._port()
	g.trade._tunnel()
	check(g.camp.boards.has(g.trade.notice),"market board")
	check(g.trade.portals != null and g.trade.portal_state == 0,"closed portals")
	var trail := Route.net().route(Vector3(650,16,80),Vector3(880,15,110))
	check(trail.length < 260 and trail.points.size()>8, "west bank approach")
	for point in trail.points:
		check(point.x <= 880 and World.kind(point.x,point.y) != 6, "stay west of lake")
	check(f.tunnel_job(true).distance > f.tunnel_job().distance, "long detour")
	sheet._begin_tunnel(true)
	stop()
	check(f.target() == bore.west,"detour")
	stop()
	check(bore.passed,"west reached")
	stop()
	check(bore.detours == 1 and not bore.opened and f.till == balance+960, "detour payout")
	f.start_tunnel()
	stop()
	check(f.logs == 2 and f.active.load == "parts","parts")
	stop()
	check(bore.opened and f.active.tunnel == "supply" and f.till == balance+1480,"repair")
	f.abandon()
	check(bore.opened and not bore.passed,"retained")
	check(f.tunnel_job(true).distance > f.tunnel_job().distance, "shorter convoy")
	g.trade._tunnel()
	check(g.trade.portal_state == 1,"green signal")
	f.start_tunnel()
	for back in [false,true]:
		stop()
		var at := f.goal()
		var count := f.logs
		check(count == (3 if back else 4), "manifest")
		f.step(7,Vector3(f.active.to.x,f.active.to.y,f.active.to.z),Vector3.ZERO,1,false)
		check(f.at_pass() and not f.progress,"no shortcut")
		g.reset(at)
		f.progress = .999
		g._physics_process(1.0/60)
		check(bore.moving and g.truck.freeze,"convoy start")
		g.trade.paint = g.scenery.plain()
		g.trade._tunnel()
		check(g.trade.tunnel_view.visible,"interior")
		g.held = {gas=1.0}
		g._sail(10)
		check(is_equal_approx(bore.seconds,15) and g.truck.position.y > bore.HEIGHT,"gas")
		g.held = {brake=1.0}
		g._sail(10)
		check(is_equal_approx(bore.seconds,18),"brake")
		f.abandon()
		SaveGame.store(g)
		var saved: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.path()))
		check(absf(saved.truck[0]-at.x)<1 and f.logs == count,"safe save")
		g.held.clear()
		g._sail(13)
		check(bore.passed and not g.truck.freeze and f.logs == count, "arrived")
		check(SaveGame.load_into(g) and bore.passed and f.target()==f.active.to, "reload")
		var xp := s.xp
		stop()
		check(bore.trips == (2 if back else 1) and not f.active,"delivery")
		check(s.xp == xp+(0 if back else 400),"xp once")
		if not back: f.start_tunnel()
	check(f.till == balance+2810,"total")
	var d := f.snapshot()
	d.erase("tunnel")
	f.restore(d)
	check(not bore.opened and line.rounds==1,"legacy")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
