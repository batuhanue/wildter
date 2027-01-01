class_name Cinema extends CanvasLayer
## A filmed moment: a few shots one after another, each a path of the eye, and things that happen at their time. The
## world goes on around it; the player's hands rest. One press shows that it can be passed over, a second one does.
## And the look at somebody who speaks: the eye leaves the player's head for it and comes back when they are done.
const OPEN := Vector4(1e6, 0, 1e6, 0) ## no plants held back
const WIDE := 2.55 ## the picture is this wide to one high, whatever the screen: a bar above and below takes the rest
const LENS := 38.0 ## for a face
const SHADE := "shader_type canvas_item;\nuniform float amount = 0.0;\nvoid fragment() { vec2 p = (UV - .5) * vec2(1.0, .9); COLOR = vec4(.02, .015, .01, amount * smoothstep(.38, .72, length(p))); }"
var game: Game; var on := false; var clock := 0.0; var part := 0; var into := 0.0; var fov := 50.0; var brake := 0.0; var shake := 0.0; var room := 1.0
var shots: Array = []; var cues: Array = []; var last := Callable(); var tick := Callable(); var leaving := false
var talk := {}; var near_ := 0.0 ## who is spoken with: where the eye stands for it and what it looks at; how far it has gone over
var top := ColorRect.new(); var low := ColorRect.new(); var veil := ColorRect.new(); var rim := ColorRect.new(); var rule := ColorRect.new(); var name_ := Ui.label("", 52); var under := Ui.label("", 26, Color("f0dcb4")); var pass_ := Ui.label("Geçmek için bir daha dokun", 22, Ui.FADED); var open_ := 0.0; var asked := -9.0; var told := -9.0; var long := 0.0; var side := -1.0; var song: AudioStreamPlayer
var foot := TextureRect.new(); var who := Ui.label("", 34); var role := Ui.label("", 20, Color("f0dcb4")); var line_ := Ui.label("", 25); var mark := ColorRect.new(); var shown := 0.0; var beside := 1.0 ## what a passer-by says, written low on the picture

## How much of the screen's height each bar takes.
static func bar(s: Vector2) -> float: return clampf((1 - s.x / maxf(1.0, s.y) / WIDE) * .5, .085, .15)
## Where writing may begin from the left and has to end before the right: past the rounded corners and the camera hole.
static func edge(s: Vector2) -> Vector2:
	var l := 0.0; var r := 0.0
	if OS.has_feature("mobile"):
		var safe := Rect2(DisplayServer.get_display_safe_area()); var win := Vector2(DisplayServer.window_get_size())
		if win.x > 0 and safe.has_area(): l = safe.position.x * s.x / win.x; r = (win.x - safe.end.x) * s.x / win.x
	return Vector2(maxf(s.x * .055, l + 24), maxf(s.x * .055, r + 24))
## Where what somebody says is written: beside them, on the empty half. `side` is where the speaker stands, 1 the right. Gives where it begins and how wide it is.
static func column(s: Vector2, side: float) -> Vector2: var m := edge(s); var across := minf(760.0, s.x * .44); return Vector2(m.x if side > 0 else s.x - m.y - across, across)
## The dark under writing that lies on the picture: nothing at its top, deep at its foot.
static func dusk() -> GradientTexture2D:
	var g := Gradient.new(); g.set_color(0, Color(.03, .03, .02, 0)); g.set_color(1, Color(.03, .03, .02, .88)); g.add_point(.3, Color(.03, .03, .02, .36)); g.add_point(.62, Color(.03, .03, .02, .62)); var t := GradientTexture2D.new(); t.gradient = g; t.width = 4; t.height = 64; t.fill_from = Vector2(0, 0); t.fill_to = Vector2(0, 1); return t

func _ready() -> void:
	layer = 6
	var m := ShaderMaterial.new(); var sh := Shader.new(); sh.code = SHADE; m.shader = sh; rim.material = m; rim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); rim.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(rim)
	foot.texture = dusk(); foot.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; foot.stretch_mode = TextureRect.STRETCH_SCALE; foot.mouse_filter = Control.MOUSE_FILTER_IGNORE; foot.modulate.a = 0; add_child(foot)
	for r: ColorRect in [veil, top, low]: r.color = Color.BLACK; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(r)
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); veil.color.a = 0
	var wide := FontVariation.new(); wide.base_font = Ui.font(); wide.spacing_glyph = 5; name_.add_theme_font_override("font", wide)
	for r: ColorRect in [rule, mark]: r.color = Ui.AMBER; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; r.modulate.a = 0; add_child(r)
	for l: Label in [name_, under, pass_, who, role, line_]: l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .55)); l.add_theme_constant_override("shadow_outline_size", 10); l.modulate.a = 0; l.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(l)
	line_.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; line_.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	pass_.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; visible = false

## shots: {s = seconds, at = func(k, t) -> [eye, target, fov], dip = comes out of black, rise = how long the very first picture takes to come, clear = no plants between the eye and what it looks at, free = nothing solid between them either: the eye comes nearer}; cues: [time, what]; `then` leaves everything as it has to be, however the film ended.
func play(list: Array, at: Array, then: Callable, each := Callable(), black := true) -> void:
	shots = list; cues = at.duplicate(); last = then; tick = each; on = true; clock = 0; part = 0; into = 0; brake = 0; shake = 0; room = 1; leaving = false; asked = -9; told = -9; visible = true; veil.color.a = 1.0 if black else 0.0; open_ = 0.0; talk = {}; near_ = 0; hides = true
	if game.walker: game.walker.vx = 0; game.walker.vz = 0
	game.held.clear(); game.stick = Vector2.ZERO; game.wheel = NAN
## Writing on the picture: the big line, a stroke that grows under it, the small line. `where` is the empty side of the picture: -1 the left, 1 the right.
func say(big: String, small: String, seconds: float, where := -1.0) -> void: name_.text = big; under.text = small; told = clock; long = seconds; side = where
func music(id: String, gain := .8) -> void: song = game.sound.ui(id, gain)

## Moves the eye; called by the game in place of the player's own.
func frame(dt: float, cam: Camera3D) -> void:
	clock += dt; into += dt; shake = maxf(0, shake - dt * 1.4)
	while cues and cues[0][0] <= clock: var c: Callable = cues.pop_front()[1]; c.call()
	if tick.is_valid(): tick.call(clock)
	while part < shots.size() - 1 and into >= shots[part].s: into -= shots[part].s; part += 1; room = 1
	var s: Dictionary = shots[part]; var v: Array = s.at.call(clampf(into / s.s, 0, 1), into); var eye: Vector3 = v[0]; var to: Vector3 = v[1]; var w := clock * 31
	if s.get("free", false): # a trunk or a wall between the two: at once as near as it has to be, and slowly out again
		var q := PhysicsRayQueryParameters3D.create(to, eye); q.collision_mask = 1; q.exclude = game.truck.rids(); var hit := game.get_world_3d().direct_space_state.intersect_ray(q)
		var k := clampf((to.distance_to(hit.position) - .35) / maxf(.1, eye.distance_to(to)), .3, 1.0) if hit else 1.0; room = k if k < room else minf(k, room + dt * .9); eye = to + (eye - to) * room
	eye.y = maxf(eye.y, maxf(World.height(eye.x, eye.z), World.water_level(eye.x, eye.z)) + .16)
	RenderingServer.global_shader_parameter_set("w_lens", Vector4(eye.x, eye.z, to.x, to.z) if s.get("clear", false) else OPEN)
	cam.look_at_from_position(eye, to); fov = v[2]; cam.basis = cam.basis * Basis.from_euler(Vector3(sin(w) + sin(w * 1.7), sin(w * 1.3 + 1), sin(w * .8) * .6) * .010 * shake * shake)
	if not leaving:
		var soon: bool = part + 1 < shots.size() and shots[part + 1].get("dip", false); var a := 0.0
		if soon: a = smoothstep(s.s - .38, s.s - .02, into)
		if s.get("dip", false) or part == 0 and veil.color.a > 0: a = maxf(a, 1 - smoothstep(.0, float(s.get("rise", .7)), into - float(s.get("hold", 0.0))))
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

## The eye goes over to the one who speaks. It stands beside the player on the side the sun is not on, so the far cheek
## is the lit one, level with the face, and the speaker is on a third of the picture with room before them.
func meet(chest: Vector3) -> bool:
	if on or not game.walker: return false
	var from := game.cam.global_position; var a := from - chest; a.y = 0; if a.length() > 6: return false
	var far := clampf(a.length() + .2, 1.9, 2.6); a = a.normalized() if a.length() > .05 else Vector3.BACK; var r := Vector3(a.z, 0, -a.x); var sun: Vector3 = game.day.state.sun
	var lit := signf(sun.dot(r)) if game.day.state.night < .5 and absf(sun.dot(r)) > .12 else -1.0; var space := game.get_world_3d().direct_space_state; var head := chest + Vector3(0, .22, 0); var eye := from; var to := head; var at := 1.0; var best := 1.15
	for way: float in [-lit, lit]: # first from the side the sun is not on, so that it rims them; a wall there: as far out as there is room, or the other side
		var e := chest + (a * cos(.46) + r * way * sin(.46)) * far + Vector3(0, .14, 0); e.y = maxf(e.y, World.height(e.x, e.z) + .6); var q := PhysicsRayQueryParameters3D.create(head, e); q.collision_mask = 1; q.exclude = [game.walker.get_rid()]; var hit := space.intersect_ray(q)
		var free := head.distance_to(e) if not hit else head.distance_to(hit.position) - .3
		if free > best: best = free; eye = head + (e - head).normalized() * free; to = head - (head - eye).normalized().cross(Vector3.UP).normalized() * way * .30 * free; at = way
		if not hit: break
	talk = {eye = eye, look = to, side = at}; hides = false; visible = true; return true
## A passer-by's few words: the same look, their name and what they say low on the picture. It is over by itself, or with any press.
func line(chest: Vector3, name: String, more: String, text: String, seconds: float) -> void:
	if not meet(chest): return
	talk.until = seconds; talk.at = 0.0; who.text = name; role.text = more; line_.text = text; hides = true; beside = talk.side
func bye() -> void:
	if talk: talk.gone = true
## Called by the game once the player's own eye is set: from there it goes over, and back again.
func gaze(dt: float, cam: Camera3D) -> void:
	var gone: bool = talk.get("gone", false); near_ = move_toward(near_, 0.0 if gone else 1.0, dt / (.36 if gone else .55))
	if gone and near_ <= 0: talk = {}; return
	if talk.has("until") and not gone: talk.at += dt; if talk.at >= talk.until: bye()
	var k := near_ * near_ * (3 - 2 * near_); var eye: Vector3 = talk.eye; var look: Vector3 = talk.look
	cam.position = cam.position.lerp(eye, k); cam.basis = Basis(Quaternion(cam.basis.orthonormalized()).slerp(Quaternion(Basis.looking_at(look - eye)), k)); cam.fov = lerpf(cam.fov, LENS, k)

var hides := false ## the screen's instruments were put away by a film or a passer-by's words, and come back after it
func _process(dt: float) -> void:
	if not visible: return
	var meeting: bool = not talk.is_empty() and not talk.get("gone", false); var solo: bool = meeting and talk.has("until")
	open_ = move_toward(open_, 1.0 if on and not leaving or meeting else 0.0, dt * 1.9); var s := get_viewport().get_visible_rect().size; var e := smoothstep(0, 1, open_); var h := s.y * bar(s) * e; var m := edge(s)
	top.position = Vector2.ZERO; top.size = Vector2(s.x, h); low.position = Vector2(0, s.y - h); low.size = Vector2(s.x, h + 1); rim.visible = e > 0; (rim.material as ShaderMaterial).set_shader_parameter("amount", .34 * e)
	if (on or solo) and game.hud: game.hud.visible = false
	elif game.hud and hides and not on and talk.is_empty() and not game.frozen: hides = false; if not game.hud.visible: game.hud.visible = true; game.hud.let_go()
	# The title: in from its side, the stroke grows, the small line comes up after it.
	var t := clock - told; var a := smoothstep(0, .6, t) * (1 - smoothstep(long - .6, long, t)) if on else move_toward(name_.modulate.a, 0, dt * 4)
	var wide := s.x * .5; var x := m.x if side < 0 else s.x - m.y - wide; var y := s.y * .685; var align := HORIZONTAL_ALIGNMENT_LEFT if side < 0 else HORIZONTAL_ALIGNMENT_RIGHT; var grown := 84.0 * smoothstep(.2, 1.0, t)
	name_.horizontal_alignment = align; under.horizontal_alignment = align; name_.size = Vector2(wide, 70); name_.position = Vector2(x + side * 18 * (1 - smoothstep(0, .9, t)), y - 78)
	rule.size = Vector2(grown, 3); rule.position = Vector2(m.x if side < 0 else s.x - m.y - grown, y); under.size = Vector2(wide, 40); under.position = Vector2(x, y + 14 + 8 * (1 - smoothstep(.5, 1.3, t)))
	name_.modulate.a = a; rule.modulate.a = a; under.modulate.a = a * smoothstep(.5, 1.2, t) if on else a
	pass_.size = Vector2(s.x - m.y, 34); pass_.position = Vector2(0, s.y - s.y * bar(s) * .5 - 17); pass_.modulate.a = move_toward(pass_.modulate.a, 1.0 if on and clock - asked < 2.6 else 0.0, dt * 5)
	# A passer-by's words, from the foot of the picture up: what is said, who they are, the stroke, the name.
	shown = move_toward(shown, 1.0 if solo and near_ > .4 else 0.0, dt * (2.6 if solo else 5.0))
	if shown > 0:
		var k := smoothstep(0, 1, shown); var col := column(s, beside); var across := col.y; var tall := minf(144.0, Ui.font().get_multiline_string_size(line_.text, HORIZONTAL_ALIGNMENT_LEFT, across, 25).y); var base := s.y - s.y * bar(s) - 24 + 10 * (1 - k)
		line_.size = Vector2(across, tall); line_.position = Vector2(col.x, base - tall); role.size = Vector2(across, 28); role.position = Vector2(col.x, line_.position.y - 34); mark.size = Vector2(56 * k, 3); mark.position = Vector2(col.x, role.position.y - 9); who.size = Vector2(across, 46); who.position = Vector2(col.x, mark.position.y - 52)
		foot.position = Vector2(0, s.y * .40); foot.size = Vector2(s.x, s.y * .60)
	for n: Control in [who, role, line_, mark, foot]: n.modulate.a = shown
	if not on and talk.is_empty() and not hides and open_ <= 0 and veil.color.a <= .001 and name_.modulate.a <= 0 and shown <= 0: visible = false

func _input(e: InputEvent) -> void:
	if game.frozen: return
	var press: bool = (e is InputEventScreenTouch or e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton) and e.is_pressed() and not e.is_echo() and not (e is InputEventMouseButton and DisplayServer.is_touchscreen_available())
	if not on:
		if press and talk.has("until") and not talk.get("gone", false) and talk.at > .7 and not (e is InputEventKey and e.keycode == KEY_ESCAPE): bye(); get_viewport().set_input_as_handled()
		return
	if e is InputEventKey and e.keycode == KEY_ESCAPE: return
	if press:
		if clock - asked < 2.6: skip()
		else: asked = clock
		get_viewport().set_input_as_handled()
