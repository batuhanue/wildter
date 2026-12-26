extends Node3D
## The ground dealt out over the frames ends up exactly as when all of it is done at once.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
## What every piece shows: seen or not, how fine, with which material; the grass and the ground under the player too.
func state(land: Land) -> Dictionary:
	var l := []; var m := land.mats
	for c in land.chunks: l.append([land.lods.find(c.mesh), [m.ground, m.whole, m.far].find(c.material_override)] if c.visible else null)
	var r := land.ribbons.map(func(o: Dictionary) -> Variant: return [o.lods.find(o.node.mesh), o.mats.find(o.node.material_override)] if o.node.visible else null)
	var g := {}; for k in land.grass_chunks: g[k] = land.grass_lods.find(land.grass_chunks[k].mesh)
	return {chunks = l, roads = r, grass = g, at = land.patch.position}
func differ(a: Array, b: Array) -> int:
	var k := 0; for i in a.size(): k += int(a[i] != b[i])
	return k
## Pieces that differ in any way but the allowed one: a finer cut, or the shadowed material, may stay a few metres longer
## (Land's hysteresis). A coarser look, or a missing piece, never may. Materials count from the fullest to the plainest.
func worse(a: Array, b: Array) -> int:
	var k := 0
	for i in a.size():
		if a[i] == b[i]: continue
		if a[i] == null or b[i] == null: k += 1; continue
		var fine_a: int = a[i][0]; var fine_b: int = b[i][0]
		if fine_a > fine_b or a[i][1] > b[i][1]: k += 1
	return k
func same(a: Dictionary, b: Dictionary) -> bool: return worse(a.chunks, b.chunks) == 0 and worse(a.roads, b.roads) == 0 and a.grass == b.grass and a.at == b.at
func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); var main: Node = load("res://main.tscn").instantiate(); add_child(main); for i in 5: await get_tree().process_frame
	main.set_process(false); var land: Land = main.land; var cam := Camera3D.new(); add_child(cam); cam.fov = 63; cam.make_current(); var dt := 1.0 / 60
	var one := PackedFloat64Array(); var all := PackedFloat64Array(); var eye := Vector3(-300, 40, -700); var last := {}
	# Across the valley at 25 m/s, over roads and through towns; every two seconds it stands still for a moment.
	for leg in 14:
		var way := Vector3(sin(leg * .7), 0, cos(leg * .7)).normalized() * 25
		for i in 120:
			eye += way * dt; eye.x = clampf(eye.x, -1300, 1300); eye.z = clampf(eye.z, -1300, 1300); cam.position = eye; var t := Time.get_ticks_usec(); land.step(cam, eye, dt); one.append((Time.get_ticks_usec() - t) / 1000.0)
			if i % 20 == 0: await get_tree().process_frame
			# At any moment the ground under the patch has the material with the hole for it.
			if i % 30 == 7:
				var ok := true
				for k in land.chunks.size():
					var p := land.mid[k]; var over := absf(p.x - land.corner.x) < 88 and absf(p.y - land.corner.y) < 88
					if over and (not land.chunks[k].visible or land.chunks[k].material_override != land.mats.ground): ok = false
				check("yakın zeminin altı, bacak %d" % leg, ok)
		for i in 26: land.step(cam, eye, dt)
		var a := state(land); var t := Time.get_ticks_usec(); land.update(cam, eye); all.append((Time.get_ticks_usec() - t) / 1000.0); var b := state(land)
		check("zemin parçaları en az o kadar ince (%d kötü)" % worse(a.chunks, b.chunks), worse(a.chunks, b.chunks) == 0); check("yollar en az o kadar ince (%d kötü)" % worse(a.roads, b.roads), worse(a.roads, b.roads) == 0); check("fark az", differ(a.chunks, b.chunks) + differ(a.roads, b.roads) < 12); check("ot aynı", a.grass == b.grass); check("yakın zemin aynı", a.at == b.at)
		check("bir şey değişti", b != last); last = b
	# A jump is caught up with at once.
	cam.position = Vector3(700, 60, 900); land.step(cam, cam.position, dt); var a := state(land); land.update(cam, cam.position); var b := state(land); check("sıçrama", same(a, b))
	# At 30 and at 120 frames a second a fifth of a second is enough as well.
	for hz in [30, 120]:
		cam.position += Vector3(30, 0, 22); for i in ceili(hz * .22) + 1: land.step(cam, cam.position, 1.0 / hz)
		a = state(land); land.update(cam, cam.position); b = state(land); check("%d kare: %d parça, %d yol" % [hz, worse(a.chunks, b.chunks), worse(a.roads, b.roads)], same(a, b))
	# What a road's near cut would cost a frame if it were not made in the background.
	var cut := PackedFloat64Array()
	for r in land.ribbons: if r.src.mix[0] > 1.5: var t := Time.get_ticks_usec(); Land.fine(r.src); cut.append((Time.get_ticks_usec() - t) / 1000.0)
	cut.sort(); print("yol şeridi hazırlığı: orta %.1f, en çok %.1f ms (%d yol)" % [cut[cut.size() / 2], cut[-1], cut.size()])
	one.sort(); all.sort(); print("kare başına orta %.3f, p95 %.3f, p99 %.3f, en çok %.3f ms; hepsi birden %.3f ms (%d kare)" % [one[one.size() / 2], one[one.size() * 95 / 100], one[one.size() * 99 / 100], one[-1], all[all.size() / 2], one.size()])
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
