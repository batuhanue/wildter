extends Node3D
var day := Day.new()
var land := Land.new()
var scenery := Scenery.new()
var truck := TruckView.new()
var cam := Camera3D.new()
var focus := Vector3.ZERO
var shot := {}
var frame := 0
var press_in := 0.0 ## seconds: by the clock, so 30 and 120 frames a second see the tracks change alike
var game: Game
var hud: Hud
var above := Overview.new() ## the big map's eye

func _ready() -> void:
	for a in OS.get_cmdline_user_args(): if a.begins_with("--shot="): shot = JSON.parse_string(a.trim_prefix("--shot="))
	if shot.has("clock"): Day.held = shot.clock; seed(7)
	var q := Quality.current(); var v := get_viewport()
	v.msaa_3d = q.msaa; _scale()
	if not shot: v.size_changed.connect(_scale)
	var dark: Array = Quality.SHADE[Quality.shade()]; RenderingServer.directional_shadow_atlas_set_size(dark[0], false); RenderingServer.directional_soft_shadow_filter_set_quality(dark[1])
	v.anisotropic_filtering_level = int(shot.get("aniso", q.aniso)) as Viewport.AnisotropicFiltering
	cam.fov = 63; cam.near = .15; cam.far = q.far
	add_child(day); add_child(land); add_child(scenery); add_child(truck); add_child(cam); cam.make_current(); day.sea = land.mats.sea
	if shot and not shot.has("play"):
		day.minutes = shot.minutes; cam.position = vec(shot.eye); cam.look_at(vec(shot.at)); focus = vec(shot.focus)
	else:
		game = Game.new(); game.yard.turf = land.mats.grass; game.cam = cam; game.day = day; game.scenery = scenery; remove_child(truck); truck.free(); add_child(game); hud = Hud.new(); hud.game = game; var layer := CanvasLayer.new(); layer.add_child(hud); add_child(layer); _screens(layer)
		game.story.roam = get_tree().current_scene == self and not Bot.on
		if shot.has("at"): game.reset(Vector3(shot.at[0], 0, shot.at[1]), shot.at[2])
		game.pose(0.0); focus = game.focus
		if shot.has("play"): day.minutes = shot.get("minutes", 540)
	if shot.has("quat"):
		truck.transform = Transform3D(Basis(Quaternion(shot.quat[0], shot.quat[1], shot.quat[2], shot.quat[3])), focus)
		var hubs := []
		for i in 4: hubs.append(Transform3D(Basis(), Vector3([-.81, .81][i % 2], -.13 - shot.drop[i], 1.25 if i < 2 else -1.25)))
		truck.pose(cam.position, hubs)
		RenderingServer.global_shader_parameter_set("w_car", focus)
	day.tick(0, cam.position)
	if shot.has("quat"):
		truck.lights(day.state.night, true); var fx := Effects.new(); add_child(fx); fx.town(cam.position, day.state.night, 0, day.low)
	land.update(cam, focus); scenery.update(cam, focus, true)

func _screens(layer: CanvasLayer) -> void:
	var report := Report.new(); report.game = game; add_child(report); var meter := Meter.new(); meter.report = report; meter.position = Vector2(24, 262); layer.add_child(meter); meter.show_it(Prefs.read("meter")); var tour := Tour.new(); tour.main = self; tour.report = report; var pace := Pace.new(); pace.report = report; report.pace = pace; tour.pace = pace; add_child(pace); tour.meter = meter; tour.position = Vector2(560, 150); layer.add_child(tour)
	above.day = day; above.land = land; above.scenery = scenery; above.game = game; above.eye = cam; add_child(above)
	var chart := BigMap.new(); chart.above = above; chart.game = game; chart.hud = hud; layer.add_child(chart); var sheet := Sheet.new(); sheet.game = game; sheet.hud = hud; layer.add_child(sheet); game.asked.connect(sheet.open); hud.chart.connect(chart.open); game.together.slept.connect(sheet.nap); game.together.changed.connect(sheet.company)
	var menu := Menu.new(); menu.game = game; menu.hud = hud; menu.meter = meter; menu.report = report; menu.tour = tour; layer.add_child(menu); hud.menu.connect(menu.open)
	var joy := Joy.new(); joy.game = game; joy.hud = hud; joy.menu = menu; joy.sheet = sheet; joy.chart = chart; add_child(joy)
	var book := Catalogue.new(); book.game = game; book.hud = hud; layer.add_child(book); layer.move_child(book, menu.get_index()); game.browse.connect(book.open); joy.book = book; game.hud = hud
	book.ordered.connect(func(id: String) -> void: Prologue.ordered(game, id)); book.fetched.connect(func(id: String) -> void: Prologue.fetched(game, id))
	if not shot:
		Bot.wake()
		game.fresh = not SaveGame.load_into(game)
		if game.fresh: game.day.minutes = Prologue.DAWN # the picture behind the first menu is the morning the story opens on
		if Bot.on: var bot := Bot.new(); bot.main = self; bot.menu = menu; bot.report = report; bot.sheet = sheet; bot.book = book; bot.chart = chart; bot.tour = tour; layer.add_child(bot)
		elif Menu.anew: Menu.anew = false; game.fresh = true; menu.anew_.call_deferred()
		else: menu.start()
	game.troubles.setup(game) # after the save was read: the pine on the ridge path, the shore lamp, the bench (Adım 3)
	Quality.changed.connect(_video); get_tree().quit_on_go_back = false

func _scale() -> void: get_viewport().scaling_3d_scale = 1.0 if shot else Quality.scale_3d()

## Applies the preset to everything that can change while playing.
func _video() -> void:
	var q := Quality.current(); var v := get_viewport(); v.msaa_3d = q.msaa; cam.far = q.far; land.mats.patch.set_shader_parameter("parallax", q.parallax); v.anisotropic_filtering_level = q.aniso as Viewport.AnisotropicFiltering; _scale()
	var dark: Array = Quality.SHADE[Quality.shade()]; RenderingServer.directional_shadow_atlas_set_size(dark[0], false); RenderingServer.directional_soft_shadow_filter_set_quality(dark[1])
	if game and not game.frozen: Tour.pace_screen(true)

## Sends a finger through the engine's own input, so menus are tested like on a phone.
func _finger(e: InputEvent) -> void: Input.parse_input_event(e.xformed_by(get_viewport().get_final_transform()))

func snap(path: String) -> void:
	var im := get_viewport().get_texture().get_image()
	if get_viewport().use_hdr_2d: # linear picture
		var dst := Image.create(im.get_width(), im.get_height(), false, Image.FORMAT_RGB8); print("bicim ", im.get_format())
		for y in im.get_height(): for x in im.get_width(): dst.set_pixel(x, y, im.get_pixel(x, y).linear_to_srgb())
		im = dst
	im.save_png(path)

func vec(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])

func _process(dt: float) -> void:
	frame += 1
	if above.on: # the map draws the world through its own eye (big_map.gd)
		if shot.has("play"): _script()
		return
	if game:
		Lap.start(); game.pose(dt); focus = game.focus
		if shot.has("near"): var t: Transform3D = game.view.global_transform; cam.position = t * vec(shot.near[0]); cam.position.y = maxf(cam.position.y, World.height(cam.position.x, cam.position.z) + .22); cam.look_at(t * vec(shot.near[1])) # a close look: eye and target in the truck's frame
		press_in -= dt
		if press_in < .004: press_in = 1.0 / 15; land.press(game.ground.ruts); Lap.mark("teker izleri")
	day.tick(0.0 if shot or game and game.frozen else dt, cam.position); day.face(cam); Lap.mark("gündüz ve gece")
	if shot.has("play"):
		_script(); return
	land.step(cam, focus, dt); Lap.mark("arazi")
	scenery.update(cam, focus); Lap.mark("bitki listesi")
	if shot and frame == 4:
		await RenderingServer.frame_post_draw
		snap(shot.out)
		var r := RenderingServer
		print("cizim ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " ucgen ", r.get_rendering_info(r.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); get_tree().quit()

## Plays a scripted run for screenshots: play = [[frame, "press" | "touch" | "drag" | "lift" | "shot", ...]].
func _script() -> void:
	# Nothing is drawn in 3D between shots, so a long drive takes seconds on a software renderer.
	if not shot.has("full") and (above.on or not game.frozen): get_viewport().disable_3d = not shot.play.any(func(s: Array) -> bool: return s[1] == "shot" and frame >= int(s[0]) - 2 and frame <= int(s[0]) + 1)
	if not above.on:
		if frame % 6 == 0: land.update(cam, focus)
		scenery.update(cam, focus)
	for s in shot.play:
		if int(s[0]) != frame: continue
		match s[1]:
			"press": game.press(s[2])
			"stand": # feet x z, then what to look at: x z and how high
				var p := Vector3(s[2], World.height(s[2], s[3]) + .05, s[3]); var d := Vector3(s[4], World.height(s[4], s[5]) + s[6], s[5]) - p - Vector3(0, 1.62, 0); game.leave_walk(); game.stand(p, atan2(d.x, d.z)); game.pitch = atan2(d.y, Vector2(d.x, d.z).length()); game.snap = true
			"do": var x := Expression.new(); if x.parse(s[2]) == OK: x.execute([], game)
			"meet": # stands two steps before somebody and looks at them: "resident" and which, "citizen" and which, "neighbor" (the nearest in sight) or "stranger"
				var to := Vector3.INF; var me := game.place()
				match s[2]:
					"resident": to = game.residents.actors[int(s[3])].position
					"stranger": if game.camp.strangers: to = game.camp.strangers[0].at
					"citizen": for o in game.camp.locals: if o.visible and o.has_meta("citizen") and o.get_meta("citizen") == int(s[3]): to = o.position
					_: for o in game.camp.locals: if o.visible and o.has_meta("citizen") and (to == Vector3.INF or o.position.distance_squared_to(me) < to.distance_squared_to(me)): to = o.position
				if to != Vector3.INF:
					var d := me - to; d.y = 0; d = d.normalized() * 2.2 if d.length() > .1 else Vector3(0, 0, 2.2); var p := to + d; p.y = World.height(p.x, p.z) + .05
					game.leave_walk(); game.stand(p, atan2(-d.x, -d.z)); game.pitch = -.12; game.snap = true
				print("meet ", s[2], " ", to)
			"eye": # a still look for the film maker: the eye x, height over the ground or the water, z; what it looks at the same way; lens; seconds
				var e := Vector3(s[2], maxf(World.height(s[2], s[4]), World.water_level(s[2], s[4])) + s[3], s[4]); var to := Vector3(s[5], maxf(World.height(s[5], s[7]), World.water_level(s[5], s[7])) + s[6], s[7]); var lens: float = s[8]
				game.cinema.play([{s = float(s[9]), at = func(_k: float, _t: float) -> Array: return [e, to, lens]}], [], func() -> void: pass, Callable(), false)
			"menu": for o in find_children("*", "", true, false): if o is Menu: o.start()
			"map": # opens the big map; then x z zoom turn of its eye
				for c in find_children("*", "", true, false): if c is BigMap:
					c.open()
					if s.size() > 2: c.at = Vector2(s[2], s[3]); c.goal = s[4]; c.goal_turn = s[5]; c.fly = Vector2.INF; c.settle(); above.level = World.height(s[2], s[3])
			"touch", "lift": var e := InputEventScreenTouch.new(); e.index = int(s[2]); e.position = Vector2(s[3], s[4]); e.pressed = s[1] == "touch"; _finger(e)
			"axis": var e := InputEventJoypadMotion.new(); e.axis = int(s[2]) as JoyAxis; e.axis_value = s[3]; Input.parse_input_event(e)
			"drag": var e := InputEventScreenDrag.new(); e.index = int(s[2]); e.position = Vector2(s[3], s[4]); e.relative = Vector2(s[5], s[6]); _finger(e)
			"shot": await RenderingServer.frame_post_draw; snap(s[2]); print("shot ", s[2], " ", game.truck.global_position, " km/h ", game.truck.speed * 3.6, " walk ", game.walker != null, " fps ", Engine.get_frames_per_second(), " cizim ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " ucgen ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
			"quit": get_tree().quit()
