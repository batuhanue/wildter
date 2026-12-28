class_name Cinema extends CanvasLayer
## A filmed moment: a few shots one after another, each a path of the eye, and things that happen at their time. The
## world goes on around it; the player's hands rest. One press shows that it can be passed over, a second one does.
const OPEN := Vector4(1e6, 0, 1e6, 0) ## no plants held back
const BAR := .115 ## of the screen's height, above and below
var game: Game; var on := false; var clock := 0.0; var part := 0; var into := 0.0; var fov := 50.0; var brake := 0.0; var shake := 0.0
var shots: Array = []; var cues: Array = []; var last := Callable(); var tick := Callable(); var leaving := false
var top := ColorRect.new(); var low := ColorRect.new(); var veil := ColorRect.new(); var name_ := Ui.label("", 74); var under := Ui.label("", 26, Color("f0dcb4")); var pass_ := Ui.label("Geçmek için bir daha dokun", 22, Ui.FADED); var open_ := 0.0; var asked := -9.0; var told := -9.0; var long := 0.0; var song: AudioStreamPlayer

func _ready() -> void:
	layer = 6
	for r: ColorRect in [veil, top, low]: r.color = Color.BLACK; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(r)
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); veil.color.a = 0
	for l: Label in [name_, under, pass_]: l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .55)); l.add_theme_constant_override("shadow_outline_size", 10); l.modulate.a = 0; add_child(l)
	pass_.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; visible = false

## shots: {s = seconds, at = func(k, t) -> [eye, target, fov], dip = comes out of black, clear = no plants between the eye and what it looks at}; cues: [time, what]; `then` leaves everything as it has to be, however the film ended.
func play(list: Array, at: Array, then: Callable, each := Callable(), black := true) -> void:
	shots = list; cues = at.duplicate(); last = then; tick = each; on = true; clock = 0; part = 0; into = 0; brake = 0; shake = 0; leaving = false; asked = -9; told = -9; visible = true; veil.color.a = 1.0 if black else 0.0; open_ = 0.0
	if game.walker: game.walker.vx = 0; game.walker.vz = 0
	game.held.clear(); game.stick = Vector2.ZERO; game.wheel = NAN
func say(big: String, small: String, seconds: float) -> void: name_.text = big; under.text = small; told = clock; long = seconds
func music(id: String, gain := .8) -> void: song = game.sound.ui(id, gain)

## Moves the eye; called by the game in place of the player's own.
func frame(dt: float, cam: Camera3D) -> void:
	clock += dt; into += dt; shake = maxf(0, shake - dt * 1.4)
	while cues and cues[0][0] <= clock: var c: Callable = cues.pop_front()[1]; c.call()
	if tick.is_valid(): tick.call(clock)
	while part < shots.size() - 1 and into >= shots[part].s: into -= shots[part].s; part += 1
	var s: Dictionary = shots[part]; var v: Array = s.at.call(clampf(into / s.s, 0, 1), into); var eye: Vector3 = v[0]; eye.y = maxf(eye.y, World.height(eye.x, eye.z) + .16); var w := clock * 31
	RenderingServer.global_shader_parameter_set("w_lens", Vector4(eye.x, eye.z, v[1].x, v[1].z) if s.get("clear", false) else OPEN)
	cam.look_at_from_position(eye, v[1]); fov = v[2]; cam.basis = cam.basis * Basis.from_euler(Vector3(sin(w) + sin(w * 1.7), sin(w * 1.3 + 1), sin(w * .8) * .6) * .010 * shake * shake)
	if not leaving:
		var soon: bool = part + 1 < shots.size() and shots[part + 1].get("dip", false); var a := 0.0
		if soon: a = smoothstep(s.s - .38, s.s - .02, into)
		if s.get("dip", false) or part == 0 and veil.color.a > 0: a = maxf(a, 1 - smoothstep(.0, .7, into - float(s.get("hold", 0.0))))
		veil.color.a = a
		if part == shots.size() - 1 and into >= s.s: _leave(s.get("cut", false))

func _leave(cut := false) -> void:
	if leaving: return
	leaving = true; var t := create_tween()
	if not cut: t.tween_property(veil, "color:a", 1.0, .3)
	else: t.tween_interval(.02)
	await t.finished
	on = false; RenderingServer.global_shader_parameter_set("w_lens", OPEN); last.call(); game.snap = true; if song and is_instance_valid(song): create_tween().tween_property(song, "volume_db", -50.0, 1.6)
	create_tween().tween_property(veil, "color:a", 0.0, .55)
func skip() -> void:
	if on and clock > .4: _leave()

func _process(dt: float) -> void:
	if not visible: return
	open_ = move_toward(open_, 1.0 if on and not leaving else 0.0, dt * 1.9); var s := get_viewport().get_visible_rect().size; var h := s.y * BAR * smoothstep(0, 1, open_)
	top.position = Vector2.ZERO; top.size = Vector2(s.x, h); low.position = Vector2(0, s.y - h); low.size = Vector2(s.x, h + 1)
	if on and game.hud: game.hud.visible = false
	elif game.hud and not on and not game.frozen and not game.hud.visible: game.hud.visible = true; game.hud.let_go()
	var t := clock - told; var a := smoothstep(0, .7, t) * (1 - smoothstep(long - .6, long, t)) if on else move_toward(name_.modulate.a, 0, dt * 4)
	name_.size = Vector2(s.x, 100); name_.position = Vector2(0, s.y * .66 + 8 * (1 - smoothstep(0, 1.2, t))); under.size = Vector2(s.x, 40); under.position = Vector2(0, s.y * .66 + 92); name_.modulate.a = a; under.modulate.a = a * smoothstep(.5, 1.2, t) if on else a
	pass_.size = Vector2(s.x - 60, 34); pass_.position = Vector2(0, s.y - s.y * BAR * .5 - 17); pass_.modulate.a = move_toward(pass_.modulate.a, 1.0 if on and clock - asked < 2.6 else 0.0, dt * 5)
	if not on and open_ <= 0 and veil.color.a <= .001 and name_.modulate.a <= 0: visible = false

func _input(e: InputEvent) -> void:
	if not on or game.frozen: return
	if e is InputEventKey and e.keycode == KEY_ESCAPE: return
	if (e is InputEventScreenTouch or e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton) and e.is_pressed() and not e.is_echo():
		if e is InputEventMouseButton and DisplayServer.is_touchscreen_available(): return
		if clock - asked < 2.6: skip()
		else: asked = clock
		get_viewport().set_input_as_handled()
