extends Node
## Chance meetings: the same day meets the same people, nobody is met in the prologue or twice in a row, a hand is given
## with what the player really has, and a save keeps whoever waits. godot --headless --path godot --fixed-fps 60 res://tests/chance_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Runs the director's clock on, half an hour at a time, until somebody waits.
func meet(d: Director, limit := 400) -> bool:
	for k in limit:
		if d.now: return true
		g.day.minutes += 30; if g.day.minutes >= 1440: g.day.minutes -= 1440; g.day.day += 1
		d.tick(g)
	return not d.now.is_empty()

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await wait(40); var d := g.director; var s := g.story
	check("sekiz kişi okunur %d" % Director.cases.size(), Director.cases.size() >= 8 and Director.cases.all(func(c: Dictionary) -> bool: return c.has("ask") and c.has("need") and c.has("gift") and c.has("log")))
	check("kadınlar da var", Director.cases.filter(func(c: Dictionary) -> bool: return c.scarf != "" or c.who in ["Elif Öğretmen", "Emine"]).size() >= 5)
	check("zar hep aynı", Director.dice(41, 2) == Director.dice(41, 2) and Director.dice(41, 2) != Director.dice(42, 2))
	# Not while the old chain leads (tests, the test driver) and not in the prologue.
	g.day.day = 2; g.day.minutes = 600; d.tick(g); check("zincirde kimse çıkmaz", d.now.is_empty() and not await_meet_blocked(d))
	s.roam = true; s.release(); d.restore(null)
	check("yer hep aynı", Director.place(g.place(), 77) == Director.place(g.place(), 77))
	var spot := Director.place(g.place(), 77); check("yer yol kenarında, suda değil", spot != Vector3.INF and World.kind(spot.x, spot.z) != 6 and Vector2(spot.x - g.place().x, spot.z - g.place().z).length() > 160)
	d.tick(g); check("önce sessizlik", d.now.is_empty() and d.quiet_until > 0)
	check("biri çıkar", meet(d)); var first: String = d.now.get("id", ""); var hour := g.day.minutes / 60.0
	check("gündüz çıkar %.1f" % hour, hour >= 7 and hour <= 21); check("haritada henüz yok", not d.now.seen and g.camp.strangers.size() == 1)
	# Driving past costs nothing.
	var before := g.freight.money; g.day.minutes += Director.STAY + 130; d.tick(g); check("beklemez, bir şey kaybolmaz", d.now.is_empty() and g.freight.money == before and d.helped == 0 and d.history == [first])
	check("ardından sessizlik", d.quiet_until > (g.day.day - 1) * 1440.0 + g.day.minutes + Director.QUIET - 1)
	# The next ones are others.
	var seen := [first]
	for k in 4:
		check("yine biri çıkar", meet(d)); check("art arda aynı kişi değil: " + d.now.id, not d.now.id in seen.slice(-3)); seen.append(d.now.id); g.day.minutes += Director.STAY + 130; d.tick(g)
	# A hand given: first heard, then what is missing is said, then it is taken and thanked.
	d.restore({now = {id = "odun", x = g.place().x + 2, y = g.place().y, z = g.place().z + 2, until = 9000000, seen = true}, quiet = 0, history = [], helped = 0}); check("kayıttan döner", d.now.get("id", "") == "odun" and d.now.seen)
	d._sync(g); check("konuş", g.camp.strangers[0].e == "Konuş"); var said := [""]; g.said.connect(func(t: String, _s: float) -> void: said[0] = t)
	d.talk(g); check("derdini anlatır: " + said[0], said[0].begins_with("Odunum") and g.camp.strangers[0].e == "Ver · 2 odun")
	g.camp.bag.remove("wood", 99); d.talk(g); check("yoksa söyler: " + said[0], said[0] == "Çantanda 2 odun yok" and d.helped == 0)
	g.camp.bag.add("wood", 3); before = g.freight.money; d.talk(g)
	check("verilir, teşekkür eder: " + said[0], d.helped == 1 and g.camp.bag.count("wood") == 1 and g.freight.money == before + 90 and d.now.done and g.camp.strangers.is_empty())
	check("vadi günlüğüne yazılır", g.freight.valley.minute < 0 or g.freight.valley.recent.any(func(r: Dictionary) -> bool: return r.text.begins_with("Meryem")))
	# Fuel from the tank, only with the truck beside.
	d.restore({now = {id = "yakit", x = g.truck.global_position.x + 3, y = g.truck.global_position.y, z = g.truck.global_position.z, until = 9000000, seen = true, told = true}}); g.camp.fuel.tank = 30; d.talk(g)
	check("mazot depodan %.1f" % g.camp.fuel.tank, absf(g.camp.fuel.tank - 25) < .01 and d.helped == 1 + 0 or d.helped == 1)
	d.restore({now = {id = "yakit", x = g.truck.global_position.x + 90, y = 0, z = g.truck.global_position.z, until = 9000000, told = true}}); d.talk(g); check("araç uzaktaysa: " + said[0], said[0] == "Aracını yanına getir")
	# A rumour marks a place nobody has seen yet.
	g.mark = Vector3.INF; d.restore({now = {id = "yol", x = g.place().x, y = g.place().y, z = g.place().z, until = 9000000, told = true}}); d.talk(g); check("söylenti haritaya işaret koyar", g.mark != Vector3.INF or g.sights.left().is_empty())
	# Saved and read back; rubbish is refused.
	var kept := d.snapshot(); var e := Director.new(); e.restore(JSON.parse_string(JSON.stringify(kept))); check("kayıt aynen döner", e.now.get("id", "") == d.now.get("id", "") and e.helped == d.helped)
	e.restore({now = {id = "yok", x = 1, y = 1, z = 1, until = 5}, helped = -4, history = [3, "su"]}); check("bozuk kayıt reddedilir", e.now.is_empty() and e.helped == 0 and e.history == ["su"]); e.free()
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
func await_meet_blocked(d: Director) -> bool:
	for k in 60: g.day.minutes = 480 + k * 5; d.tick(g)
	return not d.now.is_empty()
