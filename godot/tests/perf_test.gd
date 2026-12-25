extends Node3D
## Repeatable Ultra GPU/CPU benchmark: static layer isolation (patch & grass) + 360-frame driving route.
## godot --rendering-method mobile --disable-vsync --max-fps 0 --fixed-fps 60 --path godot res://tests/perf_test.tscn -- --quality=ultra

var main_node: Node3D
var g: Game
var phase_idx := 0
var sub_ticks := 0
var ticks := 0
var warmup := 90
var total_samples := 360

var layer_order := ["all_before", "no_patch", "all_mid", "no_grass", "all_after"]
var layer_samples := {}
var saved_vis: Array[Node3D] = []

var gpu_samples := PackedFloat64Array()
var cpu_draw_samples := PackedFloat64Array()
var wall_samples := PackedFloat64Array()
var draw_calls := PackedInt64Array()
var primitives := PackedInt64Array()
var lap_sums := {}
var phys_sums := {}
var grass_node_count_sum := 0
var last_us := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	process_priority = 100
	seed(7)
	Day.held = 100.0
	Prefs.file = ConfigFile.new()
	Quality.name_ = "ultra"
	Quality.fps = 0
	Engine.max_fps = 0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	main_node = (load("res://main.tscn") as PackedScene).instantiate() as Node3D
	add_child(main_node)
	g = main_node.get("game") as Game
	for o in main_node.find_children("*", "", true, false):
		if o is Menu:
			(o as Control).visible = false
		elif o is Report:
			var rp := o as Report
			rp.set_on(false)
			rp.set_process(false)
	var hud_node: Control = main_node.get("hud") as Control
	var day_node: Day = main_node.get("day") as Day
	var land_node: Land = main_node.get("land") as Land
	var scenery_node: Scenery = main_node.get("scenery") as Scenery
	var cam_node: Camera3D = main_node.get("cam") as Camera3D
	hud_node.visible = true
	day_node.minutes = 630.0
	g.frozen = false
	g.reset(Vector3(-17.3, 0.0, -93.0), 0.08)
	g.phase = "RUNNING"
	g.truck.handbrake = false
	g.chocked = false
	g.pose(0.0)
	main_node.set("focus", g.focus)
	land_node.update(cam_node, g.focus)
	scenery_node.update(cam_node, g.focus, true)
	g.frozen = true
	var vp := get_viewport().get_viewport_rid()
	RenderingServer.viewport_set_measure_render_time(vp, true)
	for name_k in layer_order:
		layer_samples[name_k] = PackedFloat64Array()
	Lap.on = true
	Lap.clear()
	last_us = Time.get_ticks_usec()

func _set_layer_state(tag: String) -> void:
	for n in saved_vis:
		if is_instance_valid(n):
			n.visible = true
	saved_vis.clear()
	var land_node: Land = main_node.get("land") as Land
	if tag == "no_patch":
		if land_node.patch.visible:
			land_node.patch.visible = false
			saved_vis.append(land_node.patch)
	elif tag == "no_grass":
		for n in land_node.grass_chunks.values():
			var nd := n as Node3D
			if is_instance_valid(nd) and nd.visible:
				nd.visible = false
				saved_vis.append(nd)

func _process(_delta: float) -> void:
	Engine.max_fps = 0
	var vp := get_viewport().get_viewport_rid()
	var rs := RenderingServer

	# Phase 0..4: Static layer isolation at driving camera pose (24 warmup + 40 measured frames per state)
	if phase_idx < layer_order.size():
		var cur_tag: String = layer_order[phase_idx]
		if sub_ticks == 0:
			_set_layer_state(cur_tag)
		sub_ticks += 1
		if sub_ticks > 24:
			var arr: PackedFloat64Array = layer_samples[cur_tag]
			arr.append(rs.viewport_get_measured_render_time_gpu(vp))
			layer_samples[cur_tag] = arr
		if sub_ticks >= 64:
			phase_idx += 1
			sub_ticks = 0
			if phase_idx == layer_order.size():
				_set_layer_state("restore")
				Day.held = -1.0
				g.frozen = false
				g.held["gas"] = true
				Lap.on = true
				Lap.clear()
				last_us = Time.get_ticks_usec()
		return

	# Phase 5: Active uncapped driving route (90 warmup + 360 measured frames)
	if g.frozen:
		return
	ticks += 1
	if ticks < 160:
		g.held["gas"] = true
		g.held.erase("brake")
		g.wheel = 0.22 * sin(float(ticks) * 0.045)
		g.truck.handbrake = false
	elif ticks < 210:
		g.held["gas"] = true
		g.wheel = 0.82
		g.truck.handbrake = ticks < 188
	elif ticks < 320:
		g.held["gas"] = true
		g.wheel = -0.55 * sin(float(ticks - 210) * 0.05)
		g.truck.handbrake = false
	else:
		g.held["gas"] = true
		g.wheel = 0.30 * cos(float(ticks) * 0.04)
		g.truck.handbrake = false

	var now_us := Time.get_ticks_usec()
	var wall_ms := float(now_us - last_us) / 1000.0
	last_us = now_us

	if ticks > warmup:
		var g_ms := rs.viewport_get_measured_render_time_gpu(vp)
		var c_ms := rs.viewport_get_measured_render_time_cpu(vp) + rs.get_frame_setup_time_cpu()
		gpu_samples.append(g_ms)
		cpu_draw_samples.append(c_ms)
		wall_samples.append(wall_ms)
		draw_calls.append(rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
		primitives.append(rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		var land_node: Land = main_node.get("land") as Land
		grass_node_count_sum += land_node.grass_chunks.size()
		for k in Lap.frame:
			lap_sums[k] = float(lap_sums.get(k, 0.0)) + float(Lap.frame[k]) / 1000.0
		for k in Lap.step:
			phys_sums[k] = float(phys_sums.get(k, 0.0)) + float(Lap.step[k]) / 1000.0
	Lap.clear()

	if gpu_samples.size() >= total_samples:
		_finish()

static func _stats(arr: PackedFloat64Array) -> Dictionary:
	var a := Array(arr)
	a.sort()
	var n := a.size()
	var s := 0.0
	for v in a:
		s += float(v)
	return {
		"mean": snappedf(s / max(1, n), 0.001),
		"p50": snappedf(float(a[int(n * 0.50)]), 0.001),
		"p95": snappedf(float(a[min(n - 1, int(n * 0.95))]), 0.001),
		"p99": snappedf(float(a[min(n - 1, int(n * 0.99))]), 0.001),
	}

static func _istats(arr: PackedInt64Array) -> Dictionary:
	var a := Array(arr)
	a.sort()
	var n := a.size()
	var s := 0
	for v in a:
		s += int(v)
	return {
		"mean": int(round(float(s) / max(1, n))),
		"p50": int(a[int(n * 0.50)]),
		"p95": int(a[min(n - 1, int(n * 0.95))]),
		"max": int(a[n - 1]),
	}

func _finish() -> void:
	var n := float(max(1, gpu_samples.size()))
	var lap_avg := {}
	for k in lap_sums:
		lap_avg[k] = snappedf(float(lap_sums[k]) / n, 0.001)
	var phys_avg := {}
	for k in phys_sums:
		phys_avg[k] = snappedf(float(phys_sums[k]) / n, 0.001)
	var pos: Vector3 = g.truck.global_position
	var b0: float = float(_stats(layer_samples["all_before"])["p50"])
	var np: float = float(_stats(layer_samples["no_patch"])["p50"])
	var bm: float = float(_stats(layer_samples["all_mid"])["p50"])
	var ng: float = float(_stats(layer_samples["no_grass"])["p50"])
	var ba: float = float(_stats(layer_samples["all_after"])["p50"])
	var out := {
		"frames": gpu_samples.size(),
		"static_gpu_p50_ms": snappedf((b0 + bm + ba) / 3.0, 0.001),
		"patch_delta_gpu_ms": snappedf((b0 + bm) * 0.5 - np, 0.001),
		"grass_delta_gpu_ms": snappedf((bm + ba) * 0.5 - ng, 0.001),
		"gpu_ms": _stats(gpu_samples),
		"cpu_draw_ms": _stats(cpu_draw_samples),
		"wall_ms": _stats(wall_samples),
		"draw_calls": _istats(draw_calls),
		"primitives": _istats(primitives),
		"grass_chunks_avg": snappedf(float(grass_node_count_sum) / n, 0.1),
		"lap_frame_ms": lap_avg,
		"lap_phys_ms": phys_avg,
		"end_pos": [snappedf(pos.x, 0.01), snappedf(pos.y, 0.01), snappedf(pos.z, 0.01)],
		"end_kmh": snappedf(g.truck.speed * 3.6, 0.1),
	}
	print("BENCH_JSON: ", JSON.stringify(out))
	get_tree().quit(0)
