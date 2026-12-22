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
	print("life: %d passed, %d failed" % [passes, fails]); get_tree().quit(1 if fails else 0)
