class_name TrainHud extends Control
## Drivetrain from above, live from the simulation: driven wheels and shafts are amber, a spinning
## wheel turns red, a wheel in the air goes hollow, a locked differential is filled.
const COLD := Color("d9d3bf"); const SLIP := Color("e8603c")
var game: Game; var wait := 0.0

func _process(dt: float) -> void:
	wait += dt
	if wait > .05 and is_visible_in_tree(): wait = 0; queue_redraw()

func bar(a: Vector2, b: Vector2, c: Color, w := 3.0) -> void: draw_line(a, b, c, w, true)

func _draw() -> void:
	var t := game.truck; var run := game.phase == "RUNNING"; var front := run and t.box.mode != "2H"; var z := size.x / 100.0; draw_set_transform(Vector2.ZERO, 0, Vector2(z, z))
	var hot := Ui.AMBER; var fc := hot if front else COLD; var rc := hot if run else COLD; var c := 50.0; var fy := 24.0; var ry := 104.0
	bar(Vector2(c, fy), Vector2(c, 64), fc); bar(Vector2(c, 64), Vector2(c, ry), rc)
	for e in 2:
		var y := ry if e else fy; var col := rc if e else fc; bar(Vector2(24, y), Vector2(76, y), col)
		draw_circle(Vector2(c, y), 7, Ui.DARK, true, -1, true); draw_circle(Vector2(c, y), 6, col, (t.box.lock_rear if e else t.box.lock_front), -1 if (t.box.lock_rear if e else t.box.lock_front) else 2.4, true)
	draw_style_box(Ui.box(Ui.DARK, 4, COLD, 2), Rect2(c - 9, 37, 18, 21)); draw_style_box(Ui.box(Ui.DARK, 3, fc if front else rc, 2), Rect2(c - 7, 66, 14, 13))
	for i in 4:
		var k := i ^ 1; var col := rc if i > 1 else fc
		if t.touch[i] and run and absf(t.lab.slip[k]) > .25: col = SLIP
		draw_set_transform(Vector2(18 if i % 2 == 1 else 82, fy if i < 2 else ry) * z, -t.angle[i], Vector2(z, z)); draw_style_box(Ui.box(col if t.touch[i] else Ui.DARK, 4, col, 2), Rect2(-7, -14, 14, 28))
