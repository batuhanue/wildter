extends Node3D
var day := Day.new()
var land := Land.new()
var scenery := Scenery.new()
var truck := TruckView.new()
var cam := Camera3D.new()
var focus := Vector3.ZERO
var shot := {}
var frame := 0

func _ready() -> void:
	for a in OS.get_cmdline_user_args(): if a.begins_with("--shot="): shot = JSON.parse_string(a.trim_prefix("--shot="))
	var q := Quality.current(); var v := get_viewport()
	v.msaa_3d = q.msaa; v.scaling_3d_scale = q.scale
	RenderingServer.directional_shadow_atlas_set_size(q.shadow, false); RenderingServer.directional_soft_shadow_filter_set_quality(q.soft)
	v.anisotropic_filtering_level = int(shot.get("aniso", q.aniso)) as Viewport.AnisotropicFiltering
	cam.fov = 63; cam.near = .15; cam.far = q.far
	add_child(day); add_child(land); add_child(scenery); add_child(truck); add_child(cam); cam.make_current(); day.sea = land.mats.sea
	if shot:
		day.minutes = shot.minutes; cam.position = vec(shot.eye); cam.look_at(vec(shot.at)); focus = vec(shot.focus)
	else: cam.position = Vector3(0, World.height(0, 0) + 4, 0)
	if shot.has("quat"):
		truck.transform = Transform3D(Basis(Quaternion(shot.quat[0], shot.quat[1], shot.quat[2], shot.quat[3])), focus)
		var hubs := []
		for i in 4: hubs.append(Transform3D(Basis(), Vector3([-.81, .81][i % 2], -.13 - shot.drop[i], 1.25 if i < 2 else -1.25)))
		truck.pose(cam.position, hubs)
		RenderingServer.global_shader_parameter_set("w_car", focus)
	day.tick(0, cam.position); land.update(cam.position, focus); scenery.update(cam, focus, true)

func vec(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])

func _process(dt: float) -> void:
	frame += 1; day.tick(0.0 if shot else dt, cam.position)
	if frame % 12 == 0: land.update(cam.position, focus)
	scenery.update(cam, focus)
	if shot and frame == 4:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(shot.out)
		var r := RenderingServer
		print("cizim ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " ucgen ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); get_tree().quit()
