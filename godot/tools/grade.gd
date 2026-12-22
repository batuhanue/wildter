extends SceneTree
## godot --headless --path godot --script res://tools/grade.gd
func _initialize() -> void: var p := Pack.new(); p.data = {rgba = Grade.bake()}; print("grade ", ResourceSaver.save(p, "res://world/grade.res", ResourceSaver.FLAG_COMPRESS)); quit()
