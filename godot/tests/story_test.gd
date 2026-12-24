extends Node
## The first two missions with the player's own two buttons, the strip, the list and a save in between:
## godot --headless --path godot --fixed-fps 60 res://tests/story_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var main: Node3D; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func look(to: Vector3) -> void: var d := to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g.eye_next = g.walker.eye(); g._aim()
## From the first side the thing can be picked out from; a player steps round a stone in the way too.
func face(x: float, z: float, up := .3, off := 1.2, want := "") -> void:
	for t in 8:
		var p := Vector3(x + sin(t * .785) * off, 0, z + cos(t * .785) * off); p.y = World.height(p.x, p.z) + .1
		if not Walker.clear(g.get_world_3d().direct_space_state, p): continue
		if not g.walker: g.stand(p, 0)
		g.walker.global_position = p; await wait(4); look(Vector3(x, World.height(x, z) + up, z)); if not want or g.aim.get("kind", "") == want: return
	check("durulacak yer yok %.1f %.1f" % [x, z], false)
func hold(ticks: int) -> void: g.press("act"); g.held.hold = 1.0; await wait(ticks); g.held.erase("hold"); await wait(2)
func near(l: Array) -> Dictionary: return Guide.near(l, g.place())
func pack(id: String) -> void: # out of the trunk
	var tail := c.beside(0, -3.4); g.walker.global_position = Vector3(tail.x, World.height(tail.x, tail.z) + .1, tail.z); await wait(4); look(c.beside(0, -2.08) + Vector3(0, .92, 0)); check("bagaj: " + g.aim.get("kind", ""), g.aim.get("kind", "") == "trunk")
	for i in c.trunk.slots.size(): if c.trunk.slots[i] and c.trunk.slots[i][0] == id: var s := c.swap_slot(false, i); check(id + " çantaya " + s, s == ""); return
	check(id + " bagajda yok", c.bag.count(id) > 0)
func start() -> void: main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5); for o in main.find_children("*", "", true, false): if o is Menu: o.close()

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await start(); await wait(80); var s := g.story; var hud: Hud = main.hud
	var mine := FileAccess.get_file_as_string("res://data/chapters.json"); check("bölümler okunur", Story.book.size() >= 2 and mine.length() > 500 and s.missions().size() >= 12)
	check("ilk görev barınak: " + s.step().text, s.now().id == "barinak" and s.level() == 1); check("kampta çadır yok", not c.tents.any(func(t: Dictionary) -> bool: return Vector2(t.x - g.HOME.x, t.z - g.HOME.z).length() < 25)); check("odunluk boş", c.racks.any(func(k: Dictionary) -> bool: return k.own and k.left == 0)); check("ocak boş", near(c.fires).fuel == 0.0)
	check("rehber boruyu gösterir", g.guide != Vector3.INF and Guide.near(c.finds.filter(func(f: Dictionary) -> bool: return f.kind == "metal"), g.place()).x - g.guide.x < .01)
	# Pipes from around the camp.
	for i in 4: var f := near(c.finds.filter(func(q: Dictionary) -> bool: return q.kind == "metal")); await face(f.x, f.z, .1, 1.2, "find"); check("boru: " + g.aim.get("name", ""), g.aim.get("kind", "") == "find"); g.press("act"); await wait(2)
	check("dört boru %d" % c.bag.count("metal"), c.bag.count("metal") >= 4 and s.full(0)); await pack("tarp"); check("branda çantada", s.full(1))
	# A place for it: the plan shows where, the button puts the first pole in.
	var ok := false
	for r in range(5, 40, 3):
		for t in 12:
			var x: float = g.HOME.x + sin(t * .5236) * r; var z: float = g.HOME.z + cos(t * .5236) * r; var p := Vector3(x, World.height(x, z) + .1, z)
			if ok or World.kind(x, z) == 6 or not Walker.clear(g.get_world_3d().direct_space_state, p): continue
			g.walker.global_position = p; await wait(2); g.yaw = t * .5236; g.pitch = -.5; g.eye_next = g.walker.eye(); g._aim(); ok = c.shelter.ghost.get("ok", false) and g.aim.get("kind", "") == "shelter"
		if ok: break
	check("yer bulunur: " + str(g.aim.get("e")), ok); await hold(20); check("bırakınca durur", c.shelter.posts() == 0); await wait(40); check("yarım direk çıkar", c.shelter.work.is_empty())
	g._aim(); await hold(100); check("ilk direk dikilir", c.shelter.posts() == 1 and c.bag.count("metal") >= 3)
	for i in 4: if not c.shelter.planted[i]: var f := c.shelter.foot(i); await face(f.x, f.z, .25, 1.3); check("direk yeri: " + g.aim.get("name", ""), g.aim.get("what", "") == "post"); await hold(100)
	check("dört direk", c.shelter.posts() == 4 and c.stakes.size() == 4 and s.full(2)); await wait(3); check("direkler görünür", g.roofs.poles.all(func(o: Node3D) -> bool: return o.visible))
	# The canvas: tied to one, dragged to the next.
	for i in 4:
		var t := c.shelter.top(i); await face(t.x, t.z, t.y - World.height(t.x, t.z) - .1, .95); await wait(30); look(t - Vector3(0, .1, 0)); check("köşe %d: %s %s" % [i, g.aim.get("name", ""), g.aim.get("what", "")], g.aim.get("what", "") == "tie"); await hold(80); check("bağlandı %d" % i, c.shelter.tied[i])
		if i == 0: check("branda görünür, köşesi elde", g.roofs.canvas.visible and c.shelter.held >= 0)
	check("barınak kalktı", c.shelter.done() and c.tents.any(func(t: Dictionary) -> bool: return t.id == "shelter") and s.done.has("barinak")); await wait(30); check("tik görünür: %s" % str(hud.story.told.get("text")), hud.story.toast.visible and not hud.clock.visible); check("seviye puanı %d" % s.xp, s.xp > 100)
	await wait(60); for v in c.shelter.pos: if v.y < World.height(v.x, v.z) or v.y > World.height(v.x, v.z) + 3: check("branda yerinde", false); break
	# Water: brush, fire, lake, pot.
	check("ikinci görev", s.now().id == "su")
	for i in 4: var f := near(c.finds.filter(func(q: Dictionary) -> bool: return q.kind == "brush")); await face(f.x, f.z, .1, 1.2, "find"); check("çalı: " + g.aim.get("name", ""), g.aim.get("kind", "") == "find"); g.press("act"); await wait(2)
	await pack("matches"); await pack("pot"); var fire := near(c.fires); await face(fire.x, fire.z, .35, 1.6); check("ocağa çalı: " + g.aim.get("x", ""), g.aim.get("x", "") == "Çalı at"); for i in 3: g.press("alt")
	check("çalı ocakta", fire.fuel > 100); g.press("act"); check("ateş yanar", fire.lit and s.full(1))
	var shore := LifeSound.shore_of(g.place().x, g.place().z); var in_ := Vector2.ZERO
	for r in range(-3, 9): for t in 16: var q := Vector2(shore.x + sin(t * .3927) * r, shore.z + cos(t * .3927) * r); if World.kind(q.x, q.y) != 6 and in_ == Vector2.ZERO and c.near_water(Vector3(q.x, 0, q.y)): in_ = q
	g.walker.global_position = Vector3(in_.x, World.height(in_.x, in_.y) + .1, in_.y); await wait(5); for t in 12: g.yaw = t * .52; g.pitch = -.3; g._aim(); if g.aim.get("kind", "") == "water": break
	check("göl: %s" % str(g.aim.get("e")), g.aim.get("e", "") == "Su al"); g.press("act"); check("tencere elde", c.hand.get("id", "") == "pot"); await wait(3); check("tencere görünür", g.works.held.visible)
	await face(fire.x, fire.z, .35, 1.6); g.press("act"); check("tencere ateşte", fire.has("pot") and c.hand.is_empty()); fire.fuel = 200.0; fire.lit = true; await wait(60); check("ısınır", fire.pot > .5); fire.pot = Camp.WATER.boil - .2; await wait(30); check("kaynar: " + said, s.full(3)); var had := c.can
	await face(fire.x, fire.z, .35, 1.6); check("doldur: " + g.aim.get("e", ""), g.aim.get("e", "") == "Bidona doldur"); g.press("act"); check("bidon %.1f" % c.can, c.can == had + 3 and c.bag.count("pot") == 1 and s.done.has("su"))
	# The strip and the list.
	hud.story.show_strip(true); await wait(20); check("çanta şeridi %s" % [hud.story.ids], "can" in hud.story.ids and not hud.pads.act.visible); var was := c.can; hud.story.use("can"); check("içince azalır", is_equal_approx(c.can, was - .5)); hud.story.show_list(true); await wait(3); check("liste şeridi kapatır", hud.story.list.visible and not hud.story.strip.visible)
	var rows := hud.story.rows(); check("listede tik, çarpı, adımlar", rows[0][0] == "done" and rows.any(func(r: Array) -> bool: return r[0] == "now") and rows.any(func(r: Array) -> bool: return r[0].begins_with("step")) and rows.any(func(r: Array) -> bool: return r[0] == "wait")); hud.story.show_list(false)
	# All of it is there after coming back.
	var at := c.shelter.snapshot(); var full := c.can; var id: String = s.now().id; SaveGame.store(g); main.free(); await wait(3); await start(); s = g.story; check("kayıt: görev %s" % s.now().id, s.now().id == id and s.done.size() == 2); check("kayıt: barınak", c.shelter.done() and JSON.stringify(c.shelter.snapshot()) == JSON.stringify(at) and c.tents.any(func(t: Dictionary) -> bool: return t.id == "shelter")); check("kayıt: bidon", absf(c.can - full) < .01)
	# Down again, into the bag.
	c.bag.clear(); g.stand(Vector3(at[0], World.height(at[0], at[1]) + .1, at[1]) + Vector3(sin(at[2]), 0, cos(at[2])) * -2.5, 0); await wait(4); var y := World.height(at[0], at[1]); look(Vector3(at[0], y + .8, at[1])); check("barınakta uyunur: " + g.aim.get("e", ""), g.aim.get("e", "") == "İçeri gir"); g.press("alt"); check("toplanır", c.shelter.at.is_empty() and c.bag.count("metal") == 4 and c.bag.count("tarp") == 1 and c.stakes.is_empty())
	# The rest of the chain, told only: every step must be reachable and the last one ends the chapter.
	for guard in 200:
		var m := s.now(); if m.is_empty(): break
		for st in m.steps: if st.has("on"): s.tell(st.on, Story.need(st))
		if s.now() == m: s.fact = func(_w: String) -> float: return 99999.0
		s.look()
	check("bölüm biter %d/%d, seviye %d %s %s" % [s.done.size(), s.missions().size(), s.level(), s.now().get("id"), s.count], s.now().is_empty() and s.done.size() == s.missions().size())
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
