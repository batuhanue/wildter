class_name BarnView extends Node3D
## The sliding doors of the barns (barnView.ts). At rest the leaves are things of the valley like any other; only while
## they run are they drawn here. What stands in a barn is drawn while its doors are open or the eye is inside.
var game: Game; var leaves: Array[Node3D] = []; var shown := {}; var rest := {}; var linger := 0

func _show(l: Dictionary, on: bool) -> void:
	if on: game.scenery.show_thing(l)
	else: game.scenery.hide_thing(l, null)

func update() -> void:
	if not game.scenery or not game.scenery.shapes.has("barn_door"): return
	var eye := game.cam.global_position; var n := 0; var list := game.camp.barns.list
	for i in list.size():
		var b := list[i]; var at := Barns.inside(b.site, eye.x, eye.z); var open: bool = b.open > 0 or b.to > 0 or absf(at.x) < 4.1 and absf(at.y) < 6.2
		if open != shown.has(i):
			_show(b.hold, open)
			if open: shown[i] = true
			else: shown.erase(i)
		var was: float = rest.get(i, 0.0)
		if b.open != b.to:
			if leaves.is_empty():
				for j in 4:
					var o := game.scenery.loose("barn_door"); o.visible = false; add_child(o); leaves.append(o)
					for c in o.get_children(): c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
			if was >= 0: rest[i] = -1.0; for l in b.leaves: _show(l, false)
			linger = 12
			if n < 4: for j in 2: var s := Barns.leaf(b.site, j, b.open); leaves[n].transform = Transform3D(Basis(Vector3.UP, s.yaw) * Basis.from_scale(Vector3(s.w, s.h, s.d)), Vector3(s.x, s.y, s.z)); leaves[n].visible = true; n += 1
		elif was != b.open:
			rest[i] = b.open
			for j in 2: b.leaves[j].merge(Barns.leaf(b.site, j, b.open), true); _show(b.leaves[j], true)
			# The lists of the valley are written when their thread is idle: these stand in until then.
			if was < 0 and leaves and n < 4: for j in 2: var s: Dictionary = b.leaves[j]; leaves[n].transform = Transform3D(Basis(Vector3.UP, s.yaw) * Basis.from_scale(Vector3(s.w, s.h, s.d)), Vector3(s.x, s.y, s.z)); n += 1
	if n == 0 and linger > 0: linger -= 1; return
	for j in range(n, leaves.size()): leaves[j].visible = false
