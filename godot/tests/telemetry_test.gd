extends Node
var checks := 0
var bad := 0
func check(what: String, ok: bool) -> void:
	checks += 1
	if not ok: bad += 1; printerr("FAIL: ", what)
func _ready() -> void:
	var pile := Telemetry.Pile.new()
	var times := PackedFloat32Array()
	for i in 989: times.append(10)
	for i in 11: times.append(1000)
	var zero := PackedFloat32Array(); zero.resize(1000)
	var samples: Array[PackedFloat32Array] = [times, zero, zero, zero, zero]
	pile.take(samples, 16.6667)
	var result := pile.tell()
	check("counts every sample", result.kare == 1000)
	check("weighted mean counts stalls", absf(result.fps - 1000000.0 / 20890) < .11)
	check("p99 does not cap one-second stalls at 200ms", result.p99_ms >= 1000)
	check("p50 is near ten milliseconds", result.p50_ms >= 10 and result.p50_ms < 10.3)
	check("late and jank counters", pile.late == 11 and pile.jolts == 11)
	var empty := Telemetry.Pile.new().tell()
	check("empty run is not fabricated FPS", empty.kare == 0 and empty.fps == 0 and empty.fps_dusuk1 == 0 and empty.fps_dusuk01 == 0)
	var missing := Telemetry.Pile.new()
	var unavailable: Array[PackedFloat32Array] = [PackedFloat32Array([10]), PackedFloat32Array([-1]), PackedFloat32Array([-1]), PackedFloat32Array([1]), PackedFloat32Array([1])]
	missing.take(unavailable, 16.6667)
	check("unavailable GPU timing is null rather than zero", missing.tell().gpu_ms == null and missing.tell().cizim_ms == null)
	var ear := Telemetry.Ear.new(); ear.since = Time.get_ticks_msec()
	ear._log_error("probe", "res://probe.gd", 7, "one", "fault", false, 2, [])
	ear._log_error("probe", "res://probe.gd", 7, "one", "fault", false, 2, [])
	ear._log_error("probe", "res://probe.gd", 7, "two", "another", false, 2, [])
	check("same error is deduplicated", ear.total == 3 and ear.found.size() == 2 and ear.all()[0].kez == 2)
	check("different errors at one location keep distinct codes", ear.all()[0].kod != ear.all()[1].kod)
	var jobs := []
	for j in 3: jobs.append(WorkerThreadPool.add_task(func() -> void:
		for i in 100: ear._log_error("thread", "res://thread.gd", 1, "concurrent", "", false, 0, [])))
	for j in jobs: WorkerThreadPool.wait_for_task_completion(j)
	check("concurrent logger loses no events", ear.total == 303)
	for i in 410: ear._log_error("probe", "res://%d.gd" % i, i, "bounded", "", false, 0, [])
	check("error catalogue is bounded and overflow explicit", ear.found.size() == 400 and ear.lost > 0)
	check("test save is isolated", _save_path(true) == "user://save-test.json" and _save_path(false) == SaveGame.FILE)
	check("clock supports more than 24 hours", Bot.hours(90061) == "25:01:01")
	var story := Story.new(); story.start("prolog")
	var count := 0
	for c in Story.book: count += c.missions.size()
	check("includes prologue and whole mission book", count == 29)
	var covered := true
	for chapter in Story.book:
		for mission in chapter.missions:
			for step in mission.steps:
				if step.get("on", step.get("has", "")) not in Bot.ACTIONS: covered = false
	check("every mission step in the book has a driver", covered)
	var driver := Bot.new(); driver.fish_power = .6
	for seed_ in [1, 7, 19, 67]:
		var fish := Angling.new(seed_); var caught := 0
		for tick in 18000:
			if driver._fish_input(fish): fish.press()
			else: fish.release()
			if fish.step(1.0 / 60): fish.settle(func(_x: float, _z: float) -> bool: return true, 420)
			if "land" in fish.heard: caught += 1
			fish.heard.clear()
			if fish.phase == "landed" and fish.t > 3.2: fish.again()
		check("actual fishing controller lands fish, seed %d" % seed_, caught >= 3)
	for id in ["spruce", "fallen_log", "bough_fir"]:
		var saw := Saw.new({id = id, h = 8.0}); var down := false
		for tick in 3600:
			down = driver._saw_input(saw, down); saw.down = down; saw.step(1.0 / 60)
			if saw.done >= saw.need: break
		check("actual saw controller completes " + id, saw.done >= saw.need)
	var telemetry := Telemetry.new(); telemetry.bot = driver
	telemetry.total.take(samples, 16.6667); telemetry.sampled_frames = 10; telemetry.sampled_ms = 1000
	check("summary includes instrumentation time in actual FPS", telemetry.summary().fps == 10.0 and telemetry.summary().fps_olcum_haric != 10.0)
	telemetry.free()
	driver.label.free(); driver.panel.free(); driver.free()
	print("TELEMETRY_TEST ", checks, " checks, ", bad, " failures")
	get_tree().quit(1 if bad else 0)
func _save_path(on: bool) -> String:
	Bot.on = on
	var p := SaveGame.path()
	Bot.on = false
	return p
