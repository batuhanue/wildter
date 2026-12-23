extends Node
## Animals, crows and their sounds: timeout 60 godot --headless --path godot res://tests/life_test.tscn
var fails := 0; var passes := 0
func check(what: String, ok: bool) -> void:
	if ok: passes += 1
	else: fails += 1; print("FAIL ", what)

func _ready() -> void:
	var h := Herds.new(); add_child(h)
	check("three kinds", h.all.size() > 80 and h.sets.size() == 3)
	for b in h.all: for s in b.spots: check("dry spot", World.kind(s.x, s.y) != 6 and World.kind(s.x, s.y) != 0)
	# Left alone: nobody runs, everybody stays by the herd.
	var some := h.all.slice(0, 12); var moved := 0
	for i in 60 * 60:
		for b in some: h.one(b, .05, []); moved += int(b.speed > .1); if b.speed > Herds.KINDS[b.kind][0] + .001: fails += 1
	check("they walk now and then", moved > 200)
	for b in some: check("stays home", b.spots.any(func(s: Vector2) -> bool: return s.distance_to(b.at) < 45))
	# A truck driven straight at them.
	for v in [6.0, 14.0, 22.0]: for i in range(0, h.all.size(), 9):
		var b := h.all[i]; var t := Vector2(b.at.x, b.at.y - 60); var close := 9.0
		for k in int(120 / v / .05):
			t.y += v * .05; h.one(b, .05, [[t, Vector2(0, v), true]])
			if absf(b.at.y - t.y) < 2.3: close = minf(close, absf(b.at.x - t.x))
		check("%s gives way at %d m/s: %.2f" % [b.kind, v, close], close > 1.25)
	h.near = h.all.slice(0, 30); var t0 := Time.get_ticks_usec()
	for i in 200: for b in h.near: h.one(b, .016, [[Vector2.ZERO, Vector2(0, 9), true]])
	var t1 := Time.get_ticks_usec(); for i in 200: h.draw()
	print("30 animals: step %d us, draw %d us a frame" % [(t1 - t0) / 200, (Time.get_ticks_usec() - t1) / 200])
	var clips: Dictionary = (load("res://world/audio.res") as Pack).data.clips
	for id in ["moo", "baa", "caw", "work", "cowbell"]: for q in 3: check(id, clips.has(id + str(q)))
	for id in ["bell", "flap", "brook"]: check(id, clips.has(id) and clips[id].get_length() > .5)
	for id in ["shore", "breeze", "fly0", "fly1", "bee"]: check(id, clips.has(id) and clips[id].get_length() > 1.5)
	# Waves only near a lake, louder with every step; Çamlıgöl's west edge lies at x 22.
	var was := 2.0
	for d in [0.0, 5.0, 20.0, 60.0, 100.0]: var k := LifeSound.surf(LifeSound.shore_of(22 - d, 46).y); check("surf at %d m: %.2f" % [d, k], k < was and (d > 1 or k > .95)); was = k
	check("no surf far off", LifeSound.surf(LifeSound.shore_of(-300, -300).y) == 0)
	# The chase camera: a rolling truck does not turn it round, and nothing makes it jump in one frame.
	var c := Chase.new(); c.reset(0); var last := 0.0; var worst := 0.0
	for i in 120: var o := i / 60.0 * PI; var y := c.head(1 / 60.0, Vector3(0, 0, cos(o)), cos(o), Vector3(0, 0, 8)); worst = maxf(worst, absf(y - last)); last = y
	check("camera heading %.3f" % worst, worst < .12); c.reset(0); check("full boom", c.reach(1 / 60.0, 6, 6) == 6.0); var n := c.reach(1 / 60.0, 6, 1); check("eases in %.2f" % n, n > 4 and n < 6)
	print("life: %d passed, %d failed" % [passes, fails]); get_tree().quit(1 if fails else 0)
