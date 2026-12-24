class_name TruckView extends Node3D
## The truck's body, door, tailgate, steering wheel and four hubs in two detail levels (vehicleSkin.ts).
var data: Dictionary
var parts := {}
var mats := {}
var near := true
var under := Undercarriage.new()
var lamps: Array[SpotLight3D] = []
var low := PackedFloat64Array([0, 0, 0, 0]); var ground := [Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP]; var twist := 0.0; var spares: Array[MeshInstance3D] = []; var spare := Transform3D(); var loose := false ## the fifth wheel, where it is while off the tailgate; tyre squash, the ground under each, frame twist
var rim := MeshInstance3D.new() ## the lit edge of the driver's door while it can be opened
## Door edge and window in the door's own frame: (forward, up), then how far out the panel stands.
const EDGE := [[-.036, .71], [-.29, 1.24], [-.31, 1.256], [-.80, 1.256], [-.829, 1.23], [-.857, .70], [-.857, .326], [-.73, .03], [-.70, .02], [-.07, .02], [-.036, .05]]
const PANE := [[-.35, 1.174], [-.74, 1.174], [-.757, 1.16], [-.78, .775], [-.765, .757], [-.19, .757]]

func _ready() -> void:
	data = (load("res://world/truck.res") as Pack).data
	for k in data.mats:
		var s: Dictionary = data.mats[k]; var m := ShaderMaterial.new(); var glass: bool = s.transparent
		m.shader = load("res://shaders/glass.gdshader" if glass else "res://shaders/truck.gdshader")
		m.set_shader_parameter("color", Vector3(s.color[0], s.color[1], s.color[2]))
		if not glass:
			m.set_shader_parameter("albedo", s.albedo); m.set_shader_parameter("normal_map", s.normal); m.set_shader_parameter("orm", s.orm)
			m.set_shader_parameter("normal_scale", Vector2(s.normalScale[0], s.normalScale[1]))
		else: m.set_shader_parameter("shine", .5)
		mats[k] = m
	# The road wheels share the spare's picture; only they are pressed.
	for p in data.parts:
		if p.part.begins_with("hub") and not mats.has("tyre " + p.mat): var m: ShaderMaterial = mats[p.mat].duplicate(); m.shader = load("res://shaders/tyre.gdshader"); mats["tyre " + p.mat] = m
	for k in data.pivots:
		var n := Node3D.new(); n.transform = data.pivots[k]; add_child(n); parts[k] = n
	for p in data.parts:
		var o := MeshInstance3D.new(); o.mesh = p.mesh; o.material_override = mats["tyre " + p.mat if p.part.begins_with("hub") else p.mat]; o.layers = 1
		if p.mat == "tinted_glass": o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parts[p.part].add_child(o); if p.part.begins_with("trunk") and p.mat == "wheel": spares.append(o)
	# What rides on the roof rack, and the plate.
	var load_ := MeshInstance3D.new(); load_.mesh = (load("res://world/scene.res") as Pack).data.load
	var paint := ShaderMaterial.new(); paint.shader = load("res://shaders/painted.gdshader")
	load_.material_override = paint; add_child(load_)
	for x in [0.0]: # one wide beam stands in for the pair, as on the web
		var l := SpotLight3D.new(); l.light_color = Color("fff1d0"); l.spot_range = 62; l.spot_angle = rad_to_deg(.7); l.spot_attenuation = 1.2; l.spot_angle_attenuation = .8; l.visible = false
		add_child(l); l.transform = Transform3D(Basis.looking_at(Vector3(0, -.77, 12.08)), Vector3(x, .32, 1.92)); lamps.append(l)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for loop in [EDGE, PANE]:
		var n: int = loop.size()
		for i in n:
			var a := Vector2(loop[i][0] + .02, loop[i][1] - .64); var b := Vector2(loop[(i + 1) % n][0] + .02, loop[(i + 1) % n][1] - .64); var t := (b - a).normalized() * .0045; var s := Vector2(-t.y, t.x)
			var q := []; for p in [a - t - s, b + t - s, b + t + s, a - t + s]: q.append(Vector3(.045 if p.y < .06 else .03, p.y, p.x))
			for k in [0, 1, 2, 0, 2, 3]: st.add_vertex(q[k])
	var glow := StandardMaterial3D.new(); glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; glow.cull_mode = BaseMaterial3D.CULL_DISABLED; glow.albedo_color = Color("ffe6ae")
	rim.mesh = st.commit(); rim.material_override = glow; rim.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rim.visible = false; parts.door0.add_child(rim)
	add_child(under); level(true)

func lights(night: float, engine: bool) -> void:
	var p := (night - .28) / .72 * (26 if engine else 9) if night > .28 else 0.0
	for l in lamps: l.visible = p > 0; l.light_energy = p * 5.5 / PI * Day.gain

func level(full: bool) -> void:
	near = full
	# Below High the light model throws the shadow of the near one too: the outline is the same, at a fourth of the triangles.
	var light: bool = Quality.current().split < .8
	for k in parts:
		var fine: bool = k.contains("0") if not k.begins_with("hub") else k.begins_with("hub0"); parts[k].visible = fine == full or light and full
		if light: for o in parts[k].get_children(): if o is MeshInstance3D and o.material_override != mats.get("tinted_glass") and o != rim: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if fine else GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if full else GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func soften(squash: PackedFloat64Array, normal: Array, bent: float, dt: float) -> void:
	low = squash; var k := 1 - exp(-minf(.1, dt) * 45); twist += (bent - twist) * k
	for i in 4: ground[i] = ground[i].lerp(normal[i], k).normalized()

## hubs: four transforms in the truck's frame.
func pose(eye: Vector3, hubs: Array, inside := false, door := 0.0, trunk := 0.0, wheel := 0.0, axles := []) -> void:
	var d := eye.distance_to(global_position)
	if near and d > 14.0 and not inside: level(false)
	elif not near and (d < 12.0 or inside): level(true)
	under.visible = d < 18 and not inside and axles.size() == 2
	if under.visible: under.pose(axles, wheel * .06)
	for o in spares: o.transform = o.get_parent().transform.affine_inverse() * spare * Transform3D(Basis(), -Spare.HOME) * data.pivots["trunk%d" % spares.find(o)] if loose else Transform3D()
	for i in 2:
		if parts.has("door%d" % i): parts["door%d" % i].transform = data.pivots["door%d" % i] * Transform3D(Basis(Vector3.UP, -door), Vector3.ZERO)
		if parts.has("trunk%d" % i): parts["trunk%d" % i].transform = data.pivots["trunk%d" % i] * Transform3D(Basis(Vector3.UP, -trunk), Vector3.ZERO)
		parts["steering%d" % i].transform = data.pivots["steering%d" % i] * Transform3D(Basis(Vector3.BACK, -wheel), Vector3.ZERO)
		for j in hubs.size(): parts["hub%d_%d" % [i, j]].transform = hubs[j]
	var at := PackedVector4Array(); var feet := PackedVector3Array(); var shafts := PackedVector3Array()
	for i in 4: var h: Transform3D = global_transform * hubs[i]; at.append(Vector4(h.origin.x, h.origin.y, h.origin.z, low[i])); feet.append(ground[i]); shafts.append(h.basis.x)
	for k in mats:
		var m: ShaderMaterial = mats[k]; m.set_shader_parameter("car_pos", global_position); m.set_shader_parameter("car_up", global_basis.y)
		if k.begins_with("tyre "): m.set_shader_parameter("hubs", at); m.set_shader_parameter("feet", feet); m.set_shader_parameter("shafts", shafts)
		else: m.set_shader_parameter("car_fwd", global_basis.z); m.set_shader_parameter("twist", twist)
	mats.tinted_glass.set_shader_parameter("opacity", .1 if inside else .4)
