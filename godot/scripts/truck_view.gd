class_name TruckView extends Node3D
## The truck's body, door, tailgate, steering wheel and four hubs in two detail levels (vehicleSkin.ts).
var data: Dictionary
var parts := {}
var mats := {}
var near := true
var lamps: Array[SpotLight3D] = []

func _ready() -> void:
	data = (load("res://world/truck.res") as Pack).data
	for k in data.mats:
		var s: Dictionary = data.mats[k]; var m := ShaderMaterial.new(); var glass: bool = s.transparent
		m.shader = load("res://shaders/glass.gdshader" if glass else "res://shaders/truck.gdshader")
		m.set_shader_parameter("color", Vector3(s.color[0], s.color[1], s.color[2]))
		if not glass:
			m.set_shader_parameter("albedo", s.albedo); m.set_shader_parameter("normal_map", s.normal); m.set_shader_parameter("orm", s.orm)
			m.set_shader_parameter("normal_scale", Vector2(s.normalScale[0], s.normalScale[1]))
		else: m.set_shader_parameter("shine", 1.4)
		mats[k] = m
	for k in data.pivots:
		var n := Node3D.new(); n.transform = data.pivots[k]; add_child(n); parts[k] = n
	for p in data.parts:
		var o := MeshInstance3D.new(); o.mesh = p.mesh; o.material_override = mats[p.mat]; o.layers = 1
		if p.mat == "tinted_glass": o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parts[p.part].add_child(o)
	for x in [0.0]: # one wide beam stands in for the pair, as on the web
		var l := SpotLight3D.new(); l.light_color = Color("fff1d0"); l.spot_range = 62; l.spot_angle = rad_to_deg(.7); l.spot_attenuation = 1.2; l.spot_angle_attenuation = .8; l.visible = false
		add_child(l); l.transform = Transform3D(Basis.looking_at(Vector3(0, -.77, 12.08)), Vector3(x, .32, 1.92)); lamps.append(l)
	level(true)

func lights(night: float, engine: bool) -> void:
	var p := (night - .28) / .72 * (26 if engine else 9) if night > .28 else 0.0
	for l in lamps: l.visible = p > 0; l.light_energy = p * 5.5 / PI * Day.gain

func level(full: bool) -> void:
	near = full
	for k in parts: parts[k].visible = (k.contains("0") if not k.begins_with("hub") else k.begins_with("hub0")) == full

## hubs: four transforms in the truck's frame.
func pose(eye: Vector3, hubs: Array, inside := false, door := 0.0, trunk := 0.0, wheel := 0.0) -> void:
	var d := eye.distance_to(global_position)
	if near and d > 14.0 and not inside: level(false)
	elif not near and (d < 12.0 or inside): level(true)
	for i in 2:
		if parts.has("door%d" % i): parts["door%d" % i].transform = data.pivots["door%d" % i] * Transform3D(Basis(Vector3.UP, -door), Vector3.ZERO)
		if parts.has("trunk%d" % i): parts["trunk%d" % i].transform = data.pivots["trunk%d" % i] * Transform3D(Basis(Vector3.UP, -trunk), Vector3.ZERO)
		parts["steering%d" % i].transform = data.pivots["steering%d" % i] * Transform3D(Basis(Vector3.BACK, -wheel), Vector3.ZERO)
		for j in hubs.size(): parts["hub%d_%d" % [i, j]].transform = hubs[j]
	for k in mats: mats[k].set_shader_parameter("car_pos", global_position); mats[k].set_shader_parameter("car_up", global_basis.y)
	mats.tinted_glass.set_shader_parameter("opacity", .1 if inside else .4)
