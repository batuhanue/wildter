class_name ChopArc extends Control
## The arc of the axe work (chopHud.ts): a bowl with one painted part and a needle that never stops.
const R := 140.0; const W := 20.0
const LEAF := Color("93ab5e"); const RIPE := Color("dbe3a4"); const MISS := Color("d0694f")
var game: Game; var flash := 0.0; var how := ""; var struck := false; var learnt := 0; var sawn := 0; var rise := 0.0
func _init() -> void: mouse_filter = MOUSE_FILTER_IGNORE; visible = false; size = Vector2(320, 210)
func update(dt: float, hide_: bool) -> void:
	var w := game.camp.work if not hide_ else null; if not w: visible = false; struck = false; flash = 0; rise = 0; return
	visible = true; rise = minf(1, rise + dt * 5); flash = maxf(0, flash - dt / .3); modulate.a = rise; var s: bool = w.stroke.get("landed", false)
	# The saw has no strokes: the needle stays red while the bar is stuck.
	if w is Saw:
		sawn = maxi(sawn, w.done); s = w.stuck > 0
		if s and not struck: Input.vibrate_handheld(30, .6)
		struck = s; how = "miss" if s else ""; flash = maxf(flash, .35) if s else 0.0; queue_redraw(); return
	if s != struck:
		struck = s
		if s:
			how = "best" if w.stroke.best else "clean" if w.stroke.clean else "miss"; flash = 1; if w.stroke.clean: learnt += 1
			Input.vibrate_handheld({best = 30, clean = 20, miss = 9}[how], {best = .8, clean = .55, miss = .3}[how])
	queue_redraw()
func _slice(c: Vector2, a: float, b: float, r: float, wide: float, hue: Color) -> void: draw_arc(c, r, PI / 2 - deg_to_rad(b), PI / 2 - deg_to_rad(a), maxi(6, int((b - a) / 3)), hue, wide, true)
func _draw() -> void:
	var w := game.camp.work; if not w: return
	var miss := how == "miss" and flash > 0; var c := Vector2(size.x / 2 + (sin(flash * 20) * 7 * flash if miss else 0.0), 22 + 12 * (1 - rise)); var bowl: float = Chop.ARC.reach + 6; var mid := R - W / 2; var hot := flash if flash > 0 and not miss else 0.0
	_slice(c, -bowl, bowl, mid, W + 3, Color(Ui.INK, .32)); _slice(c, -bowl + .6, bowl - .6, mid, W, Color(.066, .086, .058, .82))
	var a: float = w.at; var h: float = w.wide / 2; var k: float = h * Chop.ARC.core
	_slice(c, a - h, a + h, mid, W + 4, (Ui.AMBER if how == "best" and hot else LEAF).lightened(hot * .45)); _slice(c, a - k, a + k, mid, W + 4, (Ui.AMBER.lightened(.3) if how == "best" and hot else RIPE).lightened(hot * .45))
	var n := deg_to_rad(w.needle()); var d := Vector2(sin(n), cos(n)); draw_line(c + d * 40, c + d * (R + 11), Color(0, 0, 0, .35), 7, true); draw_line(c + d * 40, c + d * (R + 11), MISS if miss else Color("fbf6e6"), 4.5, true)
	if w is Saw: if sawn < 4: Ui.write(self, Vector2(size.x / 2, size.y - 16), "Basılı tut · boğulmadan bırak", 22, Ui.INK, 5)
	if not w is Saw and learnt < 3: Ui.write(self, Vector2(size.x / 2, size.y - 16), "Yeşilde dokun", 22, Ui.INK, 5)
