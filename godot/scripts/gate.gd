class_name Gate extends Control
## The gate of the transfer lever: 2H, 4H and 4L under each other, and R at the end of a side way that leaves at 4H, so
## going back is one move of the same lever. The knob runs along the gate on a spring and is drawn out by its own speed;
## the way it came glows and dies, a ring opens where it lands. Nothing but lines and letters. Drawn anew only while something moves.
const LEFT := 40.0; const RIGHT := 126.0; const TOP := 36.0; const ROW := 56.0; const WIDE := 31.0
const STOPS := {"2H": Vector2(LEFT, TOP), "4H": Vector2(LEFT, TOP + ROW), "4L": Vector2(LEFT, TOP + 2 * ROW), "reverse": Vector2(RIGHT, TOP + 2 * ROW)}
static var AT: Dictionary = STOPS; static var MID := "4H" ## the stops this vehicle's lever has, and the one from which the way to R leaves
const NAMES := {"2H": "2H", "4H": "4H", "4L": "4L", "reverse": "R"}
var goal := ""; var way := PackedVector2Array(); var run := 0.0; var long := 0.0; var speed := 0.0; var knob := Vector2.ZERO; var tail := PackedVector2Array(); var pulse := 1.0; var warm := {}; var home := false
var shape := PackedVector2Array(); var rim := PackedVector2Array(); var game: Game

func _init() -> void:
	size = Vector2(RIGHT + 40, TOP * 2 + ROW * 2); mouse_filter = MOUSE_FILTER_IGNORE; var bend: PackedVector2Array = [AT["4H"]]
	for i in 9: bend.append(Vector2(RIGHT - 16, AT["4H"].y + 16) + Vector2.from_angle(-PI / 2 + i * PI / 16) * 16) # round the corner
	bend.append(AT.reverse)
	shape = Geometry2D.merge_polygons(Geometry2D.offset_polyline([AT["2H"], AT["4L"]], WIDE, Geometry2D.JOIN_ROUND, Geometry2D.END_ROUND)[0], Geometry2D.offset_polyline(bend, WIDE, Geometry2D.JOIN_ROUND, Geometry2D.END_ROUND)[0])[0]
	rim = shape.duplicate(); rim.append(shape[0]); for n in AT: warm[n] = 0.0

## A vehicle without a transfer box has one stop for driving on, and R.
static func fit(modes: Array) -> void:
	MID = "4H" if modes.has("4H") else modes[0]; AT = {}
	for n in STOPS: if n == "reverse" or modes.has(n): AT[n] = STOPS["4H"] if n == MID else STOPS[n]
func again() -> void: goal = ""; tail.clear(); pulse = 1; for n in NAMES: warm[n] = 0.0

## The way from a point in the gate to one of its ends.
static func path(from: Vector2, to: String) -> PackedVector2Array:
	var mid: Vector2 = AT[MID]; var bend := Vector2(RIGHT, mid.y); var end: Vector2 = AT[to]; var l: PackedVector2Array = [from]; var side := from.x > LEFT + .5; var low := side and from.y > mid.y + .5
	if to == "reverse":
		if not side and absf(from.y - mid.y) > .5: l.append(mid)
		if not low: l.append(bend)
	elif side:
		if low: l.append(bend)
		if to != MID: l.append(mid)
	l.append(end); return l

func show_at(n: String, now := false) -> void:
	if n == goal: return
	var first := goal == "" or now; goal = n; home = false
	if first: knob = AT[n]; way = [knob]; long = 0; run = 0; speed = 0; home = true; for k in warm: warm[k] = float(k == n)
	else:
		way = path(knob, n); run = 0; speed = 0; long = 0; for i in way.size() - 1: long += way[i].distance_to(way[i + 1])
	queue_redraw()

## Corners are rounded by looking a little back and ahead; the ends stay where they are.
func _along(d: float) -> Vector2:
	var w := maxf(0, minf(14, minf(d, long - d))); if w <= 0: return _straight(d)
	var p := Vector2.ZERO
	for i in 5: p += _straight(d + w * (i - 2) * .5)
	return p / 5
func _straight(d: float) -> Vector2:
	for i in way.size() - 1:
		var l := way[i].distance_to(way[i + 1]); if d <= l or i == way.size() - 2: return way[i] + (way[i + 1] - way[i]) / maxf(l, 1e-3) * d
		d -= l
	return way[-1]

func _process(dt: float) -> void:
	if goal == "" or not visible: return
	var live := false; dt = minf(dt, .05)
	if not home:
		# A spring that shoots a little past the end and settles.
		for i in 4: speed += ((long - run) * 260 - speed * 22) * dt / 4; run += speed * dt / 4
		run = minf(run, long + 5); knob = _along(run); tail.append(knob); live = true
		if pulse >= 1 and run > long - 3: pulse = 0; _click()
		if absf(long - run) < .2 and absf(speed) < 4: home = true; knob = AT[goal]
	if tail and (home or tail.size() > 12): tail.remove_at(0); live = true
	if pulse < 1: pulse = minf(1, pulse + dt * 2.6); live = true
	for n in warm: var to := float(n == goal); if warm[n] != to: warm[n] = move_toward(warm[n], to, dt * 7); live = true
	if live: queue_redraw()

func _click() -> void:
	Input.vibrate_handheld(22 if goal == "reverse" else 14, .5)
	if game and Input.get_connected_joypads(): Input.start_joy_vibration(Input.get_connected_joypads()[0], .25, .1, .05)
	if game: game.sound.shot("peg", .2, 1.5 if goal == "reverse" else 1.8, "Tyres")

func _draw() -> void:
	# The way itself, with room left for the letters.
	var a: Vector2 = STOPS["2H"]; var b: Vector2 = STOPS["4H"]; var c: Vector2 = STOPS["4L"]; var e: Vector2 = STOPS.reverse; var up := AT.has("2H") and MID != "2H"; var down := AT.has("4L"); var g := 19.0; var line := Color(Ui.INK, .8)
	var bend: PackedVector2Array = [b + Vector2(g + 4, 0)]; for i in 9: bend.append(Vector2(RIGHT - 16, b.y + 16) + Vector2.from_angle(-PI / 2 + i * PI / 16) * 16)
	bend.append(e - Vector2(0, g + 2))
	for q: Array in [[Lines.RIM, 6.5], [line, 2.6]]:
		if up: draw_line(a + Vector2(0, g), b - Vector2(0, g), q[0], q[1], true)
		if down: draw_line(b + Vector2(0, g), c - Vector2(0, g), q[0], q[1], true)
		draw_polyline(bend, q[0], q[1], true)
	if tail.size() > 1: # dies away towards where it came from
		var fade := PackedColorArray(); for i in tail.size(): fade.append(Color(Ui.AMBER, .95 * i / (tail.size() - 1)))
		draw_polyline_colors(tail, fade, 5, true)
	if pulse < 1: var k := 1 - pow(1 - pulse, 3); draw_arc(AT[goal], 20 + 20 * k, 0, TAU, 48, Color(Ui.AMBER, .9 * (1 - pulse)), 4 * (1 - pulse) + 1, true)
	# The knob: a ring, longer the way it runs.
	var ahead := _along(run + 1) - _along(run - 1) if not home and long > 0 else Vector2.RIGHT; var pull := clampf(absf(speed) / 1500, 0, .4) if not home else 0.0; var pop := 1 + .22 * sin(PI * minf(1, pulse * 1.6)) if pulse < 1 else 1.0
	draw_set_transform(knob, ahead.angle(), Vector2(1 + pull, 1 - pull * .7) * pop); draw_arc(Vector2.ZERO, 20, 0, TAU, 48, Lines.RIM, 7, true); draw_arc(Vector2.ZERO, 20, 0, TAU, 48, Ui.AMBER, 3.4, true); draw_set_transform(Vector2.ZERO)
	for n in AT: var w: float = warm[n]; Ui.write(self, AT[n], "D" if AT.size() == 2 and n == MID else NAMES[n], 21 + roundi(2 * w), Ui.INK.lerp(Ui.AMBER, w), 6)
