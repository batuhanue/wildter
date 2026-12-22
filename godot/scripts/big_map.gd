class_name BigMap extends Control
## Whole valley, north up. Tap anywhere to close.
var game: Game; var hud: Hud; var tex: Texture2D
func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; tex = load("res://textures/ui/map.webp")
func open() -> void: visible = true; hud.visible = false; game.frozen = true; queue_redraw()
func close() -> void: visible = false; hud.visible = true; hud.let_go(); game.frozen = false
func _gui_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch and e.pressed or e is InputEventMouseButton and e.pressed: accept_event(); close()
func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color("0d1714e6")); var s := size.y * .94; var o := (size - Vector2(s, s)) * .5; draw_texture_rect(tex, Rect2(o, Vector2(s, s)), false)
	for t in World.t.towns:
		var p := o + Vector2(.5 - t.x / 2880.0, .5 - t.z / 2880.0) * s; var w := hud.bold.get_string_size(t.name, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x; var at := Vector2(clampf(p.x - w * .5, o.x + 6, o.x + s - w - 6), p.y - 14)
		draw_string_outline(hud.bold, at, t.name, HORIZONTAL_ALIGNMENT_LEFT, -1, 22, 7, Color("14201b")); draw_string(hud.bold, at, t.name, HORIZONTAL_ALIGNMENT_LEFT, -1, 22)
	var c := o + Vector2(.5 - game.focus.x / 2880.0, .5 - game.focus.z / 2880.0) * s; var h := game.yaw if game.walker else game.truck.global_basis.get_euler().y
	draw_circle(c, 17, Color("1b2723"), true, -1, true); draw_set_transform(c, -h); draw_colored_polygon(PackedVector2Array([Vector2(0, -11), Vector2(8, 8), Vector2(0, 4), Vector2(-8, 8)]), Color.WHITE)
