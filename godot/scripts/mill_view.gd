class_name MillView extends Node3D
## The wheel of the water mill, turned by what falls on it (tools/godot/art/homes.ts, mill_wheel): one draw call, and
## only near by. Metres in the frame of the mill, as WHEEL there.
const AT := Vector3(3.15, 2.55, .1); const REACH := 260.0; const PACE := .62
var game: Game; var wheels: Array[Node3D] = []; var turn := 0.0

func update(dt: float) -> void:
	if not game.scenery or not game.scenery.shapes.has("mill_wheel"): return
	if wheels.is_empty():
		for s in World.t.sites:
			if s.id != "watermill": continue
			var b: PackedFloat32Array = s.buffer
			for i in b.size() / 16:
				var o := i * 16; var yaw := atan2(b[o + 2], b[o + 10]); var basis_ := Basis(Vector3.UP, yaw)
				var w := game.scenery.loose("mill_wheel"); w.position = Vector3(b[o + 3], b[o + 7], b[o + 11]) + basis_ * AT; w.set_meta("yaw", yaw); add_child(w); wheels.append(w)
				for c in w.get_children(): c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	turn = fmod(turn + dt * PACE, TAU); var eye := game.cam.global_position
	for w in wheels:
		w.visible = w.position.distance_squared_to(eye) < REACH * REACH
		if w.visible: w.basis = Basis(Vector3.UP, w.get_meta("yaw")) * Basis(Vector3.RIGHT, turn)
