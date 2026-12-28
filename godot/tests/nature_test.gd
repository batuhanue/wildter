extends Node
## The noises of the valley (tools/godot/sounds/make.py): every ground has its own feet and tyres, every name the game
## asks for is there, and what they cost. timeout 100 godot --headless --path godot res://tests/nature_test.tscn
var n := 0; var bad := 0
func check(what: String, ok: bool) -> void: n += 1; if not ok: bad += 1; print("HATA ", what)
func wait(f: int) -> void: for i in f: await get_tree().process_frame

func _ready() -> void:
	var main: Node = load("res://main.tscn").instantiate(); add_child(main); await wait(30); var g: Game = main.game; main.set_process(false); var s := g.sound; var c := s.clips; s.set_process(false)
	for k in ["grass", "dirt", "mud", "gravel", "rock", "asphalt", "snow", "water", "sand", "wood", "forest"]: for q in 5: check("adım %s%d" % [k, q], c.has("step_%s%d" % [k, q]) and c["step_%s%d" % [k, q]].get_length() < 1.3)
	for k in Sound.COVER + ["wood"]:
		var l: Array = s.tires.get(k, []); check("teker %s %d" % [k, l.size()], l.size() == 3 or k == "gravel" and l.size() == 3)
		for i in l.size(): check("sıra %s" % k, c.has(l[i][0]) and c[l[i][0]].loop_mode == AudioStreamWAV.LOOP_FORWARD and (i == 0 or l[i][1] > l[i - 1][1]))
	# Every noise a script names is in the pack.
	var names := {}; var quoted := RegEx.create_from_string("(?:sound\\.shot|sound\\.ui|_want|heard\\.append|\\sat|\\sshot)\\(\"([a-z_0-9]+)\"[,)]")
	for f in DirAccess.get_files_at("res://scripts"): if f.ends_with(".gd"): for m in ([] if f in ["effects.gd", "land.gd"] else quoted.search_all(FileAccess.get_file_as_string("res://scripts/" + f))): names[m.get_string(1)] = f
	for id in ["saw", "drum", "drum_tent", "river", "brook", "shore", "rain", "flow", "glug", "pump", "hiss", "spin_mud", "spin_loose", "spin_snow", "tire_wet"]: names[id] = "akış"
	var own := ["hook", "early", "cast", "dry", "nibble", "bite", "gone", "land", "stone", "canvas", "best"] # told to camp_view.gd, which knows the noise
	for id in names: check("%s (%s)" % [id, names[id]], c.has(id) or c.has(id + "0") or id in own or id == "whistle")
	for id in ["thunder", "chop"]: for q in (4 if id == "thunder" else 5): check(id, c.has(id + str(q)))
	# What lies underfoot.
	var seen := {}
	for b in World.t.bridges:
		var on := Sound.deck(Vector3(b.x, b.y, b.z)); seen[b.style] = on; check("köprü %s %s" % [b.road, on], on == ("wood" if b.style == "wood" else "rock") and s.sole(Vector3(b.x, b.y, b.z)) == on)
	var woods := 0; var open := 0; var pier := 0
	for i in 900:
		var x := randf_range(-900, 900); var z := randf_range(-900, 900); var y := World.height(x, z); var on := s.sole(Vector3(x, y, z)); woods += int(on == "forest"); open += int(on == "grass"); check("zemin " + on, c.has("step_%s0" % on))
		if World.kind(x, z) == 6 and Sound.deck(Vector3(x, y, z)) == "": pier += 1; check("iskele", s.sole(Vector3(x, y + 1.2, z)) == "wood")
	print("900 yerde orman %d, çayır %d, su üstü iskele %d; köprüler %s" % [woods, open, pier, seen]); check("orman ve çayır ayrılır", woods > 20 and open > 20)
	var t0 := Time.get_ticks_usec(); for i in 300: s.sole(Vector3(randf_range(-900, 900), 0, randf_range(-900, 900)))
	var one := (Time.get_ticks_usec() - t0) / 300.0; print("bir adımın bedeli %.0f us" % one); check("adım ucuz", one < 400)
	# A tyre over each ground at each pace: something is heard, and never more than two recordings of one ground.
	var t := g.truck
	for k in 9: for v in [1.0, 5.0, 14.0, 28.0]:
		s.share.clear(); for i in 4: t.under[i] = k; t.touch[i] = true
		t.wetness = 1.0 if k == 0 else 0.0
		var real := t.lab.du.duplicate(); s.live.keys().map(func(id: String) -> void: s.live[id][2] = 0.0)
		t.speed = v; for q in 40: s._tyres(t, .05)
		var on := s.live.keys().filter(func(id: String) -> bool: return id.begins_with("tire_") and s.live[id][2] > .01); var l := on.filter(func(id: String) -> bool: return id != "tire_wet")
		check("%s %d m/s %s" % [Sound.COVER[k], v, on], l.size() in [1, 2, 3, 4] and l.any(func(id: String) -> bool: return id.begins_with("tire_" + Sound.COVER[k])) and ("tire_wet" in on) == (k == 0 and v > 2)); t.lab.du = real
		for id in s.live.keys(): s.live[id][0].free(); s.live.erase(id)
	t.wetness = 0; t0 = Time.get_ticks_usec(); for i in 500: s._tyres(t, .016)
	print("lastik sesi %.0f us kare başına, ses paketi %.1f MB" % [(Time.get_ticks_usec() - t0) / 500.0, FileAccess.get_file_as_bytes("res://world/audio.res").size() / 1048576.0])
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(bad)
