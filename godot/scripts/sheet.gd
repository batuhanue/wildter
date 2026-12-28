class_name Sheet extends Control
## The bag with the truck's trunk beside it, choosing how long to sleep, the job board, the shop and the truck's
## settings. The game goes on behind them.
var game: Game; var hud: Hud; var page := ""; var body := Control.new(); var tent := {}; var hours := 0.0; var until := 7.0; var veil := ColorRect.new(); var words := Label.new(); var asleep := false

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; mouse_filter = MOUSE_FILTER_STOP; body.set_anchors_and_offsets_preset(PRESET_FULL_RECT); body.mouse_filter = MOUSE_FILTER_IGNORE; add_child(body)
	veil.color = Color("0a0d10"); veil.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.modulate.a = 0; veil.mouse_filter = MOUSE_FILTER_IGNORE; words = Ui.label("", 34); words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; words.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.add_child(words); add_child(veil)

func open(what: String, t: Dictionary) -> void:
	if visible or game.frozen or not game.walker and what in ["bag", "sleep", "shop"] or game.walker and what == "setup": return
	page = what; visible = true; hud.visible = false; hud.let_go()
	if what == "sleep": tent = t.tent; hours = 0; until = 7.0 if game.day.state.night > .4 or game.day.minutes >= 1080 else 23.0
	draw_()
func close() -> void:
	if asleep: return
	visible = false; hud.visible = true; game.camp.trunk_open = false

func _put(c: Control, at: Vector2, size_ := Vector2.ZERO) -> Control: body.add_child(c); c.position = at; c.size = size_ if size_ else c.get_combined_minimum_size(); return c
func draw_() -> void:
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	live = null
	match page:
		"sleep": _sleep()
		"jobs": _jobs()
		"shop": _shop()
		"setup": _setup()
		_: _bag()

func _sheet(w: float, h: float, title: String, more: String) -> Vector2:
	var s := get_viewport_rect().size; var o := Vector2((s.x - w) * .5, (s.y - h) * .5); var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Color("1b1f16ee"), 20, Ui.EDGE, 0)); _put(p, o, Vector2(w, h)); _put(Ui.label(title, 32), o + Vector2(32, 20)); _put(Ui.label(more, 20, Ui.FADED), o + Vector2(34, 62))
	var b := Ui.button("", close, false, "close", 28, Vector2(58, 54), true); b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(b, o + Vector2(w - 90, 24)); b.position.x = o.x + w - 32 - maxf(58, b.get_combined_minimum_size().x); return o + Vector2(32, 106)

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
	var c := game.camp; var both := c.trunk_open; var o := _sheet(980 if both else 504, 540 if both else 484, "Çanta", note if note else "Taşımak için eşyaya dokun" if both else "Fener pili %%%d" % roundi(c.charge) if c.bag.count("flashlight") else ""); note = ""; _slots(c.bag, true, o, 4, both)
	if both: _put(Ui.label("Bagaj", 24), o + Vector2(476, -42)); _slots(c.trunk, false, o + Vector2(476, 0), 4, true)
	var x := 0.0; var y := 344.0 if both else 254.0
	for r in [["Ye", "eat", func() -> void: _say(c.eat()); draw_(), c.bag.count("fruit") + c.bag.count("cookedFish") + c.bag.count("smokedFish") > 0], ["İç", "water", func() -> void: _say(c.drink()); draw_(), c.bag.count("can") > 0], ["Ateş kur", "fire", _build, maxi(c.bag.count("wood"), c.bag.count("brush")) >= Camp.COST]]:
		var b := Ui.button(r[0], r[2], false, r[1], 21, Vector2(172 if r[1] == "fire" else 124, 58)); b.disabled = not r[3]; b.modulate.a = 1.0 if r[3] else .4; _put(b, o + Vector2(x, y)); x += b.size.x + 10
	if not both: _put(Ui.label("Ateş 3 çalı ya da 3 odun ister.", 18, Ui.FADED), o + Vector2(2, y + 72))

func _build() -> void: var s := game.camp.build(game.place(), game.yaw); close(); game.say(s)

func _act(s: String) -> void: note = s; game.say(s); draw_()
func _card(at: Vector2, size_: Vector2, on := false) -> void: var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Ui.GLASS, 14, Ui.AMBER if on else Ui.EDGE, 2 if on else 0)); p.mouse_filter = MOUSE_FILTER_IGNORE; _put(p, at, size_)
func _pic(name: String, at: Vector2, px: float, c := Ui.INK) -> void: var t := TextureRect.new(); t.texture = Ui.icon(name, int(px * 1.5)); t.modulate = c; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, at, Vector2(px, px))
func _tabs(o: Vector2, names: Array) -> void: var x := 0.0; for i in names.size(): _put(Ui.button(names[i], func() -> void: tab = i; draw_(), tab == i, "", 21, Vector2(150, 50)), o + Vector2(x, 0)); x += 160
func _pays(n: int, at: Vector2) -> void: var l := Ui.label(Freight.lira(n), 25, Ui.AMBER); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(l, at, Vector2(130, 36))
var tab := 0; var live: Label

func _jobs() -> void:
	tab = mini(tab, 1); var f := game.freight; var o := _sheet(980, 640, "İşler" if tab == 0 else "Arsalar", note if note else "Kasada %s · %d teslimat" % [Freight.lira(f.money), f.deliveries]); note = ""; _tabs(o + Vector2(500, -82), ["İşler", "Arsalar"]); var y := 8.0
	if tab: _land(o); return
	for j in ([f.active] if f.active else []) + f.offers:
		var on: bool = j == f.active; _card(o + Vector2(0, y), Vector2(916, 98), on); _pic(Freight.spec(j).icon, o + Vector2(18, y + 25), 48, Ui.AMBER if j.express else Ui.INK); _put(Ui.label("%s → %s" % [j.from.name, j.to.name], 24), o + Vector2(86, y + 14))
		var kind := Freight.spec(j); var more := "%d %s · %s · %s içinde %%20 prim%s" % [j.logs, kind.name, Route.metres(j.distance), Freight.clock(j.par), " · ekspres" if j.express else ""]
		if on and f.logs: more = "Yük %%%d · süre %s / %s" % [roundi(f.condition), Freight.clock(f.elapsed), Freight.clock(j.par)]
		_put(Ui.label(more, 19, Ui.FADED), o + Vector2(86, y + 52)); _pays(f.quote() if on and f.logs else j.pay, o + Vector2(610, y + 31))
		if on: _put(Ui.button("Bırak", func() -> void: _act(f.abandon()), false, "", 22, Vector2(136, 56), true), o + Vector2(762, y + 21))
		else: var b := Ui.button("Al", func() -> void: var s := f.accept(j); close(); game.say(s, 4), true, "", 22, Vector2(136, 56)); b.disabled = not f.active.is_empty(); b.modulate.a = .4 if b.disabled else 1.0; _put(b, o + Vector2(762, y + 21))
		y += 110

## Tap a plot to be led there.
func _land(o: Vector2) -> void:
	var me := game.place(); var l := game.plots.list.duplicate(); var far := func(p: Dictionary) -> float: return Vector2(p.x - me.x, p.z - me.z).length() - (99999.0 if p.owned else 0.0)
	l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return far.call(a) < far.call(b))
	for i in l.size():
		var p: Dictionary = l[i]; var at := o + Vector2(i % 2 * 464, 8 + i / 2 * 98); var b := Ui.button("", func() -> void: game.mark = Vector3(p.x, p.y, p.z); close(); game.say("%s haritada işaretlendi" % p.name), false, "", 20, Vector2(452, 88), true); _put(b, at, Vector2(452, 88)); _pic("home" if p.owned else "coin", at + Vector2(16, 24), 40, Ui.AMBER if p.owned else Ui.INK)
		var state := "satılık" if not p.owned else "evin hazır" if p.stage >= Plots.DONE else "inşaat sürüyor" if p.stage else "odun %d/%d · metal %d/%d" % [p.wood, Plots.WOOD, p.metal, Plots.METAL]
		for t in [[p.name, 23, Ui.INK, 12], ["%s · %s" % [Route.metres(Vector2(p.x - me.x, p.z - me.z).length()), state], 18, Ui.FADED, 46]]: var w := Ui.label(t[0], t[1], t[2]); w.mouse_filter = MOUSE_FILTER_IGNORE; _put(w, at + Vector2(74, t[3]))
		if not p.owned: _pays(p.price, at + Vector2(308, 25))
	_put(Ui.label("Ev: %d odun, %d metal ve %s usta ücreti." % [Plots.WOOD, Plots.METAL, Freight.lira(Plots.FEE)], 19, Ui.FADED), o + Vector2(2, 420))

func _shop() -> void:
	var c := game.camp; var f := game.freight; var o := _sheet(990, 610, "Market", note if note else "Kasada " + Freight.lira(f.money)); note = ""; _tabs(o + Vector2(500, -82), ["Raf", "Araç"])
	if tab == 1: _parts(o); return
	tab = 0; var x := 0.0; var y := 8.0; _put(Ui.label("Testere", 24), o + Vector2(0, 236))
	for id in Freight.SHOP:
		if id == "saw": x = 0; y = 276 # the saw and its fuel stand in a corner of their own
		var own: int = c.bag.count(id) + c.trunk.count(id); var once: bool = id in Freight.ONCE and own > 0
		_ware(id, "sende %d" % own, o + Vector2(x, y), "Var" if once else Freight.lira(Freight.SHOP[id]), once or f.money < Freight.SHOP[id], func() -> void: _act(f.buy(id, c.bag, c.trunk))); x += 187
	x = 561; _put(Ui.label("Sat", 24), o + Vector2(x, 236))
	for id in Freight.CATCH:
		var n := c.bag.count(id); _ware(id, "%d adet · tanesi %s" % [n, Freight.lira(Freight.CATCH[id])], o + Vector2(x, 276), "Sat · " + Freight.lira(n * Freight.CATCH[id]) if n else "Yok", n == 0, func() -> void: _act(c.sell(f, id))); x += 187
## What makes the truck better: a line each, fitted at once.
func _parts(o: Vector2) -> void:
	var f := game.freight; var y := 8.0
	for id in Freight.GEAR:
		var g: Array = Freight.GEAR[id]; var has: bool = f.gear.has(id); _card(o + Vector2(0, y), Vector2(926, 98), has); _pic(g[3], o + Vector2(18, y + 25), 48, Ui.AMBER if has else Ui.INK); _put(Ui.label(g[0], 24), o + Vector2(86, y + 14)); _put(Ui.label(g[1], 19, Ui.FADED), o + Vector2(86, y + 52))
		var b := Ui.button("Takılı" if has else Freight.lira(g[2]), func() -> void: _act(f.upgrade(id)), not has and f.money >= g[2], "", 22, Vector2(172, 56)); b.disabled = has or f.money < g[2]; b.modulate.a = .4 if b.disabled else 1.0; _put(b, o + Vector2(736, y + 21)); y += 110
func _ware(id: String, more: String, at: Vector2, price: String, off: bool, act: Callable) -> void:
	_card(at, Vector2(176, 204)); _pic(Bag.ITEMS[id][2], at + Vector2(64, 14), 48)
	for t in [[Bag.ITEMS[id][0], 19, Ui.INK, 68], [more, 15, Ui.FADED, 94]]: var w := Ui.label(t[0], t[1], t[2]); w.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(w, at + Vector2(0, t[3]), Vector2(176, 26))
	var b := Ui.button(price, act, not off, "", 20, Vector2(152, 56)); b.disabled = off; b.modulate.a = .4 if off else 1.0; _put(b, at + Vector2(12, 136))

func _drive(v: String) -> void:
	var b := game.truck.box
	if v == "rwd": b.mode = "2H"; return
	game.truck.setup.drive = v; if b.mode == "2H": b.mode = "4H"

## What can be set on the drive of another vehicle: only what it is built with.
func _train(t: Truck, s: Dictionary) -> Array:
	var o := []; var b := t.box; const YES := [[false, "Açık"], [true, "Kilitli"]]
	if b.modes.size() > 1: o.append(["Çekiş", b.modes.map(func(m: String) -> Array: return [m, {"2H": "Arka · 2H", "4H": "4×4 · 4H", "4L": "Ağır · 4L"}[m]]), b.mode, func(v: String) -> void: game.press(v)])
	if "c" in b.locks: o.append(["Orta diferansiyel", YES, b.lock_centre, func(v: bool) -> void: b.lock_centre = v])
	if "f" in b.locks: o.append(["Ön diferansiyel", YES, b.lock_front, func(v: bool) -> void: b.lock_front = v])
	if "r" in b.locks: o.append(["Arka diferansiyel", YES, b.lock_rear, func(v: bool) -> void: b.lock_rear = v])
	elif t.car.lsd == 1: o.append(["Arka diferansiyel", [[false, "Açık"], [true, "LSD"]], s.lsd_rear, func(v: bool) -> void: s.lsd_rear = v])
	return o

func _as_new() -> void:
	var t := game.truck; t.setup.merge(t.own(), true); t.box.auto = true; t.box.lock_front = false; t.box.lock_rear = false; t.box.lock_centre = false; draw_()

func _setup() -> void:
	var t := game.truck; var s := t.setup; var o := _sheet(1040, 640, "Araç ayarı", ""); var c := t.car; if c and tab > 1: tab = 1
	_tabs(o + Vector2(300, -82), ["Aktarma", "Lastik", "Yaylar"] if t.stock else ["Aktarma", "Lastik"]); var y := 8.0; var rows := []; var put := func(v: Variant, k: String) -> void: s[k] = v
	var diff := func(front: bool) -> Array:
		var lock := "lock_front" if front else "lock_rear"; var lsd := "lsd_front" if front else "lsd_rear"
		return ["Ön diferansiyel" if front else "Arka diferansiyel", [["open", "Açık"], ["lsd", "LSD"], ["lock", "Kilitli"]], "lock" if t.box.get(lock) else "lsd" if s[lsd] else "open", func(v: String) -> void: t.box.set(lock, v == "lock"); s[lsd] = v == "lsd"]
	match tab:
		0:
			rows = [["Vites", [[true, "Otomatik"], [false, "Düz"]], t.box.auto, func(v: bool) -> void: if v != t.box.auto: game.press("gears")],
				["Çekiş", [["rwd", "Arka"], ["fwd", "Ön"], ["4open", "4×4 açık"], ["4lsd", "4×4 LSD"], ["4lock", "4×4 kilitli"]], "rwd" if t.box.mode == "2H" else s.drive, _drive],
				diff.call(true), diff.call(false)] if t.stock else [["Vites", [[true, "Otomatik"], [false, "Düz"]], t.box.auto, func(v: bool) -> void: if v != t.box.auto: game.press("gears")]] + _train(t, s)
			rows += [["Kavrama", [["auto", "Otomatik"], ["manual", "Sabit"]], s.clutch, put.bind("clutch")]] + ([["Kavrama basıncı", "engage", 0, 100, 1, "%d%%"]] if s.clutch == "manual" else [])
		1:
			rows = [["Basınç", "psi", 8, 36, 1, "%d psi"]] if t.stock else [["Basınç", "psi", roundi(c.psi * .55), roundi(c.psi * 1.25), 1, "%d psi"]]
			if t.stock or c.lsd == 1: rows.append(["LSD oranı", "bias", 1, 5, .1, "%.1f"])
			if t.stock or c.abs == 1: rows.append(["ABS", [[true, "Açık"], [false, "Kapalı"]], s.abs, put.bind("abs")])
			if t.stock or c.tcs == 1: rows.append(["Çekiş kontrolü", [[true, "Açık"], [false, "Kapalı"]], s.tcs, put.bind("tcs")])
		_: rows = [["Yaylar", [["valley", "Vadi"], ["lab", "Ayarlı"]], s.springs, put.bind("springs")]] + ([["Sertlik", "spring", 15, 65, 1, "%d kN/m"], ["Sıkışma", "comp", 600, 6500, 100, "%d"], ["Açılma", "reb", 800, 9000, 100, "%d"], ["Denge çubuğu", "sway", 0, 100, 5, "%d%%"]] if s.springs == "lab" else [])
	for r in rows:
		_put(Ui.label(r[0], 23), o + Vector2(0, y + 12)); var x := 250.0
		if r[1] is String: var n := Ui.label(r[5] % s[r[1]], 23, Ui.AMBER); _put(n, o + Vector2(x + 560, y + 12)); _put(Ui.slider(s[r[1]], r[2], r[3], r[4], func(v: float) -> void: s[r[1]] = v; n.text = r[5] % v, 536), o + Vector2(x, y))
		else: for v in r[1]: var pick: Callable = r[3]; _put(Ui.button(v[1], func() -> void: pick.call(v[0]); draw_(), is_same(v[0], r[2]) or v[0] is String and v[0] == r[2], "", 20, Vector2(136, 54)), o + Vector2(x, y)); x += 146
		y += 68
	if tab == 1: live = Ui.label("", 20, Ui.FADED); _put(live, o + Vector2(0, y + 14), Vector2(900, 140))
	_put(Ui.button("Sıfırla", _as_new, false, "reset", 20, Vector2(160, 54), true), o + Vector2(816, 456))

func _process(_dt: float) -> void:
	if not visible or not live or Engine.get_process_frames() % 6: return
	var t := game.truck; var l := []
	for i in [1, 0, 3, 2]: l.append("%s   %.1f psi   %d °C   ezilme %d mm   yük %.1f kN   kayma %%%d" % [["Ön sağ", "Ön sol", "Arka sağ", "Arka sol"][i], t.tyre.psi[i], roundi(t.tyre.heat[i]), roundi(t.tyre.squash[i] * 1000), t.load_[i] / 1000, roundi(absf(t.lab.slip[i ^ 1]) * 100)])
	live.text = "\n".join(l)

static func part(h: float) -> Array:
	return ["Gece", "moon"] if h < 5 or h >= 21 else ["Şafak", "dusk"] if h < 7 else ["Sabah", "sun"] if h < 11.5 else ["Öğle", "sun"] if h < 16 else ["Akşamüstü", "sun"] if h < 18.5 else ["Gün batımı", "dusk"] if h < 20.25 else ["Alacakaranlık", "dusk"]
func _sleep() -> void:
	var d := game.day; var o := _sheet(720, 430, "Evinde uyu" if tent.has("look") else "Barınakta uyu" if tent.get("id", "") == "shelter" else "Çadırda uyu", "Şu an: Gün %d · %02d:%02d · %s" % [d.day, int(d.minutes) / 60, int(d.minutes) % 60, part(d.minutes / 60)[0]]); var gone := hours * 60 if hours else until * 60 - d.minutes
	if gone <= 15: gone += 1440
	var m := fmod(d.minutes + gone, 1440); var p := part(m / 60); var t := TextureRect.new(); t.texture = Ui.icon(p[1], 80); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; _put(t, o + Vector2(0, 8), Vector2(56, 56)); _put(Ui.label("%02d:%02d" % [int(m) / 60, int(m) % 60], 40), o + Vector2(74, -2)); var n := Ui.label("%s · %d saat uyku" % [p[0], roundi(gone / 60)], 20, Ui.FADED); _put(n, o + Vector2(76, 48)); var x := 0.0
	for r in [[7, "Sabah 07:00"], [12, "Öğle 12:00"], [19, "Akşam 19:00"], [23, "Gece 23:00"]]: _put(Ui.button(r[1], func() -> void: hours = 0; until = r[0]; draw_(), hours == 0 and until == r[0], "", 18, Vector2(156, 54)), o + Vector2(x, 96)); x += 166
	_put(Ui.label("Uyku süresi", 21), o + Vector2(0, 170)); _put(Ui.slider(clampf(roundf(gone / 60), 1, 23), 1, 23, 1, func(v: float) -> void: hours = v; n.text = "%d saat uyku" % v, 470), o + Vector2(180, 156)).drag_ended.connect(func(_c: bool) -> void: draw_())
	_put(Ui.button("Uyu", rest, true, "moon", 26, Vector2(200, 62)), o + Vector2(456, 236)); _put(Ui.button("Vazgeç", close, false, "", 24, Vector2(160, 62)), o + Vector2(282, 236))

func rest() -> void:
	if asleep: return
	asleep = true; words.text = "Uyunuyor…"; var t := create_tween(); t.tween_property(veil, "modulate:a", 1.0, .7); await t.finished
	var h := game.camp.sleep(game.day, tent, until, hours); words.text = "Gün %d · %02d:%02d\n%d saat uyudun" % [game.day.day, int(game.day.minutes) / 60, int(game.day.minutes) % 60, roundi(h)]; SaveGame.store(game); for c in body.get_children(): body.remove_child(c); c.queue_free()
	await get_tree().create_timer(1.3).timeout; t = create_tween(); t.tween_property(veil, "modulate:a", 0.0, .9); await t.finished; asleep = false; close()

func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close.call_deferred()
func _unhandled_key_input(e: InputEvent) -> void: if visible and e.is_action_pressed("ui_cancel"): close(); get_viewport().set_input_as_handled()
