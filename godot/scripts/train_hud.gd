class_name TrainHud extends Control
## Top view of the drivetrain, live from the simulation (drivetrainHud.ts), on a 104 x 150 grid.
const LINE := Color("0b100dcc"); const METAL := Color("c9d2c6"); const DIM := Color("6b766e"); const POWER := Color("ffd36a"); const HOT := Color("ff8a4c"); const SLIP := Color("ff5d5d"); const GRIP := Color("9fd47e"); const AIR := Color("4a524d"); const BRAKE := Color("7fb7ff")
var game: Game; var font: Font; var wait := 0.0
var fan := 0.0; var fs := 0.0; var rs := 0.0; var fd := 0.0; var rd := 0.0; var fspin := 0.0; var rspin := 0.0; var flow := 0.0
var torque := [0.0, 0.0, 0.0, 0.0]

func _process(dt: float) -> void:
	wait += dt
	if wait < .033 or not is_visible_in_tree(): return
	var t := game.truck; var w := t.lab.w; var h := minf(.1, wait) / 8; var peak := 3000.0; wait = 0
	for i in 4: peak = maxf(peak, absf(t.lab.drive[i] / .43))
	for i in 4: torque[i] += (minf(1, absf(t.lab.drive[i] / .43) / peak) - torque[i]) * minf(1, h * 80)
	fan += t.rpm / 60 * TAU * h * .25; var f := (w[0] + w[1]) / 2; var r := (w[2] + w[3]) / 2; rs += r * 3.5 * h; fs += f * 3.5 * h * float(t.box.mode != "2H"); fd += f * h * 2; rd += r * h * 2; fspin += (w[0] - w[1]) * h * 4; rspin += (w[2] - w[3]) * h * 4; flow = fmod(flow + h * 8 * (.6 + t.rpm / 1200), 1); queue_redraw()

func bar(a: Vector2, b: Vector2, c: Color, w: float) -> void: draw_line(a, b, LINE, w + 2.5, true); draw_line(a, b, c, w, true)
func box(r: Rect2, c: Color, rad: float) -> void: var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(int(rad)); s.anti_aliasing_size = .5; draw_style_box(s, r)
func shaft(a: Vector2, b: Vector2, ang: float, k: float, on: bool, w := 4.0) -> void:
	bar(a, b, METAL if on else DIM, w); var l := a.distance_to(b); var u := (b - a) / l; var n := Vector2(-u.y, u.x) * w * .5; var s := fposmod(ang / TAU * 7, 7)
	while s < l - 1: draw_line(a + u * s + n, a + u * s - n, Color("26302a"), 1.4); s += 7
	if on and k > .03:
		s = fposmod(flow * 18, 9) - 9
		while s < l: var p := maxf(0, s); var q := minf(l, s + 3); s += 9; if q > p: draw_line(a + u * p, a + u * q, Color(HOT if k > .75 else POWER, minf(1, .25 + k)), w * .55)
func diff(p: Vector2, ring: float, spider: float, locked: bool, on: bool) -> void:
	draw_circle(p, 9, LINE, true, -1, true); draw_circle(p, 7.5, Color("6b5420") if locked else Color("2a332d"), true, -1, true); draw_arc(p, 7.5, 0, TAU, 24, POWER if locked else METAL if on else DIM, 1.6, true)
	for i in 8: var v := Vector2.from_angle(ring + i * TAU / 8); draw_line(p + v * 5.6, p + v * 7.5, METAL if on else DIM, 1)
	if locked: draw_rect(Rect2(p - Vector2(3, 1), Vector2(6, 2)), POWER); draw_rect(Rect2(p - Vector2(1, 3), Vector2(2, 6)), POWER); return
	for s in [-1.0, 1.0]: var c := p + Vector2(0, s * 2.6); draw_circle(c, 2, Color("3b463f")); draw_line(c, c + Vector2.from_angle(spider * s) * 2, METAL, 1)

func _draw() -> void:
	var t := game.truck; var run := game.phase != "OFF"; var front := t.box.mode != "2H"; var z := size.y / 150; draw_set_transform(Vector2.ZERO, 0, Vector2(z, z))
	var c := 52.0; var fy := 26.0; var ry := 124.0; var ax := 34.0; var ey := 60.0; var ty := 90.0; var fk: float = maxf(torque[0], torque[1]) if front else 0.0; var rk: float = maxf(torque[2], torque[3])
	box(Rect2(c - 11, ey - 12, 22, 24), LINE, 5); box(Rect2(c - 9.5, ey - 10.5, 19, 21), Color("3a4a3f") if run else Color("2a312c"), 4)
	for i in 4: draw_line(Vector2(c, ey), Vector2(c, ey) + Vector2.from_angle(fan + i * TAU / 4) * 7, METAL if run else DIM, 1.3, true)
	shaft(Vector2(c, ey + 12), Vector2(c, ty - 7), rs + fs, maxf(fk, rk), run, 5); box(Rect2(c - 10, ty - 8, 20, 16), LINE, 4); box(Rect2(c - 8.5, ty - 6.5, 17, 13), Color("5a4a1c") if front else Color("2a332d"), 3)
	draw_string(font, Vector2(c - 10, ty + 3.2), t.box.mode, HORIZONTAL_ALIGNMENT_CENTER, 20, 8, POWER if front else METAL)
	shaft(Vector2(c, ty - 8), Vector2(c, fy + 9), fs, fk, front and run); shaft(Vector2(c, ty + 8), Vector2(c, ry - 9), rs, rk, run)
	for e in 2:
		var y := ry if e else fy; var on := run and (e == 1 or front); var k := e * 2
		shaft(Vector2(c - 9, y), Vector2(c - ax + 7, y), t.lab.angle[k], torque[k], on, 3.2); shaft(Vector2(c + 9, y), Vector2(c + ax - 7, y), t.lab.angle[k + 1], torque[k + 1], on, 3.2)
		diff(Vector2(c, y), rd if e else fd, rspin if e else fspin, t.box.lock_rear if e else t.box.lock_front, on)
		var base := 127.0 if e else 2.0; var yl := base + 6 + 15 * clampf(t.length[k + 1] / .46, 0, 1); var yr := base + 6 + 15 * clampf(t.length[k] / .46, 0, 1)
		bar(Vector2(c - 22, base), Vector2(c + 22, base), METAL, 1.8); bar(Vector2(c - 24, yl), Vector2(c + 24, yr), METAL, 1.8)
		for s in [-1, 1]:
			var i := k + (1 if s < 0 else 0); var y2 := lerpf(yl, yr, .5 + s * 17 / 48.0); var pts := PackedVector2Array(); var col := AIR if not t.touch[i] else SLIP if t.length[i] < .095 else GRIP
			for n in 7: pts.append(Vector2(c + s * 17 + (0 if n % 6 == 0 else 3 if n % 2 else -3), base + n * (y2 - base) / 6))
			draw_polyline(pts, LINE, 4); draw_polyline(pts, col, 1.6, true); draw_line(Vector2(c + s * 9, base), Vector2(c + s * 9, lerpf(yl, yr, .5 + s * 9 / 48.0)), BRAKE, 2)
	for i in 4:
		var k := i ^ 1; var left := i % 2 == 1; var slip := minf(1, absf(t.lab.slip[k]) / .5) if t.touch[i] else 0.0
		draw_set_transform(Vector2(c + (-ax if left else ax), fy if i < 2 else ry) * z, -t.angle[i], Vector2(z, z)); box(Rect2(-7.5, -14, 15, 28), LINE, 4)
		box(Rect2(-6, -12.5, 12, 25), AIR if not t.touch[i] else GRIP.lerp(SLIP, minf(1, slip / .35)), 3); var o := fposmod(-t.lab.angle[k] * .43 * 12, 5) - 12.5
		while o < 11: draw_line(Vector2(-6, o), Vector2(6, o + 1.5), Color("1c241fb0"), 1.6); o += 5
		if absf(t.lab.braked[k]) > 50 and absf(t.speed) > .3 or t.handbrake and i >= 2: draw_rect(Rect2(-6, -12.5, 12, 25), BRAKE, false, 2)
