extends Node3D
var day := Day.new()
var land := Land.new()
var scenery := Scenery.new()
var truck := TruckView.new()
var cam := Camera3D.new()
var focus := Vector3.ZERO
var shot := {}
var frame := 0
var game: Game
var hud: Hud

func _ready() -> void:
	for a in OS.get_cmdline_user_args(): if a.begins_with("--shot="): shot = JSON.parse_string(a.trim_prefix("--shot="))
	var q := Quality.current(); var v := get_viewport()
	v.msaa_3d = q.msaa; v.scaling_3d_scale = q.scale
	RenderingServer.directional_shadow_atlas_set_size(q.shadow, false); RenderingServer.directional_soft_shadow_filter_set_quality(q.soft)
	v.anisotropic_filtering_level = int(shot.get("aniso", q.aniso)) as Viewport.AnisotropicFiltering
	cam.fov = 63; cam.near = .15; cam.far = q.far
	add_child(day); add_child(land); add_child(scenery); add_child(truck); add_child(cam); cam.make_current(); day.sea = land.mats.sea
	if shot and not shot.has("play"):
		day.minutes = shot.minutes; cam.position = vec(shot.eye); cam.look_at(vec(shot.at)); focus = vec(shot.focus)
	else:
		game = Game.new(); game.cam = cam; game.day = day; remove_child(truck); truck.free(); add_child(game); hud = Hud.new(); hud.game = game; var layer := CanvasLayer.new(); layer.add_child(hud); add_child(layer)
		game.pose(0.0); focus = game.focus
		if shot.has("play"): day.minutes = shot.get("minutes", 540)
	if shot.has("quat"):
		truck.transform = Transform3D(Basis(Quaternion(shot.quat[0], shot.quat[1], shot.quat[2], shot.quat[3])), focus)
		var hubs := []
		for i in 4: hubs.append(Transform3D(Basis(), Vector3([-.81, .81][i % 2], -.13 - shot.drop[i], 1.25 if i < 2 else -1.25)))
		truck.pose(cam.position, hubs)
		RenderingServer.global_shader_parameter_set("w_car", focus)
	day.tick(0, cam.position); land.update(cam.position, focus); scenery.update(cam, focus, true)

func vec(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])

func _process(dt: float) -> void:
	frame += 1
	if game: game.pose(dt); focus = game.focus
	day.tick(0.0 if shot else dt, cam.position)
	if shot.has("play"):
		_script(); return
	if frame % 12 == 0: land.update(cam.position, focus)
	scenery.update(cam, focus)
	if shot and frame == 4:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(shot.out)
		var r := RenderingServer
		print("cizim ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " ucgen ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); get_tree().quit()

## Plays a scripted run for screenshots: play = [[frame, "press" | "touch" | "drag" | "lift" | "shot", ...]].
func _script() -> void:
	# Nothing is drawn in 3D between shots, so a long drive takes seconds on a software renderer.
	get_viewport().disable_3d = not shot.play.any(func(s: Array) -> bool: return s[1] == "shot" and frame >= int(s[0]) - 2 and frame <= int(s[0]) + 1)
	if frame % 6 == 0: land.update(cam.position, focus)
	scenery.update(cam, focus)
	for s in shot.play:
		if int(s[0]) != frame: continue
		match s[1]:
			"press": game.press(s[2])
			"touch", "lift": var e := InputEventScreenTouch.new(); e.index = int(s[2]); e.position = Vector2(s[3], s[4]); e.pressed = s[1] == "touch"; hud._input(e)
			"drag": var e := InputEventScreenDrag.new(); e.index = int(s[2]); e.position = Vector2(s[3], s[4]); e.relative = Vector2(s[5], s[6]); hud._input(e)
			"shot": await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(s[2]); print("shot ", s[2], " ", game.truck.global_position, " km/h ", game.truck.speed * 3.6, " walk ", game.walker != null, " fps ", Engine.get_frames_per_second())
			"quit": get_tree().quit()
