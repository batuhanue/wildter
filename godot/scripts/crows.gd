class_name Crows extends MultiMeshInstance3D
## Crows on the wires and over the towns, one draw call; the shader flies them (herdView.ts).
var game: Game; var parties := []; var gone: PackedFloat32Array = []; var start: PackedInt32Array = []
var flown := Vector3.INF ## where a party has just taken off, for its sound

func _ready() -> void:
	var d: Dictionary = (load("res://world/life.res") as Pack).data; parties = d.crows; var total: int = World.t.towns.size() * 5
	for p in parties: start.append(total); total += p.size(); gone.append(-1)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = d.beasts.crow; mm.instance_count = total; multimesh = mm; var i := 0
	for t in World.t.towns: for k in 5: mm.set_instance_transform(i, Transform3D(Basis(), Vector3(t.x + k * 3, World.height(t.x, t.z) + 30 + k * 4, t.z))); mm.set_instance_color(i, Color.WHITE); mm.set_instance_custom_data(i, Color(0, fmod(i * .618, 1), -1, 0)); i += 1
	for p in parties: for b in p: mm.set_instance_transform(i, Transform3D(Basis(), Vector3(b[0], b[1], b[2]))); mm.set_instance_color(i, Color(1, 1, 1, fposmod(b[3], TAU) / TAU)); mm.set_instance_custom_data(i, Color(-1, fmod(i * .618, 1), b[4], b[5])); i += 1
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/crow.gdshader"); material_override = m; cast_shadow = SHADOW_CASTING_SETTING_OFF; custom_aabb = AABB(Vector3.ONE * -5000, Vector3.ONE * 10000)

func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("kargalar")
func _frame(_dt: float) -> void:
	if game.frozen: return
	var now := Day.clock(); var eye := game.cam.global_position; var t := game.truck.global_position; var fast := game.truck.linear_velocity.length() > 2.5
	for k in parties.size():
		var b: Array = parties[k][1]; var d := Vector2(b[0] - eye.x, b[2] - eye.z).length_squared(); var up := gone[k] < 0
		if (fast and Vector2(b[0] - t.x, b[2] - t.z).length_squared() < 256 or d < 49) if up else (d > 22500 and absf(now - gone[k]) > 30):
			gone[k] = now if up else -1.0
			if up: flown = Vector3(b[0], b[1], b[2])
			for j in parties[k].size(): var c := multimesh.get_instance_custom_data(start[k] + j); c.r = gone[k]; multimesh.set_instance_custom_data(start[k] + j, c)
