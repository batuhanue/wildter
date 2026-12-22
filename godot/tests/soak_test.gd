extends Node3D
## Drives all over the map for many game minutes and watches memory, nodes and orphans: `-- --minutes=8`.
var g: Game; var t0 := 0
func line(m: float) -> Array:
	var p := Performance; return [m, OS.get_static_memory_usage() / 1048576, p.get_monitor(p.OBJECT_COUNT), p.get_monitor(p.OBJECT_NODE_COUNT), p.get_monitor(p.OBJECT_RESOURCE_COUNT), p.get_monitor(p.OBJECT_ORPHAN_NODE_COUNT), g.sound.live.size(), g.brush.beds.size()]
func _ready() -> void:
	var minutes := 6.0
	for a in OS.get_cmdline_user_args(): if a.begins_with("--minutes="): minutes = float(a.trim_prefix("--minutes="))
	DirAccess.remove_absolute(SaveGame.FILE); var main: Node = load("res://main.tscn").instantiate(); add_child(main); for i in 5: await get_tree().physics_frame
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g = main.game; g.leave_walk(); g.phase = "RUNNING"; var r := RandomNumberGenerator.new(); r.seed = 5; var first := []; var last := []; var tick := 0; var end := int(minutes * 3600); var bad := 0
	print("dakika MB nesne dugum kaynak yetim ses yatak")
	while tick < end:
		if tick % 1200 == 0: g.held = {}; g.reset(Vector3(r.randf_range(-1200, 1200), 0, r.randf_range(-1200, 1200)), r.randf() * TAU)
		if tick % 90 == 0: g.held = {["gas", "gas", "gas", "back", "brake"][r.randi() % 5]: r.randf_range(.3, 1)}; g.truck.steer_in = r.randf_range(-.6, .6)
		if tick % 2400 == 1200: g.press("camera")
		await get_tree().physics_frame; tick += 1
		var p := g.truck.global_position
		if not p.is_finite() or p.y < -60: bad += 1; print("HATA konum ", p); g.reset(Vector3(238, 0, -522), 0)
		if tick % 3600 == 0: last = line(tick / 3600.0); print(last); if first.is_empty(): first = last
	print("bitti, ", bad, " hata, artis ", last[1] - first[1], " MB, ", last[2] - first[2], " nesne"); get_tree().quit(bad)
