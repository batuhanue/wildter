extends SceneTree
## Packs what tools/godot/sounds/make.py laid out into tools/godot/sounds/nature.res; sound.gd takes it from there.
## godot --headless --path godot --script res://tools/nature.gd
func _init() -> void:
	var root := ProjectSettings.globalize_path("res://").path_join(".."); var from := root + "/.cache/godot-bake/nature/"; var list: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(from + "list.json")); var clips := {}
	for f in DirAccess.get_files_at(from):
		if f.get_extension() != "wav": continue
		var loop: bool = f.get_basename() in list.loops; var s := AudioStreamWAV.load_from_file(from + f, {"compress/mode": 2, "edit/loop_mode": 2 if loop else 1})
		if loop: s.loop_begin = 0; s.loop_end = int(s.get_length() * s.mix_rate) - 2 # as in sound.gd
		clips[f.get_basename()] = s
	var p := Pack.new(); p.data = {clips = clips, tires = list.tires}; var e := ResourceSaver.save(p, "res://world/nature.res", ResourceSaver.FLAG_COMPRESS)
	DirAccess.copy_absolute(ProjectSettings.globalize_path("res://world/nature.res"), root + "/tools/godot/sounds/nature.res"); DirAccess.remove_absolute(ProjectSettings.globalize_path("res://world/nature.res"))
	print("nature ", clips.size(), " clips, error ", e); quit(e)
