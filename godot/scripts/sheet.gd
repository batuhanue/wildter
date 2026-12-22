class_name Sheet extends Control
## The bag with the truck's trunk beside it, and choosing how long to sleep. The game goes on behind the bag.
var game: Game; var hud: Hud; var page := ""; var body := Control.new(); var tent := {}; var hours := 0.0; var until := 7.0; var veil := ColorRect.new(); var words := Label.new(); var asleep := false

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; mouse_filter = MOUSE_FILTER_STOP; body.set_anchors_and_offsets_preset(PRESET_FULL_RECT); body.mouse_filter = MOUSE_FILTER_IGNORE; add_child(body)
	veil.color = Color("0a0d10"); veil.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.modulate.a = 0; veil.mouse_filter = MOUSE_FILTER_IGNORE; words = Ui.label("", 34); words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; words.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.add_child(words); add_child(veil)

func open(what: String, t: Dictionary) -> void:
	if visible or not game.walker: return
	page = what; visible = true; hud.visible = false; hud.let_go()
	if what == "sleep": tent = t.tent; hours = 0; until = 7.0 if game.day.state.night > .4 or game.day.minutes >= 1080 else 23.0
	draw_()
func close() -> void:
	if asleep: return
	visible = false; hud.visible = true; game.camp.trunk_open = false

func _put(c: Control, at: Vector2, size_ := Vector2.ZERO) -> Control: body.add_child(c); c.position = at; c.size = size_ if size_ else c.get_combined_minimum_size(); return c
func draw_() -> void:
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	if page == "sleep": _sleep()
	else: _bag()

func _sheet(w: float, h: float, title: String, more: String) -> Vector2:
	var s := get_viewport_rect().size; var o := Vector2((s.x - w) * .5, (s.y - h) * .5); var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Color("1b1f16ee"), 20, Ui.EDGE, 0)); _put(p, o, Vector2(w, h)); _put(Ui.label(title, 32), o + Vector2(32, 20)); _put(Ui.label(more, 20, Ui.FADED), o + Vector2(34, 62))
	var b := Ui.button("", close, false, "close", 28, Vector2(58, 54), true); b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(b, o + Vector2(w - 82, 24)); return o + Vector2(32, 106)

func _slots(b: Bag, from_bag: bool, o: Vector2, across: int, both: bool) -> void:
	for i in b.slots.size():
		var s: Variant = b.slots[i]; var at := o + Vector2(i % across, i / across) * 112; var c := Ui.button("", func() -> void: if both: _say(game.camp.swap_slot(from_bag, i)); draw_(), false, "", 16, Vector2(104, 104), true); c.disabled = not s or not both
		_put(c, at, Vector2(104, 104))
		if not s: c.modulate.a = .45; continue
		var t := TextureRect.new(); t.texture = Ui.icon(Bag.ITEMS[s[0]][2], 72); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, at + Vector2(30, 12), Vector2(44, 44))
		var l := Ui.label(Bag.ITEMS[s[0]][0], 16); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.mouse_filter = MOUSE_FILTER_IGNORE; _put(l, at + Vector2(0, 66), Vector2(104, 26))
		if s[1] > 1: var n := Ui.label(str(s[1]), 19, Ui.AMBER); n.mouse_filter = MOUSE_FILTER_IGNORE; _put(n, at + Vector2(80, 6))

func _say(s: String) -> void: if s: game.say(s); note = s
var note := ""
func _bag() -> void:
	var c := game.camp; var both := c.trunk_open; var o := _sheet(980 if both else 660, 520, "Çanta", note if note else "Taşımak için eşyaya dokun" if both else "Fener pili %%%d" % roundi(c.charge) if c.bag.count("flashlight") else ""); note = ""; _slots(c.bag, true, o, 4, both)
	if both: _put(Ui.label("Bagaj", 24), o + Vector2(476, -42)); _slots(c.trunk, false, o + Vector2(476, 0), 4, true)
	var x := 0.0; var y := 344.0 if both else 254.0
	for r in [["Ye", "eat", func() -> void: _say(c.eat()); draw_(), c.bag.count("fruit") + c.bag.count("cookedFish") > 0], ["İç", "water", func() -> void: _say(c.drink()); draw_(), c.bag.count("water") > 0], ["Çadır kur", "tent", _build.bind("tent"), c.bag.count("metal") >= Camp.COST], ["Ateş kur", "fire", _build.bind("fire"), c.bag.count("wood") >= Camp.COST]]:
		var b := Ui.button(r[0], r[2], false, r[1], 21, Vector2(140, 58)); b.disabled = not r[3]; b.modulate.a = 1.0 if r[3] else .4; _put(b, o + Vector2(x, y)); x += b.size.x + 10
	if not both: _put(Ui.label("Çadır 3 metal, ateş 3 odun ister.", 18, Ui.FADED), o + Vector2(2, y + 72))

func _build(what: String) -> void: var s := game.camp.build(what, game.place(), game.yaw); close(); game.say(s)

static func part(h: float) -> Array:
	return ["Gece", "moon"] if h < 5 or h >= 21 else ["Şafak", "dusk"] if h < 7 else ["Sabah", "sun"] if h < 11.5 else ["Öğle", "sun"] if h < 16 else ["Akşamüstü", "sun"] if h < 18.5 else ["Gün batımı", "dusk"] if h < 20.25 else ["Alacakaranlık", "dusk"]
func _sleep() -> void:
	var d := game.day; var o := _sheet(720, 430, "Çadırda uyu", "Şu an: Gün %d · %02d:%02d · %s" % [d.day, int(d.minutes) / 60, int(d.minutes) % 60, part(d.minutes / 60)[0]]); var gone := hours * 60 if hours else until * 60 - d.minutes
	if gone <= 15: gone += 1440
	var m := fmod(d.minutes + gone, 1440); var p := part(m / 60); var t := TextureRect.new(); t.texture = Ui.icon(p[1], 80); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; _put(t, o + Vector2(0, 8), Vector2(56, 56)); _put(Ui.label("%02d:%02d" % [int(m) / 60, int(m) % 60], 40), o + Vector2(74, -2)); var n := Ui.label("%s · %d saat uyku" % [p[0], roundi(gone / 60)], 20, Ui.FADED); _put(n, o + Vector2(76, 48)); var x := 0.0
	for r in [[7, "Sabah 07:00"], [12, "Öğle 12:00"], [19, "Akşam 19:00"], [23, "Gece 23:00"]]: _put(Ui.button(r[1], func() -> void: hours = 0; until = r[0]; draw_(), hours == 0 and until == r[0], "", 18, Vector2(156, 54)), o + Vector2(x, 96)); x += 166
	_put(Ui.label("Uyku süresi", 21), o + Vector2(0, 170)); _put(Ui.slider(clampf(roundf(gone / 60), 1, 23), 1, 23, 1, func(v: float) -> void: hours = v; n.text = "%d saat uyku" % v, 470), o + Vector2(180, 156)).drag_ended.connect(func(_c: bool) -> void: draw_())
	_put(Ui.button("Uyu", rest, true, "moon", 26, Vector2(200, 62)), o + Vector2(456, 236)); _put(Ui.button("Vazgeç", close, false, "", 24, Vector2(160, 62)), o + Vector2(282, 236))

func rest() -> void:
	if asleep: return
	asleep = true; words.text = "Çadırda uyunuyor…"; var t := create_tween(); t.tween_property(veil, "modulate:a", 1.0, .7); await t.finished
	var h := game.camp.sleep(game.day, tent, until, hours); words.text = "Gün %d · %02d:%02d\n%d saat uyudun" % [game.day.day, int(game.day.minutes) / 60, int(game.day.minutes) % 60, roundi(h)]; SaveGame.store(game); for c in body.get_children(): body.remove_child(c); c.queue_free()
	await get_tree().create_timer(1.3).timeout; t = create_tween(); t.tween_property(veil, "modulate:a", 0.0, .9); await t.finished; asleep = false; close()

func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close.call_deferred()
func _unhandled_key_input(e: InputEvent) -> void: if visible and e.is_action_pressed("ui_cancel"): close(); get_viewport().set_input_as_handled()
