extends Node
## The engine heard is the engine turning: every vehicle has recordings of its own, the loudest is the one nearest to
## its speed, they are played at exactly that speed, and the ones sounding together share a crank.
var n := 0; var bad := 0
func check(what: String, ok: bool) -> void:
	n += 1; if not ok: bad += 1; print("HATA ", what)

func _ready() -> void:
	var m := Motor.new(); add_child(m); var ids: Array = Cars.table().keys(); ids.append("wildter"); var seen := {}
	for id: String in ids:
		m.wear(id); var idle: float = Cars.of(id).idle if id != "wildter" else 850.0; var red: float = Cars.of(id).red if id != "wildter" else 5400.0
		check(id + " sekiz devir", m.rows.size() == 8 and m.periods.size() == 8 and m.rows[0] < idle and m.rows[7] >= red)
		for k in ["start", "failed", "shutdown", "pop0", "pop1", "pop2"]: check(id + " " + k, m.clips.has(k) and m.clips[k].loop_mode == AudioStreamWAV.LOOP_DISABLED)
		for i in 8:
			for k in ["on", "off"]:
				var s: AudioStreamWAV = m.clips.get("%s_%04d" % [k, int(m.rows[i])]); check("%s %s %d" % [id, k, m.rows[i]], s != null and s.loop_mode == AudioStreamWAV.LOOP_FORWARD and s.loop_begin == 0 and int(s.loop_end) % int(m.periods[i]) == 0 and absf(120.0 * 44100 / m.periods[i] / m.rows[i] - 1) < .003)
		seen[m.clips["on_%04d" % int(m.rows[3])].data.hex_encode().md5_text()] = id
		for r in [idle, red * .5, red]:
			for q in [0.0, .5, 1.0]:
				var w := m.mix(r, q); var sum := 0.0; for v in w.values(): sum += v[1] * v[1]
				check("%s %d %.1f güç %.2f" % [id, r, q, sum], sum > .55 and sum < 1.05 and w.size() <= 4)
	check("ayrı sesler %d" % seen.size(), seen.size() == ids.size())
	# A climb through the whole range, frame by frame.
	Engine.max_fps = 60; m.wear("wildter"); var wide := 0.0; var most := 0; var us := 0; var frames := 600; var far := 0
	for i in frames:
		var r := lerpf(850, 5400, float(i) / frames); var at := Time.get_ticks_usec(); m.frame(r, .8, 1, 1 / 60.0); us += Time.get_ticks_usec() - at; await get_tree().process_frame
		most = maxi(most, m.players.size()); if i > 30: var now := m.spread(); wide = maxf(wide, now); far += int(now > .02)
		for v in m.players.values(): if v[2] > .02 and absf(m.rows[v[1]] * v[0].pitch_scale / r - 1) > .0101: check("devir %d %.3f" % [r, m.rows[v[1]] * v[0].pitch_scale / r], false)
	print(".02 turu aşan kare: ", far); print("krank açıklığı %.3f tur, en çok %d oynatıcı, kare başına %.1f us" % [wide, most, float(us) / frames]); check("bir krank %.3f" % wide, wide < .08); check("az oynatıcı %d" % most, most <= 8)
	for i in 40: m.frame(850, 0, 0, 1 / 60.0); await get_tree().process_frame
	check("susar %d" % m.players.size(), m.players.is_empty())
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(bad)
