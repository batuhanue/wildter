extends SceneTree
# Compile all affected shader variants through Godot's resource loader.
func _init() -> void:
	var level := 0.0
	for i in range(1001):
		var v := i / 50.0
		var mapped := Grade.shoulder(Vector3.ONE * v)
		if not mapped.is_finite() or mapped.x < level - .00001 or mapped.x > 1.0:
			push_error("Invalid highlight response at %s" % v)
			quit(1)
			return
		level = mapped.x
	var count := 0
	for name in DirAccess.get_files_at("res://shaders"):
		if name.get_extension() != "gdshader": continue
		var stem := name.get_basename().get_slice("_", 0)
		if stem not in ["building","scenery","terrain","road","patch","yard","wildter","grass","mote","vista","sunbeam","water","halo","sky"]: continue
		var shader := load("res://shaders/" + name) as Shader
		if shader == null or shader.get_shader_uniform_list().is_empty():
			push_error("Invalid shader " + name)
			quit(1)
			return
		count += 1
	print("Validated ", count, " material variants")
	quit(0 if count >= 28 else 1)
