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
	var f := g.freight
	var n := f.north
	var line := f.ferry
	var v := f.valley
	g.day.day = 1
	g.day.minutes = 359
	v.sync(1,359,f)
	check(v.stock == [5,3,0,0,0] and not v.first,"new game")
	v.sync(1,360,f)
	v.sync(1,360.9,f)
	check(v.stock[0] == 10 and v.runs == 1,"exact shift only once")
	v.sync(1,720,f)
	check(v.stock == [9,4,0,0,0] and v.sent == 1,"local delivery")
	v.sync(1,1080,f)
	check(v.stock == [8,3,0,0,0],"evening")
	v.sync(1,900,f)
	check(v.runs == 3 and v.minute == 1080,"no replay")
	f.deliveries = 10
	f.goods = 4
	f.wood_share = "camp"
	f.crossing.plan = "repair"
	f.crossing.built = true
	f.crossing.crates = 4
	n.phase = Freight.North.SUPPLY
	n.cycles = 1
	f.peak.last = 1
	line.built = true
	line.rounds = 1
	f.tunnel.opened = true
	g.day.minutes = 1100
	v.sync(1,1100,f)
	check(v.first.size() == 9 and v.first.tunnel == 1100,"milestones")
	var before := v.recent.size()
	v.observe(f)
	check(v.recent.size() == before,"milestones unique")
	var funds := f.till
	var expected := v.snapshot()
	g.camp.sleep(g.day,{x=0,z=0},13)
	SaveGame.store(g)
	check(v.runs == 5 and v.sent == 6 and v.minute == 2220,"sleep and save")
	check(f.till == funds and f.deliveries == 10 and not f.active,"simulation cannot earn or complete jobs")
	var slow := preload("res://scripts/valley.gd").new()
	slow.restore(expected,1,1100,f)
	for t in range(1101,2221): slow.sync(1+t/1440,t%1440,f)
	check(v.snapshot() == slow.snapshot(),"sleep matches minute steps")
	var saved := v.snapshot()
	v.stock[0] = 0
	v.recent.clear()
	check(SaveGame.load_into(g) and v.snapshot() == saved,"real save round trip")
	SaveGame.store(g)
	check(v.snapshot() == saved,"no duplicate on load")
	sheet.open("jobs",{})
	sheet.tab = 7
	sheet.draw_()
	check(sheet.valley_revision == v.revision,"Vadi tab")
	sheet._switch_valley()
	sheet._turn_valley(5)
	check(sheet.valley_history and sheet.valley_offset == 5,"history pagination")
	sheet.close()
	var balance: int = v.stock[2]
	f.start_north()
	stop()
	check(v.stock[2] == balance,"loading is not delivery")
	stop()
	check(v.stock[2] == balance+4 and f.deliveries == 11,"Karadere shipment")
	g.trade.paint = g.scenery.plain()
	g.trade._port()
	check(g.trade.market_stock == v.stock[4] and g.trade.produce.visible,"market shows inventory")
	v.sync(2,1080,f)
	g.trade._port()
	check(g.trade.market_stock == v.stock[4],"market refresh")
	var record := v.snapshot()
	slow.restore(record,2,1080,f)
	for d in range(3,366): slow.sync(d,1080,f)
	v.sync(365,1080,f)
	check(v.snapshot() == slow.snapshot(),"year fast forward matches daily updates")
	check(v.recent.size() == 48 and v.first.tunnel == 1100,"history limit retains milestones")
	check(v.stock.all(func(q): return q>=0 and q<=12),"bounded stocks")
	check(v.unmet > 0 and v.sent > 100,"long term demand")
	check(f.chapter_report().vadi == v.snapshot(),"report")
	v.restore(null,2,1080,f)
	check(v.first.tunnel == -1 and v.runs == 0 and v.recent.is_empty(),"legacy has unknown dates")
	var bad := v.snapshot()
	bad.stock = [-1,99,"bad",null,2]
	bad.first["convoy"] = 100
	bad.recent = [null,{at=1,text=4},{at=4000,text="future"}]
	v.restore(bad,2,1080,f)
	check(not v.first.has("convoy") and v.recent.is_empty() and v.stock == [0,12,0,0,2],"invalid data")
	for plan in ["forest","light","repair"]:
		f.crossing.plan = plan
		f.crossing.built = plan != "forest"
		f.tunnel.opened = false
		v.restore(null,1,719,f)
		v.sync(1,720,f)
		check(v.sent == {"forest":2,"light":3,"repair":4}[plan],"capacity "+plan)
	var file_data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.path()))
	file_data.erase("valley")
	var file := FileAccess.open(SaveGame.path(),FileAccess.WRITE)
	file.store_string(JSON.stringify(file_data))
	file.close()
	check(SaveGame.load_into(g) and v.first.tunnel == -1 and not v.recent,"old save from disk")
	check(v.capacity() == 5 and f.tunnel.opened and f.ferry.rounds == 1,"legacy network")
	v.stock[4] = 11
	v.receive({load="crate",to=line.market},4)
	check(v.stock[4] == 12 and v.recent[0].text.contains("3 kasa"),"overflow distributed")
	v.receive({load="log",to=line.market},4)
	check(v.recent.size() == 1,"non-food cargo ignored")
	v.stock[2] = 1
	check(g.residents.dialogue(1,f).contains("tek kasa"),"Murat warns about shortage")
	g.trade._crossing()
	check(g.trade.depot_crates == 1,"depot matches inventory")
	v.stock[4] = 0
	g.trade._port()
	check(not g.trade.produce.visible,"empty stalls")
	var now := v.minute
	g.frozen = true
	g._physics_process(3600)
	check(v.minute == now,"paused game")
	g.frozen = false
	# Adım 2 · scarcity: an empty depot on the road pays more, the board says so, and two evenings without make people talk.
	var fish := {load="crate",to=line.market,pay=600}
	v.stock = [5,3,4,3,2]; v.short.fill(0)
	check(v.connected(4) and v.premium(fish) == 1.0 and f.worth(fish) == 600 and f.wanted(fish) == "" and not v.hungry(4),"a stocked place pays the plain fare")
	v.stock[4] = 0
	check(v.premium(fish) == v.EMPTY and f.worth(fish) == 780 and f.wanted(fish) == " · kıtlık primi %30","an empty depot pays a third more, and the board says so")
	check(v.premium({load="log",to=line.market,pay=600}) == 1.0 and v.place({load="log",to=line.market}) == -1,"only food is wanted")
	var eve := func(left: int) -> void: # the next day's evening, with so many crates on the Gölhisar stalls after the noon run
		var d0: int = v.minute / 1440 + 2; v.sync(d0, 800, f); v.stock = [5,3,4,3,left]; v.sync(d0, 1085, f)
	v.sync(v.minute / 1440 + 2, 800, f); v.short.fill(0)
	eve.call(0)
	check(v.short[4] == 1 and v.short[3] == 0 and not v.hungry(4) and v.premium(fish) == v.EMPTY,"one evening without is not yet a famine")
	eve.call(0)
	check(v.short[4] == 2 and v.hungry(4) and v.hungry_towns() == ["Gölhisar"] and v.premium(fish) == v.SHORT and f.worth(fish) == 900,"two evenings without: half as much again")
	var folk := preload("res://scripts/population.gd"); check(folk.news("ali",f).contains("iki akşamdır") and not folk.news("ibrahim",f).contains("iki akşam"),"the fisherman talks of it, the dairyman does not")
	var kept: Dictionary = JSON.parse_string(JSON.stringify(v.snapshot())); var v2 = v.get_script().new(); v2.restore(kept, v.minute / 1440 + 1, v.minute % 1440, f)
	check(v2.short == v.short,"a save keeps the count")
	v2.restore({version=1,stock=[5,3,0,0,0],short=[0,9,"x",0,0]}, 1, 400, f); check(v2.short == [0,0,0,0,0],"rubbish is refused")
	v.receive(fish,4)
	check(not v.hungry(4) and v.premium(fish) == 1.0 and v.short[4] == 2,"the crates are in: nobody goes without tonight")
	eve.call(3)
	check(v.short[4] == 0,"one full evening ends it")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
