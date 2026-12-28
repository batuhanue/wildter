extends SceneTree
## The truck alone: godot --headless --path godot --script res://tools/truck.gd -- <folder with truck.json>. cook.gd uses the same.

static func cook(dir: String, name := "truck") -> Dictionary:
	var meta: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("%s/%s.json" % [dir, name])); var bin := FileAccess.get_file_as_bytes("%s/%s.bin" % [dir, name]); var o := {meshes = {}, bones = PackedStringArray(meta.bones), link = meta.link, rig = {}, edge = []}
	var get_ := func(a: Dictionary) -> PackedByteArray: return bin.slice(int(a.o), int(a.o) + int(a.n))
	for id in meta.parts:
		var p: Dictionary = meta.parts[id]; var a := []; a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = get_.call(p.pos).to_vector3_array(); a[Mesh.ARRAY_NORMAL] = get_.call(p.nor).to_vector3_array(); a[Mesh.ARRAY_TEX_UV] = get_.call(p.uv).to_vector2_array(); a[Mesh.ARRAY_INDEX] = get_.call(p.idx).to_int32_array(); a[Mesh.ARRAY_CUSTOM0] = get_.call(p.dat)
		var c: PackedByteArray = get_.call(p.col); var col := PackedColorArray(); col.resize(c.size() / 4); for i in col.size(): col[i] = Color8(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3])
		a[Mesh.ARRAY_COLOR] = col; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
		o.meshes[id] = m
	var v := func(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])
	for b in meta.rig:
		o.rig[b] = {at = v.call(meta.rig[b].at), axis = v.call(meta.rig[b].axis).normalized()}; for k in meta.rig[b]: if k not in ["at", "axis"]: o.rig[b][k] = meta.rig[b][k]
	for l in meta.edge: o.edge.append(PackedVector3Array(l.map(v)))
	for k in ["spare", "filler", "can"]: o[k] = v.call(meta[k])
	for k in ["tyre", "tail", "lamps", "dome", "dials", "box", "out", "carried", "age", "crust"]: if k in meta: o[k] = meta[k]
	return o

## The fifty, one file each, so that only the car in use is in memory.
static func cars(dir: String, ids := PackedStringArray()) -> void:
	DirAccess.make_dir_recursive_absolute("res://world/cars"); var sum := 0
	for f in DirAccess.get_files_at(dir):
		if not f.begins_with("car_") or f.get_extension() != "json" or ids and f.substr(4, 2) not in ids: continue
		var p := Pack.new(); p.data = cook(dir, f.get_basename()); var to := "res://world/cars/%s.res" % f.substr(4, 2); ResourceSaver.save(p, to, ResourceSaver.FLAG_COMPRESS); sum += FileAccess.get_file_as_bytes(to).size()
	print("cars ", sum)

func _init() -> void:
	var arg := OS.get_cmdline_user_args(); if arg.size() > 1: cars(arg[0], arg[1].split(",")); quit(); return # -- <folder> 07,13
	var p := Pack.new(); p.data = cook(arg[0]); print("truck ", ResourceSaver.save(p, "res://world/truck.res", ResourceSaver.FLAG_COMPRESS), " ", FileAccess.get_file_as_bytes("res://world/truck.res").size()); quit()
