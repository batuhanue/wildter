class_name Hud extends Control
## Touch HUD. Sizes are in the 1600 x 720 frame of the design pictures.
const GROUPS := {steer = ["wheel", "left", "right"], brake = ["brake"], gas = ["gas"]}
var game: Game
var pads := {} ## name -> Pad
var fingers := {} ## touch index -> what it holds
var wheel := Lines.Wheel.new(); var turn := 0.0; var grip := 0.0; var slide := false; var from := Vector2.ZERO
var knob := Lines.Stick.new(); var prompts := Prompts.new(); var picked := {} ## fingers that took hold of a thing in the world
var map := ColorRect.new(); var marks := Marks.new(); var strip := Strip.new(); var clock := Clock.new(); var gate := Gate.new(); var dot := Dot.new(); var bars := Bars.new(); var gauge := Panel.new(); var what := Label.new() ## what the hand would take
var tip := Label.new(); var tip_time := 0.0
var train := TrainHud.new()
var free_time := LeisureView.new() ## the binoculars, the camera and the lines of the stars (K7)
var task := Task.new(); var arc := ChopArc.new(); var reel := FishBar.new(); var tapped := 0.0; var since := 0; ## a short tap on the resting float
var story := StoryHud.new(); var inset := 0.0; var early := false; var ebrake_hold := false ## how far the right edge is from the screen's; momentary handbrake hold at speed
var pad_on := false ## a controller is in use: the touch controls step aside
var walking := false; var near := false; var acting := false
var edit := false ## the control page moves things about
var frame := Control.new(); var spots := {}; var grow := 1.0; var steer := "wheel"
signal menu
signal chart

class Pad extends Control:
	## An icon and nothing round it. It gives under the finger and springs back, swells when it is switched on,
	## jumps in when it appears. `loud`: its words are written under it.
	var name_ := "": set = _named
	var kind := "box"; var art := 30.0; var text := ""; var down := false; var on := false; var room := 8.0; var level := 0.0; var loud := false; var back := false; var key := ""
	var z := [1.0, 0.0]; var warm := [0.0, 0.0]; var ring := 1.0; var lit := []; var run := 0.0; var flip := [1.0, 0.0]; var hid := -9
	func _named(n: String) -> void:
		if n != name_ and name_ and is_inside_tree(): z[0] = .6; set_process(true)
		name_ = n; queue_redraw()
	func area() -> Rect2: return Rect2(position, size).grow(room)
	func set_state(d: bool, o: bool) -> void:
		if d == down and o == on: return
		if o != on: z[1] += 7.0 if o else -4.0
		if down and not d: ring = 0
		down = d; on = o; set_process(true); queue_redraw()
	func _notification(w: int) -> void:
		if w != NOTIFICATION_VISIBILITY_CHANGED: return
		if not visible: hid = Engine.get_process_frames()
		elif Engine.get_process_frames() - hid > 1: z = [.35, 0.0]; ring = 1; set_process(true)
	func _process(dt: float) -> void:
		dt = minf(dt, .04); var give := .8 if kind != "pedal" else 1 - .06 * level; var to := give if down else 1.0; Prompts.spring(z, to, dt, 520, 20); Prompts.spring(warm, float(on or down), dt, 420, 28); ring = minf(1, ring + dt * 2.6); var busy := absf(z[0] - to) + absf(z[1]) * .05 > .003 or absf(warm[0] - float(on or down)) > .01 or ring < 1
		if kind == "pedal":
			if lit.is_empty(): for i in 5 if name_ == "gas" else 3: lit.append([0.0, 0.0])
			run += dt; for i in lit.size(): var want := float(down and level > (i + .3) / lit.size()); Prompts.spring(lit[i], want, dt, 600, 26); busy = busy or down or absf(lit[i][0] - want) > .01
			var way := -1.0 if back else 1.0; Prompts.spring(flip, way, dt, 260, 17); busy = busy or absf(flip[0] - way) > .01
		queue_redraw(); if not busy: set_process(false)
	func _draw() -> void:
		if kind == "stop": return # one stop of the transfer lever: gate.gd draws it
		var c := size * .5; draw_set_transform(c - c * float(z[0]), 0, Vector2(z[0], z[0]))
		if kind == "pedal": Lines.pedal(self, name_ == "gas", lit.map(func(l: Array) -> float: return l[0]) if lit else [0.0, 0.0, 0.0, 0.0, 0.0].slice(0, 5 if name_ == "gas" else 3), run, flip[0]); return
		var words := loud and text != ""; if words: c.y -= 14
		if ring < 1: var k := 1 - pow(1 - ring, 3); draw_arc(c, art * (.5 + .5 * k), 0, TAU, 48, Color(Ui.AMBER, .8 * (1 - ring)), 4 * (1 - ring) + 1, true)
		var ink := Ui.INK.lerp(Ui.AMBER, clampf(warm[0], 0, 1)); if name_: draw_texture_rect(Ui.icon(name_, int(art * 1.5), 2.1, "#fff", true), Rect2(c - Vector2(art, art) * .5, Vector2(art, art)), false, ink)
		if words: Ui.write(self, c + Vector2(0, art * .5 + 17), text, 21, ink, 6)
		if key: Prompts.letter(self, c + Vector2(art * .5 + 12, -art * .5), key)

class Marks extends Control:
	## Upright markers over the turning map: north, the parked truck, the player.
	var heading := 0.0; var truck := Vector2.INF; var camp := Vector2.INF; var pin := Vector2.INF; var pump := Vector2.INF; var route := PackedVector2Array(); var far := ""; var waits := PackedVector2Array(); var stranger := Vector2.INF
	func _draw() -> void:
		var c := size * Vector2(.5, .58); var half := size * .5 - Vector2(17, 17); var n := Vector2(-sin(heading), -cos(heading)); var p := _edge(c, n, half)
		if route.size() > 1:
			var hole := PackedVector2Array(); var r := size * .5 - Vector2(3, 3); var round_ := size.x == size.y
			if round_: for i in 28: hole.append(size * .5 + Vector2.from_angle(i * TAU / 28) * r.x)
			else: hole = PackedVector2Array([Vector2(3, 3), Vector2(size.x - 3, 3), size - Vector2(3, 3), Vector2(3, size.y - 3)])
			for q in Geometry2D.intersect_polyline_with_polygon(route, hole): draw_polyline(q, Color("7a1f4a"), 7, true); draw_polyline(q, BigMap.PINK, 4.4, true)
		if pump != Vector2.INF: # the nearest diesel; low on it, held at the edge
			var q := c + pump; if not Rect2(size * .5 - half, half * 2).has_point(q): q = _edge(c, pump.normalized(), half)
			BigMap.sign_(self, "fuel", q, 9)
		for w in waits: if Rect2(size * .5 - half, half * 2).has_point(c + w): BigMap.sign_(self, "wait", c + w, 8)
		if stranger != Vector2.INF and Rect2(size * .5 - half, half * 2).has_point(c + stranger): BigMap.sign_(self, "stranger", c + stranger, 9)
		if pin != Vector2.INF:
			var q := c + pin; if not Rect2(size * .5 - half, half * 2).has_point(q): q = _edge(c, pin.normalized(), half)
			BigMap.sign_(self, "pin", q, 9)
		if far: Ui.write(self, Vector2(size.x * .5, size.y - 16), far, 17, Ui.INK, 6)
		Ui.write(self, p, "K", 19, Ui.INK, 5); var e := p - n * 17; var s := Vector2(-n.y, n.x); draw_colored_polygon(PackedVector2Array([e + n * 6, e + s * 5 - n * 5, e - n * 2, e - s * 5 - n * 5]), Ui.INK)
		if truck != Vector2.INF and truck.length() > 24:
			var d := truck; var q := c + d
			if not Rect2(size * .5 - half, half * 2).has_point(q): q = _edge(c, d.normalized(), half)
			draw_circle(q, 14, Color("20251ad0"), true, -1, true); draw_texture_rect(Ui.icon("truck", 44), Rect2(q - Vector2(11, 11), Vector2(22, 22)), false, Ui.INK)
		if camp != Vector2.INF and camp.length() < 150 and Rect2(size * .5 - half, half * 2).has_point(c + camp): draw_texture_rect(Ui.icon("camp", 52), Rect2(c + camp - Vector2(13, 13), Vector2(26, 26)), false, Ui.INK)
		draw_colored_polygon(PackedVector2Array([c + Vector2(0, -14), c + Vector2(10, 11), c + Vector2(0, 5), c + Vector2(-10, 11)]), Color("2a2f22")); draw_colored_polygon(PackedVector2Array([c + Vector2(0, -10), c + Vector2(7, 8), c + Vector2(0, 3), c + Vector2(-7, 8)]), Color("fff8e6"))
	func _edge(c: Vector2, n: Vector2, half: Vector2) -> Vector2:
		if size.x == size.y: var q := c - size * .5; var b := q.dot(n); return c + n * (-b + sqrt(maxf(0, b * b - q.length_squared() + half.x * half.x)))
		var m := size * .5; return c + n * minf((half.x + (c.x - m.x) * -signf(n.x)) / maxf(.001, absf(n.x)), (half.y + (c.y - m.y) * -signf(n.y)) / maxf(.001, absf(n.y)))

class Strip extends Control:
	## Speed and gear beside the drivetrain.
	var speed := -1; var gear := ""; var fuel := 80; var old := ""; var t := 1.0; var up := 1.0
	## The gear rolls: the next comes from below going up, from above going down.
	func shift(g: String) -> void:
		if g == gear: return
		up = -1.0 if int(g) < int(gear) else 1.0; old = gear; gear = g; t = 0
	func _process(dt: float) -> void: if t < 1: t = minf(1, t + dt * 4); queue_redraw()
	func _draw() -> void:
		Ui.write(self, Vector2(59, 66), str(speed), 60, Ui.INK, 6); Ui.write(self, Vector2(59, 110), "km/sa", 19, Ui.FADED, 5)
		var k := 1 + 2.7 * pow(t - 1, 3) + 1.7 * pow(t - 1, 2); if t < 1: Ui.write(self, Vector2(160, 66 - 34 * up * t), old, 46, Color(Ui.AMBER, 1 - minf(1, t * 2)))
		Ui.write(self, Vector2(160, 66 + 34 * up * (1 - k)), gear, 46, Color(Ui.AMBER, minf(1, t * 2)), 6)
		var dry := fuel < Fuel.RESERVE; draw_texture_rect(Ui.icon("fuel", 36, 2.2), Rect2(126, 100, 20, 20), false, Ui.AMBER if dry else Ui.INK); draw_line(Vector2(152, 110), Vector2(198, 110), Color(Ui.INK, .25), 3, true)
		if fuel > 0: draw_line(Vector2(152, 110), Vector2(152 + maxf(2, 46 * fuel / Fuel.size), 110), Ui.AMBER if dry else Ui.INK, 3, true)

class Dot extends Control:
	## A small white point in the middle of the view, only while there is something the hand can do.
	var k := 0.0; var on := false
	func _process(dt: float) -> void: if k != float(on): k = move_toward(k, float(on), dt * 7); queue_redraw()
	func _draw() -> void:
		if k > 0: var g := 1 + .8 * sin(k * PI); draw_circle(Vector2.ZERO, 5.5 * g * k, Color(0, 0, 0, .38 * k), true, -1, true); draw_circle(Vector2.ZERO, 3.8 * g * k, Color(1, 1, 1, .95 * k), true, -1, true)

class Task extends Control:
	## The haul in hand: where to, how far, the load's state and the time.
	var top := ""; var low := ""; var part := 0.0; var hurt := false
	func _draw() -> void:
		draw_style_box(Ui.soft(), Rect2(Vector2.ZERO, size)); draw_texture_rect(Ui.icon("log", 56, 2.0), Rect2(14, size.y * .5 - 19, 38, 38), false, Ui.AMBER); var f := Ui.font()
		draw_string(f, Vector2(66, 28), top, HORIZONTAL_ALIGNMENT_LEFT, size.x - 76, 21, Ui.INK); draw_string(f, Vector2(66, 54), low, HORIZONTAL_ALIGNMENT_LEFT, size.x - 76, 18, TrainHud.SLIP if hurt else Ui.FADED)
		if part > 0: draw_style_box(Ui.box(Ui.AMBER, 3, Ui.EDGE, 0), Rect2(10, size.y - 7, (size.x - 20) * part, 5))
	func show_it(a: String, b: String, p: float, h: bool) -> void: if a != top or b != low or absf(p - part) > .004 or h != hurt: top = a; low = b; part = p; hurt = h; queue_redraw()

class Clock extends Control:
	var text := ""; var night := false
	func _draw() -> void:
		var y := size.y * .5
		draw_texture_rect(Ui.icon("moon" if night else "sun", 52, 2.2, "#fff", true), Rect2(size.x * .5 - 57, y - 14, 28, 28), false, Ui.INK); Ui.write(self, Vector2(size.x * .5 + 17, y), text, 26, Ui.INK, 6)

class Bars extends Control:
	const ROWS := [["water", "thirst"], ["eat", "hunger"], ["heat", "warmth"], ["energy", "energy"]]
	var values := [100, 100, 100, 100]; var pop := [0.0, 0.0, 0.0, 0.0]; var beat := 0.0
	func give(i: int, v: int) -> void: if v > values[i] + 1: pop[i] = 1.0
	func _process(dt: float) -> void:
		beat += dt; var on := false
		for i in 4: on = on or pop[i] > 0 or values[i] < 15; pop[i] = maxf(0, pop[i] - dt * 1.6)
		if on and visible: queue_redraw()
	func _draw() -> void:
		draw_style_box(Ui.soft(), Rect2(Vector2(10, 6), size - Vector2(20, 12)))
		for i in 4: # an icon over a short bar
			var x := size.x * (i + .5) / 4; var v: float = values[i] / 100.0; var c := Ui.INK if v >= .35 else Ui.AMBER if v >= .15 else TrainHud.SLIP; var z: float = 13 * (1 + .7 * sin(PI * pop[i]) * pop[i] + (.12 * sin(beat * 7) if v < .15 else 0.0)); draw_texture_rect(Ui.icon(ROWS[i][0], 40, 2.2), Rect2(x - z, 13 - z, z * 2, z * 2), false, c)
			draw_line(Vector2(x - 17, 35), Vector2(x + 17, 35), Color(Ui.INK, .25), 3, true); if v > .04: draw_line(Vector2(x - 17, 35), Vector2(x - 17 + 34 * v, 35), c, 3, true)

func pad(name: String, kind: String, size: Vector2, art := 30.0, text := "", room := 8.0) -> void:
	var p := Pad.new(); p.name_ = name; p.kind = kind; p.size = size; p.art = art; p.text = text; p.room = room; p.mouse_filter = MOUSE_FILTER_IGNORE; add_child(p); pads[name] = p

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/minimap.gdshader"); m.set_shader_parameter("map", load("res://textures/ui/map.webp")); map.material = m; map.size = Vector2(176, 176)
	map.add_child(marks); strip.size = Vector2(212, 150); clock.size = Vector2(240, 40); bars.size = Vector2(200, 40); task.size = Vector2(300, 68)
	gauge.size = Vector2(330, 162); gauge.add_theme_stylebox_override("panel", Ui.soft()); train.game = game; train.size = Vector2(104, 150); train.position = Vector2(8, 6); gauge.add_child(train)
	gate.game = game; prompts.game = game; prompts.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	tip = Ui.label("", 24); tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; tip.add_theme_color_override("font_outline_color", Color(0, 0, 0, .5)); tip.add_theme_constant_override("outline_size", 7)
	what = Ui.label("", 21); what.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; what.add_theme_color_override("font_outline_color", Color(0, 0, 0, .55)); what.add_theme_constant_override("outline_size", 7)
	for c in [prompts, map, clock, bars, task, gauge, strip, gate, dot, wheel, knob, tip, what, arc, reel]: c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	for c in [marks, train]: c.mouse_filter = MOUSE_FILTER_IGNORE
	for n in ["pause", "seat", "ignition", "cam", "lights"]: pad(n, "bare", Vector2(64, 56), 38)
	pads.seat.name_ = "door"
	for n in ["2H", "4H", "4L"]: pad(n, "stop", Vector2(66, 54), 0, n, 1)
	pad("park", "tag", Vector2(64, 54), 40, "El Freni", 2); pads.park.name_ = "handbrake"; pad("reverse", "stop", Vector2(74, 74), 0, "R", 2)
	pad("brake", "pedal", Vector2(150, 124), 0, "Fren", 14); pad("gas", "pedal", Vector2(150, 210), 0, "Gaz", 14)
	for n in ["left", "right"]: pad(n, "box", Vector2(128, 128), 84, "", 6)
	pad("lock", "tag", Vector2(64, 54), 36, "Kilit", 2)
	for n in [["hook", "hook"], ["reel", "reel"], ["pay", "pay"], ["up", "up"], ["down", "lower"]]: pad(n[0], "box", Vector2(84, 84), 50, "", 5); pads[n[0]].name_ = n[1]
	pad("enter", "main", Vector2(160, 160), 60, "Araca bin", 4); pads.enter.name_ = "door"; pad("run", "round", Vector2(92, 92), 50, "Koş", 6); pad("jump", "round", Vector2(92, 92), 50, "Zıpla", 6)
	pad("rescue", "main", Vector2(160, 160), 60, "Doğrult", 4); pads.rescue.loud = true
	pad("act", "main", Vector2(160, 160), 72, "", 4); pad("alt", "round", Vector2(104, 104), 48, "", 5); pad("torch", "bare", Vector2(64, 56), 38); pad("bag", "bare", Vector2(64, 56), 38); pad("quests", "bare", Vector2(64, 56), 38); pads.quests.name_ = "list"
	frame.set_anchors_and_offsets_preset(PRESET_FULL_RECT); frame.mouse_filter = MOUSE_FILTER_IGNORE; frame.draw.connect(_frames); add_child(frame); arc.game = game; reel.game = game; story.game = game; story.hud = self; add_child(story); free_time.game = game; add_child(free_time); move_child(free_time, 0)
	game.said.connect(func(t: String, s: float) -> void: tip.text = t; tip_time = s)
	get_viewport().size_changed.connect(arrange); recall()

## Takes the control settings as saved.
func recall() -> void: spots = (Prefs.read("spots") as Dictionary).duplicate(); grow = Prefs.read("size"); steer = Prefs.read("steer"); arrange()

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
	inset = r - 18; var right := s.x - r; var low := s.y - b
	var face := Vector2(200, 176) if walking and not edit else Vector2(178, 178); map.size = face; marks.size = face; map.position = Vector2(l, t)
	var mm := map.material as ShaderMaterial; mm.set_shader_parameter("size", face); mm.set_shader_parameter("radius", 14.0 if walking else 89.0)
	gauge.position = Vector2(l + 190, t); strip.position = gauge.position + Vector2(112, 6); bars.position = Vector2(l, t + 188); clock.position = Vector2(s.x * .5 - 120, t - 2)
	var x := right - 64
	for n in ["pause", "cam", "lights", "seat", "ignition"]: pads[n].position = Vector2(x, t); x -= 74
	pads.torch.position = pads.cam.position; pads.bag.position = pads.lights.position; pads.quests.position = pads.seat.position if walking else Vector2(x, t)
	gate.position = Vector2(right - gate.size.x + 4, t + 72); for n: String in Gate.AT: pads[n].position = gate.position + Gate.AT[n] - pads[n].size * .5
	pads.park.position = Vector2(right - 72, t + 258); pads.lock.position = Vector2(right - 158, t + 258)
	dot.position = s * .5
	var edge := right - 24 - 300 * grow # left of the pedals, and above the brake
	pads.up.position = Vector2(edge - 104, low - 180); pads.down.position = Vector2(edge - 104, low - 84); pads.hook.position = Vector2(right - 150 * grow - 108, minf(low - 124 * grow - 112, low - 276)); pads.reel.position = pads.hook.position - Vector2(96, 0); pads.pay.position = pads.hook.position - Vector2(192, 0); task.position = Vector2(l, t + (240 if walking else 190))
	pads.gas.size = Vector2(150, 210) * grow; pads.brake.size = Vector2(150, 124) * grow
	_put("gas", Vector2(right, low) - pads.gas.size, s); _put("brake", Vector2(right - 24 - pads.gas.size.x - pads.brake.size.x, low - pads.brake.size.y), s)
	var side := 262 * grow; wheel.size = Vector2(side, side); wheel.pivot_offset = wheel.size * .5; for n in ["left", "right"]: pads[n].size = Vector2(128, 128) * grow
	var base := Vector2(l + 18, low - (side if steer == "wheel" else 128 * grow)) + _shift("steer", s); wheel.position = base; pads.left.position = base; pads.right.position = base + Vector2(148 * grow, 0)
	knob.size = Vector2(184, 184) * grow; knob.position = Vector2(l + 30, low - 14 - knob.size.y)
	pads.act.position = Vector2(right - 276, low - 172); pads.alt.position = Vector2(right - 392, low - 116); what.size = Vector2(320, 34); what.position = Vector2(right - 356, low - 246)
	pads.enter.position = Vector2(right - 270, low - 190) if not acting else Vector2(right - 276, low - 412); pads.jump.position = Vector2(right - 96, low - 98); pads.run.position = Vector2(right - 96, low - 208)
	pads.rescue.position = Vector2(s.x * .5 - 80, low - 250)
	tip.size = Vector2(s.x * .4, 50); tip.position = Vector2(s.x * .3, low - 110); arc.position = Vector2(s.x * .5 - 160, low - 200); reel.position = Vector2(s.x * .5 - reel.size.x / 2, low - 96); show_set(); frame.queue_redraw()

func _shift(g: String, s: Vector2) -> Vector2: return (spots.get(g, Vector2.ZERO) as Vector2) * s
func _put(g: String, at: Vector2, s: Vector2) -> void: pads[g].position = (at + _shift(g, s)).clamp(Vector2(4, 4), s - pads[g].size - Vector2(4, 4)); pads[g].queue_redraw()

## Another vehicle, another lever.
func refit() -> void: Gate.fit(game.truck.box.modes); gate.again(); arrange(); show_set()

## Shows what belongs to driving, walking or the control page.
func show_set() -> void:
	var drive := not walking or edit
	for n in pads: pads[n].visible = drive and not edit
	for n in ["enter", "run", "jump", "torch", "bag"]: pads[n].visible = walking and not edit
	if game.camp.line: pads.run.visible = false; pads.jump.visible = false
	if game.boat.aboard: pads.jump.visible = false
	var pull := "Asıl" if game.boat.aboard else "Koş"; if pads.run.text != pull: pads.run.text = pull; pads.run.queue_redraw()
	pads.quests.visible = not edit
	pads.pause.visible = not edit; pads.enter.visible = walking and near and not edit; pads.act.visible = walking and acting and pads.act.text != "" and not edit; pads.alt.visible = walking and acting and pads.alt.text != "" and not edit; what.visible = walking and acting and not edit and floating
	for n in ["brake", "gas"]: pads[n].visible = drive
	for n in ["up", "down"]: pads[n].visible = drive and not auto and not edit
	pads.hook.visible = drive and not edit and (game.hook or hauling); for n in ["reel", "pay"]: pads[n].visible = drive and not edit and hauling
	task.visible = busy and not edit
	for n in ["left", "right"]: pads[n].visible = drive and steer == "arrows"
	for n: String in Gate.NAMES: if not Gate.AT.has(n): pads[n].visible = false
	if not game.truck.box.locks: pads.lock.visible = false
	pads.rescue.visible = not edit and down != ""; if down and pads.rescue.text != down: pads.rescue.text = down; pads.rescue.queue_redraw()
	wheel.visible = drive and steer == "wheel"; knob.visible = walking and not edit; bars.visible = knob.visible; map.visible = not edit; clock.visible = not edit and story.told.is_empty()
	for c in [strip, gauge, gate]: c.visible = drive and not edit
	prompts.visible = walking and not edit; dot.visible = prompts.visible; var out := "Çık" if game.camp.den else "Zıpla"; if pads.jump.text != out: pads.jump.text = out; pads.jump.name_ = "seat" if game.camp.den else "jump"; pads.jump.queue_redraw()
	if game.camp.den: pads.run.visible = false; pads.enter.visible = false
	# The strip and the list take the lower or the right part for themselves.
	if story.strip.visible or story.list.visible:
		for n in pads: if not n in (["pause", "bag", "quests"] if story.strip.visible else []): pads[n].visible = false
		for c in [wheel, knob, gate, dot, what, prompts]: c.visible = false
	const KEYS := {act = "X", alt = "B", rescue = "A", jump = "A", hook = "X", reel = "A", pay = "X"}
	for n in KEYS: var k: String = KEYS[n] if pad_on else ""; if pads[n].key != k: pads[n].key = k; pads[n].queue_redraw()
	if pad_on and not edit: # what is held in the hands need not lie on the picture; what a letter stands for does
		for n in ["gas", "brake", "left", "right", "run", "enter"]: pads[n].visible = false
		wheel.visible = false; knob.visible = false; pads.jump.visible = pads.jump.visible and not game.camp.den.is_empty()
		if not floating: pads.act.visible = false; pads.alt.visible = false
	frame.visible = edit; tip.visible = tip.visible and not edit

var down := ""; var floating := false; var rowed := false; var housed := false; var auto := true; var hauling := false; var hooked := false; var busy := false
var seen := Vector3.INF; var marked := Vector3.INF; var routed := 0; var way := {}
func _small(p: Vector3, h: float, x: float, z: float) -> Vector2: return Vector2((p.x - x) / 1.15, (p.z - z) / 1.15).rotated(h)

## The two action buttons, for what the eye is on.
func _offer() -> void:
	var a := game.aim; var on := walking and not a.is_empty(); var e: String = a.get("e", ""); var x: String = a.get("x", ""); var title: String = a.get("name", "")
	_marks(); if on == acting and pads.act.text == e and pads.alt.text == x and what.text == title: return
	acting = on; dot.on = on and a.get("at", Vector3.INF) != Vector3.INF and (e != "" or x != ""); pads.act.text = e; pads.alt.text = x; what.text = title
	floating = on and a.get("at", Vector3.INF) == Vector3.INF; pads.act.loud = floating; pads.alt.loud = floating # with no thing to write it on, the words are under the icons
	if on: pads.act.name_ = a.icon; if x: pads.alt.name_ = a.x_icon
	pads.act.queue_redraw(); pads.alt.queue_redraw(); arrange()

## Everything about with its icon; the one looked at with its actions, the truck with its door.
func _marks() -> void:
	if Engine.get_process_frames() % 4: return
	var list: Array[Dictionary] = []; var a := game.aim; var at: Vector3 = a.get("at", Vector3.INF)
	if walking and not game.camp.work:
		if at != Vector3.INF: list.append({kind = a.kind, at = at, icon = a.icon, main = true, e = a.e, alt = a.x, alt_icon = a.x_icon, title = a.name})
		if near and not game.camp.hands_full() and game.camp.den.is_empty(): # nobody boards from a bed
			var eye := game.cam.global_position; var l := game.camp.spot(Cars.at.side); var r := game.camp.spot(Cars.at.side * Vector3(-1, 1, 1)); var p := l if eye.distance_squared_to(l) < eye.distance_squared_to(r) else r; p.y = game.truck.global_position.y + Cars.at.side.y
			if (p - eye).normalized().dot(-game.cam.global_basis.z) > .3: list.append({kind = "door", at = p, icon = "door", main = at == Vector3.INF, e = "Bin", alt = "", alt_icon = "", title = ""})
		for m in game.about:
			if list.size() >= Prompts.MOST: break
			if not list.any(func(q: Dictionary) -> bool: return (q.at as Vector3).distance_squared_to(m.at) < .3 or q.main and q.kind == m.kind and q.icon == m.icon and (q.at as Vector3).distance_squared_to(m.at) < 1.5): list.append(m)
	prompts.feed(list)

func _task() -> void:
	var f := game.freight
	if f.tunnel.moving: # a convoy's ride and anyone's own look the same
		var ratio := f.tunnel.seconds / f.tunnel.TRIP
		task.show_it(f.tunnel.landing().name, "%s · %d m kaldı" % ["Tünel" if f.tunnel.free else "Konvoy", roundi((1-ratio)*f.tunnel.MOUNTAIN.distance_to(f.tunnel.LAKE))], ratio, false)
		return
	if f.mouth and not walking: task.show_it([f.tunnel.north, f.tunnel.south][f.mouth - 1].name, "Karşıya geçmek için 3 saniye dur", f.wait, false); return
	if f.active.is_empty(): return
	var s := f.target(); var p := game.truck.global_position; var on := f.here(p); var far: float = way.length if way and game.mark == Vector3.INF else Vector2(game.focus.x - s.x, game.focus.z - s.z).length()
	var low := ("Boşaltılıyor" if f.logs else "Yükleniyor") if f.progress > 0 else ("Araca bin" if walking else "Burada dur") if on else "%s · %s" % [Route.metres(far), "%s / %s · %%%d" % [Freight.clock(f.elapsed), Freight.clock(f.active.par), roundi(f.condition)] if f.logs else "%d %s" % [f.active.logs, Freight.spec(f.active).name]]
	if f.active.get("crossing", false) and not on:
		low = "%s · %d/4 kasa" % [Route.metres(far), f.crossing.crates]
		if s == f.crossing.fork: low = "%s · Virajdan geç" % Route.metres(far)
	if f.at_pass() and on and not walking: low = "Araçla dur" if f.active.tunnel == "detour" else "Konvoy · 3 saniye dur"
	if f.ferry.sailing:
		task.show_it(s.name, "Feribot · %d sn" % ceili(f.ferry.TRIP - f.ferry.seconds), f.ferry.seconds / f.ferry.TRIP, false)
		return
	if f.boarding() and on and not walking: low = "Feribot · 3 saniye dur"
	task.show_it(s.name, low, f.progress, f.logs > 0 and f.condition < 60)

## The nearest pitched camp, in map pixels from the player.
var camps: PackedVector2Array = []
func camp_list() -> PackedVector2Array:
	if camps.is_empty():
		for s in World.t.sites:
			if s.id == "tent_gear": for i in s.buffer.size() / 16: camps.append(Vector2(s.buffer[i * 16 + 3], s.buffer[i * 16 + 11]))
	return camps
func _pump(p: Vector3, h: float) -> Vector2:
	var best := Vector2.INF; var f := game.camp.fuel
	for q in f.pumps: var d := _small(p, h, q.at.x, q.at.z); if d.length() < best.length(): best = d
	return best if f.tank < Fuel.RESERVE or best.length() < 150 and Rect2(-marks.size * .42, marks.size * .84).has_point(best) else Vector2.INF
func _camp(p: Vector3, h: float) -> Vector2:
	var best := Vector2.INF
	for q in camp_list(): var d := Vector2(p.x - q.x, p.z - q.y) / 1.15; if d.length() < best.length(): best = d
	return best if best == Vector2.INF else best.rotated(h)

## The way to the goal is looked for beside the game: over the whole road net it takes longer than a frame may.
var finding := -1; var found := {}
func _find(p: Vector3, to: Vector3, blocked: int, north: int) -> void:
	found = {to = to, blocked = blocked, north = north, way = Route.net().route(p, to, blocked, north)}
func _exit_tree() -> void: if finding >= 0: WorkerThreadPool.wait_for_task_completion(finding); finding = -1
func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("arayüz")
func _frame(dt: float) -> void:
	if edit: return
	var door := game.walker != null and game.near_truck()
	if (game.walker != null) != walking or door != near: if (game.walker != null) != walking: let_go(); turn = 0
	if (game.walker != null) != walking or door != near: walking = game.walker != null; near = door; arrange()
	if Engine.get_process_frames() % 8 == 0: var p_ := game.plight(); if down != p_: down = p_; show_set()
	if housed != not game.camp.den.is_empty(): housed = not housed; show_set()
	if rowed != game.boat.aboard: rowed = not rowed; show_set()
	if auto != game.truck.box.auto or hauling != game.winch.attached() or hooked != game.hook or busy != game.freight.shown(): auto = game.truck.box.auto; hauling = game.winch.attached(); hooked = game.hook; busy = game.freight.shown(); show_set()
	if busy: _task()
	_offer()
	var mm := map.material as ShaderMaterial; var p := game.focus; var h := game.yaw if walking else game.truck.global_basis.get_euler().y
	mm.set_shader_parameter("at", Vector2(.5 - p.x / 2880.0, .5 - p.z / 2880.0)); mm.set_shader_parameter("turn", -h)
	var to := Vector2.INF
	if walking and game.camp.hangar.owned: var d := (game.truck.global_position - p) / 1.15; to = Vector2(-d.x, -d.z).rotated(h)
	# Everything on the small map moves with the ground under it, so any step redraws the signs.
	if finding >= 0 and WorkerThreadPool.is_task_completed(finding): WorkerThreadPool.wait_for_task_completion(finding); finding = -1; seen = Vector3.INF; if found.to == game.goal() and found.blocked == game.blocked_road() and found.north == game.freight.northern_block(): way = found.way
	if p.distance_squared_to(seen) > .04 or absf(angle_difference(marks.heading, -h)) > .004 or (to == Vector2.INF) != (marks.truck == Vector2.INF) or game.goal() != marked or game.waits.size() != marks.waits.size() or (marks.stranger == Vector2.INF) == game.director.now.get("seen", false):
		seen = p; marks.heading = -h; marks.truck = to; marks.camp = _camp(p, h); marks.pump = _pump(p, h); marks.pin = Vector2.INF; var dn: Dictionary = game.director.now; marks.stranger = Vector2.INF
		if dn.get("seen", false) and not dn.get("done", false): var ds: Vector3 = (game.director.at() - p) / 1.15; marks.stranger = Vector2(-ds.x, -ds.z).rotated(h)
		marks.waits = PackedVector2Array(game.waits.map(func(w: Dictionary) -> Vector2: var d: Vector3 = (w.at - p) / 1.15; return Vector2(-d.x, -d.z).rotated(h)))
		var to_ := game.goal()
		if to_ != Vector3.INF:
			if to_ != marked: way = {points = PackedVector2Array(), length = Vector2(to_.x - p.x, to_.z - p.z).length()}; routed = 0
			if finding < 0 and Time.get_ticks_msec() - routed > 1200: finding = WorkerThreadPool.add_task(_find.bind(p, to_, game.blocked_road(), game.freight.northern_block())); routed = Time.get_ticks_msec()
			marks.pin = _small(p, h, to_.x, to_.z); marks.far = Route.metres(way.length); marks.route.clear(); var c := marks.size * Vector2(.5, .58)
			for q in way.points: if Vector2(q.x - p.x, q.y - p.z).length() < 420: marks.route.append(c + _small(p, h, q.x, q.y))
		else: marks.route.clear(); marks.far = ""
		marked = to_; marks.queue_redraw()
	var c: String = "%02d:%02d" % [int(game.day.minutes) / 60, int(game.day.minutes) % 60]
	if clock.text != c: clock.text = c; clock.night = game.day.state.night > .6; clock.queue_redraw()
	tip_time -= dt; tip.visible = tip_time > 0; arc.update(dt, not walking); reel.update(dt, not walking);
	if tapped > 0: tapped -= dt; if tapped <= 0: _holds()
	tip.position.y = arc.position.y - 52 if arc.visible else arc.position.y + 90
	for n in pads: pads[n].set_state(fingers.values().has(n), _on(n))
	if walking:
		knob.to = game.stick
		for i in 4:
			var v := roundi(game.needs.get(Bars.ROWS[i][1]))
			if bars.values[i] != v: bars.give(i, v); bars.values[i] = v; bars.queue_redraw()
		return
	var slot := game.lever(); for f in fingers.values(): if Gate.AT.has(f): slot = f # it follows the finger already
	gate.show_at(slot); wheel.held = fingers.values().has("wheel"); if pads.gas.back != (slot == "reverse"): pads.gas.back = not pads.gas.back; pads.gas.set_process(true)
	var v := roundi(absf(game.truck.speed) * 3.6); var g := game.truck.box.gear; var gt := "R" if g < 0 else "N" if g == 0 or game.phase != "RUNNING" else str(g)
	if game.freight.tunnel.moving:
		v = roundi(game.freight.tunnel.speed * 3.6)
		gt = "D"
	var tank := ceili(game.camp.fuel.tank); if strip.speed != v or strip.gear != gt or strip.fuel != tank: strip.speed = v; strip.shift(gt); strip.fuel = tank; strip.queue_redraw()
	if not pad_on: match "wheel" if Bot.on else steer:
		"arrows": var want := float(fingers.values().has("left")) - float(fingers.values().has("right")); game.wheel = move_toward(0.0 if is_nan(game.wheel) else game.wheel, want * minf(1, Prefs.read("sense")), dt * (2.2 if want else 5.0)); if want == 0 and game.wheel == 0: game.wheel = NAN
		"tilt": var a := Input.get_accelerometer(); var k := 0.0 if a == Vector3.ZERO else -a.x / 9.8 * 1.7 * float(Prefs.read("sense")); k = signf(k) * maxf(0, absf(k) - .04); game.wheel = clampf(lerpf(0.0 if is_nan(game.wheel) else game.wheel, k, 1 - exp(-dt * 12)), -1, 1)
		_:
			if not fingers.values().has("wheel"): turn = lerpf(turn, 0, 1 - exp(-dt * 16))
			wheel.rotation = turn if fingers.values().has("wheel") else -game.truck.handwheel

func _on(n: String) -> bool:
	match n:
		"park": return game.truck.handbrake or game.truck.ebrake
		"lock": return game.truck.box.locked()
		"hook": return game.winch.attached()
		"ignition": return game.phase != "OFF" and game.phase != "STOPPING"
		"lights": return game.lamps_on()
		"run": return game.sprint
		"torch": return game.camp.torch_on or game.camp.hand.get("lit", false)
	return false

func _holds() -> void:
	game.held.clear()
	if fingers.values().has("act") or fingers.values().has("rod") or fingers.values().has("axe") or tapped > 0: game.held.hold = 1.0
	if ebrake_hold and fingers.values().has("park"): game.held.ebrake = 1.0
	for f in fingers.values(): if f in ["gas", "brake", "jump", "reel", "pay"]: game.held["back" if f == "gas" and game.reverse else f] = pads[f].level if f in ["gas", "brake"] else 1.0

## How far a pedal is down: low on the pad is a little, near its top is all of it.
func _press(n: String, y: float) -> void:
	var p: Pad = pads[n]; p.level = clampf((p.position.y + p.size.y * .94 - y) / (p.size.y * .74), .12, 1); p.queue_redraw(); _holds()

func _steer() -> void: var a := maxf(0, absf(rad_to_deg(turn)) - 2) / 448 * float(Prefs.read("sense")); game.wheel = -signf(turn) * minf(1, a)

func let_go() -> void: fingers.clear(); ebrake_hold = false; _holds(); game.wheel = NAN; game.stick = Vector2.ZERO

func _input(e: InputEvent) -> void:
	if not visible or Bot.on: return # the test mode plays by itself (bot.gd)
	if edit: _drag(e); return
	if e is InputEventScreenTouch:
		if e.pressed:
			if story.strip.visible or story.list.visible:
				if not (["pause", "bag", "quests"].any(func(n: String) -> bool: return pads[n].visible and pads[n].area().has_point(e.position))): story.tap(e.position); return
			var hit := ""; var best := INF
			for n in pads:
				var a: Rect2 = pads[n].area(); var d: float = a.get_center().distance_to(e.position)
				if pads[n].visible and a.has_point(e.position) and d < best: best = d; hit = n
			if hit == "" and walking and Rect2(knob.position, knob.size).grow(24).has_point(e.position) and not fingers.values().has("stick"): hit = "stick"
			if hit == "" and wheel.visible and e.position.distance_to(wheel.position + wheel.size * .5) < wheel.size.x * .53 and not fingers.values().has("wheel"):
				hit = "wheel"; var d: Vector2 = e.position - wheel.position - wheel.size * .5; slide = d.length() < wheel.size.x * .23; grip = d.angle(); from = e.position; turn = 0; _steer()
			if hit == "" and Rect2(map.position, map.size).has_point(e.position): chart.emit(); return
			if hit == "" and gauge.visible and Rect2(gauge.position, Vector2(112, gauge.size.y)).has_point(e.position): game.asked.emit("setup", {}); return
			if hit == "" and task.visible and Rect2(task.position, task.size).has_point(e.position): game.asked.emit("jobs", {}); return
			if hit == "" and story.goal.visible and story.text and story.goal_box().has_point(e.position): story.show_list(true); return
			# While the axe is out the whole screen strikes.
			if walking and game.camp.work and hit in ["", "act", "jump"]: fingers[e.index] = "axe"; game.press("act"); _holds(); return
			# So it is with the rod; while the float rests a finger may still look round, and only a short tap strikes.
			if walking and game.camp.line and hit in ["", "jump"]:
				from = e.position; since = Time.get_ticks_msec(); var rests: bool = game.camp.line.phase == "wait" and not game.camp.line.biting(); fingers[e.index] = "tap" if rests else "rod"; _holds(); return
			if hit == "" and prompts.visible: hit = prompts.hit(e.position); if hit: picked[e.index] = e.position
			if hit == "park": ebrake_hold = not walking and not game.truck.handbrake and absf(game.truck.speed) > 2.2
			fingers[e.index] = hit if hit else "look"; _holds(); early = false
			if hit == "act" and (game.aim.get("kind", "") == "shelter" or game.aim.get("kind", "") == "camp" and game.aim.part.get("how", "") == "raise"): early = true; game.press("act") # it goes on for as long as the finger is down
			if hit == "stick": _move(e.position)
			elif hit in ["gas", "brake"]: _press(hit, e.position.y)
		else:
			var was: String = fingers.get(e.index, ""); fingers.erase(e.index); _holds(); var there := picked.has(e.index); picked.erase(e.index)
			if was == "park" and ebrake_hold: ebrake_hold = false; return
			if was == "wheel": game.wheel = NAN
			elif was == "tap" and Time.get_ticks_msec() - since < 260 and e.position.distance_to(from) < 24: tapped = .06; _holds()
			elif was == "stick": game.stick = Vector2.ZERO
			elif pads.has(was) and not e.canceled and (there or (pads[was] as Pad).area().has_point(e.position)):
				if was in ["act", "alt", "enter"]: prompts.struck(was)
				if was == "pause": menu.emit()
				elif was == "bag": story.show_strip(not story.strip.visible)
				elif was == "quests": story.show_list(not story.list.visible)
				elif was == "act" and early: pass
				elif was == "hook": game.press("winch")
				else: game.press("seat" if was == "enter" else was)
	elif e is InputEventScreenDrag:
		if picked.has(e.index) and e.position.distance_to(picked[e.index]) > 26: picked.erase(e.index); fingers[e.index] = "look"; _holds() # it was only passing
		match fingers.get(e.index, ""):
			"2H", "4H", "4L", "reverse": # the lever can be drawn through the gate
				for n in Gate.AT: if pads[n].area().has_point(e.position): fingers[e.index] = n
			"look", "tap": game.look(e.relative / 1.75, .0045)
			"stick": _move(e.position)
			"gas": _press("gas", e.position.y)
			"brake": _press("brake", e.position.y)
			"wheel":
				var d: Vector2 = e.position - wheel.position - wheel.size * .5
				if slide: turn += (e.position.x - from.x) * deg_to_rad(450) / (wheel.size.x * .5); from = e.position
				elif d.length() < wheel.size.x * .11: grip = NAN
				else: turn += 0.0 if is_nan(grip) else angle_difference(grip, d.angle()); grip = d.angle()
				turn = clampf(turn, -deg_to_rad(450), deg_to_rad(450)); _steer()
	elif e is InputEventKey and e.pressed and not e.echo:
		if e.physical_keycode == KEY_M: chart.emit(); return
		if e.physical_keycode in [KEY_B, KEY_TAB]: story.show_strip(not story.strip.visible); return
		if e.physical_keycode == KEY_J: story.show_list(not story.list.visible); return
		if story.strip.visible and e.physical_keycode >= KEY_1 and e.physical_keycode <= KEY_9: if e.physical_keycode - KEY_1 < story.ids.size(): story.use(story.ids[e.physical_keycode - KEY_1]); return
		if e.physical_keycode == KEY_U: game.asked.emit("setup", {}); return
		if e.physical_keycode == KEY_E and not walking: game.press("up"); return
		var keys := {KEY_F: "seat", KEY_E: "act", KEY_X: "alt", KEY_T: "torch", KEY_C: "cam", KEY_V: "close", KEY_H: "range", KEY_I: "ignition", KEY_P: "park", KEY_R: "rescue", KEY_L: "lights", KEY_G: "gears", KEY_Q: "down", KEY_N: "lock", KEY_K: "winch"}
		if keys.has(e.physical_keycode):
			if e.physical_keycode == KEY_P and not walking and not game.truck.handbrake and absf(game.truck.speed) > 2.2: return
			game.press(keys[e.physical_keycode])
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
	var d := (p - knob.position - knob.size * .5) / (knob.size.x * .38); game.stick = d.limit_length(1) if d.length() > .09 else Vector2.ZERO
