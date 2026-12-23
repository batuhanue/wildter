class_name FishBar extends Control
## The one bar of the fishing (fishHud.ts): how far the cast is loaded, then the tension of the line with its green part.
const GREEN := Color("86993f"); const DARK := Color("161c12b3"); const INK := Color("fbf4dd")
var game: Game; var phase := ""; var landed := 0; var bitten := false; var pop := 0.0; var rise := 0.0
func _init() -> void: mouse_filter = MOUSE_FILTER_IGNORE; visible = false; size = Vector2(440, 96)
func update(dt: float, hide_: bool) -> void:
	var a := game.camp.line if not hide_ else null; visible = a != null; if not a: phase = ""; rise = 0; return
	rise = minf(1, rise + dt * 5); modulate.a = rise; pop = maxf(0, pop - dt * 3.3)
	if a.phase != phase:
		if a.phase == "landed": landed += 1; Input.vibrate_handheld(60, .7)
		elif a.phase == "fight": Input.vibrate_handheld(24, .5)
		phase = a.phase
	if a.biting() != bitten: bitten = a.biting(); if bitten: pop = 1; Input.vibrate_handheld(35, .7)
	queue_redraw()
func _pill(r: Rect2, c: Color) -> void: draw_style_box(Ui.box(c, int(r.size.y / 2), Color.TRANSPARENT, 0), r)
func _draw() -> void:
	var a := game.camp.line; if not a: return
	var help := landed < 2; var mid := size.x / 2; var bar := Rect2(0, 34, size.x, 24); var tip := ""; var head := ""
	if phase == "load":
		_pill(bar, DARK); var w := (size.x - 20) * a.power; if w > 14: _pill(Rect2(10, 39, w, 14), Color("f2a24a"))
		head = "Atış"; tip = "Bırakınca gider"
	elif phase == "fight":
		_pill(bar, DARK); var l := (a.at - a.wide / 2) * size.x; var w := a.wide * size.x; draw_rect(Rect2(l, 37, w, 18), GREEN)
		for x in [l, l + w]: draw_rect(Rect2(x - 1, 37, 2.5, 18), Color(INK, .9))
		draw_style_box(Ui.box(Color("e0674a") if a.strain() > .25 else INK, 4), Rect2(clampf(a.tension * size.x, 6, size.x - 6) - 4, 32, 8, 28)); head = "Gerilim · %d m" % maxi(0, ceili(a.dist - a.bank)); tip = "Basınca gerilir, bırakınca gevşer · yeşilde tut"
	elif phase == "ready": tip = "Basılı tut, bırakınca olta gider"
	elif phase == "wait": tip = "Çek!" if bitten else "Şamandıra batınca dokun"
	if head: var w := Ui.font().get_string_size(head, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 28; _pill(Rect2(mid - w / 2, 0, w, 28), DARK); Ui.write(self, Vector2(mid, 14), head, 19)
	if bitten: Ui.write(self, Vector2(mid, 76), tip, int(30 + 8 * pop), Color("ffd9a0"), 6)
	elif help and tip: Ui.write(self, Vector2(mid, 78), tip, 20, Ui.INK, 5)
