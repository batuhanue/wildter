extends Node
## What a player asked for: wood in the arms, a tent to sit and lie in, steps already done, a truck out of the lake
## and one that rolls off without its handbrake.
## godot --headless --path godot --fixed-fps 60 res://tests/hands_test.tscn
var bad := 0; var n := 0; var g: Game; var said := []
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func look(p: Vector3) -> void: var d := p - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim()
func at(x: float, z: float, yaw := 0.0) -> void: g.leave_walk(); g.stand(Vector3(x, World.height(x, z) + .1, z), yaw); await wait(6)
func kind() -> String: return g.aim.get("kind", "")
func label() -> String: return g.aim.get("e", "")

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; g.said.connect(func(t: String, _s: float) -> void: said.append(t)); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await wait(60); var c := g.camp; var hud: Hud; for o in main.find_children("*", "", true, false): if o is Hud: hud = o
	# --- The axe taken before the story asks for it ---
	check("balta görevi önce alınmışsa sayılır", c.camp_fact("axe") == 0); c.bag.add("axe"); check("balta var", c.camp_fact("axe") == 1); c.bag.remove("axe"); c.trunk.add("axe"); check("bagajdaki de sayılır", c.camp_fact("axe") == 1); c.trunk.remove("axe")
	# --- Wood carried in the arms ---
	c.bag.clear(); c.hand = {}; var spot := Vector2(g.HOME.x, g.HOME.z); await at(spot.x, spot.y); var feet := g.place(); c.finds = c.finds.filter(func(f: Dictionary) -> bool: return Vector2(f.x - feet.x, f.z - feet.z).length() > 6)
	for i in 8: c._find("wood", feet.x + .1 * (i % 3), feet.z + 1.1 + .15 * (i / 3), 0)
	var f: Dictionary = c.finds[-1]; look(Vector3(f.x, f.y + .18, f.z)); check("yerdeki odun: %s / %s" % [label(), g.aim.get("x")], kind() == "find" and label() == "Topla" and g.aim.x == "Kucakla")
	for i in 3: await get_tree().process_frame
	check("beyaz nokta görünür", hud.dot.on and hud.dot.visible); g.pitch = 1.2; g._aim(); for i in 3: await get_tree().process_frame
	check("boşta nokta yok %s" % kind(), not hud.dot.on)
	while c.bag.add("chair") > 0: pass
	check("çanta dolu", c.bag.room("wood") == 0); look(Vector3(f.x, f.y + .18, f.z)); check("çanta doluyken kucağa: " + label(), label() == "Kucakla"); g.press("act"); check("altı odun kucakta %d" % c.armful("wood"), c.armful("wood") == 6 and c.bag.count("wood") == 0)
	for i in 3: await get_tree().process_frame
	check("odunlar elde görünür %d" % g.works.held.get_child_count(), g.works.held.visible and g.works.held.get_child_count() == 6)
	check("kayda girer", c.snapshot().hand.get("n", 0) == 6)
	var keep := JSON.parse_string(JSON.stringify(c.snapshot())) as Dictionary; c.hand = {}; c.restore(keep, c.clock); check("kayıttan döner %d" % c.armful("wood"), c.armful("wood") == 6)
	var rack := {}; for k in c.racks: if k.own: rack = k; break
	if rack:
		rack.left = 0; await at(rack.x + 1.4, rack.z); look(Vector3(rack.x, World.height(rack.x, rack.z) + .8, rack.z)); check("kucaktan odunluğa: %s %s" % [kind(), label()], kind() == "rack" and label() == "Diz"); g.press("act"); check("odunluk doldu %d" % rack.left, rack.left == 6 and c.hand.is_empty() and c.camp_fact("stack") == 6)
	c._arm("wood", 5); check("ateş/yapı kucaktan alır", c.have("wood") == 5 and c.spend("wood", 2) == 2 and c.armful("wood") == 3)
	await at(spot.x, spot.y); var before := c.finds.filter(func(q: Dictionary) -> bool: return q.kind == "wood").size(); g.pitch = -.5
	for i in 8: if c.hand: c.put_down(g.place(), i * .785)
	check("yere bırakılır", c.hand.is_empty() and c.finds.filter(func(q: Dictionary) -> bool: return q.kind == "wood").size() == before + 3)
	c._arm("metal", 4); var tail := c.beside(0, -3.5); await at(tail.x, tail.z); var tp := c.beside(0, -2.08); g.yaw = atan2(tp.x - g.place().x, tp.z - g.place().z); g.pitch = -.5; g._aim(); check("kucaktan bagaja: " + kind(), kind() == "stow"); g.press("act"); check("borular bagajda", c.hand.is_empty() and c.trunk.count("metal") == 4); c.trunk.clear(); c.bag.clear()
	# --- Inside the tent ---
	var t: Dictionary = c.tents.filter(func(q: Dictionary) -> bool: return q.id != "shelter")[0]; var y: float = t.get("yaw", t.site.yaw if t.has("site") else 0.0); await at(t.x + sin(y) * 2.6, t.z + cos(y) * 2.6); look(Vector3(t.x, World.height(t.x, t.z) + .6, t.z)); check("çadır: " + label(), kind() == "tent" and label() == "İçeri gir")
	g.press("act"); await wait(5); g._aim(); check("içeride oturur", g.walker.seat != Vector3.INF and not c.den.is_empty() and not c.lying and label() == "Uyu" and g.aim.x == "Uzan"); check("göz çadırda", Vector2(g.walker.eye().x - t.x, g.walker.eye().z - t.z).length() < 1.2)
	for i in 3: await get_tree().process_frame
	check("yüzü kapıya", absf(angle_difference(g.yaw, y)) < .02)
	check("çık düğmesi", hud.pads.jump.text == "Çık");
	g.press("alt"); await wait(5); g._aim(); check("uzanır", c.lying and g.aim.x == "Otur" and g.walker.eye().y < World.height(t.x, t.z) + .7); check("çadır içi kuru", c.roofed(t.x, t.z)); check("uzanınca dinlenir", g.needs.resting)
	g.press("alt"); await wait(3); check("yeniden oturur", not c.lying and g.walker.seat != Vector3.INF); g.press("seat"); await wait(5); check("çıkar", g.walker.seat == Vector3.INF and c.den.is_empty())
	# --- The handbrake forgotten on a slope ---
	var hill := Vector3.INF; var down := 0.0
	for i in 4000:
		var x := sin(i * 2.4) * (40 + i * .12); var z := cos(i * 2.4) * (40 + i * .12); var nn := World.normal(x, z)
		if nn.y > .985 or nn.y < .97 or not Game.dry(x, z, 14): continue
		var d := Vector2(nn.x, nn.z).normalized(); if World.normal(x + d.x * 12, z + d.y * 12).y > .99: continue
		g.ground.update(Vector3(x, 0, z), true); if c.blocked(x, z, 3) or c.blocked(x + d.x * 6, z + d.y * 6, 3): continue
		hill = Vector3(x, 0, z); down = atan2(d.x, d.y); break
	check("yokuş bulundu", hill != Vector3.INF); g.phase = "OFF"
	for on in [true, false]:
		g.reset(hill, down); g.truck.handbrake = true; await wait(90); var p0 := g.truck.global_position; g.truck.handbrake = on; g.press("seat"); await wait(5); check("araçtan inildi", g.walker != null); await wait(180); var gone := g.truck.global_position.distance_to(p0); print("el freni %s: %.2f m" % [on, gone])
		check("el freni %s, yol %.2f" % [on, gone], gone < .1 if on else gone > 1.0)
	# On the level with the engine left running it stays about where it is.
	var level := Vector3.INF
	for i in 6000:
		var x := sin(i * 2.4) * (40 + i * .1); var z := cos(i * 2.4) * (40 + i * .1)
		if World.normal(x, z).y < .9998 or not Game.dry(x, z, 10): continue
		g.ground.update(Vector3(x, 0, z), true); if not c.blocked(x, z, 4): level = Vector3(x, 0, z); break
	if level != Vector3.INF: g.reset(level, 0); g.phase = "RUNNING"; g.truck.handbrake = false; await wait(60); var q0 := g.truck.global_position; g.press("seat"); await wait(240); print("el freni düzde, motor açık: %.2f m" % g.truck.global_position.distance_to(q0)); check("düzde durur", g.truck.global_position.distance_to(q0) < 1.5)
	g.reset(Vector3(g.HOME.truck[0], 0, g.HOME.truck[1]), g.HOME.truck[2]); await wait(30)
	# --- Out of the lake ---
	for near_ in [true, false]:
		g.leave_walk()
		if near_: g.reset(Vector3(20, 0, 66), 1.9); await wait(90); check("kıyı hatırlanır", g.landed)
		else: g.landed = false
		g.truck.place(Transform3D(Basis.IDENTITY, Vector3(55, -1.5, 46))); g.ground.update(Vector3(55, 0, 46), true); g.phase = "OFF"; await wait(200); check("kurtarma çıkar: %s" % g.plight(), g.plight() == "Sudan çıkar"); g.press("rescue"); await wait(120); var p := g.truck.global_position
		check("kıyıda %s" % p, not g.drowned() and Game.dry(p.x, p.z, 1.5) and g.truck.global_basis.y.y > .9 and g.phase != "OFF"); check("çok uzağa gitmez %.0f" % Vector2(p.x - 55, p.z - 46).length(), Vector2(p.x - 55, p.z - 46).length() < 120)
	# --- The winch with a dead engine ---
	g.reset(hill, down + PI); g.truck.handbrake = false; await wait(60); g.phase = "OFF"; var h := g.truck.global_transform * Winch.HOOK; g.winch.anchor = h + g.truck.global_basis.z * 15 + Vector3(0, .5, 0); g.winch.length = 15.3; var was := g.truck.global_position; g.held.reel = 1.0; await wait(60 * 12); g.held.clear(); print("aküyle çekilen yol %.2f" % g.truck.global_position.distance_to(was))
	check("vinç aküyle çeker", g.phase == "OFF" and g.winch.attached() and g.winch.length < 13.5 and (g.truck.global_position - was).dot(g.winch.anchor - was) > 5)
	print("hands_test: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
