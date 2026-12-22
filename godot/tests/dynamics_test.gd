extends SceneTree
## godot --headless --path godot --script res://tests/dynamics_test.gd -- trace.json
const RATIO := {"-1": -3.6, "0": 0.0, "1": 3.8, "2": 2.25, "3": 1.45, "4": 1.0, "5": .79}
func _init() -> void:
	var cases: Array = JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0])); var worst := 0.0; var where := ""; var us := 0; var ticks := 0; var bad := 0
	for n in cases.size():
		var k: Dictionary = cases[n]; var c: Dictionary = k.c; var d := Dynamics.new(); var off := 0.0
		d.gas = c.gas; d.brake = c.brake; d.ratio = RATIO[str(int(c.gear))]; d.low = c.range == "low"; d.rear_only = c.drive == "rwd"; d.front_only = c.drive == "fwd"; d.auto_box = c.autoBox; d.own_clutch = c.clutch == "auto"; d.engage = c.engage; d.centre = {"4lock": 2, "4lsd": 1}.get(c.drive, 0)
		d.front = {"lock": 2, "lsd": 1}.get(c.front, 0); d.rear = {"lock": 2, "lsd": 1}.get(c.rear, 0); d.tcs = c.tcs; d.park = c.park; d.psi = c.psi; d.bias = c.bias
		for i in 4: d.w[i] = k.v0 / .43
		for s in k.steps:
			for i in 4: var o: Array = s.in[i]; d.kind[i] = o[0]; d.rut[i] = o[1]; d.load_[i] = o[2]; d.scale[i] = o[3]; d.steer[i] = o[4]; d.du[i] = o[5]; d.dv[i] = o[6]; d.air[i] = o[7]; d.roll[i] = o[8]
			var t := Time.get_ticks_usec(); d.advance(); us += Time.get_ticks_usec() - t; ticks += 1
			var got := [d.e]; for a in [d.w, d.angle, d.ix, d.iy, d.slip]: got.append_array(Array(a))
			got.append_array([d.ct, d.cut])
			for i in got.size():
				var x := absf(got[i] - s.out[i]) / maxf(1.0, absf(s.out[i])); off = maxf(off, x)
				if x > worst: worst = x; where = "case %d value %d: %f / %f" % [n, i, got[i], s.out[i]]
		if off > 1e-6: bad += 1; print("case ", n, " off by ", off, " gear ", c.gear, " ", c.drive, " ", c.front, " ", c.rear)
	print("worst ", worst, " ", where, " bad ", bad, "/", cases.size(), "  us per tick ", us / ticks); quit(1 if bad else 0)
