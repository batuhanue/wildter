class_name Menu extends Control
## Pause screen. The world stands still behind one frozen picture, at 30 fps.
var game: Game; var hud: Hud; var meter: Meter
var back := TextureRect.new(); var list := VBoxContainer.new(); var font: SystemFont; var page := ""

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; font = hud.bold
	back.set_anchors_and_offsets_preset(PRESET_FULL_RECT); back.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; add_child(back)
	var dim := ColorRect.new(); dim.color = Color(.04, .07, .055, .74); dim.set_anchors_and_offsets_preset(PRESET_FULL_RECT); add_child(dim)
	list.set_anchors_and_offsets_preset(PRESET_CENTER_LEFT); list.add_theme_constant_override("separation", 6); add_child(list)

func open() -> void:
	if visible or game.frozen: return
	hud.visible = false; game.frozen = true; await RenderingServer.frame_post_draw
	back.texture = ImageTexture.create_from_image(get_viewport().get_texture().get_image()); visible = true; get_viewport().disable_3d = true; Engine.max_fps = 30; show_page("")

func close() -> void:
	visible = false; back.texture = null; hud.visible = true; hud.let_go(); game.frozen = false; get_viewport().disable_3d = false; Engine.max_fps = Quality.fps

func row(text: String, act: Callable, on := false, big := false) -> void:
	var b := Button.new(); b.text = text; b.flat = true; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.custom_minimum_size = Vector2(420, 84 if big else 68)
	b.add_theme_font_override("font", font); b.add_theme_font_size_override("font_size", 38 if big else 28)
	for c in ["font_color", "font_focus_color", "font_hover_color"]: b.add_theme_color_override(c, Hud.LIVE if on else Hud.LIGHT)
	b.add_theme_color_override("font_pressed_color", Hud.LIVE); b.add_theme_stylebox_override("focus", StyleBoxEmpty.new()); b.pressed.connect(act); list.add_child(b)

func show_page(p: String) -> void:
	page = p
	for c in list.get_children(): list.remove_child(c); c.queue_free()
	match p:
		"":
			row("Devam et", close, false, true); row("Grafik", show_page.bind("video"), false, true); row("Aracı kurtar", func() -> void: close(); game.press("rescue"), false, true)
			row("Ölçüm: açık" if meter.visible else "Ölçüm: kapalı", func() -> void: meter.show_it(not meter.visible); show_page(""), meter.visible, true)
			if meter.log.size(): row("Ölçümü kopyala (%d satır)" % meter.log.size(), func() -> void: meter.copy(); show_page("copied"))
		"copied": row("Kopyalandı. Sohbete yapıştırabilirsin.", show_page.bind(""), true)
		"video":
			for k in Quality.ORDER: row(Quality.PRESETS[k].label, func() -> void: Quality.choose(k); show_page("video"), Quality.name_ == k)
			var h := int(DisplayServer.screen_get_refresh_rate()); var rates := [30, 60] + ([120] if h >= 118 else [])
			for f in rates: row("%d FPS" % f, func() -> void: Quality.choose(Quality.name_, f); Engine.max_fps = 30; show_page("video"), Quality.fps == f)
			row("Geri", show_page.bind(""))
	list.size = Vector2.ZERO; await get_tree().process_frame; list.position = Vector2(maxf(90, hud.map.position.x + 50), (get_viewport_rect().size.y - list.size.y) * .5)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST: back_key()
	elif what == NOTIFICATION_APPLICATION_PAUSED and hud and not visible and game: open()
func back_key() -> void:
	if not visible: open()
	elif page: show_page("")
	else: close()
func _unhandled_key_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel"): back_key(); get_viewport().set_input_as_handled()
