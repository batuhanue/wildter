extends Node
## A torn sidewall at every corner: the jack, the wheels changing places, and new tyres from the stack.
## godot --headless --path godot --fixed-fps 60 res://tests/spare_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Beside the wheel, on whichever clear spot it can be picked out from.
func at_wheel(i: int) -> void:
	var h := Gear.HUBS[i]; var to := c.beside(h.x * 1.15, h.y); to.y = World.height(to.x, to.z) + .36; g.leave_walk()
	for o in [[2.1, 0], [2.35, 0], [2.0, .5], [2.0, -.5], [2.35, .7], [2.35, -.7]]:
		var q := c.beside(h.x * o[0], h.y + o[1]); q.y = World.height(q.x, q.z) + .1
		if not Walker.clear(g.get_world_3d().direct_space_state, q): continue
		g.stand(q, 0); await wait(4); var d := to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim()
		if g.aim.get("kind") == "wheel" and g.aim.wheel == i: return
func on(i: int) -> bool: return g.truck.touch[i]
func _ready() -> void:
	var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var kit := g.truck.kit; var s := kit.spare; g.reset(Vector3(NAN, 0, 0)); g.go_home(); await wait(120) # somebody inside with a foot off the brake would let it roll
	var rock := PackedInt32Array([4, 4, 4, 4])
	for v in [3.0, 9.0]:
		var k := Gear.new(); k.step(1.0 / 60, {psi = 14.0}, [true, true, true, true], [.15, .15, .15, .15], rock, v); check("%s m/s kaya: delik %s, yanak %s" % [v, k.hole, k.spare.torn], k.hole.all(func(h: bool) -> bool: return h) and k.spare.torn.all(func(h: bool) -> bool: return h == (v > 6)))
	for i in 4:
		kit.hole[i] = true; s.torn[i] = true; s.good = true; await wait(500); var from := g.truck.global_position
		for k in 4:
			await at_wheel(i); check("teker %d, iş %d: %s %s göz %s hedef %s araç %s" % [i, k, g.aim.get("name"), g.aim.get("e"), g.eye_next, g.aim.get("at"), g.truck.global_position], g.aim.get("kind") == "wheel" and g.aim.wheel == i and g.aim.icon == "jack"); g.press("act"); check("iş başlar %d/%d: %s %s" % [i, k, s.job, said], s.job.get("stage") == k); await wait(30)
			if k == 1: check("kriko görünür", g.tools.jack[0].visible and g.tools.jack[2].visible)
			await wait(int(Spare.CHANGE[k].s * 60 / 2)); if k == 2: check("stepne kapaktan ayrı", g.view.loose)
			await wait(int(Spare.CHANGE[k].s * 60 / 2))
			if k == 1 or k == 2: check("teker %d havada, iş %d: %s" % [i, k, g.truck.touch], not on(i) and range(4).filter(on).size() == 3)
			if k == 1: g.stand(c.beside(-1.75, .35) + Vector3(0, .3, 0), 0); await wait(3); g.toggle_seat(); check("krikodayken binilmez: " + said, g.walker != null)
		check("bitti %d" % i, s.job.is_empty() and not kit.hole[i] and not s.torn[i] and not s.good); await wait(180); var d := g.truck.global_position - from
		check("araç yerinde %d: %s" % [i, d], range(4).all(on) and d.length() < .16 and not g.tools.jack[0].visible and not g.view.loose)
	# Saved and loaded; the stack sells new ones.
	kit.hole[1] = true; s.torn[1] = true; var snap := kit.snapshot(); var k2 := Gear.new(); k2.restore(JSON.parse_string(JSON.stringify(snap)), {psi = 14.0}); check("kayıt", k2.spare.torn[1] and not k2.spare.good and k2.worn() == 2)
	await at_wheel(1); g.press("act"); check("stepne yok: " + said, s.job.is_empty())
	var stacks := c.things.all("tyres"); check("lastikçi sayısı %d" % stacks.size(), stacks.size() > 5)
	if stacks: 
		var t: Dictionary = stacks[0]; var spot := Vector3(NAN, 0, 0)
		for a in 24: 
			var q := Vector3(t.x + sin(a * .2618) * 1.5, 0, t.z + cos(a * .2618) * 1.5); q.y = World.height(q.x, q.z) + .15
			if not Walker.clear(g.get_world_3d().direct_space_state, q): continue
			g.leave_walk(); g.stand(q, 0); await wait(3); var d := Vector3(t.x, World.height(t.x, t.z) + .5, t.z) - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim()
			if g.aim.get("kind") == "tyres": spot = q; break
		check("yığın seçilir: %s" % [g.aim.get("name")], not is_nan(spot.x)); g.freight.money = 1000
		if not is_nan(spot.x):
			g.press("act"); check("araç uzakta: " + said, g.freight.money == 1000); var home := g.truck.global_transform; g.truck.place(Transform3D(home.basis, Vector3(t.x + 6, World.height(t.x + 6, t.z) + 1, t.z))); g._aim(); g.press("act"); check("yeni lastik: %s %s" % [said, g.freight.money], g.freight.money == 1000 - 2 * Spare.JACK.price and kit.worn() == 0 and not kit.hole[1])
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
