class_name Menu extends Control
## Pause, settings and control pages. The world stands still behind one frozen picture, at 30 fps.
const SHADOWS := ["Düşük", "Orta", "Yüksek", "Ultra"]
var game: Game; var hud: Hud; var meter: Meter; var report: Report; var tour: Tour
var back := TextureRect.new(); var dim := TextureRect.new(); var body := Control.new(); var page := ""; var tab := "video"
var draft := {} ## changes not applied yet

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false
	var g := Gradient.new(); g.set_color(0, Color("12160ef0")); g.set_color(1, Color("12160ea0")); var t := GradientTexture2D.new(); t.gradient = g; t.width = 128; t.height = 4; dim.texture = t
	var floor_ := ColorRect.new(); floor_.color = Color("12150e")
	for c in [floor_, back, dim, body]: c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	for c in [back, dim]: c.expand_mode = TextureRect.EXPAND_IGNORE_SIZE

## The first screen: the cover, the name and two choices, laid out like the web game's. The world draws a few
## frames behind it, so its shaders are ready before anyone moves.
func start() -> void:
	_finish_warm(); if game and game.together.phase: game.together.leave()
	hud.visible = false; game.frozen = true; visible = true; title = true; back.texture = load("res://ui/cover.webp"); back.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; back.move_to_front(); body.move_to_front(); go("main")
	if DisplayServer.get_name() == "headless": return
	var omni := OmniLight3D.new(); omni.omni_range = 85.0; omni.light_energy = .001; omni.visible = false
	var spot := SpotLight3D.new(); spot.spot_range = 85.0; spot.spot_angle = 80.0; spot.light_energy = .001; spot.visible = false
	game.add_child(omni); game.add_child(spot)
	omni.global_position = game.cam.global_position; spot.global_transform = game.cam.global_transform
	var peek: Array[Node3D] = []
	var cand: Array = [game.fx.smoke.node, game.fx.bits.node, game.fx.drops.node, game.fx.skids.node, game.fx.shade.node]
	if not game.fx.pools.is_empty(): cand.append(game.fx.pools[0])
	if not game.works.tongues.is_empty(): cand.append(game.works.tongues[0])
	for n in cand:
		if is_instance_valid(n) and not n.visible: n.visible = true; peek.append(n)
	_warm_end = func() -> void:
		for n in peek: if is_instance_valid(n): n.visible = false
		if is_instance_valid(omni): omni.queue_free()
		if is_instance_valid(spot): spot.queue_free()
	for i in 40:
		if not (visible and title): break
		if is_instance_valid(omni): omni.visible = i >= 8 and (i < 18 or i >= 28) and i < 36
		if is_instance_valid(spot): spot.visible = i >= 18 and i < 36
		if i == 36: _finish_warm()
		await get_tree().process_frame
	_finish_warm()
	if visible and title: get_viewport().disable_3d = true; Engine.max_fps = 30; Tour.pace_screen(false)

var title := false ## came from the first screen
var _warm_end: Callable

func _finish_warm() -> void:
	if _warm_end.is_valid():
		var fn := _warm_end; _warm_end = Callable(); fn.call()

func _exit_tree() -> void: _finish_warm()
func _main() -> void:
	var s := get_viewport_rect().size; var g := Gradient.new(); g.set_color(0, Color("070c0a00")); g.set_color(1, Color("070c0ae6")); g.add_point(.5, Color("070c0a70")); var t := GradientTexture2D.new(); t.gradient = g; t.width = 4; t.height = 128; t.fill_to = Vector2(0, 1); var shade := TextureRect.new(); shade.texture = t; shade.mouse_filter = MOUSE_FILTER_IGNORE; _put(shade, Vector2(0, s.y * .6), Vector2(s.x, s.y * .4))
	var name_ := Ui.label("Wildter", 104); name_.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; name_.add_theme_color_override("font_shadow_color", Color("0a133080")); name_.add_theme_constant_override("shadow_outline_size", 14); _put(name_, Vector2(0, 34), Vector2(s.x, 130))
	var x := s.x * .5 - 330
	var l := [["Oyuna başla", _begin], ["Ayarlar", go.bind("settings")]] if game.fresh else [["Devam et", close], ["Emin misin?" if sure else "Yeni oyun", _again], ["Ayarlar", go.bind("settings")]]; x = s.x * .5 - 175.0 * l.size() + 20
	for r in l: _word(Vector2(x, s.y - 118), r[0], r[1]); x += 350

static var anew := false ## the valley is being built again for a new game
var sure := false
func _begin() -> void: close(); Prologue.begin(game)
## The first press asks, the second one means it.
func _again() -> void:
	if not sure: sure = true; go("main"); return
	SaveGame.forget(); anew = true; _finish_warm(); get_viewport().disable_3d = false; Engine.max_fps = Quality.fps; get_tree().reload_current_scene()
func anew_() -> void: Tour.pace_screen(true); _begin()

func _word(at: Vector2, s: String, act: Callable) -> void:
	var b := Ui.button(s, act, false, "", 32, Vector2(310, 72)); b.add_theme_color_override("font_pressed_color", Color("ffd98a")); for k in ["normal", "hover", "pressed", "hover_pressed"]: b.add_theme_stylebox_override(k, StyleBoxEmpty.new())
	_put(b, at, Vector2(310, 72))

func open() -> void:
	if visible or game.frozen: return
	hud.visible = false; game.frozen = true
	if DisplayServer.get_name() != "headless": await RenderingServer.frame_post_draw; back.texture = ImageTexture.create_from_image(get_viewport().get_texture().get_image())
	SaveGame.store(game); visible = true; get_viewport().disable_3d = true; Engine.max_fps = 30; Tour.pace_screen(false); go("")

func close() -> void:
	_finish_warm(); game.fresh = false; sure = false
	if title: title = false; back.stretch_mode = TextureRect.STRETCH_SCALE; move_child(back, 1)
	_edit(false); visible = false; back.texture = null; hud.visible = true; hud.let_go(); game.frozen = false; get_viewport().disable_3d = false; Engine.max_fps = Quality.fps; Tour.pace_screen(true)

func _edit(on: bool) -> void:
	# The control page shows the whole screen, smaller, beside the panel.
	var s := get_viewport_rect().size; var wide := _side(); var k := (s.x - wide - 36) / s.x if on else 1.0; var at := Vector2(wide + 18, (s.y - s.y * k) * .5) if on else Vector2.ZERO
	for c: Control in [hud, back]: c.scale = Vector2(k, k); c.position = at
	hud.edit = on; hud.visible = on; dim.visible = not on; hud.fingers.clear(); hud.recall()
	if on: move_to_front(); get_parent().move_child(hud, -1)
	else: get_parent().move_child(hud, 0)

func _side() -> float: return maxf(24, hud.map.position.x) + 416

func go(p: String) -> void:
	if p != "main": sure = false
	if page == "controls" and p != page: _edit(false)
	page = p
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	var left := maxf(76, hud.map.position.x + 40)
	match p:
		"": _pause(left)
		"main": _main()
		"settings": _settings(left)
		"controls": _controls()

func _put(c: Control, at: Vector2, size_ := Vector2.ZERO) -> Control: body.add_child(c); c.position = at; c.size = size_ if size_ else c.get_combined_minimum_size(); return c
func _pic(name: String, at: Vector2, px: float, color := Ui.INK) -> void: var t := TextureRect.new(); t.texture = Ui.icon(name, int(px * 1.5)); t.modulate = color; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, at, Vector2(px, px))
func _line(at: Vector2, size_: Vector2, c := Color("efe6cb50")) -> void: var r := ColorRect.new(); r.color = c; r.mouse_filter = MOUSE_FILTER_IGNORE; _put(r, at, size_)

func _entry(at: Vector2, art: String, s: String, act: Callable, on := false, px := 28) -> void:
	var b := Ui.button("      " + s, act, false, "", px, Vector2(330, 62)); b.alignment = HORIZONTAL_ALIGNMENT_LEFT
	for k in ["normal", "hover", "pressed", "hover_pressed"]: var e := StyleBoxFlat.new(); e.bg_color = Color("ffffff14") if "pressed" in k else Color.TRANSPARENT; e.set_corner_radius_all(12); e.content_margin_left = 14; b.add_theme_stylebox_override(k, e)
	_put(b, at, Vector2(330, 62)); _pic(art, at + Vector2(14, 13), 36, Ui.AMBER if on else Ui.INK)
	if on: _line(at + Vector2(-8, 11), Vector2(5, 40), Ui.AMBER)

func _pause(l: float) -> void:
	_put(Ui.label("Wildter", 46), Vector2(l, 64)); _put(Ui.label("%s · Gün %d · %s" % [hud.clock.text, game.day.day, Freight.lira(game.freight.money)], 22, Ui.FADED), Vector2(l + 2, 126)); var y := 184.0; var rows := [["play", "Devam et", close], ["map", "Harita", func() -> void: close(); hud.chart.emit()], ["log", "İşler ve arsalar", _ask.bind("jobs")], ["wrench", "Araç ayarı", _ask.bind("setup")], ["gear", "Ayarlar", go.bind("settings")], ["rescue", "Aracı kurtar", func() -> void: close(); game.press("rescue")], ["back", "Ana menü", start]]
	for r in rows: if r[1] != "Araç ayarı" or not game.walker: _entry(Vector2(l - 14, y), r[0], r[1], r[2], false, 30); y += 70

func _ask(what: String) -> void: close(); game.asked.emit(what, {})

func _value(k: String) -> Variant:
	if draft.has(k): return draft[k]
	match k:
		"quality": return Quality.name_
		"lines": return Quality.active_lines()
		"fps": return Quality.fps
		"shadow": return Quality.shade()
		"meter": return meter.visible
		"report": return report.on
	return Prefs.read(k)

func _change(v: Variant, k: String, again := true) -> void:
	draft[k] = v
	if k == "quality": draft.shadow = Quality.ORDER.find(v)
	if again: go(page)

func apply() -> void:
	var other: bool = draft.get("quality", Quality.name_) != Quality.name_
	if draft.has("quality") or draft.has("lines") or draft.has("fps") or draft.has("shadow"): Quality.choose(_value("quality"), _value("fps"), _value("shadow"), _value("lines")); Engine.max_fps = 30
	for k in ["steer", "sense", "pedal", "size", "day_speed", "volume", "volume_engine", "volume_world", "shake", "cam_far", "cam_high", "cam_wide", "demo"]: if draft.has(k): Prefs.write(k, draft[k])
	if draft.has("meter"): Prefs.write("meter", draft.meter); meter.show_it(draft.meter)
	if draft.has("report"): Prefs.write("report", draft.report); report.set_on(draft.report); report.measure(meter.visible)
	draft.clear(); game.recall(); if other: game.say("Yeni kalite, oyunu kapatıp açınca tam uygulanır", 6)

func _settings(l: float) -> void:
	dim.visible = true; if title: move_child(dim, body.get_index() - 1)
	_pic("gear", Vector2(l, 38), 48); _put(Ui.label("Ayarlar", 42), Vector2(l + 66, 32)); var y := 132.0
	for r in [["video", "screen", "Görüntü"], ["sound", "sound", "Ses"], ["game", "pad", "Oyun"], ["camera", "cam", "Kamera"], ["controls", "steer", "Kontroller"]]:
		_entry(Vector2(l - 14, y), r[1], r[2], func() -> void: if r[0] == "controls": apply(); go("controls") else: tab = r[0]; go("settings"), tab == r[0]); y += 72
	_line(Vector2(l + 310, 136), Vector2(2, 372)); var x := l + 356; y = 134
	var sizes := []; if tab == "video":
		var rates := [[30, "30"], [60, "60"]]; if Quality.top_rate() >= 118: rates.append([120, "120"])
		sizes = [["Görüntü kalitesi", "quality", Quality.ORDER.map(func(k: String) -> Array: return [k, Quality.PRESETS[k].label])], ["Çözünürlük", "lines", Quality.resolutions()], ["Kare hızı", "fps", rates], ["Gölge kalitesi", "shadow", range(4).map(func(i: int) -> Array: return [i, SHADOWS[i]])]]
	elif tab == "camera": sizes = [["Uzaklık", "cam_far", [.7, 1.6, .05]], ["Yükseklik", "cam_high", [.7, 1.6, .05]], ["Görüş açısı", "cam_wide", [.85, 1.3, .05]]] # the camera behind the vehicle; at %100 it is as it always was
	elif tab == "sound": sizes = [["Genel", "volume", [0.0, 1.0, .05]], ["Motor", "volume_engine", [0.0, 1.0, .05]], ["Çevre", "volume_world", [0.0, 1.0, .05]]]
	else: sizes = [["Bir günün süresi", "day_speed", [[.6, "40 dk"], [1.2, "20 dk"], [2.4, "10 dk"], [4.8, "5 dk"]]], ["Kamera sarsıntısı", "shake", [0.0, 1.0, .1]], ["Demo: sınırsız para", "demo", [[false, "Kapalı"], [true, "Açık"]]], ["Ölçüm satırı", "meter", [[false, "Kapalı"], [true, "Açık"]]], ["Performans raporu", "report", [[false, "Kapalı"], [true, "Açık"]]]]
	for r in sizes: _row(Vector2(x, y), r[0], r[1], r[2]); y += 80
	if tab == "game": _put(Ui.label("Test modu", 26), Vector2(x, y + 11)); _put(Ui.button("Başlat", func() -> void: SaveGame.store(game); _finish_warm(); Bot.begin(get_tree()), false, "play", 24, Vector2(170, 58)), Vector2(x + 330, y)); _put(Ui.label("Takılan adımlar kodlanıp destekli geçilir. Normal kayıt korunur.", 18, Ui.FADED), Vector2(x + 520, y + 14))
	if tab == "game" and report.on:
		var got := Ui.label("", 20, Ui.FADED); _put(Ui.button("Kartı ölç", func() -> void: close(); tour.start(), false, "", 24, Vector2(170, 58)), Vector2(x + 890, y - 80)); _put(Ui.button("Raporu indir", func() -> void: got.text = report.save(), false, "", 24, Vector2(230, 58)), Vector2(x + 650, y - 80)); _put(got, Vector2(x, y + 66), Vector2(980, 30))
	var s := get_viewport_rect().size; var ok := Ui.button("Uygula", func() -> void: apply(); go("settings"), true, "check", 26, Vector2(200, 62)); _put(ok, Vector2(s.x - 276, s.y - 100)); ok.disabled = draft.is_empty(); ok.modulate.a = .5 if draft.is_empty() else 1.0
	_put(Ui.button("Geri", back_key, false, "back", 26, Vector2(170, 62)), Vector2(s.x - 464, s.y - 100))

func _row(at: Vector2, title: String, key: String, options: Array) -> void:
	_put(Ui.label(title, 26), at + Vector2(0, 11)); var now: Variant = _value(key); var x := at.x + 330
	if options[0] is float:
		var n := Ui.label("%%%d" % roundi(now * 100), 24); _put(n, Vector2(x + 548, at.y + 12)); _put(Ui.slider(now, options[0], options[1], options[2], func(v: float) -> void: _change(v, key, false); n.text = "%%%d" % roundi(v * 100), 524), Vector2(x, at.y))
	else: for o in options: _put(Ui.button(o[1], _change.bind(o[0], key), is_same(o[0], now) or o[0] is float and is_equal_approx(o[0], now), "", 24, Vector2(142, 58)), Vector2(x, at.y)); x += 152
	_line(at + Vector2(0, 68), Vector2(980, 1.5))

func _controls() -> void:
	_edit(true); hud.steer = _value("steer"); hud.grow = _value("size"); hud.arrange()
	var side := Panel.new(); side.add_theme_stylebox_override("panel", Ui.box(Color("171a13f2"), 0, Ui.EDGE, 0)); var s := get_viewport_rect().size; var l := maxf(24, hud.map.position.x); _put(side, Vector2.ZERO, Vector2(_side(), s.y))
	var bk := Ui.button("", back_key, false, "back", 30, Vector2(58, 54), true); _put(bk, Vector2(l, 20)); _put(Ui.label("Kontroller", 32), Vector2(l + 92, 24)); var x := l
	for m in [["wheel", "steer", "Direksiyon"], ["arrows", "arrows", "Oklar"], ["tilt", "tilt", "Eğim"]]:
		var on: bool = _value("steer") == m[0]; var b := Ui.button("", _change.bind(m[0], "steer"), false, "", 19, Vector2(124, 98), true); var f := Ui.box(Color("5a3d12b0") if on else Ui.GLASS, 12, Ui.AMBER if on else Color("efe6cb60"))
		for k in ["normal", "hover", "pressed"]: b.add_theme_stylebox_override(k, f)
		_put(b, Vector2(x, 100)); _pic(m[1], Vector2(x + 42, 110), 40, Ui.AMBER if on else Ui.INK); var t := Ui.label(m[2], 18, Ui.AMBER if on else Ui.INK); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, Vector2(x, 158), Vector2(124, 30)); x += 132
	var y := 222.0
	for r in [["steer", "Direksiyon hassasiyeti", "sense", .5, 1.5], ["pedal", "Gaz tepkisi", "pedal", .5, 1.5], ["size", "Kontrol boyutu", "size", .8, 1.3]]:
		_line(Vector2(l, y), Vector2(388, 1.5)); _pic(r[0], Vector2(l, y + 32), 34); _put(Ui.label(r[1], 21), Vector2(l + 52, y + 12)); var n := Ui.label("%%%d" % roundi(_value(r[2]) * 100), 21, Ui.AMBER); n.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(n, Vector2(l + 308, y + 12), Vector2(80, 30))
		_put(Ui.slider(_value(r[2]), r[3], r[4], .05, func(v: float) -> void: _change(v, r[2], false); n.text = "%%%d" % roundi(v * 100); if r[2] == "size": hud.grow = v; hud.arrange(), 336), Vector2(l + 52, y + 42)); y += 112
	var note := Ui.label("Yerini değiştirmek için tuşları sürükle.", 18, Ui.FADED); _put(note, Vector2(l, y + 4))
	_put(Ui.button("Sıfırla", func() -> void: draft = {steer = "wheel", sense = 1.0, pedal = 1.0, size = 1.0}; Prefs.write("spots", {}); go("controls"), false, "reset", 22, Vector2(186, 60), true), Vector2(l, s.y - 84))
	_put(Ui.button("Uygula", func() -> void: Prefs.write("spots", hud.spots); apply(); go("settings"), true, "check", 22, Vector2(186, 60)), Vector2(l + 202, s.y - 84))

func _notification(what: int) -> void:
	if Bot.on: return # the test mode has its own way out (bot.gd)
	if what == NOTIFICATION_WM_GO_BACK_REQUEST: back_key()
	elif what == NOTIFICATION_APPLICATION_PAUSED and hud and game:
		SaveGame.store(game)
		if not visible: open()
	elif what == NOTIFICATION_WM_CLOSE_REQUEST and game: SaveGame.store(game) # on its own line: after a one-line `if` it belonged to that `if` and never ran
func back_key() -> void:
	if not visible: open()
	elif page == "controls": draft.clear(); go("settings")
	elif page == "main": SaveGame.store(game); get_tree().quit()
	elif page: draft.clear(); go("main" if title else "")
	else: close()
func _unhandled_key_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel") and not Bot.on: back_key(); get_viewport().set_input_as_handled()
