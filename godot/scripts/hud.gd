class_name Hud extends Control
## Touch HUD. Sizes are in the 1600 x 720 frame of the design pictures.
const GROUPS := {steer = ["wheel", "left", "right"], brake = ["brake"], gas = ["gas"]}
var game: Game
var pads := {} ## name -> Pad
var fingers := {} ## touch index -> what it holds
var wheel := TextureRect.new(); var turn := 0.0; var grip := 0.0; var slide := false; var from := Vector2.ZERO
var knob := Control.new()
var map := ColorRect.new(); var marks := Marks.new(); var strip := Strip.new(); var clock := Clock.new(); var plate := Panel.new(); var bars := Bars.new(); var gauge := Panel.new(); var tag := Label.new()
var tip := Label.new(); var tip_time := 0.0
var train := TrainHud.new()
var walking := false; var near := false
var edit := false ## the control page moves things about
var frame := Control.new(); var spots := {}; var grow := 1.0; var steer := "wheel"
signal menu
signal chart

class Pad extends Control:
	var name_ := ""; var kind := "box"; var art := 30.0; var text := ""; var down := false; var on := false; var room := 8.0
	func area() -> Rect2: return Rect2(position, size).grow(room)
	func set_state(d: bool, o: bool) -> void:
		if d != down or o != on: down = d; on = o; queue_redraw()
	func pic(at: Vector2, c: Color, k := 1.0) -> void: var s := art * k; draw_texture_rect(Ui.icon(name_, int(s * 1.5)), Rect2(at - Vector2(s, s) * .5, Vector2(s, s)), false, c)
	func _draw() -> void:
		var c := size * .5; var lit := Ui.GLASS.lightened(.22); var ink := Ui.AMBER if on else Ui.INK
		match kind:
			"box": draw_style_box(Ui.box(lit if down else Ui.GLASS, 14, Ui.AMBER if on else Ui.EDGE), Rect2(Vector2.ZERO, size)); pic(c, ink)
			"seg":
				if on or down: draw_style_box(Ui.box(Color("a86f1ecc") if on else lit, 9, Ui.AMBER, 2 if on else 0), Rect2(Vector2.ZERO, size))
				if name_ == "park": draw_arc(c, 14, 0, TAU, 32, Ui.INK, 2.4, true); for s in [0.0, PI]: draw_arc(c, 20, s - .75, s + .75, 16, Ui.INK, 2.4, true)
				Ui.write(self, c, text, 20 if name_ == "park" else 23)
			"round": draw_circle(c, c.x - 2, lit if down else Ui.GLASS, true, -1, true); draw_arc(c, c.x - 2, 0, TAU, 64, Ui.AMBER if on else Ui.EDGE, 2.4, true); pic(c - Vector2(0, 11), ink); Ui.write(self, c + Vector2(0, 22), text, 17)
			"main": draw_circle(c, c.x - 3, Color("23271cd8") if not down else Color("4a4326e8"), true, -1, true); draw_arc(c, c.x - 3, 0, TAU, 96, Ui.AMBER, 4, true); pic(c - Vector2(0, 16), Ui.INK); Ui.write(self, c + Vector2(0, 34), text, 23)
			"pedal":
				var lean := .07 if name_ == "gas" else 0.0; var push := .965 if down else 1.0
				draw_set_transform_matrix(Transform2D(Vector2(push, 0), Vector2(-lean, push), c * (1 - push) + Vector2(lean * c.y, 0)))
				draw_style_box(Ui.box(Color("5b604bd0") if down else Color("30352798"), 20, Ui.EDGE, 3), Rect2(Vector2(2, 2), size - Vector2(4, 4)))
				var a := size.x * .24; var y := size.y * .38
				while y < size.y * .76: draw_line(Vector2(a, y), Vector2(size.x - a, y), Color(Ui.INK, .8), 4, true); y += size.y * .095
				draw_texture_rect(Ui.icon("pedal" if name_ == "gas" else "brakelamp", 60), Rect2(c.x - 20, size.y * .1, 40, 40), false, Ui.INK); Ui.write(self, Vector2(c.x, size.y - 22), text, 19)

class Marks extends Control:
	## Upright markers over the turning map: north, the parked truck, the player.
	var heading := 0.0; var truck := Vector2.INF
	func _draw() -> void:
		var c := size * Vector2(.5, .6); var half := size * .5 - Vector2(17, 17); var n := Vector2(-sin(heading), -cos(heading)); var p := _edge(c, n, half)
		Ui.write(self, p, "N", 17, Ui.INK, 5)
		if truck != Vector2.INF and truck.length() > 24:
			var d := truck; var q := c + d
			if not Rect2(size * .5 - half, half * 2).has_point(q): q = _edge(c, d.normalized(), half)
			draw_circle(q, 14, Color("20251ad0"), true, -1, true); draw_texture_rect(Ui.icon("truck", 44), Rect2(q - Vector2(11, 11), Vector2(22, 22)), false, Ui.INK)
		draw_colored_polygon(PackedVector2Array([c + Vector2(0, -14), c + Vector2(10, 11), c + Vector2(0, 5), c + Vector2(-10, 11)]), Color("2a2f22")); draw_colored_polygon(PackedVector2Array([c + Vector2(0, -10), c + Vector2(7, 8), c + Vector2(0, 3), c + Vector2(-7, 8)]), Color("fff8e6"))
	func _edge(c: Vector2, n: Vector2, half: Vector2) -> Vector2:
		var m := size * .5; return c + n * minf((half.x + (c.x - m.x) * -signf(n.x)) / maxf(.001, absf(n.x)), (half.y + (c.y - m.y) * -signf(n.y)) / maxf(.001, absf(n.y)))

class Strip extends Control:
	## Speed and gear under the map.
	var speed := -1; var gear := ""
	func _draw() -> void:
		draw_style_box(Ui.box(), Rect2(Vector2.ZERO, size)); var f := Ui.font(); var s := str(speed); var w := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
		draw_string(f, Vector2(64 - w * .5, 34), s, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Ui.INK); draw_string(f, Vector2(68 + w * .5, 33), "km/sa", HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Ui.FADED)
		draw_line(Vector2(142, 11), Vector2(142, size.y - 11), Ui.EDGE, 2); Ui.write(self, Vector2(171, size.y * .5), gear, 25)

class Clock extends Control:
	var text := ""; var night := false
	func _draw() -> void:
		var y := size.y * .5
		for s in [-1, 1]: draw_line(Vector2(size.x * .5 + s * 66, y), Vector2(size.x * .5 + s * 104, y), Color(Ui.INK, .6), 2, true)
		draw_texture_rect(Ui.icon("moon" if night else "sun", 52, 2.2), Rect2(size.x * .5 - 57, y - 14, 28, 28), false, Ui.INK); Ui.write(self, Vector2(size.x * .5 + 17, y), text, 26, Ui.INK, 6)

class Bars extends Control:
	const ROWS := [["water", "thirst"], ["eat", "hunger"], ["energy", "energy"]]
	var values := [100, 100, 100]
	func _draw() -> void:
		draw_style_box(Ui.box(Ui.GLASS, 14, Ui.EDGE, 0), Rect2(Vector2.ZERO, size))
		for i in 3:
			var y := size.y * (i + .5) / 3; var v: float = values[i] / 100.0; draw_texture_rect(Ui.icon(ROWS[i][0], 40, 2.2), Rect2(12, y - 13, 26, 26), false, Ui.INK)
			draw_style_box(Ui.box(Color("00000070"), 4, Ui.EDGE, 0), Rect2(50, y - 4, 90, 8))
			if v > .02: draw_style_box(Ui.box(Ui.GREEN if v >= .35 else Ui.AMBER if v >= .15 else TrainHud.SLIP, 4, Ui.EDGE, 0), Rect2(50, y - 4, 90 * v, 8))

func pad(name: String, kind: String, size: Vector2, art := 30.0, text := "", room := 8.0) -> void:
	var p := Pad.new(); p.name_ = name; p.kind = kind; p.size = size; p.art = art; p.text = text; p.room = room; p.mouse_filter = MOUSE_FILTER_IGNORE; add_child(p); pads[name] = p

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/minimap.gdshader"); m.set_shader_parameter("map", load("res://textures/ui/map.webp")); map.material = m; map.size = Vector2(200, 146); m.set_shader_parameter("size", map.size)
	marks.size = map.size; map.add_child(marks); strip.size = Vector2(200, 48); clock.size = Vector2(240, 40); bars.size = Vector2(152, 146)
	gauge.size = Vector2(104, 200); gauge.add_theme_stylebox_override("panel", Ui.box()); train.game = game; train.size = Vector2(88, 116); train.position = Vector2(8, 10); gauge.add_child(train)
	tag = Ui.label("4H", 21, Ui.INK); tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; tag.position = Vector2(16, 144); tag.size = Vector2(72, 40); tag.add_theme_stylebox_override("normal", Ui.box(Color("a86f1ecc"), 9, Ui.AMBER)); gauge.add_child(tag)
	plate.add_theme_stylebox_override("panel", Ui.box()); wheel.texture = load("res://ui/wheel.svg"); wheel.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tip = Ui.label("", 24); tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; tip.add_theme_color_override("font_outline_color", Color(0, 0, 0, .5)); tip.add_theme_constant_override("outline_size", 7)
	for c in [map, strip, clock, bars, gauge, plate, wheel, knob, tip]: c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	for c in [marks, train, tag]: c.mouse_filter = MOUSE_FILTER_IGNORE
	for n in ["pause", "seat", "ignition", "cam", "lights"]: pad(n, "box", Vector2(68, 56), 34)
	pads.seat.name_ = "door"
	for n in ["2H", "4H", "4L"]: pad(n, "seg", Vector2(62, 46), 0, n, 4)
	pad("reverse", "seg", Vector2(54, 46), 0, "R", 4); pad("park", "seg", Vector2(58, 46), 0, "P", 4)
	pad("brake", "pedal", Vector2(116, 176), 0, "Fren", 14); pad("gas", "pedal", Vector2(124, 216), 0, "Gaz", 14)
	for n in ["left", "right"]: pad(n, "box", Vector2(128, 128), 64, "", 6)
	pad("enter", "main", Vector2(160, 160), 60, "Araca bin", 4); pads.enter.name_ = "truck"; pad("run", "round", Vector2(92, 92), 38, "Koş", 6); pad("jump", "round", Vector2(92, 92), 38, "Zıpla", 6)
	knob.draw.connect(_stick); frame.set_anchors_and_offsets_preset(PRESET_FULL_RECT); frame.mouse_filter = MOUSE_FILTER_IGNORE; frame.draw.connect(_frames); add_child(frame)
	game.said.connect(func(t: String, s: float) -> void: tip.text = t; tip_time = s)
	get_viewport().size_changed.connect(arrange); recall()

## Takes the control settings as saved.
func recall() -> void: spots = (Prefs.read("spots") as Dictionary).duplicate(); grow = Prefs.read("size"); steer = Prefs.read("steer"); arrange()

func _stick() -> void:
	var c := knob.size * .5; knob.draw_circle(c, c.x - 2, Color("20251a78"), true, -1, true); knob.draw_arc(c, c.x - 2, 0, TAU, 96, Ui.EDGE, 2.4, true)
	for i in 4:
		var u := Vector2.from_angle(i * PI / 2); var v := Vector2(-u.y, u.x); var p := c + u * (c.x - 20); knob.draw_polyline(PackedVector2Array([p - u * 7 + v * 8, p, p - u * 7 - v * 8]), Color(Ui.INK, .7), 2.4, true)
	knob.draw_circle(c + game.stick * c.x * .55, c.x * .37, Color("e6e0ccd8"), true, -1, true)

func _box(g: String) -> Rect2:
	if g == "steer": return Rect2(wheel.position, wheel.size) if steer == "wheel" else pads.left.get_rect().merge(pads.right.get_rect())
	return pads[g].get_rect()

func _frames() -> void:
	if not edit: return
	for g in GROUPS:
		if g == "steer" and steer == "tilt": continue
		var r := _box(g).grow(10); var e := [r.position, Vector2(r.end.x, r.position.y), r.end, Vector2(r.position.x, r.end.y)]
		for i in 4: frame.draw_dashed_line(e[i], e[(i + 1) % 4], Ui.AMBER, 2.5, 10)
		var p := Vector2(r.get_center().x, r.position.y); frame.draw_circle(p, 17, Ui.AMBER, true, -1, true); frame.draw_texture_rect(Ui.icon("move", 40, 2.4, "#1b1f16"), Rect2(p - Vector2(12, 12), Vector2(24, 24)), false)

func arrange() -> void:
	var s := get_viewport_rect().size; var l := 18.0; var r := 18.0; var t := 14.0; var b := 22.0
	if OS.has_feature("mobile"):
		var safe := Rect2(DisplayServer.get_display_safe_area()); var win := Vector2(DisplayServer.window_get_size())
		if win.x > 0 and safe.has_area(): var u := s / win; l = maxf(l, safe.position.x * u.x + 6); r = maxf(r, (win.x - safe.end.x) * u.x + 6); t = maxf(t, safe.position.y * u.y); b = maxf(b, (win.y - safe.end.y) * u.y)
	var right := s.x - r; var low := s.y - b
	map.position = Vector2(l, t); strip.position = Vector2(l, t + 152); gauge.position = Vector2(l + 212, t); bars.position = gauge.position; clock.position = Vector2(s.x * .5 - 120, t - 2)
	var x := right - 68
	pads.pause.position = Vector2(x, t); pads.seat.position = Vector2(x - 80, t); pads.ignition.position = Vector2(x - 160, t); pads.cam.position = Vector2(x, t + 72); pads.lights.position = Vector2(x, t + 144)
	plate.size = Vector2(330, 60); plate.position = Vector2(right - 330, t + 218); var at := plate.position + Vector2(7, 7)
	for n in ["2H", "4H", "4L", "reverse", "park"]: pads[n].position = at; at.x += pads[n].size.x + (14 if n in ["4L"] else 4)
	pads.gas.size = Vector2(124, 216) * grow; pads.brake.size = Vector2(116, 176) * grow
	_put("gas", Vector2(right - 4, low) - pads.gas.size, s); _put("brake", Vector2(right - 32 - pads.gas.size.x - pads.brake.size.x, low - pads.brake.size.y), s)
	var side := 262 * grow; wheel.size = Vector2(side, side); wheel.pivot_offset = wheel.size * .5; for n in ["left", "right"]: pads[n].size = Vector2(128, 128) * grow
	var base := Vector2(l + 18, low - (side if steer == "wheel" else 128 * grow)) + _shift("steer", s); wheel.position = base; pads.left.position = base; pads.right.position = base + Vector2(148 * grow, 0)
	knob.size = Vector2(184, 184) * grow; knob.position = Vector2(l + 30, low - 14 - knob.size.y)
	pads.enter.position = Vector2(right - 270, low - 190); pads.jump.position = Vector2(right - 96, low - 98); pads.run.position = Vector2(right - 96, low - 208)
	tip.size = Vector2(s.x * .4, 50); tip.position = Vector2(s.x * .3, low - 110); show_set(); frame.queue_redraw()

func _shift(g: String, s: Vector2) -> Vector2: return (spots.get(g, Vector2.ZERO) as Vector2) * s
func _put(g: String, at: Vector2, s: Vector2) -> void: pads[g].position = (at + _shift(g, s)).clamp(Vector2(4, 4), s - pads[g].size - Vector2(4, 4)); pads[g].queue_redraw()

## Shows what belongs to driving, walking or the control page.
func show_set() -> void:
	var drive := not walking or edit
	for n in pads: pads[n].visible = drive and not edit
	for n in ["enter", "run", "jump"]: pads[n].visible = walking and not edit
	pads.pause.visible = not edit; pads.enter.visible = walking and near and not edit
	for n in ["brake", "gas"]: pads[n].visible = drive
	for n in ["left", "right"]: pads[n].visible = drive and steer == "arrows"
	wheel.visible = drive and steer == "wheel"; knob.visible = walking and not edit; bars.visible = knob.visible; map.visible = not edit; clock.visible = not edit
	for c in [strip, gauge, plate]: c.visible = drive and not edit
	frame.visible = edit; tip.visible = tip.visible and not edit

func _process(dt: float) -> void:
	if edit: return
	var door := game.walker != null and game.near_truck()
	if (game.walker != null) != walking or door != near: if (game.walker != null) != walking: let_go(); turn = 0
	if (game.walker != null) != walking or door != near: walking = game.walker != null; near = door; show_set(); knob.queue_redraw()
	var mm := map.material as ShaderMaterial; var p := game.focus; var h := game.yaw if walking else game.truck.global_basis.get_euler().y
	mm.set_shader_parameter("at", Vector2(.5 - p.x / 2880.0, .5 - p.z / 2880.0)); mm.set_shader_parameter("turn", -h)
	var to := Vector2.INF
	if walking: var d := (game.truck.global_position - p) / 1.15; to = Vector2(-d.x, -d.z).rotated(h)
	if absf(angle_difference(marks.heading, -h)) > .01 or to != marks.truck and (to - marks.truck).length() > .5 or (to == Vector2.INF) != (marks.truck == Vector2.INF): marks.heading = -h; marks.truck = to; marks.queue_redraw()
	var c: String = "%02d:%02d" % [int(game.day.minutes) / 60, int(game.day.minutes) % 60]
	if clock.text != c: clock.text = c; clock.night = game.day.state.night > .6; clock.queue_redraw()
	tip_time -= dt; tip.visible = tip_time > 0
	for n in pads: pads[n].set_state(fingers.values().has(n), _on(n))
	if walking:
		for i in 3:
			var v := roundi(game.needs.get(Bars.ROWS[i][1]))
			if bars.values[i] != v: bars.values[i] = v; bars.queue_redraw()
		return
	var v := roundi(absf(game.truck.speed) * 3.6); var g := game.truck.box.gear; var gt := "R" if g < 0 else "N" if g == 0 or game.phase != "RUNNING" else ("D%d" if game.truck.box.auto else "%d") % g
	if strip.speed != v or strip.gear != gt: strip.speed = v; strip.gear = gt; strip.queue_redraw()
	if tag.text != game.truck.box.mode: tag.text = game.truck.box.mode
	match steer:
		"arrows": var want := float(fingers.values().has("left")) - float(fingers.values().has("right")); game.wheel = move_toward(0.0 if is_nan(game.wheel) else game.wheel, want * minf(1, Prefs.read("sense")), dt * (2.2 if want else 5.0)); if want == 0 and game.wheel == 0: game.wheel = NAN
		"tilt": var a := Input.get_accelerometer(); var k := 0.0 if a == Vector3.ZERO else -a.x / 9.8 * 1.7 * float(Prefs.read("sense")); k = signf(k) * maxf(0, absf(k) - .04); game.wheel = clampf(lerpf(0.0 if is_nan(game.wheel) else game.wheel, k, 1 - exp(-dt * 12)), -1, 1)
		_:
			if not fingers.values().has("wheel"): turn = lerpf(turn, 0, 1 - exp(-dt * 16))
			wheel.rotation = turn if fingers.values().has("wheel") else -game.truck.handwheel

func _on(n: String) -> bool:
	match n:
		"2H", "4H", "4L": return game.truck.box.mode == n
		"park": return game.truck.handbrake
		"reverse": return game.reverse
		"ignition": return game.phase != "OFF" and game.phase != "STOPPING"
		"lights": return game.lamps_on()
		"run": return game.sprint
	return false

func _holds() -> void:
	game.held.clear()
	for f in fingers.values(): if f in ["gas", "brake", "jump"]: game.held["back" if f == "gas" and game.reverse else f] = true

func _steer() -> void: var a := maxf(0, absf(rad_to_deg(turn)) - 2) / 448 * float(Prefs.read("sense")); game.wheel = -signf(turn) * minf(1, a)

func let_go() -> void: fingers.clear(); _holds(); game.wheel = NAN; game.stick = Vector2.ZERO

func _input(e: InputEvent) -> void:
	if not visible: return
	if edit: _drag(e); return
	if e is InputEventScreenTouch:
		if e.pressed:
			var hit := ""; var best := INF
			for n in pads:
				var a: Rect2 = pads[n].area(); var d: float = a.get_center().distance_to(e.position)
				if pads[n].visible and a.has_point(e.position) and d < best: best = d; hit = n
			if hit == "" and walking and Rect2(knob.position, knob.size).grow(24).has_point(e.position) and not fingers.values().has("stick"): hit = "stick"
			if hit == "" and wheel.visible and e.position.distance_to(wheel.position + wheel.size * .5) < wheel.size.x * .53 and not fingers.values().has("wheel"):
				hit = "wheel"; var d: Vector2 = e.position - wheel.position - wheel.size * .5; slide = d.length() < wheel.size.x * .23; grip = d.angle(); from = e.position; turn = 0; _steer()
			if hit == "" and Rect2(map.position, map.size).has_point(e.position): chart.emit(); return
			fingers[e.index] = hit if hit else "look"; _holds()
			if hit == "stick": _move(e.position)
		else:
			var was: String = fingers.get(e.index, ""); fingers.erase(e.index); _holds()
			if was == "wheel": game.wheel = NAN
			elif was == "stick": game.stick = Vector2.ZERO; knob.queue_redraw()
			elif pads.has(was) and not e.canceled and (pads[was] as Pad).area().has_point(e.position):
				if was == "pause": menu.emit()
				else: game.press("seat" if was == "enter" else was)
	elif e is InputEventScreenDrag:
		match fingers.get(e.index, ""):
			"look": game.look(e.relative / 1.75, .0045)
			"stick": _move(e.position)
			"wheel":
				var d: Vector2 = e.position - wheel.position - wheel.size * .5
				if slide: turn += (e.position.x - from.x) * deg_to_rad(450) / (wheel.size.x * .5); from = e.position
				elif d.length() < wheel.size.x * .11: grip = NAN
				else: turn += 0.0 if is_nan(grip) else angle_difference(grip, d.angle()); grip = d.angle()
				turn = clampf(turn, -deg_to_rad(450), deg_to_rad(450)); _steer()
	elif e is InputEventKey and e.pressed and not e.echo:
		var keys := {KEY_F: "seat", KEY_C: "cam", KEY_V: "close", KEY_H: "range", KEY_I: "ignition", KEY_P: "park", KEY_R: "rescue", KEY_L: "lights"}
		if keys.has(e.physical_keycode): game.press(keys[e.physical_keycode])
	elif e is InputEventMouseMotion and e.button_mask & 1 and not DisplayServer.is_touchscreen_available(): game.look(e.relative / 1.75, .0045)

func _drag(e: InputEvent) -> void:
	if e is InputEventScreenTouch or e is InputEventScreenDrag: e = e.xformed_by(get_transform().affine_inverse())
	if e is InputEventScreenTouch:
		fingers.erase(e.index)
		if e.pressed and e.position.x > 0:
			for g in GROUPS: if not (g == "steer" and steer == "tilt") and _box(g).grow(26).has_point(e.position): fingers[e.index] = g
	elif e is InputEventScreenDrag and fingers.has(e.index):
		var g: String = fingers[e.index]; var s := get_viewport_rect().size; var was: Vector2 = spots.get(g, Vector2.ZERO); var r := _box(g); var d: Vector2 = e.relative
		d = (r.position + d).clamp(Vector2(4, 40), s - r.size - Vector2(4, 4)) - r.position; spots[g] = was + d / s; arrange()

func _move(p: Vector2) -> void:
	var d := (p - knob.position - knob.size * .5) / (knob.size.x * .38); game.stick = d.limit_length(1) if d.length() > .09 else Vector2.ZERO; knob.queue_redraw()
