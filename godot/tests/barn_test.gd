extends Node
## The barns: gates that slide apart, a walker and the truck that go in, a roof that keeps the rain off, the save, the
## turning ventilators on the ridge and the brook into Çamlıgöl.
## godot --headless --path godot --fixed-fps 60 res://tests/barn_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func gate_at(b: Dictionary) -> int: ## how many solids stand in the doorway
	var p := Barns.spot(b.site, 0, Barns.OUT); var q := PhysicsShapeQueryParameters3D.new(); var s := BoxShape3D.new(); s.size = Vector3(1, 1, .1); q.shape = s
	q.transform = Transform3D(Basis(Vector3.UP, b.site.yaw), Vector3(p.x, b.site.y + 2, p.y)); q.exclude = [g.truck.get_rid()] + ([g.walker.get_rid()] if g.walker else []); return g.get_world_3d().direct_space_state.intersect_shape(q, 8).size()
func face(p: Vector3) -> void: var d := p - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length())

func _ready() -> void:
	var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var b := c.barns; check("%d ambar" % b.list.size(), b.list.size() >= 15)
	var kinds: PackedFloat32Array = World.t.blocks
	for x in b.list:
		var p := Barns.spot(x.site, 0, Barns.OUT); var found := 0
		for i in kinds.size() / 8:
			if absf(kinds[i * 8 + 1] - p.x) < .03 and absf(kinds[i * 8 + 3] - p.y) < .03: found += 1; check("kapı kutusu %s" % [kinds.slice(i * 8, i * 8 + 8)], absf(kinds[i * 8 + 4] - Barns.HALF * 2) < .02 and absf(kinds[i * 8 + 5] - Barns.HEAD) < .02 and absf(kinds[i * 8 + 6] - .2) < .02 and absf(kinds[i * 8 + 2] - x.site.y - Barns.HEAD / 2) < .02 and absf(angle_difference(kinds[i * 8 + 7], x.site.yaw)) < .01)
		check("kapı tek %d" % found, found == 1)
	var barn := b.near(-2, -72); check("Çamlıgöl ambarı", not barn.is_empty()); if barn.is_empty(): get_tree().quit(1); return
	var s: Dictionary = barn.site; var out := Barns.spot(s, 0, Barns.OUT + 1.7); var deep := Barns.spot(s, 0, 2)
	g.leave_walk(); g.stand(Vector3(out.x, World.height(out.x, out.y), out.y), 0); await wait(40); check("kapı kapalı", gate_at(barn) == 1)
	face(Vector3(deep.x, s.y + 1.5, deep.y)); await wait(8); check("hedef %s" % [g.aim], g.aim.get("kind") == "gate" and g.aim.e == "Aç")
	g.stick = Vector2(0, -1); await wait(120); var z := Barns.inside(s, g.walker.global_position.x, g.walker.global_position.z).y; check("kapalı kapı geçirmiyor %s" % z, z > Barns.OUT); g.stick = Vector2.ZERO; await wait(8)
	g.act(); check("açılıyor", barn.to == 1); await wait(12)
	if g.gates.leaves: check("kanatlar yolda", g.gates.leaves[0].visible and g.gates.leaves[1].visible)
	await wait(130); check("açıldı", barn.open == 1.0 and gate_at(barn) == 0)
	face(Vector3(deep.x, s.y + 1.5, deep.y)); g.stick = Vector2(0, -1); await wait(170); g.stick = Vector2.ZERO; var in_ := Barns.inside(s, g.walker.global_position.x, g.walker.global_position.z); check("içeride %s" % in_, in_.y < 4)
	check("çatı altı", c.roofed(g.walker.global_position.x, g.walker.global_position.z) and not c.roofed(out.x, out.y))
	if g.scenery:
		await wait(20); check("içi çiziliyor", g.scenery.extra.has("barn_inside")); check("fırıldaklar", g.vents.visible and g.vents.multimesh.visible_instance_count >= 2)
		var t := g.vents.turn; await wait(10); check("dönüyor", g.vents.turn != t)
	# From inside it shuts behind the player, but not on a truck that stands in it.
	check("dolu", b.use(barn, [Vector3(Barns.spot(s, .4, Barns.OUT).x, 0, Barns.spot(s, .4, Barns.OUT).y)]) == "Kapının arası dolu" and barn.to == 1)
	var kept := c.snapshot(); check("kayıt %s" % [kept.barns], kept.barns == [[roundi(s.x), roundi(s.z)]])
	check("kapanıyor", b.use(barn, []) == "" and barn.to == 0); await wait(140); check("kapandı", barn.open == 0.0 and gate_at(barn) == 1)
	b.restore(JSON.parse_string(JSON.stringify(kept.barns))); await wait(3); check("kayıttan açık", barn.open == 1.0 and gate_at(barn) == 0); b.restore(["x", [1], null]); b.reset(); await wait(3); check("yeniden kapalı", gate_at(barn) == 1)
	# The truck, set down inside facing the yard: held by the shut gate, out through the open one.
	for open in [false, true]:
		var p := Barns.spot(s, 0, 1.2); g.reset(Vector3(p.x, 0, p.y), s.yaw); g.phase = "CATCHING"; b.reset(); if open: b.use(barn, [])
		await wait(40); var from := Barns.inside(s, g.truck.global_position.x, g.truck.global_position.z); check("araç ambarda %s" % from, absf(from.y - 1.2) < .5); g.held.gas = .5; await wait(300); g.held.erase("gas"); var at := Barns.inside(s, g.truck.global_position.x, g.truck.global_position.z)
		check("araç %s: %s" % ["çıktı" if open else "durdu", at], at.y > Barns.OUT + 2 if open else at.y > 2 and at.y < Barns.OUT - 1.5); g.held.brake = 1.0; await wait(60); g.held.erase("brake")
	# The late brook: down all the way, into the lake.
	var brook: Dictionary = {}; for q in World.t.brooks: var i: int = q.x.size() - 1; if Vector2(q.x[i] - 74, q.z[i] - 68).length() < 12: brook = q
	check("batı deresi", not brook.is_empty()); if brook: for i in range(1, brook.y.size()): if brook.y[i] > brook.y[i - 1] + 1e-3: check("dere yukarı akıyor %d" % i, false)
	print("ambar: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
