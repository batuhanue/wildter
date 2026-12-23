class_name VentView extends MultiMeshInstance3D
## Turbine ventilators on the ridges of barns and workshops (ventView.ts): one draw call for all of them near by, turned
## by the wind in the vertex shader. Shares of the building's box, along and across, and up.
const PLACES := {barn = [[.1025, .985, -.24], [.1025, .985, .22]], workshop = [[-.27, .985, 0], [.21, .985, 0]], repair_shop = [[-.3, .985, 0], [.02, .985, 0]], lumber_mill = [[-.33, .985, 0], [.1, .985, 0]]}
const REACH := 230.0; const MOST := 24; const SIZE := 1.15
var game: Game; var at: Array[Transform3D] = []; var last := Vector3(1e9, 0, 0); var pace := 1.0; var turn := 0.0

func _ready() -> void:
	for s in World.t.sites:
		if not PLACES.has(s.id): continue
		var b: PackedFloat32Array = s.buffer
		for i in b.size() / 16:
			var o := i * 16; var t := Transform3D(Basis(Vector3(b[o], b[o + 4], b[o + 8]), Vector3(b[o + 1], b[o + 5], b[o + 9]), Vector3(b[o + 2], b[o + 6], b[o + 10])), Vector3(b[o + 3], b[o + 7], b[o + 11]))
			for q in PLACES[s.id]: at.append(Transform3D(Basis(Vector3.UP, atan2(t.basis.z.x, t.basis.z.z)) * Basis.from_scale(Vector3.ONE * SIZE), t * Vector3(q[0], q[1], q[2]) - Vector3(0, .06, 0)))
	custom_aabb = AABB(Vector3.ONE * -5000, Vector3.ONE * 10000); visible = false

func update(dt: float) -> void:
	var eye := game.cam.global_position
	if not multimesh:
		if not game.scenery or not game.scenery.shapes.has("vent"): return
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = game.scenery.shapes.vent[0][0]; mm.instance_count = MOST; multimesh = mm
		var m := ShaderMaterial.new(); m.shader = load("res://shaders/vent.gdshader"); material_override = m
	if Vector2(eye.x - last.x, eye.z - last.z).length() > 10:
		last = eye; var near := at.filter(func(t: Transform3D) -> bool: return Vector2(t.origin.x - eye.x, t.origin.z - eye.z).length() < REACH)
		near.sort_custom(func(a: Transform3D, b: Transform3D) -> bool: return a.origin.distance_squared_to(eye) < b.origin.distance_squared_to(eye)); var n := mini(near.size(), MOST)
		for i in n: multimesh.set_instance_transform(i, near[i])
		multimesh.visible_instance_count = n; visible = n > 0
	if not visible: return
	# The bulb is light but not weightless: it gathers a gust and runs on after it.
	pace += (1.1 + 8.5 * Day.wind(eye.x, eye.z, Day.since()) - pace) * (1 - exp(-dt * .55)); turn = fmod(turn + pace * dt, PI * 40); material_override.set_shader_parameter("turn", turn)
