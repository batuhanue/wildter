class_name Air extends Node3D
## Small life in the air round the eye (motes.ts), and what the tyres throw on the camera's lens (lensSplat.ts).
const HIT := { ## rate a second, stay, size, look, colours; keyed by ground kind
	3: [1.5, 4.5, .08, .21, 0, [0x33281c, 0x3f3122, 0x4a3b2a]], 2: [1.1, 1.5, .09, .17, 1, [0x7a5a36, 0x8a6a42, 0x634a2e]], 5: [.45, 1.4, .08, .14, 1, [0x4c4a22, 0x5c4426]],
	1: [.35, 1.0, .05, .09, 1, [0x8d887d, 0x76726a]], 6: [7.0, 2.2, .028, .085, 2, [0xffffff]]}
const N := 20
var bugs := MultiMeshInstance3D.new(); var bug := ShaderMaterial.new(); var glass := MultiMeshInstance3D.new(); var pane := ShaderMaterial.new(); var rays := MultiMeshInstance3D.new(); var ray := ShaderMaterial.new(); var spots := {}; var seen := Vector3.INF; var next := 0; var until := 0.0; var clock := 0.0; var due := [0.0, 0.0]

func _ready() -> void:
	bug.shader = load("res://shaders/mote.gdshader"); bug.set_shader_parameter("uHeight", World.maps.height); bug.render_priority = 12; pane.shader = load("res://shaders/lens.gdshader"); pane.render_priority = 120
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(0, 1, 0), Vector3(0, -1, 0)]); a[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 3, 2, 3, 1, 2]) # folds along its middle
	var wing := ArrayMesh.new(); wing.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); var quad := QuadMesh.new(); quad.size = Vector2(2, 2)
	for r in [[bugs, wing, {low = 164, medium = 320, high = 540, ultra = 740}[Quality.name_], bug], [glass, quad, N, pane]]:
		var o: MultiMeshInstance3D = r[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = r[1]; mm.instance_count = r[2]; o.multimesh = mm; o.material_override = r[3]
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); add_child(o)
	if Quality.name_ != "low":
		var b := []; b.resize(Mesh.ARRAY_MAX); b[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)]); b[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
		var card := ArrayMesh.new(); card.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, b); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = card; mm.instance_count = 160; mm.visible_instance_count = 0; ray.shader = load("res://shaders/sunbeam.gdshader"); ray.render_priority = 10
		rays.multimesh = mm; rays.material_override = ray; rays.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rays.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); add_child(rays)
	clean()

## Sunbeams between the trees of close stands (beams.ts): every such tree may have one beside it.
func beside(k: Vector2i, forest: Dictionary) -> Array:
	if spots.has(k): return spots[k]
	var b: PackedFloat32Array = forest.get(k, PackedFloat32Array()); var beds := {}; var out := []
	for i in b.size() / 16:
		var p := Vector3(b[i * 16 + 3], b[i * 16 + 7], b[i * 16 + 11]); var q := Vector2i(floori(p.x / 32), floori(p.z / 32)); if not beds.has(q): beds[q] = []
		beds[q].append(p)
	for q in beds: if beds[q].size() >= 6: for p in beds[q]:
		var h := fmod(absf(sin(roundf(p.x * 10) * .129898 + roundf(p.z * 10) * .78233) * 4375.85453), 1.0)
		if h <= .6: out.append(Transform3D(Basis(Vector3(h / .6, 0, 0), Vector3.UP, Vector3.BACK), p + Vector3(cos(h * 40), 0, sin(h * 40)) * 3.2))
	spots[k] = out; return out

func shine(day: Day, eye: Vector3, forest: Dictionary) -> void:
	if not rays.multimesh: return
	var up: bool = day.state.elevation >= -.02; var to := day.sun.global_basis.z; var power: float = day.state.daylight * clampf((to.y - .02) / .12, 0, 1) * (.16 + .68 * day.low + .4 * minf(1, day.mist * 70)) * (1 - .5 * maxf(0, to.y - .6)) * (1 - day.weather.x) if up else 0.0
	rays.visible = power > .01 and rays.multimesh.visible_instance_count > 0; ray.set_shader_parameter("power", power); ray.set_shader_parameter("u_sun", to); ray.set_shader_parameter("tint", day.v3(day.sun.light_color.srgb_to_linear()) * .8)
	if seen.distance_squared_to(eye) < 36: return
	seen = eye; var n := 0
	for i in range(floori((eye.x - 66) / 128), floori((eye.x + 66) / 128) + 1): for j in range(floori((eye.z - 66) / 128), floori((eye.z + 66) / 128) + 1): for t in beside(Vector2i(i, j), forest):
		if n < 160 and absf(t.origin.x - eye.x) < 66 and absf(t.origin.z - eye.z) < 66: rays.multimesh.set_instance_transform(n, t); n += 1
	rays.multimesh.visible_instance_count = n

func clean() -> void: until = 0; glass.visible = false; for i in N: glass.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.ZERO, Vector3(-99, 1, 0), Vector3.ZERO), Vector3.ZERO))

func hit(kind: int) -> void:
	if not HIT.has(kind): return
	var h: Array = HIT[kind]; var p := Vector2.ZERO
	for i in 8: p = Vector2(randf_range(-1, 1), randf_range(-.9, 1)); if (p / Vector2(.6, .62)).length_squared() > 1: break
	var life: float = h[1] * randf_range(.75, 1.25); var c := Color.hex((h[5].pick_random() << 8) | 255); var k := randf()
	glass.multimesh.set_instance_transform(next, Transform3D(Basis(Vector3(p.x, p.y, lerpf(h[2], h[3], k * k)), Vector3(clock, life, h[4]), Vector3(randf(), randf() * TAU, 0)), Vector3(c.r, c.g, c.b))); next = (next + 1) % N; until = maxf(until, clock + life)

## One's breath in the cold (climate.gd): a small cloud before the face each time one breathes out, quicker after a
## run. It is written into the smoke that is drawn anyway, so it costs no draw of its own.
var breath := 0.0; var breaths := 0
func _breathe(g: Game, dt: float, cabin: bool) -> void:
	if g.walker == null or cabin or not g.camp.den.is_empty(): breath = 1.2; return
	var p := g.walker.global_position; var cold := Climate.breath(Climate.air(g.day.state, 0.0 if g.camp.roofed(p.x, p.z) else g.day.weather.y, Climate.chill(g.day.snowy, g.needs.wet)))
	breath -= dt * (1.8 if g.walker.run and g.walker.speed > 3.5 else 1.0); if breath > 0 or cold < .05: return
	breath = 3.6; breaths += 1; var f := -g.cam.global_basis.z; g.fx._puff(3, g.cam.global_position + f * .32 - g.cam.global_basis.y * .11, (f + Vector3.DOWN * .12).normalized(), g.walker.velocity * .6, dt, [.7, .97, .1 * cold, .05, .3, 1.5, .1])

func update(g: Game, dt: float, chase: bool, cabin: bool) -> void:
	shine(g.day, g.cam.global_position, g.scenery.forest); clock += dt; var light: float = g.day.state.daylight; bugs.multimesh.visible_instance_count = roundi(bugs.multimesh.instance_count * maxf(0, 1 - 3 * g.day.weather.y)); bug.set_shader_parameter("u_flies", Climate.fireflies(g.day.watery, g.day.weather.x, g.day.snowy)); _breathe(g, dt, cabin); bug.set_shader_parameter("u_eye", g.cam.global_position); bug.set_shader_parameter("u_day", light); bug.set_shader_parameter("u_near", 2.6 if cabin else .7); bug.set_shader_parameter("u_sun", g.day.sun.global_basis.z)
	var t := g.truck; var k := g.kick
	if chase and k.amount > 0:
		for j in 2:
			var i := 2 + j; var kind := t.under[i]
			if not t.touch[i] or not HIT.has(kind): continue
			var slip := absf(t.lab.w[i ^ 1] * t.radius - t.lab.du[i ^ 1]); due[j] += HIT[kind][0] * .5 * minf(1, maxf(0, absf(t.speed) - 3) / 14 + maxf(0, slip - 1) / 9) * minf(.05, dt) * randf_range(.4, 1.6)
			if due[j] >= 1: due[j] -= 1; hit(kind)
		if k.landed > 1.6: for i in 4: if t.touch[i] and HIT.has(t.under[i]):
			for n in ceili(minf(5, k.landed * .9 * (1.0 if HIT[t.under[i]][0] > 1 else .5))): hit(t.under[i])
			break
	k.landed = 0; glass.visible = chase and until > clock
	if glass.visible: pane.set_shader_parameter("u_day", light); pane.set_shader_parameter("now", clock)
