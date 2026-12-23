extends Node3D
## Pressed ground: what the wheels stand on is exactly the pressed ground, whichever way it was brought up to date.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func _ready() -> void:
	World.boot() if World.has_method("boot") else null
	var g := Ground.new(); add_child(g); var rng := RandomNumberGenerator.new(); rng.seed = 11; var at := Vector3(35, 0, 440); at.y = World.height(at.x, at.z); g.update(at, true)
	var time := PackedFloat64Array(); var way := .3; var seen := {}
	for s in 900:
		# Four wheels creep, dig in one spot, then go on, across the edges of squares and of the 32 m picture tiles.
		way += rng.randf_range(-.04, .04); var pace := 0.0 if s % 200 > 120 else 3.0; at += Vector3(sin(way), 0, cos(way)) * pace / 60
		for w in 4:
			var o := Vector2(.81 if w % 2 else -.81, 1.25 if w < 2 else -1.25).rotated(-way); g.ruts.stamp(at.x + o.x, at.z + o.y, sin(way), cos(way), rng.randf_range(.4, 2.2), rng.randf(), pace, rng.randf(), World.kind(at.x + o.x, at.z + o.y))
		var t := Time.get_ticks_usec(); g.update(at); time.append((Time.get_ticks_usec() - t) / 1000.0)
		if s % 60 == 59:
			var wrong := 0; var late := 0
			for q in g.parts:
				seen[q] = true; if g.stale.has(q): late += 1; continue
				if g.fine[q] != g.square(q.x, q.y) or (g.parts[q] as ConcavePolygonShape3D).get_faces() != g.fine[q]: wrong += 1
			check("adım %d: %d kare yanlış (%d kare, %d sırada)" % [s, wrong, g.parts.size(), late], wrong == 0 and g.parts.size() > 0); check("sırada az iş kalır: %d" % late, late < 24)
	# Far away and back again.
	g.update(Vector3(300, 0, 300), true); check("uzaktaki kareler bırakılır", g.parts.is_empty() and g.stale.is_empty()); g.update(at, true); var ok := g.parts.size() > 0
	for q in g.parts: ok = ok and g.fine[q] == g.square(q.x, q.y)
	check("geri gelince aynı", ok)
	# Every node pressed is known to all the squares it belongs to.
	var lost := 0
	for k in g.ruts.tiles: for i in 128 * 128: if g.ruts.tiles[k].mm[i]:
		var x: int = k.x * 128 + i % 128 + 5760; var z: int = k.y * 128 + i / 128 + 5760
		for a in range((x - 1) / 10, x / 10 + 1): for b in range((z - 1) / 10, z / 10 + 1): if not g.ruts.squares.has(Vector2i(a, b)): lost += 1
	check("her çukur noktası karesinde: %d eksik" % lost, lost == 0); time.sort()
	print("güncelleme orta %.3f p95 %.3f ms, %d kare" % [time[time.size() / 2], time[time.size() * 95 / 100], seen.size()]); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
