class_name Governor extends Node
## Keeps lower presets on their frame rate by trading 3D pixels, a step at a time. Ultra is left alone.
var sum := 0.0; var n := 0; var calm := 0
func _process(dt: float) -> void:
	sum += dt; n += 1
	if sum < 1.5: return
	var ms := sum / n; sum = 0; n = 0; var q := Quality.current(); var v := get_viewport()
	if Quality.name_ == "ultra" or v.disable_3d: return
	var goal := 1.0 / Quality.fps; var s := v.scaling_3d_scale
	if ms > goal * 1.12: s -= .05; calm = 0
	else:
		calm += 1
		if calm < 8: return
		s += .025; calm = 4
	s = clampf(s, minf(.55, q.scale), q.scale)
	if absf(s - v.scaling_3d_scale) > .001: v.scaling_3d_scale = s
