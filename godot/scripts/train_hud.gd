class_name TrainHud extends Control
## The web game's drivetrain from above (src/client/drivetrainHud.ts), alive from the simulation: the fan turns with
## the engine, shafts with the wheels they drive, spider gears with the difference between the sides, treads roll,
## and both axles are drawn from the end, tilting and riding on their springs.
const SLIP := Color("ff5d5d"); const LINE := Color("0b100dcc"); const METAL := Color("c9d2c6"); const DIM := Color("6b766e"); const POWER := Color("ffd36a"); const HOT := Color("ff8a4c"); const GRIP := Color("9fd47e"); const AIR := Color("4a524d"); const BLUE := Color("7fb7ff")
var game: Game; var wait := 0.0; var torque := [0.0, 0.0, 0.0, 0.0]; var fan := 0.0; var shaft := [0.0, 0.0]; var ring := [0.0, 0.0]; var spider := [0.0, 0.0]; var flow := 0.0; var base := Transform2D()

func _process(dt: float) -> void:
	wait += dt
	if wait < .033 or not is_visible_in_tree(): return
	var d := minf(.1, wait); wait = 0; var t := game.truck; var w := t.lab.w; var peak := 3000.0
	for i in 4: peak = maxf(peak, absf(t.lab.drive[i]))
	for i in 4: torque[i] += (minf(1, absf(t.lab.drive[i]) / peak) - torque[i]) * minf(1, d * 10)
	fan += t.rpm / 60 * TAU * d / 32 if game.phase != "OFF" else 0.0; flow = fmod(flow + d * (.6 + t.rpm / 1200), 1)
	for e in 2: var a := e * 2; var mean := (w[a] + w[a + 1]) * .5; shaft[e] += mean * 3.5 * d / 8 if t.driven(e) else 0.0; ring[e] += mean * d / 4; spider[e] += (w[a] - w[a + 1]) * d / 2
	queue_redraw()

func bar(a: Vector2, b: Vector2, c: Color, w: float) -> void: draw_line(a, b, LINE, w + 2.5, true); draw_line(a, b, c, w, true)
func plate(r: Rect2, c: Color, round_: int) -> void: draw_style_box(Ui.box(LINE, round_ + 1, LINE, 0), r.grow(1.5)); draw_style_box(Ui.box(c, round_, c, 0), r)
func rod(a: Vector2, b: Vector2, turn: float, k: float, on: bool, w := 4.0) -> void:
	bar(a, b, METAL if on else DIM, w); var l := a.distance_to(b); var u := (b - a) / l; var v := Vector2(-u.y, u.x) * w * .5; var s := fposmod(turn / TAU * 7, 7)
	while s < l - 1: draw_line(a + u * s + v, a + u * s - v, Color("26302a"), 1.4, true); s += 7
	if not on or k <= .03: return
	var c := HOT if k > .75 else POWER; c.a = minf(1, .25 + k); s = fmod(flow * 18, 9) - 9
	while s < l:
		if s + 3 > 0: draw_line(a + u * maxf(0, s), a + u * minf(l, s + 3), c, w * .55, true)
		s += 9
func diff(p: Vector2, turn: float, spin: float, locked: bool, on: bool) -> void:
	var c := POWER if locked else METAL if on else DIM; draw_circle(p, 9, LINE, true, -1, true); draw_circle(p, 7.5, Color("6b5420") if locked else Color("2a332d"), true, -1, true); draw_arc(p, 7.5, 0, TAU, 28, c, 1.6, true)
	for i in 8: var u := Vector2.from_angle(turn + i * TAU / 8); draw_line(p + u * 5.6, p + u * 7.5, METAL if on else DIM, 1, true)
	if locked: draw_rect(Rect2(p - Vector2(3, 1), Vector2(6, 2)), POWER); draw_rect(Rect2(p - Vector2(1, 3), Vector2(2, 6)), POWER); return
	for s in [-1, 1]: var q := p + Vector2(0, s * 2.6); draw_circle(q, 2, Color("3b463f"), true, -1, true); draw_line(q, q + Vector2.from_angle(spin * s) * 2, METAL, 1, true)

## An axle seen along the car: springs, dampers and the beam between the wheels.
func _end(e: int, top: float) -> void:
	var t := game.truck; var c := size.x * .5; var y := []; for j in 2: y.append(top + 6 + 15 * clampf(t.length[e * 2 + 1 - j] / Truck.DROOP, 0, 1)) # left first
	for q in [[LINE, 5.0], [METAL, 1.8]]: draw_line(Vector2(c - 22, top), Vector2(c + 22, top), q[0], q[1], true); draw_line(Vector2(c - 24, y[0]), Vector2(c + 24, y[1]), q[0], q[1], true)
	for j in 2:
		var i := e * 2 + 1 - j; var side := 1 if j else -1; var x := c + side * 17; var at: float = y[j] + (y[1 - j] - y[j]) * 7 / 48; var roll := (t.length[i ^ 1] - t.length[i]) * (2200 if e else 3600)
		var col := AIR if not t.touch[i] else SLIP if t.length[i] < .095 else POWER if absf(roll) > 120 else GRIP; var l := PackedVector2Array([Vector2(x, top)])
		for n in range(1, 7): l.append(Vector2(x + (0 if n == 6 else 3 if n % 2 else -3), top + n * (at - top) / 6))
		draw_polyline(l, LINE, 4, true); draw_polyline(l, col, 1.6, true); draw_line(Vector2(x - side * 8, top), Vector2(x - side * 8, at + (y[1 - j] - y[j]) / 48), BLUE, 2, true)

func _draw() -> void:
	var t := game.truck; var on := game.phase in ["RUNNING", "CATCHING", "CRANKING"]; var front := t.driven(0); var rear := t.driven(1); var aft: bool = t.car.get("aft", false); var c := size.x * .5; var ys := [26.0, size.y - 26]; var ax := c - 18; var ey: float = ys[1] - 34 if aft else ys[0] + 34; var ty: float = ys[0] + 34 if aft else ys[1] - 34; var o := -1 if aft else 1
	var k := [maxf(torque[0], torque[1]) if front else 0.0, maxf(torque[2], torque[3]) if rear else 0.0]
	plate(Rect2(c - 9.5, ey - 10.5, 19, 21), Color("3a4a3f") if on else Color("2a312c"), 4); for i in 4: draw_line(Vector2(c, ey), Vector2(c, ey) + Vector2.from_angle(fan + i * TAU / 4) * 7, METAL if on else DIM, 1.3, true)
	rod(Vector2(c, ey + 12 * o), Vector2(c, ty - 7 * o), shaft[0] + shaft[1], maxf(k[0], k[1]), on, 5); plate(Rect2(c - 8.5, ty - 6.5, 17, 13), Color("5a4a1c") if front and rear else Color("2a332d"), 3)
	rod(Vector2(c, ty - 8), Vector2(c, ys[0] + 9), shaft[0], k[0], front and on); rod(Vector2(c, ty + 8), Vector2(c, ys[1] - 9), shaft[1], k[1], rear and on); Ui.write(self, Vector2(c, ty + .5), t.box.mode if t.box.modes.size() > 1 else "4×4" if front and rear else "D", 9, POWER if front and rear else METAL)
	for e in 2:
		var y: float = ys[e]; var live: bool = on and (rear if e else front)
		rod(Vector2(c - 9, y), Vector2(c - ax + 7, y), t.lab.angle[e * 2], torque[e * 2], live, 3.2); rod(Vector2(c + 9, y), Vector2(c + ax - 7, y), t.lab.angle[e * 2 + 1], torque[e * 2 + 1], live, 3.2)
		diff(Vector2(c, y), ring[e], spider[e], t.box.lock_rear if e else t.box.lock_front, live)
	_end(0, 2); _end(1, size.y - 23)
	for q in 4: # the lab counts left first, the truck's own arrays right first
		var i := q ^ 1; var p := Vector2(c + (ax if q % 2 else -ax), ys[q / 2]); var slip: float = minf(1, absf(t.lab.slip[q]) / .5); draw_set_transform(p, -t.angle[i] if q < 2 else 0.0)
		plate(Rect2(-6, -12.5, 12, 25), AIR if not t.touch[i] else SLIP if slip > .35 else GRIP.lerp(SLIP, slip / .35), 3); var s := -12.5 + fposmod(-t.lab.angle[q] * .43 * 12, 5)
		while s < 11.5: draw_line(Vector2(-6, s), Vector2(6, s + 1.2), Color("1c241fb0"), 1.6, true); s += 5
		if t.handbrake and q > 1: draw_style_box(Ui.box(Color.TRANSPARENT, 3, BLUE, 2), Rect2(-7, -13.5, 14, 27))
	draw_set_transform(Vector2.ZERO)
