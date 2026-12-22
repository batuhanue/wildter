extends Node3D
## The truck in the undergrowth and its sound: runs the real scene for a few seconds.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func wait(k: int) -> void: for i in k: await get_tree().physics_frame
func _ready() -> void:
	var main: Node = load("res://main.tscn").instantiate(); add_child(main); await wait(5); var g: Game = main.game; var t := g.truck; var best := []
	# The nearest good boulder to a few places: drive over it.
	for c in [Vector2i(8, -17), Vector2i(10, -14), Vector2i(-6, -9), Vector2i(20, 12), Vector2i(-20, 15), Vector2i(12, 20), Vector2i(3, 18)]:
		var low := g.brush.cover.low(c)
		for k in low: for s in low[k].get("stones", []): if s[3] > .25 and World.normal(s[0], s[1]).y > .985: best.append(s)
	check("taş var: %d" % best.size(), best.size() > 0); var s: Array = best[0]; var us := Time.get_ticks_usec(); for i in 9: g.brush.cover.low(Vector2i(i, 14)); print("hücre ", (Time.get_ticks_usec() - us) / 9, " us")
	g.reset(Vector3(s[0] + .81, 0, s[1] - 7), 0); await wait(40); check("taş gövdeleri", g.brush.beds.values().any(func(b: Dictionary) -> bool: return b.body != null))
	g.held = {gas = .5}; var hit := 0.0; var roll := 0.0; var knocks := 0; var leaf := 0.0
	for i in 200: await get_tree().physics_frame; hit = maxf(hit, t.jolt); roll = maxf(roll, absf(rad_to_deg(t.global_basis.get_euler().z))); knocks += int(t.on_stone.any(func(x: bool) -> bool: return x)); leaf = maxf(leaf, g.sound.leaves)
	print("yarım gaz ", t.throttle, " hız ", t.speed, " taşta ", knocks, " tik, yatma ", roll, " yaprak ", leaf); check("kademeli gaz", is_equal_approx(t.throttle, .5)); check("tekerlek taşa çıktı", knocks > 0)
	var names := g.sound.live.keys(); print("çalan ", names); check("motor sesi", names.any(func(x: String) -> bool: return x.begins_with("on_") or x.begins_with("off_"))); check("lastik sesi", names.any(func(x: String) -> bool: return x.begins_with("tire_")))
	check("ana ses açık", AudioServer.get_bus_volume_linear(0) > .5); g.frozen = true; await wait(60); check("duraklayınca susar", AudioServer.get_bus_volume_linear(0) < .02)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(bad)
