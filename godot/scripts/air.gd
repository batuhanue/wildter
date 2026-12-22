class_name Air extends Node3D
## Small life in the air round the eye (motes.ts), and what the tyres throw on the camera's lens (lensSplat.ts).
const HIT := { ## rate a second, stay, size, look, colours; keyed by ground kind
	3: [1.5, 4.5, .08, .21, 0, [0x33281c, 0x3f3122, 0x4a3b2a]], 2: [1.1, 1.5, .09, .17, 1, [0x7a5a36, 0x8a6a42, 0x634a2e]], 5: [.45, 1.4, .08, .14, 1, [0x4c4a22, 0x5c4426]],
	1: [.35, 1.0, .05, .09, 1, [0x8d887d, 0x76726a]], 6: [7.0, 2.2, .028, .085, 2, [0xffffff]]}
const N := 20
var bugs := MultiMeshInstance3D.new(); var bug := ShaderMaterial.new(); var glass := MultiMeshInstance3D.new(); var pane := ShaderMaterial.new(); var next := 0; var until := 0.0; var clock := 0.0; var due := [0.0, 0.0]

func _ready() -> void:
	bug.shader = load("res://shaders/mote.gdshader"); bug.render_priority = 12; pane.shader = load("res://shaders/lens.gdshader"); pane.render_priority = 120
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(0, 1, 0), Vector3(0, -1, 0)]); a[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 3, 2, 3, 1, 2]) # folds along its middle
	var wing := ArrayMesh.new(); wing.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); var quad := QuadMesh.new(); quad.size = Vector2(2, 2)
	for r in [[bugs, wing, {low = 120, medium = 220, high = 320, ultra = 460}[Quality.name_], bug], [glass, quad, N, pane]]:
		var o: MultiMeshInstance3D = r[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = r[1]; mm.instance_count = r[2]; o.multimesh = mm; o.material_override = r[3]
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); add_child(o)
	clean()

func clean() -> void: until = 0; glass.visible = false; for i in N: glass.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.ZERO, Vector3(-99, 1, 0), Vector3.ZERO), Vector3.ZERO))

func hit(kind: int) -> void:
	if not HIT.has(kind): return
	var h: Array = HIT[kind]; var p := Vector2.ZERO
	for i in 8: p = Vector2(randf_range(-1, 1), randf_range(-.9, 1)); if (p / Vector2(.6, .62)).length_squared() > 1: break
	var life: float = h[1] * randf_range(.75, 1.25); var c := Color.hex((h[5].pick_random() << 8) | 255); var k := randf()
	glass.multimesh.set_instance_transform(next, Transform3D(Basis(Vector3(p.x, p.y, lerpf(h[2], h[3], k * k)), Vector3(clock, life, h[4]), Vector3(randf(), randf() * TAU, 0)), Vector3(c.r, c.g, c.b))); next = (next + 1) % N; until = maxf(until, clock + life)

func update(g: Game, dt: float, chase: bool, cabin: bool) -> void:
	clock += dt; var light: float = g.day.state.daylight; bug.set_shader_parameter("u_eye", g.cam.global_position); bug.set_shader_parameter("u_day", light); bug.set_shader_parameter("u_near", 2.6 if cabin else .7); bug.set_shader_parameter("u_sun", g.day.sun.global_basis.z)
	var t := g.truck; var k := g.kick
	if chase and k.amount > 0:
		for j in 2:
			var i := 2 + j; var kind := t.under[i]
			if not t.touch[i] or not HIT.has(kind): continue
			var slip := absf(t.lab.w[i ^ 1] * Truck.RADIUS - t.lab.du[i ^ 1]); due[j] += HIT[kind][0] * .5 * minf(1, maxf(0, absf(t.speed) - 3) / 14 + maxf(0, slip - 1) / 9) * minf(.05, dt) * randf_range(.4, 1.6)
			if due[j] >= 1: due[j] -= 1; hit(kind)
		if k.landed > 1.6: for i in 4: if t.touch[i] and HIT.has(t.under[i]):
			for n in ceili(minf(5, k.landed * .9 * (1.0 if HIT[t.under[i]][0] > 1 else .5))): hit(t.under[i])
			break
	k.landed = 0; glass.visible = chase and until > clock
	if glass.visible: pane.set_shader_parameter("u_day", light); pane.set_shader_parameter("now", clock)
