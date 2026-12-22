class_name Hud extends Control
## Touch HUD: bare icons with a soft shadow, sized from the web's phone layout (css px times K).
const K := 720.0 / 412.0
const LIGHT := Color("f6f5ea")
const LIVE := Color("c9f2a0")
var game: Game
var icons := {} ## name -> Pad
var fingers := {} ## touch index -> what it holds
var wheel: TextureRect; var turn := 0.0; var grip := 0.0; var slide := false; var from := Vector2.ZERO
var knob: Control
var map: ColorRect; var marks: Marks
var clock: Label; var speed: Label; var unit: Label; var gear: Label; var tip: Label; var tip_time := 0.0
var train: TrainHud
var bold: SystemFont
var walking := false
signal menu
signal chart

class Pad extends Control:
	var tex: Texture2D; var text := ""; var font: Font; var ink := Hud.LIGHT; var art := 26.0 * Hud.K; var down := false; var on := false; var live := Hud.LIVE
	var hit := Vector2(44, 44) * Hud.K; var flip := false
	func area() -> Rect2: return Rect2(position + size * .5 - hit * .5, hit)
	func set_state(d: bool, o: bool) -> void:
		if d != down or o != on: down = d; on = o; queue_redraw()
	func _draw() -> void:
		var k := .9 if down or on else 1.0; var c := live if down or on else ink; draw_set_transform(size * .5, 0, Vector2(-k if flip else k, k))
		if text: draw_string_outline(font, Vector2(-60, 12), text, HORIZONTAL_ALIGNMENT_CENTER, 120, int(art), 9, Color(0, 0, 0, .55)); draw_string(font, Vector2(-60, 12), text, HORIZONTAL_ALIGNMENT_CENTER, 120, int(art), c)
		else: draw_texture_rect(tex, Rect2(Vector2(-art, -art) * .5, Vector2(art, art)), false, c)

class Marks extends Control:
	## Upright markers over the tilted map: north, the player.
	var heading := 0.0; var font: Font
	func _draw() -> void:
		var c := size * Vector2(.5, .64); var a := heading; var n := Vector2(-sin(a), -cos(a)); var half := size * .5 - Vector2(16, 16); var mid := size * .5
		var t := minf((half.x + (c.x - mid.x) * -signf(n.x)) / maxf(.001, absf(n.x)), (half.y + (c.y - mid.y) * -signf(n.y)) / maxf(.001, absf(n.y))); var p := c + n * t
		draw_circle(p, 13, Color("1b2723"), true, -1, true); draw_string(font, p + Vector2(-13, 7), "N", HORIZONTAL_ALIGNMENT_CENTER, 26, 19, Color.WHITE)
		draw_circle(c, 15, Color("1b2723"), true, -1, true); draw_arc(c, 15, 0, TAU, 32, Color(1, 1, 1, .85), 2.5, true); draw_colored_polygon(PackedVector2Array([c + Vector2(0, -8), c + Vector2(7, 6), c + Vector2(0, 3), c + Vector2(-7, 6)]), Color.WHITE)

static func icon(name: String, px: int, width := 2.0) -> Texture2D:
	var b: String = Icons.PATHS[name]; var i := Image.new()
	var s := "<svg xmlns='http://www.w3.org/2000/svg' viewBox='-2 -2 28 28' width='%d' height='%d' fill='none' stroke-linecap='round' stroke-linejoin='round'>" % [px, px]
	i.load_svg_from_string(s + "<g stroke='#000' stroke-opacity='.16' stroke-width='%f'>%s</g><g stroke='#000' stroke-opacity='.3' stroke-width='%f'>%s</g><g stroke='#fff' stroke-width='%f'>%s</g></svg>" % [width + 3.4, b, width + 1.6, b, width, b])
	i.generate_mipmaps(); return ImageTexture.create_from_image(i)

func text(px: float) -> Label:
	var l := Label.new(); l.add_theme_font_override("font", bold); l.add_theme_font_size_override("font_size", int(px * K)); l.add_theme_color_override("font_color", LIGHT); l.add_theme_color_override("font_outline_color", Color(0, 0, 0, .5)); l.add_theme_constant_override("outline_size", 8); l.mouse_filter = MOUSE_FILTER_IGNORE; add_child(l); return l

func pad(name: String, art := 26.0, hit := Vector2(46, 46), label := "") -> Pad:
	var p := Pad.new(); p.art = art * K * (28.0 / 24.0 if label == "" else 1.0); p.hit = hit * K; p.size = Vector2(art, art) * K; p.text = label; p.font = bold
	if label == "": p.tex = icon(name, int(p.art))
	p.mouse_filter = MOUSE_FILTER_IGNORE; add_child(p); icons[name] = p; return p

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	bold = SystemFont.new(); bold.font_names = PackedStringArray(["Roboto", "Noto Sans", "DejaVu Sans", "sans-serif"]); bold.font_weight = 700
	map = ColorRect.new(); map.size = Vector2(145, 90) * K; map.mouse_filter = MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load("res://shaders/minimap.gdshader"); m.set_shader_parameter("map", load("res://textures/ui/map.webp")); map.material = m; add_child(map)
	marks = Marks.new(); marks.font = bold; marks.size = map.size; marks.mouse_filter = MOUSE_FILTER_IGNORE; map.add_child(marks)
	clock = text(12); speed = text(21); unit = text(9); unit.text = "km/sa"; gear = text(17); tip = text(12); tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	train = TrainHud.new(); train.game = game; train.font = bold; train.mouse_filter = MOUSE_FILTER_IGNORE; add_child(train)
	for n in ["seat", "cam", "ignition", "pack", "pause"]: pad(n)
	pad("range", 14, Vector2(46, 46), "4H"); pad("park", 20, Vector2(50, 46), "P").live = Color("ff8f7a"); pad("back", 20, Vector2(50, 52), "R")
	pad("brake", 38, Vector2(64, 96)).ink = Color("ffac97"); pad("gas", 38, Vector2(76, 124)).ink = Color("c8ee9e"); pad("use", 40, Vector2(66, 66)); pad("jump", 34, Vector2(66, 66))
	wheel = TextureRect.new(); wheel.texture = load("res://ui/wheel.svg"); wheel.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; wheel.mouse_filter = MOUSE_FILTER_IGNORE; add_child(wheel)
	knob = Control.new(); knob.mouse_filter = MOUSE_FILTER_IGNORE; knob.size = Vector2(122, 122) * K; knob.draw.connect(_stick); add_child(knob)
	game.said.connect(func(t: String, s: float) -> void: tip.text = t; tip_time = s)
	get_viewport().size_changed.connect(arrange); arrange()

func _stick() -> void:
	var c := knob.size * .5; knob.draw_circle(c, c.x - 2, Color(0, 0, 0, .12), true, -1, true); knob.draw_arc(c, c.x - 2, 0, TAU, 64, Color(1, 1, 1, .28), 2.5, true); knob.draw_circle(c + game.stick * c.x * .62, 23 * K, Color("f2f0e6d9"), true, -1, true)

func arrange() -> void:
	var s := get_viewport_rect().size; var l := 13 * K; var r := 13 * K; var t := 7 * K; var b := 8 * K
	if OS.has_feature("mobile"):
		var safe := Rect2(DisplayServer.get_display_safe_area()); var win := Vector2(DisplayServer.window_get_size())
		if win.x > 0 and safe.has_area(): var u := s / win; l = maxf(l, safe.position.x * u.x + 6); r = maxf(r, (win.x - safe.end.x) * u.x + 6); t = maxf(t, safe.position.y * u.y); b = maxf(b, (win.y - safe.end.y) * u.y)
	map.position = Vector2(l, t); clock.position = Vector2(l + 2, t + 92 * K)
	var right := s.x - r; var low := s.y - b
	var spots := {pause = Vector2(right - 22 * K, t + 21 * K), gas = Vector2(right - 32 * K, low - 48 * K), brake = Vector2(right - 98 * K, low - 38 * K), park = Vector2(right - 152 * K, low - 74 * K), back = Vector2(right - 152 * K, low - 22 * K), jump = Vector2(right - 32 * K, low - 34 * K), use = Vector2(right - 108 * K, low - 36 * K)}
	for k in spots: icons[k].position = spots[k] - icons[k].size * .5
	_bar(); var side := 168 * K; wheel.size = Vector2(side, side); wheel.pivot_offset = wheel.size * .5; wheel.position = Vector2(l, low - side); knob.position = Vector2(l, low - knob.size.y)
	train.size = Vector2(62, 90) * K; train.position = Vector2(right - 78 * K, t + 78 * K); gear.position = Vector2(right - 20 * K, t + 54 * K)
	tip.size = Vector2(s.x * .4, 30 * K); tip.position = Vector2(s.x * .3, low - 74 * K)

func _bar() -> void:
	var names := ["seat", "pack"] if walking else ["seat", "cam", "range", "ignition", "pack"]; var s := get_viewport_rect().size; var gap := 49 * K; var y := map.position.y + 21 * K
	for n in ["seat", "cam", "range", "ignition", "pack", "park", "back", "brake", "gas"]: icons[n].visible = n in names or not walking and n in ["park", "back", "brake", "gas"]
	icons.use.visible = walking; icons.jump.visible = walking; knob.visible = walking; wheel.visible = not walking
	for n in [speed, unit, gear, train]: n.visible = not walking
	icons.seat.flip = walking; icons.seat.queue_redraw()
	for i in names.size(): icons[names[i]].position = Vector2(s.x * .5 + (i - (names.size() - 1) * .5) * gap, y) - icons[names[i]].size * .5

func _process(dt: float) -> void:
	if (game.walker != null) != walking: walking = game.walker != null; fingers.clear(); turn = 0; _bar(); knob.queue_redraw()
	var mm := map.material as ShaderMaterial; var p := game.focus; var h := game.yaw if walking else game.truck.global_basis.get_euler().y
	mm.set_shader_parameter("at", Vector2(.5 - p.x / 2880.0, .5 - p.z / 2880.0)); mm.set_shader_parameter("turn", -h)
	if absf(angle_difference(marks.heading, -h)) > .01: marks.heading = -h; marks.queue_redraw()
	var c: String = "%02d:%02d" % [int(game.day.minutes) / 60, int(game.day.minutes) % 60]
	if clock.text != c: clock.text = c
	tip_time -= dt; tip.visible = tip_time > 0
	if walking: return
	var v := str(roundi(absf(game.truck.speed) * 3.6)); var right := train.position.x + 22 * K
	if speed.text != v: speed.text = v
	speed.size.x = 0; unit.position = Vector2(right, map.position.y + 63 * K); speed.position = Vector2(right - speed.get_minimum_size().x - 3, map.position.y + 51 * K)
	var g := game.truck.box.gear; var gt := "R" if g < 0 else "N" if g == 0 else "D" if game.truck.box.auto else str(g)
	if gear.text != gt: gear.text = gt
	if not fingers.values().has("wheel"): turn = lerpf(turn, 0, 1 - exp(-dt * 16))
	wheel.rotation = turn if fingers.values().has("wheel") else -game.truck.handwheel
	var on := {park = game.truck.handbrake, ignition = game.phase != "OFF" and game.phase != "STOPPING"}
	for n in icons: icons[n].set_state(fingers.values().has(n), on.get(n, false))
	if icons.range.text != game.truck.box.mode: icons.range.text = game.truck.box.mode; icons.range.queue_redraw()

func _holds() -> void:
	game.held.clear()
	for f in fingers.values(): if f in ["gas", "brake", "back", "jump"]: game.held[f] = true

func _steer() -> void: var a := maxf(0, absf(rad_to_deg(turn)) - 2) / 448; game.wheel = -signf(turn) * a

func let_go() -> void: fingers.clear(); _holds(); game.wheel = NAN; game.stick = Vector2.ZERO

func _input(e: InputEvent) -> void:
	if not visible: return
	if e is InputEventScreenTouch:
		if e.pressed:
			var hit := ""; var best := INF
			for n in icons:
				var a: Rect2 = icons[n].area()
				if icons[n].visible and a.has_point(e.position) and a.get_center().distance_to(e.position) < best: best = a.get_center().distance_to(e.position); hit = n
			if hit == "" and walking and Rect2(knob.position, knob.size).grow(24).has_point(e.position) and not fingers.values().has("stick"): hit = "stick"
			if hit == "" and not walking and e.position.distance_to(wheel.position + wheel.size * .5) < wheel.size.x * .53 and not fingers.values().has("wheel"):
				hit = "wheel"; var d: Vector2 = e.position - wheel.position - wheel.size * .5; slide = d.length() < wheel.size.x * .23; grip = d.angle(); from = e.position; turn = 0; _steer()
			if hit == "" and Rect2(map.position, map.size).has_point(e.position): chart.emit(); return
			fingers[e.index] = hit if hit else "look"; _holds()
			if hit == "stick": _move(e.position)
		else:
			var was: String = fingers.get(e.index, ""); fingers.erase(e.index); _holds()
			if was == "wheel": game.wheel = NAN
			elif was == "stick": game.stick = Vector2.ZERO; knob.queue_redraw()
			elif icons.has(was) and not e.canceled and (icons[was] as Pad).area().has_point(e.position):
				if was == "pause": menu.emit()
				else: game.press(was)
	elif e is InputEventScreenDrag:
		match fingers.get(e.index, ""):
			"look": game.look(e.relative / K, .0045)
			"stick": _move(e.position)
			"wheel":
				var d: Vector2 = e.position - wheel.position - wheel.size * .5
				if slide: turn += (e.position.x - from.x) * deg_to_rad(450) / (wheel.size.x * .5); from = e.position
				elif d.length() < wheel.size.x * .11: grip = NAN
				else: turn += 0.0 if is_nan(grip) else angle_difference(grip, d.angle()); grip = d.angle()
				turn = clampf(turn, -deg_to_rad(450), deg_to_rad(450)); _steer()
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_F: game.press("seat")
			KEY_C: game.press("cam")
			KEY_V: game.press("close")
			KEY_H: game.press("range")
			KEY_I: game.press("ignition")
			KEY_P: game.press("park")
			KEY_R: game.press("rescue")
	elif e is InputEventMouseMotion and e.button_mask & 1: game.look(e.relative / K, .0045)

func _move(p: Vector2) -> void:
	var d := (p - knob.position - knob.size * .5) / (knob.size.x * .38); game.stick = d.limit_length(1) if d.length() > .09 else Vector2.ZERO; knob.queue_redraw()
