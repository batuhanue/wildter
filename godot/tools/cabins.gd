extends SceneTree
## .cache/godot-bake/cabins.json (tools/godot/cabins.mjs) into world/plots.res:
## godot --headless --path godot --script res://tools/cabins.gd -- "$PWD/.cache/godot-bake"
func srgb(v: float) -> float: return v * 12.92 if v <= .0031308 else 1.055 * pow(v, 1.0 / 2.4) - .055
func pack(m: Dictionary) -> Dictionary:
	var n: int = m.pos.size() / 3; var p := PackedVector3Array(); var q := PackedVector3Array(); var c := PackedColorArray(); var uv := PackedVector2Array(); uv.resize(n)
	for i in n: p.append(Vector3(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2])); q.append(Vector3(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2])); c.append(Color(srgb(m.col[i * 3]), srgb(m.col[i * 3 + 1]), srgb(m.col[i * 3 + 2])))
	# Godot winds triangles the other way.
	for i in range(0, n, 3): var a := p[i + 1]; p[i + 1] = p[i + 2]; p[i + 2] = a; var b := q[i + 1]; q[i + 1] = q[i + 2]; q[i + 2] = b; var d := c[i + 1]; c[i + 1] = c[i + 2]; c[i + 2] = d
	return {pos = p, nor = q, col = c, uv = uv}
func _init() -> void:
	var out := []
	for p in JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0] + "/cabins.json")):
		for k in ["sale", "wood", "metal", "cabin"]: p[k] = pack(p[k])
		out.append(p)
	var res := Pack.new(); res.data = {plots = out}; print("cabins ", out.size(), " ", ResourceSaver.save(res, "res://world/plots.res", ResourceSaver.FLAG_COMPRESS)); quit()
