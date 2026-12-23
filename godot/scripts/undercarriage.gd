class_name Undercarriage extends Node3D
## The live axles, coil springs, dampers, arms, bars and shafts under the truck (axleHardware.ts). They follow
## the bodies of the simulation: two draw calls, drawn within 18 m.
var rods := MultiMesh.new(); var coils := MultiMesh.new(); var n := 0

func _ready() -> void:
	var rod := CylinderMesh.new(); rod.top_radius = 1; rod.bottom_radius = 1; rod.height = 1; rod.radial_segments = 8; rod.rings = 0
	# Eight turns of wire, one unit tall and stretched with the spring.
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var ring := []
	for i in 97:
		var a := i * PI / 6; var out := Vector3(cos(a), 0, sin(a)); var row := []
		for k in 4: var u := k * PI / 2; row.append([out * (.059 + cos(u) * .009) + Vector3(0, i / 96.0 + sin(u) * .035, 0), out * cos(u) + Vector3(0, sin(u), 0)])
		ring.append(row)
	for i in 96: for k in 4:
		for q in [[i, k], [i, (k + 1) % 4], [i + 1, k], [i, (k + 1) % 4], [i + 1, (k + 1) % 4], [i + 1, k]]: st.set_normal(ring[q[0]][q[1]][1]); st.add_vertex(ring[q[0]][q[1]][0])
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/painted.gdshader"); m.set_shader_parameter("rough", .69); m.set_shader_parameter("metal", .4)
	for p in [[rods, rod, 34], [coils, st.commit(), 4]]:
		var mm: MultiMesh = p[0]; mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = p[1]; mm.instance_count = p[2]; mm.visible_instance_count = 0
		var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = m; o.custom_aabb = AABB(Vector3(-1.2, -1.3, -2.4), Vector3(2.4, 2, 4.8)); o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)

var was := []
func rod_(a: Vector3, b: Vector3, r: float, color: int) -> void:
	var d := b - a; var l := d.length()
	if l < 1e-4 or n >= rods.instance_count: return
	rods.set_instance_transform(n, Transform3D(Basis(Quaternion(Vector3.UP, d / l)) * Basis.from_scale(Vector3(r, l, r)), (a + b) * .5)); rods.set_instance_color(n, Color.hex((color << 8) | 255)); n += 1

## axles: their transforms in the truck's frame.
func pose(axles: Array, steer: float) -> void:
	if was.size() and axles[0].is_equal_approx(was[0]) and axles[1].is_equal_approx(was[1]) and is_equal_approx(steer, was[2]): return # the axles hold still: so do the rods
	was = [axles[0], axles[1], steer]; n = 0
	for j in 2:
		var t: Transform3D = axles[j]; var z := t.origin.z; var d := 1 if j else -1
		rod_(t * Vector3(-.735, 0, 0), t * Vector3(.735, 0, 0), .066, 0x353936); rod_(t * Vector3(0, -.13, 0), t * Vector3(0, .13, 0), .135, 0x41484b)
		rod_(Vector3(0, -.19, -.28), t * Vector3(0, .02, d * .12), .042, 0x63676a); rod_(Vector3(.67, -.13, z), t * Vector3(-.67, .09, 0), .023, 0x868a8a)
		if j == 0: rod_(t * Vector3(-.68, .055, -.12), t * Vector3(.68, .055, -.12 + .09 * sin(steer)), .021, 0xb39868)
		for s in [-1, 1]:
			rod_(Vector3(.45 * s, -.24, z + d * .85), t * Vector3(.45 * s, -.09, 0), .027, 0x65747c); rod_(Vector3(.32 * s, -.08, z + d * .68), t * Vector3(.32 * s, .14, 0), .023, 0x567486)
			rod_(Vector3(.51 * s, -.1, z + d * .28), t * Vector3(.62 * s, .1, d * .12), .015, 0xa0a6a0); rod_(Vector3(.43 * s, -.1, z + .12), Vector3(.43 * s, -.2, z + .12), .039, 0x8e5741)
			rod_(t * Vector3(.56 * s, 0, 0), Vector3(.56 * s, -.13, z), .031, 0x81795d)
			var low := t * Vector3(.59 * s, .03, 0); var high := Vector3(.59 * s, -.03, z + .04); var up := high - low; var k := j * 2 + (0 if s < 0 else 1)
			coils.set_instance_transform(k, Transform3D(Basis(Vector3.RIGHT, up, Vector3.BACK), low)); coils.set_instance_color(k, Color.hex(0xb29154ff))
	rods.visible_instance_count = n; coils.visible_instance_count = 4
