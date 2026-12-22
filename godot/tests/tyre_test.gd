extends SceneTree
## node tools/godot/tyretrace.mjs t.json; godot --headless --path godot --script res://tests/tyre_test.gd -- t.json
func _init() -> void:
	var steps: Array = JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0])); var s := SoftTyre.new(); var worst := 0.0; var where := ""; var us := 0
	for t in steps.size():
		var e: Dictionary = steps[t]; var l := PackedFloat64Array(); var c: Array[bool] = []; var v := PackedFloat64Array(); var w := PackedFloat64Array(); var k := PackedInt32Array()
		for o in e.in: l.append(o[0]); c.append(o[1]); v.append(o[2]); w.append(o[3]); k.append(int(o[4]))
		var a := Time.get_ticks_usec()
		for i in 4: var n := l[i]; s.squeeze(i, 1.0 / 60, c[i], func(d: float) -> float: return n - 37000 * d)
		s.step(1.0 / 60, PackedFloat64Array(e.cold), l, c, v, w, k); us += Time.get_ticks_usec() - a; var got := []
		for q in [s.heat, s.psi, s.squash, s.sink, s.press, s.grip, s.plough, s.roll]: got.append_array(Array(q))
		got.append_array([s.twist, s.flex(1)])
		for i in got.size():
			var x := absf(got[i] - e.out[i]) / maxf(1, absf(e.out[i]))
			if x > worst: worst = x; where = "step %d value %d: %f / %f" % [t, i, got[i], e.out[i]]
	print("tyre: worst ", worst, " ", where, "  us per tick ", us / steps.size(), "  ", "0 hata" if worst < 1e-5 else "HATA"); quit(0 if worst < 1e-5 else 1)
