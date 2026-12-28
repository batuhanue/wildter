extends SceneTree
## Packs what tools/godot/sounds/engine.py made: one file for each family of engines, read when a vehicle with
## such an engine is taken. godot --headless --path godot --script res://tools/voices.gd
func _init() -> void:
	var from := ProjectSettings.globalize_path("res://").path_join("../.cache/godot-bake/voices"); var bad := 0; DirAccess.make_dir_recursive_absolute("res://world/voices")
	for id in DirAccess.get_directories_at(from):
		var at := from.path_join(id); var clips := {}; var bank: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(at.path_join("bank.json"))); var loops: Array = bank.get("loops", [])
		for f in DirAccess.get_files_at(at):
			if f.get_extension() != "wav": continue
			var name := f.get_basename(); var loop := name.begins_with("on_") or name.begins_with("off_") or name in loops; var s := AudioStreamWAV.load_from_file(at.path_join(f), {"compress/mode": 2, "edit/loop_mode": 2 if loop else 1})
			if loop: s.loop_begin = 0; s.loop_end = roundi(s.get_length() * s.mix_rate) - 4 # whole turns; the last four samples repeat the first
			clips[name] = s
		var p := Pack.new(); p.data = {clips = clips, anchors = bank.get("anchors", []), period = bank.get("period", [])}
		var e := ResourceSaver.save(p, "res://world/voices/%s.res" % id, ResourceSaver.FLAG_COMPRESS); bad += int(e != OK); print(id, " ", clips.size(), " kayıt, ", FileAccess.get_file_as_bytes("res://world/voices/%s.res" % id).size() / 1024, " KB")
	quit(bad)
