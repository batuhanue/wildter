extends Node
## Water and the rod: the same fish as the web game for the same hand, swimming, and a truck that floats, chokes and sinks.
## godot --headless --path godot --fixed-fps 60 res://tests/water_test.tscn
var bad := 0; var n := 0; var g: Game; var said := []
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame

## What tools of the web side print for the same hand (angling.ts): seed, then what, tick, fish, kilograms.
const TRACE := {3: [["land", 1305, "carp", 1.0], ["land", 2701, "trout", .75], ["land", 3986, "trout", .65]], 77: [["land", 1172, "trout", .6], ["land", 2592, "perch", .5], ["land", 3679, "perch", .35]], 4242: [["land", 1226, "perch", .2], ["land", 2524, "carp", 4.65], ["land", 3958, "pike", 1.5]]}
func want(a: Angling) -> bool:
	match a.phase:
		"ready": return true
		"load": return a.t <= .8
		"wait": return a.biting()
		"fight": return a.tension < a.at
	return a.down

func _ready() -> void:
	for seed_ in TRACE:
		var a := Angling.new(seed_); var log_ := []
		for i in 24000:
			if log_.size() == 3: break
			if want(a): a.press()
			else: a.release()
			if a.phase == "landed" and a.t > 1.2: a.release(); a.again()
			if a.step(1 / 60.0): a.settle(func(_x: float, z: float) -> bool: return z > 2, 420)
			for h in a.heard: if h in ["land", "snap", "slip"]: log_.append([h, i, a.fish.get("id", ""), a.fish.get("kg", 0.0)])
			a.heard.clear()
		for i in 3: check("webdekiyle aynı balık %d: %s" % [seed_, log_[i]], log_[i][0] == TRACE[seed_][i][0] and log_[i][1] == TRACE[seed_][i][1] and log_[i][2] == TRACE[seed_][i][2] and absf(log_[i][3] - TRACE[seed_][i][3]) < .001)
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; g.said.connect(func(t: String, _s: float) -> void: said.append(t)); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await wait(60); var c := g.camp
	check("su seviyeleri", absf(World.water_level(55, 46) + 1.35) < .01 and absf(World.water_level(985, 160) - 13) < .01 and World.water_level(200, 20) < -1e8 and absf(World.water_level(-120, World.river_z(-120)) - 5.584) < .02)
	# A fish from the shore, with the button a finger has.
	g.leave_walk(); g.reset(Vector3(20, 0, 66), 1.9); await wait(30); g.leave_walk(); g.stand(Vector3(26.5, World.height(26.5, 57) + .1, 57), 1.94); await wait(20); g.pitch = -.2; c.bag.add("rod"); c.bag.remove("fish", 9); g._aim(); check("göl: %s %s" % [g.aim.get("kind"), g.aim.get("x")], g.aim.get("kind") == "water" and g.aim.get("x") == "Olta at")
	g.press("alt"); await wait(3); for i in 3: await get_tree().process_frame
	check("olta elde", c.line != null and g.works.rod.blank.visible and g.works.rod.grip.visible)
	var from := g.walker.global_position; g.stick = Vector2(0, 0); c.line._seed = 78
	for i in 60 * 120:
		var a := c.line; if a.phase == "landed": break
		if want(a): g.held.hold = 1.0
		else: g.held.erase("hold")
		await wait(1)
	check("balık çıktı", c.line.phase == "landed"); await wait(2); check("çantada balık %d" % c.bag.count("fish"), c.bag.count("fish") >= 1); check("rekor %s" % [c.record], c.record.size() == 2)
	for i in 3: await get_tree().process_frame
	check("balık elde görünür", g.works.rod.fish != null and g.works.rod.fish.visible); check("oltayla yürünmez", from.distance_to(g.walker.global_position) < .3); check("rekor kaydolur", c.snapshot().record == c.record)
	g.held.clear(); g._aim(); check("kaldır düğmesi", g.aim.get("x") == "Kaldır"); g.press("alt"); await get_tree().process_frame; await get_tree().process_frame; check("olta kalkar", c.line == null and not g.works.rod.blank.visible)
	# Into the lake: wading slows, then the water carries.
	g.leave_walk(); g.stand(Vector3(26.5, World.height(26.5, 57) + .1, 57), 1.94); g.stick = Vector2(0, -1); var slow := 9.0
	for i in 60 * 14: await wait(1); if g.walker.depth > .7 and not g.walker.swim: slow = minf(slow, g.walker.speed)
	var w := g.walker; check("sığda yavaşlar %.2f" % slow, slow < 1.9); check("yüzer %.2f, hız %.2f" % [w.depth, w.speed], w.swim and absf(w.depth - 1.28) < .12 and w.speed > .9 and w.speed < 1.5); check("göz suyun üstünde", w.eye().y > World.water_level(w.global_position.x, w.global_position.z) + .15); check("yerde değil", w.global_position.y > World.height(w.global_position.x, w.global_position.z) + .4)
	check("halkalar", g.works.rings.list.size() > 0); g.stick = Vector2.ZERO
	# The truck in deep water: up on its box, dead after a moment, down when it is full.
	g.leave_walk(); g.phase = "RUNNING"; g.truck.place(Transform3D(Basis.IDENTITY, Vector3(55, -.6, 46))); g.ground.update(Vector3(55, 0, 46), true); await wait(180); var bed := World.height(55, 46); var high := g.truck.global_position.y; check("araç yüzer %.2f, dip %.2f" % [high, bed], high > bed + 1.3 and high < 0)
	await wait(60 * 18); check("motor su alır: " + g.phase, g.phase == "OFF" and said.any(func(s: String) -> bool: return s.begins_with("Motor su aldı")))
	await wait(60 * 22); check("sonunda batar %.2f" % g.truck.global_position.y, g.truck.global_position.y < bed + 1.1 and g.truck.global_position.is_finite()); check("yavaş oturur", g.truck.linear_velocity.length() < .6)
	g.reset(Vector3(g.HOME.x, 0, g.HOME.z)); await wait(30); check("kurtarınca boşalır", g.afloat.flood < .05)
	print("water_test: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
