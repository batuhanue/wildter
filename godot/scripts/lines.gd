class_name Lines
## The controls drawn with nothing but lines: the wheel, the stick and the two pedals.
const RIM := Color(.05, .07, .05, .42)
static func arc(on: CanvasItem, c: Vector2, r: float, a: float, b: float, col: Color, w := 3.0) -> void: on.draw_arc(c, r, a, b, 72, RIM, w + 3.5, true); on.draw_arc(c, r, a, b, 72, col, w, true)
static func line(on: CanvasItem, a: Vector2, b: Vector2, col: Color, w := 3.0) -> void: on.draw_line(a, b, RIM, w + 3.5, true); on.draw_line(a, b, col, w, true)

class Wheel extends Control:
	## A ring and three spokes. How far it is turned glows along the ring from the top; held, the ring swells.
	var held := false; var k := [0.0, 0.0]; var drawn := INF
	func _process(dt: float) -> void:
		if not visible: return
		Prompts.spring(k, float(held), minf(dt, .04))
		if absf(rotation - drawn) > .004 or absf(k[1]) > .01 or absf(k[0] - float(held)) > .004: drawn = rotation; queue_redraw()
	func _draw() -> void:
		var c := size * .5; var r := c.x - 12 + 4 * float(k[0]); var ink := Color(Ui.INK, .86); var h := r * .2
		Lines.arc(self, c, r, 0, TAU, ink, 3 + 1.5 * float(k[0]))
		for a in [0.0, PI, PI / 2]: var u := Vector2.from_angle(a); Lines.line(self, c + u * h, c + u * (r - 3), ink, 3)
		Lines.arc(self, c, h, 0, TAU, ink, 3)
		draw_set_transform(c, -rotation); var t := clampf(rotation / 2.4, -PI * .96, PI * .96)
		if absf(t) > .02: draw_arc(Vector2.ZERO, r, -PI / 2, -PI / 2 + t, 64, Ui.AMBER, 5 + 2 * float(k[0]), true); draw_circle(Vector2.from_angle(-PI / 2 + t) * r, 5.5 + 2 * float(k[0]), Ui.AMBER, true, -1, true)
		draw_set_transform(Vector2.ZERO)

class Stick extends Control:
	## A thin ring and a point that swings back when let go; the ring lights up towards where it goes.
	var to := Vector2.ZERO; var x := [0.0, 0.0]; var y := [0.0, 0.0]; var k := [0.0, 0.0]
	func _process(dt: float) -> void:
		if not visible: return
		dt = minf(dt, .04); var was := Vector3(x[0], y[0], k[0]); var stiff := 900.0 if to else 420.0; Prompts.spring(x, to.x, dt, stiff, 38 if to else 17); Prompts.spring(y, to.y, dt, stiff, 38 if to else 17); Prompts.spring(k, float(to != Vector2.ZERO), dt)
		if was.distance_squared_to(Vector3(x[0], y[0], k[0])) > 1e-7: queue_redraw()
	func _draw() -> void:
		var c := size * .5; var r := c.x - 8; var v := Vector2(x[0], y[0]); var g := clampf(k[0], 0, 1.2); Lines.arc(self, c, r, 0, TAU, Color(Ui.INK, .5 + .3 * minf(1, g)), 2.4 + g)
		if v.length() > .08: var a := v.angle(); var w := .3 + .35 * minf(1, v.length()); draw_arc(c, r, a - w, a + w, 24, Color(Ui.AMBER, minf(1, v.length())), 5, true)
		draw_circle(c + v * c.x * .5, c.x * (.27 - .03 * g) + 2, RIM, true, -1, true); draw_circle(c + v * c.x * .5, c.x * (.27 - .03 * g), Color(Ui.INK, .9), true, -1, true)

## A pedal: its outline and a few strokes, chevrons for the gas and bars for the brake. The strokes light up as far as
## it is pressed, one after another, and run while it is held. In reverse the chevrons turn over.
static func pedal(on: Control, gas: bool, lit: Array, run: float, flip: float) -> void:
	var s := on.size; var w := s.x; var b := Ui.box(Color(.05, .07, .05, .2), int(w * .16), Ui.INK, 3); b.border_color = Color(Ui.INK, .86); b.skew = Vector2(.1, 0); b.shadow_color = Color(.05, .07, .05, .16); b.shadow_size = 3; on.draw_style_box(b, Rect2(w * .12, 4, w * .76, s.y - 8))
	var n := lit.size(); var top := s.y * (.17 if gas else .24); var gap := (s.y - 2 * top) / (n - 1)
	for i in n: # from the bottom up
		var k := clampf(lit[i], 0, 1.3); var y := s.y - top - gap * i; var x := w * .5 + (s.y * .5 - y) * .1; var wave := maxf(0, sin(run * 9 - i * .9)) * minf(1, k); var c := Color(Ui.INK, .8).lerp(Ui.AMBER, minf(1, k)); c = c.lightened(.35 * wave); var u := w * (.17 + .035 * k + .015 * wave)
		if gas: var h := u * .52 * flip; var p := PackedVector2Array([Vector2(x - u, y + h * .5), Vector2(x, y - h * .5), Vector2(x + u, y + h * .5)]); on.draw_polyline(p, RIM, 7 + 2 * k, true); on.draw_polyline(p, c, 3.4 + 2 * k, true)
		else: line(on, Vector2(x - u * 1.15, y), Vector2(x + u * 1.15, y), c, 3.4 + 2 * k)
