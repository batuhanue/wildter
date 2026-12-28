extends Node3D
## The truck in the undergrowth and its sound: runs the real scene for a few seconds.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func wait(k: int) -> void: for i in k: await get_tree().physics_frame
func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); var main: Node = load("res://main.tscn").instantiate(); add_child(main); await wait(5); var g: Game = main.game
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	
	g.leave_walk(); g.phase = "RUNNING"; var t := g.truck; var best := []
	# The nearest good boulder to a few places: drive over it.
	for c in [Vector2i(8, -17), Vector2i(10, -14), Vector2i(-6, -9), Vector2i(20, 12), Vector2i(-20, 15), Vector2i(12, 20), Vector2i(3, 18)]:
		var low := g.brush.cover.low(c)
		for k in low: for s in low[k].get("stones", []): if s[3] > .25 and World.normal(s[0], s[1]).y > .985: best.append(s)
	check("taş var: %d" % best.size(), best.size() > 0); var s: Array = best[0]; var us := Time.get_ticks_usec(); for i in 9: g.brush.cover.low(Vector2i(i, 14)); print("hücre ", (Time.get_ticks_usec() - us) / 9, " us")
	g.reset(Vector3(s[0] + .81, 0, s[1] - 7), 0); await wait(40); check("taş gövdeleri", g.brush.beds.values().any(func(b: Dictionary) -> bool: return b.body != null))
	g.held = {gas = .5}; var hit := 0.0; var roll := 0.0; var knocks := 0; var leaf := 0.0
	for i in 200: await get_tree().physics_frame; hit = maxf(hit, t.jolt); roll = maxf(roll, absf(rad_to_deg(t.global_basis.get_euler().z))); knocks += int(t.on_stone.any(func(x: bool) -> bool: return x)); leaf = maxf(leaf, g.sound.leaves)
	print("yarım gaz ", t.throttle, " hız ", t.speed, " taşta ", knocks, " tik, yatma ", roll, " yaprak ", leaf); check("kademeli gaz", is_equal_approx(t.throttle, .5)); check("tekerlek taşa çıktı", knocks > 0)
	var bent := []
	for b in main.scenery.batches: if b.id in Scenery.STONES and float(b.node.material_override.get_shader_parameter("sway") if b.node.material_override.get_shader_parameter("sway") != null else 0.0) > 0: bent.append(b.id)
	check("taşlar eğilmez %s" % [bent], bent.is_empty())
	for id in g.sound.clips:
		if not g.sound.clips[id] is AudioStreamWAV: continue # a tune of an order, played once
		var c: AudioStreamWAV = g.sound.clips[id]; var total := int(c.get_length() * c.mix_rate)
		check("döngü sonu %s %d/%d" % [id, c.loop_end, total], c.loop_mode == AudioStreamWAV.LOOP_DISABLED or c.loop_end > c.loop_begin + 50 and c.loop_end < total)
	var names := g.sound.live.keys(); print("çalan ", names); check("motor sesi", names.any(func(x: String) -> bool: return x.begins_with("on_") or x.begins_with("off_"))); check("lastik sesi", names.any(func(x: String) -> bool: return x.begins_with("tire_")))
	check("ana ses açık", AudioServer.get_bus_volume_linear(0) > .5); g.frozen = true; await wait(60); check("duraklayınca susar", AudioServer.get_bus_volume_linear(0) < .02)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(bad)
