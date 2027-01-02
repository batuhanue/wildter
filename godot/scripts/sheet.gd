class_name Sheet extends Control
## The bag with the truck's trunk beside it, choosing how long to sleep, the job board, the shop and the truck's
## settings. The game goes on behind them.
var game: Game; var hud: Hud; var page := ""; var back := "bag"; var body := Control.new(); var tent := {}; var hours := 0.0; var until := 7.0; var veil := ColorRect.new(); var words := Label.new(); var asleep := false; var heat := {}

var speech := ""
const People := preload("res://scripts/population.gd")
var speaker := {}; var face := "" ## who is spoken with, as the book of lines knows them (chatter.gd); what the sheet calls them
var chat: Talk; var patron := {cut = 0.0, key = ""} ## the talk with somebody who has a trouble of their own; whose good word this shop hears (Adım 3)

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; mouse_filter = MOUSE_FILTER_STOP; body.set_anchors_and_offsets_preset(PRESET_FULL_RECT); body.mouse_filter = MOUSE_FILTER_IGNORE; add_child(body)
	veil.color = Color("0a0d10"); veil.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.modulate.a = 0; veil.mouse_filter = MOUSE_FILTER_IGNORE; words = Ui.label("", 34); words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; words.set_anchors_and_offsets_preset(PRESET_FULL_RECT); veil.add_child(words); add_child(veil)

func open(what: String, t: Dictionary) -> void:
	if visible or game.frozen or not game.walker and what in ["bag", "sleep", "shop", "kitchen"] or game.walker and what == "setup": return
	if page != what: tab = 0
	page = what; visible = true; hud.visible = false; hud.let_go()
	if what == "jobs":
		people_page = 0
		valley_offset = 0
		valley_history = false
		match game.story.step().get("has", ""):
			"wood_choice", "timber_accept": tab = 0
			"tunnel_start", "tunnel_open", "tunnel_pass", "tunnel_done": tab = 0 if game.freight.active else 6
			"port_start", "port_built", "port_supply", "port_done": tab = 0 if game.freight.active else 5
			"peak_start", "peak_loaded", "peak_pass", "peak_done": tab = 4
			"north_start", "north_timber", "north_open", "north_supply", "north_export": tab = 2 if not game.freight.active else 0
			"pass_plan", "pass_crates": tab = 2 if not game.freight.active else 0
	if what == "shop": patron = game.bonds.patron(t.shop) if t.has("shop") else {cut = 0.0, key = ""}; game.freight.cut = patron.cut
	if what == "neighbor":
		var town := game.residents.town
		if not town.live.has(t.citizen): close(); return
		town.speaking = t.citizen
		var lead: Dictionary = People.LEADS.get(t.citizen, {}); chat = null
		if lead: # one of the two with a trouble of their own: the talk is theirs (talk.gd), and the ledger hears of it
			chat = Talk.new(lead.key, game.troubles.facts, game.troubles.act); chat.start(); speech = chat.line(); game.bonds.spoke(lead.key, game.day.day); town.met[str(t.citizen)] = true
		else: face = town.shown(t.citizen); speaker = town.who(t.citizen); speech = game.chatter.open(game, speaker); town.met[str(t.citizen)] = true # who they are is learnt by speaking to them: a trade now, a name the next time
		for o in game.camp.locals: if o.visible and o.has_meta("citizen") and o.get_meta("citizen") == t.citizen: game.cinema.meet(o.position + Vector3.UP * 1.35)
		SaveGame.store(game)
	if what == "resident":
		game.residents.talking = t.resident
		var who: String = game.residents.PEOPLE[t.resident].key; var owed := game.bonds.owes(who)
		speaker = game.residents.who(t.resident); speech = game.residents.dialogue(t.resident, game.freight, game)
		if owed: speech = "Söz vermiştin: %s. Hâlâ bekliyoruz." % game.bonds.word(who).text.to_lower() # a word still owed is spoken of before anything else
		game.bonds.spoke(who, game.day.day)
		game.cinema.meet(game.residents.actors[t.resident].position + Vector3.UP * 1.35)
		game.story.look()
		SaveGame.store(game)
	if what == "kitchen": heat = t.get("fire", t.get("site", {}))
	if what == "sleep": tent = t.tent; hours = 0; until = 7.0 if game.day.state.night > .4 or game.day.minutes >= 1080 else 23.0
	draw_()
func close() -> void:
	if asleep: return
	game.cinema.bye()
	game.residents.talking = -1
	game.residents.town.speaking = -1
	game.freight.cut = 0.0; chat = null
	visible = false; hud.visible = true; game.camp.trunk_open = false; game.camp.chest_open = false; game.together.seek(false)

func _put(c: Control, at: Vector2, size_ := Vector2.ZERO) -> Control: body.add_child(c); c.position = at; c.size = size_ if size_ else c.get_combined_minimum_size(); return c
func draw_() -> void:
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	live = null
	match page:
		"sleep": _sleep()
		"jobs": _jobs()
		"resident": _conversation()
		"neighbor": _neighbor()
		"shop": _shop()
		"kitchen": _kitchen()
		"ways": _book(_sheet(990, 650, "Kamp defteri", _camper() if leaf == 0 else _company() if leaf == 4 else game.leisure.brief(leaf)))
		"setup": _setup()
		_: _bag()

func _sheet(w: float, h: float, title: String, more: String) -> Vector2:
	var s := get_viewport_rect().size; var o := Vector2((s.x - w) * .5, (s.y - h) * .5); var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Color("1b1f16ee"), 20, Ui.EDGE, 0)); _put(p, o, Vector2(w, h)); _put(Ui.label(title, 32), o + Vector2(32, 20)); _put(Ui.label(more, 20, Ui.FADED), o + Vector2(34, 62))
	var b := Ui.button("", close, false, "close", 28, Vector2(58, 54), true); b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(b, o + Vector2(w - 90, 24)); b.position.x = o.x + w - 32 - maxf(58, b.get_combined_minimum_size().x); return o + Vector2(32, 106)

## A tap on a slot: the thing changes sides. Camp gear comes into the hands, and the sheet makes way for it.
func _tap(both: bool, from_bag: bool, i: int) -> void:
	if not both: return
	var c := game.camp; var was := c.hand; _say(c.swap_slot(from_bag, i))
	if c.hand and not is_same(was, c.hand): close()
	else: draw_()
func _slots(b: Bag, from_bag: bool, o: Vector2, across: int, both: bool) -> void:
	for i in b.slots.size():
		var s: Variant = b.slots[i]; var at := o + Vector2(i % across, i / across) * 112; var c := Ui.button("", _tap.bind(both, from_bag, i), false, "", 16, Vector2(104, 104), true); c.disabled = not s or not both
		_put(c, at, Vector2(104, 104))
		if not s: c.modulate.a = .45; continue
		var t := TextureRect.new(); t.texture = Ui.icon(Bag.ITEMS[s[0]][2], 72); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, at + Vector2(30, 12), Vector2(44, 44))
		var l := Ui.label(Bag.ITEMS[s[0]][0], 16); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.mouse_filter = MOUSE_FILTER_IGNORE; _put(l, at + Vector2(0, 66), Vector2(104, 26))
		if s[1] > 1: var n := Ui.label(str(s[1]), 19, Ui.AMBER); n.mouse_filter = MOUSE_FILTER_IGNORE; _put(n, at + Vector2(80, 6))

func _say(s: String) -> void: if s: game.say(s); note = s
var note := ""
func _bag() -> void:
	var c := game.camp; var both := c.trunk_open or c.chest_open; var o := _sheet(980 if both else 504, 540 if both else 520 if c.galley.count("thermos") else 484, "Çanta", note if note else "Taşımak için eşyaya dokun" if both else "Fener pili %%%d" % roundi(c.charge) if c.bag.count("flashlight") else ""); note = ""; _slots(c.bag, true, o, 4, both)
	var book := Ui.button("", func() -> void: back = "bag"; page = "ways"; leaf = 0; draw_(), false, "book", 28, Vector2(58, 54), true); book.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(book, o + Vector2(0, -82)); book.position.x = o.x - 64 + (980 if both else 504) - 2 * maxf(58, book.get_combined_minimum_size().x) - 10 # the camp notebook (K6), beside the cross
	if both: _put(Ui.label("Sandık" if c.chest_open else "Bagaj", 24), o + Vector2(476, -42)); _slots(c.store if c.chest_open else c.trunk, false, o + Vector2(476, 0), 4, true)
	var x := 0.0; var y := 344.0 if both else 254.0
	for r in [["Ye", "eat", func() -> void: _say(c.eat()); draw_(), c.bag.count("fruit") + c.bag.count("cookedFish") + c.bag.count("smokedFish") + Kitchen.stock(c, "tin") > 0], ["İç", "water", func() -> void: _say(c.drink()); draw_(), c.bag.count("can") > 0], ["Ateş kur", "fire", _build, maxi(c.bag.count("wood"), c.bag.count("brush")) >= Camp.COST]]:
		var b := Ui.button(r[0], r[2], false, r[1], 21, Vector2(172 if r[1] == "fire" else 124, 58)); b.disabled = not r[3]; b.modulate.a = 1.0 if r[3] else .4; _put(b, o + Vector2(x, y)); x += b.size.x + 10
	if c.galley.count("thermos"): # the thermos pours a cup into the hand
		var b := Ui.button("Termos · " + Kitchen.flask_text(c) if c.flask else "Termos boş", _pour, false, "flask", 21, Vector2(440, 58)); b.disabled = c.flask.is_empty(); b.modulate.a = .4 if b.disabled else 1.0; _put(b, o + (Vector2(x, y) if both else Vector2(0, y + 68)))
	elif not both: _put(Ui.label("Ateş 3 çalı ya da 3 odun ister.", 18, Ui.FADED), o + Vector2(2, y + 72))

func _pour() -> void:
	var s := Kitchen.pour(game.camp)
	if s: _say(s); draw_()
	else: close()
## What can go on this fire or stove: every dish, and what is missing for the ones that cannot.
func _kitchen() -> void:
	var c := game.camp; var fire := heat.has("fuel"); var o := _sheet(990, 610, "Mutfak", note if note else "Kamp ateşi" if fire else "Kamp ocağı"); note = ""; var i := 0
	var list: Array = Kitchen.MENU.keys().filter(func(of: String) -> bool: return Kitchen.shown(c, of)); var step := 84.0 if list.size() < 10 else 76.0 # a tenth dish takes the last free place: the rows close up
	for of: String in list:
		var m: Array = Kitchen.MENU[of]; var at := o + Vector2(i % 2 * 468, i / 2 * step); var why := Kitchen.lacks(c, of, heat); i += 1; var ok := why == ""
		_card(at, Vector2(458, step - 8)); _pic(Bag.ITEMS[m[1] if m[1] else "tin"][2], at + Vector2(14, step * .5 - 23), 38, Ui.INK if ok else Ui.FADED)
		var name_ := Ui.label(m[0], 21, Ui.INK if ok else Ui.FADED); _put(name_, at + Vector2(64, step * .5 - 33)); _put(Ui.label(Kitchen.takes(of) if ok else why[0].to_upper() + why.substr(1), 15, Ui.FADED if ok else Ui.AMBER), at + Vector2(64, step * .5 - 1))
		var b := Ui.button("Koy", func() -> void: var s := Kitchen.start(c, of, heat); close(); game.say(s), ok, "", 19, Vector2(84, 48)); b.disabled = not ok; b.modulate.a = 1.0 if ok else .35; _put(b, at + Vector2(362, step * .5 - 28))
	var x := 468.0; var y := 4 * 84.0 + 10 if list.size() < 10 else 5 * step + 2
	if c.bag.count("fish"): var b := Ui.button("Balık pişir", func() -> void: var s := c.use({kind = "fire", fire = heat}) if fire else c._stove(heat); close(); game.say(s), false, "eat", 19, Vector2(206, 56)); _put(b, o + Vector2(x, y)); x += 216
	_put(Ui.button("Söndür", func() -> void: heat.lit = false; c.changed += 1; close(); game.say("Ateş söndü" if fire else "Ocak söndü"), false, "fire", 19, Vector2(150, 56)), o + Vector2(x, y))
	_put(Ui.label(Kitchen.shelf(c), 17, Ui.FADED), o + Vector2(2, 446))

func _build() -> void: var s := game.camp.build(game.place(), game.yaw); close(); game.say(s)

func _act(s: String) -> void: note = s; game.say(s); draw_()
func _card(at: Vector2, size_: Vector2, on := false) -> void: var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Ui.GLASS, 14, Ui.AMBER if on else Ui.EDGE, 2 if on else 0)); p.mouse_filter = MOUSE_FILTER_IGNORE; _put(p, at, size_)
func _pic(name: String, at: Vector2, px: float, c := Ui.INK) -> void: var t := TextureRect.new(); t.texture = Ui.icon(name, int(px * 1.5)); t.modulate = c; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; _put(t, at, Vector2(px, px))
func _tabs(o: Vector2, names: Array, wide := 150, own := false) -> void:
	var width := wide if own else 70 if names.size() == 8 else 82 if names.size() == 7 else 97 if names.size() == 6 else 119 if names.size() == 5 else wide
	for i in names.size():
		var button := Ui.button(names[i], func() -> void: tab = i; draw_(), tab == i, "", 21, Vector2(width, 50))
		if names.size() >= 6 or own:
			if names.size() == 8: button.add_theme_font_size_override("font_size",18)
			for style in ["normal","hover","pressed","disabled","focus"]:
				var box := button.get_theme_stylebox(style)
				box.content_margin_left = 4
				box.content_margin_right = 4
		_put(button, o + Vector2((width + (8 if own else 10)) * i, 0))
func _pays(n: int, at: Vector2) -> void: var l := Ui.label(Freight.lira(n), 25, Ui.AMBER); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(l, at, Vector2(130, 36))
var tab := 0; var live: Label

func _wood_share(at: Vector2) -> void:
	var share := game.freight.wood_share
	if share == "pending":
		_put(Ui.label("Usta • Odunu hep nereye göndereyim?  (Kalıcı seçim)", 21, Ui.AMBER), at)
		var camp := Ui.button("İlk kamp · 3 saatte 1, en çok 4", func() -> void: _choose_share("camp"), false, "wood", 19, Vector2(442, 54))
		var village := Ui.button("Köyler · Odunluklar iki kat hızlı dolar", func() -> void: _choose_share("village"), false, "wood", 19, Vector2(454, 54))
		_put(camp, at + Vector2(0, 34))
		_put(village, at + Vector2(462, 34))
	elif share == "camp":
		_put(Ui.label("Usta • İlk kamptaki odunluğuna üç saatte bir odun bırakıyorum. Dört olunca dururum.", 19), at)
	elif share == "village":
		_put(Ui.label("Usta • Payını köylere ayırdın. Odunluklara artık 45 dakikada bir odun geliyor.", 19), at)

func _choose_share(destination: String) -> void:
	var result := game.camp.assign_wood_share(destination)
	if result.is_empty(): return
	game.story.look()
	SaveGame.store(game)
	_act(result + " · Geçit sekmesine bak")

func _begin_crossing(plan: String) -> void:
	var message := game.freight.start_crossing(plan)
	if game.freight.active.get("crossing", false):
		game.mark = Vector3.INF
		game.story.look()
		SaveGame.store(game)
		close()
		game.say(message, 5)
	else: _act(message)

var bulletin_day := 0

func _tunnel(o: Vector2) -> void:
	var f := game.freight
	var bore := f.tunnel
	var j := f.tunnel_job()
	var title := "Havalandırma onarımı" if not bore.opened else "Konvoy · %d teslimat" % bore.trips
	_put(Ui.label("Akdağ – Gölhisar  ·  " + title, 27, Ui.AMBER),o)
	_put(Ui.label("%s → %s   ·   %d %s" % [j.from.name,j.to.name,j.logs,Freight.spec(j).name],22),o+Vector2(0,50))
	_card(o+Vector2(0,100),Vector2(916,160))
	_put(Ui.label("Tünel hattı  ·  %s   ·   %s%s" % [Route.metres(j.distance), Freight.lira(f.worth(j)), f.wanted(j)],24,Ui.AMBER),o+Vector2(18,118))
	var tip := "İki sandığı teslim et. Tünel açılınca yayladan erzak al." if not bore.opened else "Girişte 3 saniye dur. Konvoyda gaz ve frenle hızını ayarla."
	_put(Ui.label(tip,20),o+Vector2(18,178))
	if bore.opened: _put(Ui.label("Tünel açık: iş almadan da geçilir.",20,Ui.FADED),o+Vector2(18,212))
	var take := Ui.button("Seferi al",_begin_tunnel.bind(false),true,"",22,Vector2(180,58))
	take.disabled = not f.active.is_empty()
	_put(take,o+Vector2(710,116))
	if j.tunnel != "fish":
		var alt := f.tunnel_job(true)
		_put(Ui.label("Batı yolu  ·  %s   ·   %s%s" % [Route.metres(alt.distance),Freight.lira(f.worth(alt)), f.wanted(alt)],24),o+Vector2(18,290))
		_put(Ui.label("Yayladan pazara 4 kasa erzak. Bu sefer tüneli açmaz.",20),o+Vector2(18,345))
		var other := Ui.button("Batıdan git",_begin_tunnel.bind(true),false,"",22,Vector2(180,58))
		other.disabled = take.disabled
		_put(other,o+Vector2(710,288))

func _begin_tunnel(detour: bool) -> void:
	var result := game.freight.start_tunnel(detour)
	if not game.freight.active.has("tunnel"): _act(result); return
	game.mark = Vector3.INF
	game.story.look()
	SaveGame.store(game)
	close()
	game.say(result,5)

func _port(o: Vector2) -> void:
	var f := game.freight
	var line := f.ferry
	bulletin_day = game.day.day
	f.today = bulletin_day
	var j := f.ferry_job()
	var title := "İskele onarımı" if not line.built else "Balık dönüşü" if line.supplied else "Pazar ikmali"
	_put(Ui.label("Gölhisar  ·  " + title, 28, Ui.AMBER), o)
	_put(Ui.label("%s → %s   ·   %d %s" % [j.from.name,j.to.name,j.logs,Freight.spec(j).name], 22), o + Vector2(0,50))
	_card(o + Vector2(0,106), Vector2(916,168))
	_put(Ui.label("Turna Gölü  ·  Araçlı feribot", 26, Ui.AMBER), o + Vector2(20,123))
	_put(Ui.label("Gidişte erzak getir, dönüşte pazardan balık al.", 23), o + Vector2(20,174))
	_put(Ui.label("Yüklü araçla iskelede 3 saniye dur. Karşı kıyıda el frenini indir.", 20), o + Vector2(20,222))
	var tag := "Sabit fiyat" if line.supplied else "Bugün"
	_put(Ui.label("%s  ·  %d ₺ / kasa balık     ·     %d tur tamamlandı" % [tag,line.rate(f.today),line.rounds], 22, Ui.FADED), o + Vector2(0,304))
	_put(Ui.label("Bu teslimat  ·  " + Freight.lira(f.worth(j)) + f.wanted(j) if not f.active else "Açık işi İşler sekmesinden takip et.", 21), o + Vector2(0,390))
	var button := Ui.button("Seferi al", _begin_port, true, "", 22, Vector2(212,62))
	button.disabled = not f.active.is_empty()
	_put(button, o + Vector2(696,373))

func _begin_port() -> void:
	if bulletin_day != game.day.day: draw_(); return
	var result := game.freight.start_ferry()
	if not game.freight.active.has("ferry"): _act(result); return
	game.mark = Vector3.INF
	game.story.look()
	SaveGame.store(game)
	close()
	game.say(result, 5)

func _peak(o: Vector2) -> void:
	var f := game.freight
	var p := f.peak
	bulletin_day = game.day.day
	f.today = bulletin_day; f.minutes = game.day.minutes; f.shift = game.day.shift; f.survey()
	var i := p.now
	var taken := f.active.has("peak")
	var done := p.last >= bulletin_day
	var title := "Sefer sürüyor" if taken else "Teslim edildi" if done else "Yayla ikmali"
	_put(Ui.label("Akdağ  ·  " + title, 28, Ui.AMBER), o)
	_put(Ui.label("Karadere Kampı → Yukarıyayla Marketi   ·   4 kasa erzak", 22), o + Vector2(0,50))
	_card(o + Vector2(0,106), Vector2(916,168))
	_put(Ui.label(p.TITLES[i], 26, Ui.AMBER), o + Vector2(20,123))
	var j := f.active if taken else f.peak_job()
	_put(Ui.label("%s   ·   %s   ·   %s%s" % [p.ROUTES[i], Route.metres(p.distance(f.north.camp,i)), Freight.lira(f.worth(j)), f.wanted(j)], 23), o + Vector2(20,174))
	var hints := ["Doğu sırtındaki işareti geçip markete in.", "Sırt kapalı. Batıdan dolaşmadan önce yakıtını kontrol et.", "Düşen kayaları geçmek için taşlık yan yolu kullan."]
	_put(Ui.label(hints[i], 20), o + Vector2(20,222))
	_put(Ui.label(p.outlook(bulletin_day + f.shift, f.minutes), 21, Ui.FADED), o + Vector2(0,304))
	var note_ := "Günde bir teslimat. Yol havaya bakar: yolda kapanırsa ücret zor yola göre ödenir."
	if taken: note_ = "İşler sekmesinden yükünü takip edebilirsin."
	elif done: note_ = "Yaylanın erzağı tamam. Yarın tekrar uğra."
	elif f.active: note_ = "Önce açık işi tamamla veya bırak."
	_put(Ui.label(note_, 20), o + Vector2(0,390))
	var button := Ui.button("Seferi al", _begin_peak, true, "", 22, Vector2(212,62))
	button.disabled = done or not f.active.is_empty()
	_put(button, o + Vector2(696,373))

func _begin_peak() -> void:
	if bulletin_day != game.day.day: draw_(); return
	var result := game.freight.start_peak()
	if not game.freight.active.has("peak"): _act(result); return
	game.mark = Vector3.INF
	game.story.look()
	SaveGame.store(game)
	close()
	game.say(result, 5)

func _north(o: Vector2) -> void:
	var f := game.freight
	var n := f.north
	var j := f.north_job()
	var state := ["Köprü onarım bekliyor", "Köprü kapalı", "Kirişler yerinde", "Köprü açık · Erzak bekleniyor", "Köprü açık · Kereste hazır"]
	_card(o, Vector2(916, 304))
	_put(Ui.label("Karadere  ·  " + state[n.phase], 25, Ui.AMBER), o + Vector2(18, 16))
	var msg := "Murat  ·  Kuzey Yayla’daki işçiler karşıya geçemiyor. Önce kirişleri taşıyalım."
	match n.phase:
		Freight.North.PARTS: msg = "Murat  ·  İki sandık bağlantı parçası gelince köprüyü açacağız."
		Freight.North.SUPPLY: msg = "Murat  ·  Her dört kasa erzak bir vardiyaya yetiyor. Ekip dönüş yükünü hazırlar."
		Freight.North.EXPORT: msg = "Murat  ·  Vardiya bitti. Dört tomruğu Çamlıgöl’e götürebilirsin."
	_put(Ui.label(msg, 19), o + Vector2(18, 58))
	_put(Ui.label(j.from.name + " → " + j.to.name, 22), o + Vector2(18, 108))
	_put(Ui.label("%d %s · %s · %s%s" % [j.logs, Freight.spec(j).name, Route.metres(j.distance), Freight.lira(f.worth(j)), f.wanted(j)], 21), o + Vector2(18, 144))
	var hint := "İlk dört sefer birbirini izler. Her teslimatta ödeme alırsın." if not n.cycles else "Tamamlanan vardiya  ·  %d" % n.cycles
	if f.active: hint = "Sefer sürüyor. İşler sekmesinden takip et." if f.active.has("north") else "Önce açık işi tamamla veya bırak."
	_put(Ui.label(hint, 19, Ui.FADED), o + Vector2(18, 227))
	var take := Ui.button("Başlat" if not n.phase else "Yükü al" if n.cycles else "Sürdür", _begin_north, true, "", 21, Vector2(180,58))
	take.disabled = not f.active.is_empty()
	_put(take, o + Vector2(712,210))

func _begin_north() -> void:
	if not game.story.done.has("donus"): return
	var result := game.freight.start_north()
	if not game.freight.active.has("north"): _act(result); return
	game.mark = Vector3.INF
	game.story.look()
	SaveGame.store(game)
	close()
	game.say(result, 5)

func _crossing(o: Vector2) -> void:
	var f := game.freight
	var c := f.crossing
	_put(Ui.label("Nehirköy  ·  Karşı kıyı", 29, Ui.AMBER), o + Vector2(0, 6))
	if f.wood_share not in ["camp", "village"]:
		_put(Ui.label("Bir tomruk işi bitirip İşler sekmesinde ustanın odun payını seç.", 21), o + Vector2(0, 65))
		return
	if c.complete():
		if game.story.done.has("donus") and f.north.available(): _north(o + Vector2(0,175))
		var end := "Batı yolundan gelen erzakla vardiya başladı. Köprü kapalı kaldı."
		if c.plan == "repair": end = "Köprü açıldı. Ağır araçlar da kereste fabrikasına döndü."
		if c.plan == "light": end = "İki seferde yetiştirdin. Ağır araçlar hâlâ batı yolunu kullanıyor."
		_put(Ui.label("Usta • " + end, 22), o + Vector2(0, 65))
		_put(Ui.label("Nehirköy teslimatlarına ek ücret  ·  %d ₺" % Freight.Crossing.BONUS[c.plan], 21), o + Vector2(0, 114))
		return
	_put(Ui.label("Usta • Sel köprüyü vurdu. Karşıdaki kereste ekibi dört kasa erzak bekliyor.", 21), o + Vector2(0, 53))
	_put(Ui.label("Yükler Nehirköy Marketi’nde. Seçtiğin plan kalıcı. Ücret son kasayla ödenir.", 19, Ui.FADED), o + Vector2(0, 88))
	var plans := [
		["repair", "Kalıcı onarım", "4 tomruk, sonra 4 kasa. Tüm araçlar geçer. Sonraki işlere +100 ₺."],
		["light", "Geçici geçiş", "2 tomruk, sonra 2 × 2 kasa. Köprü sınırı 2.400 kg. Sonraki işlere +50 ₺."],
		["forest", "Batı yolu", "4 kasayı batı virajından götür. 463 m yol. Köprü kapalı kalır."]]
	var y := 136
	for row in plans:
		var plan: String = row[0]
		if c.plan and plan != c.plan: continue
		var at := o + Vector2(0, y)
		_card(at, Vector2(916, 104), c.plan == plan)
		_put(Ui.label("%s  ·  %d ₺" % [row[1], Freight.Crossing.PAY[plan]], 23), at + Vector2(18, 12))
		_put(Ui.label(row[2], 18, Ui.FADED), at + Vector2(18, 55))
		var button := Ui.button("Sürdür" if c.plan else "Seç", _begin_crossing.bind(plan), true, "", 21, Vector2(146, 56))
		button.disabled = not f.active.is_empty()
		_put(button, at + Vector2(750, 22))
		y += 114
	if f.active.get("crossing", false):
		_put(Ui.label("Sıradaki durak  ·  %s     Teslim  ·  %d/4 kasa" % [f.target().name, c.crates], 21, Ui.AMBER), o + Vector2(0, y))
	elif f.active:
		_put(Ui.label("Önce açık işi bitir ya da bırak.", 19, Ui.AMBER), o + Vector2(0, y))

## Somebody speaks, and the picture is theirs: nothing lies over its middle. Low on it their name, who they are and
## what they say, as tall as the words need; the answers at the right, the one that leads on outermost.
func _words(title: String, more: String, answers: Array) -> void:
	var s := get_viewport_rect().size; var col := Cinema.column(s, float(game.cinema.talk.get("side", 1.0))); var x := col.x; var across := col.y; var base := s.y - s.y * Cinema.bar(s) - 24
	var rows := [[]]; var used := 0.0
	for b: Button in answers:
		_put(b, Vector2.ZERO); if used > 0 and used + b.size.x > across: rows.append([]); used = 0.0
		rows[-1].append(b); used += b.size.x + 14
	var foot := 6.0 + 68.0 * rows.size() if answers else 0.0
	var dark := TextureRect.new(); dark.texture = Cinema.dusk(); dark.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; dark.stretch_mode = TextureRect.STRETCH_SCALE; dark.mouse_filter = MOUSE_FILTER_IGNORE; _put(dark, Vector2(0, s.y * .40), Vector2(s.x, s.y * .60))
	var letters := 25; var line := Ui.label(speech, letters); line.vertical_alignment = VERTICAL_ALIGNMENT_TOP; line.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; _put(line, Vector2(x, base - foot - 144), Vector2(across, 144))
	while line.get_line_count() * (line.get_line_height() + 3.0) + 2.0 > 144 and letters > 19: letters -= 2; line.add_theme_font_size_override("font_size", letters) # a long say: smaller letters, never a cut line
	var tall := minf(144.0, line.get_line_count() * (line.get_line_height() + 3.0) + 2.0); var top := base - foot - tall; line.position.y = top; line.size.y = tall
	var who := Ui.label(more, 20, Color("f0dcb4")); _put(who, Vector2(x, top - 34), Vector2(across, 28)); var mark := ColorRect.new(); mark.color = Ui.AMBER; _put(mark, Vector2(x, top - 43), Vector2(56, 3)); var name_ := Ui.label(title, 34); _put(name_, Vector2(x, top - 95), Vector2(across, 46))
	for l: Label in [line, who, name_]: l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .55)); l.add_theme_constant_override("shadow_outline_size", 10)
	var bx := x; var row := rows.size() - 1 # the answers stand under what was said, in as many rows as they need
	for r: Array in rows:
		bx = x
		for b: Button in r: b.position = Vector2(bx, base - 60 - row * 68); bx += b.size.x + 14
		row -= 1
	# In from below, one after the other; the stroke grows.
	var order := [name_, who, line]; order.append_array(answers); for i in order.size(): _enter(order[i], i + 2, Vector2(0, 12))
	dark.modulate.a = 0; dark.create_tween().tween_property(dark, "modulate:a", 1.0, .4); mark.size.x = 0; mark.create_tween().tween_property(mark, "size:x", 56.0, .5).set_delay(.12).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _neighbor() -> void:
	var town := game.residents.town
	var person = town.citizens[town.speaking]
	if chat:
		var answers := []
		for a: Dictionary in chat.answers(): answers.append(Ui.button(a.text, _answer.bind(a.i), answers.is_empty(), "", 21, Vector2(150, 60)))
		if answers.is_empty(): answers.append(Ui.button("Görüşürüz", close, true, "", 22, Vector2(210, 60)))
		_words(person.title, "%s · %s · %s" % [person.job, person.town, game.bonds.title(chat.key)], answers); return
	var doing := Folk.doing(person.folk.kind, person.folk.sub, person.activity); var more := game.chatter.left()
	var answers := [Ui.button("Başka ne var?", _more, true, "", 22, Vector2(230, 60))] if more else []
	answers.append(Ui.button("Görüşürüz", close, not more, "", 22, Vector2(210, 60)))
	_words(face, "%s · %s" % [person.town, doing] if face == person.job else "%s · %s · %s" % [person.job, person.town, doing], answers)

## What else they have to say: the next thing on their mind, until they have had enough (chatter.gd).
func _more() -> void: speech = game.residents.more(game.residents.talking, game.freight, game) if speaker.get("kind") == "kisi" else game.chatter.more(game, speaker); SaveGame.store(game); draw_()

## An answer to somebody with a trouble of their own: what it costs is paid in the picking (talk.gd).
func _answer(i: int) -> void:
	var on := chat.pick(i); SaveGame.store(game)
	if not on: close(); return
	speech = chat.line(); draw_()
## A word given to somebody whose place has gone without: crates in their depot by tomorrow evening.
func _promise(id: int) -> void:
	var r: Dictionary = game.residents.PEOPLE[id]; var place: String = game.freight.valley.PLACES[People.HUNGRY[r.key][0]]
	game.bonds.promise(r.key, "erzak", game.day.day * 1440.0 + 1080, place + " deposuna erzak"); speech = "Sözünü yazdım. Yarın akşam sofraya yetişsin."; SaveGame.store(game); draw_()

func _conversation() -> void:
	var people := game.residents
	var id := people.talking
	var title := "Odun payını seç" if id == 0 and game.freight.wood_share == "pending" else "İşleri aç" if id == 0 else "Geçide bak"
	if id >= 2: title = "Kişiler"
	if id == 1 and game.freight.peak.day: title = "Akdağ seferi"
	var key: String = people.PEOPLE[id].key; var answers := [Ui.button(title, _talk_jobs.bind(id), true, "", 22, Vector2(284, 60))]
	if People.HUNGRY.has(key) and game.freight.valley.hungry(People.HUNGRY[key][0]) and game.bonds.word(key).is_empty(): answers.append(Ui.button("Söz, yarın akşama gelir", _promise.bind(id), false, "", 21, Vector2(150, 60)))
	if id >= 2 and (game.chatter.left() or not people.told): answers.append(Ui.button("Başka ne var?", _more, false, "", 21, Vector2(150, 60)))
	answers.append(Ui.button("Görüşürüz", close, false, "", 22, Vector2(210, 60)))
	_words(people.PEOPLE[id].name, "%s · %s · %s" % [people.PEOPLE[id].role, people.PEOPLE[id].home, game.bonds.title(key)], answers)

func _talk_jobs(id: int) -> void:
	game.cinema.bye()
	game.residents.talking = -1
	page = "jobs"
	if id >= 2:
		people_page = id / PAGE_SIZE
		tab = 3
	else:
		tab = 0 if id == 0 else 4 if game.freight.peak.day else 2
	draw_()

const PAGE_SIZE := 3
var people_page := 0
var people_clock := -1

func _turn_people(direction: int) -> void:
	people_page += direction
	draw_()

func _people(at: Vector2) -> void:
	var people := game.residents
	people_clock = floori(game.day.minutes)
	people.update_stops(game.day.minutes,game.freight,game.place(),game.day.day)
	var list: Array = people.roster(game.day.minutes, game.freight); var now := (game.day.day - 1) * 1440.0 + game.day.minutes
	var pages := ceili(float(list.size()) / PAGE_SIZE)
	people_page = clampi(people_page,0,pages-1)
	var first := people_page * PAGE_SIZE
	for i in range(first,mini(first+PAGE_SIZE,list.size())):
		var r: Dictionary = list[i]
		var row := at + Vector2(0,(i-first)*116)
		_card(row,Vector2(916,106))
		_put(Ui.label(r.name+"  ·  "+r.role,23,Ui.INK),row+Vector2(16,9))
		var bond := Ui.label(game.bonds.line(r.key, now), 18, Ui.AMBER if game.bonds.met(r.key) else Ui.FADED); bond.clip_text = true; _put(bond, row + Vector2(16, 42), Vector2(690, 24)) # the ledger: standing, good turns, the word given
		_put(Ui.label("%s · %s · %s" % [r.home, r.status, r.plan],17,Ui.FADED),row+Vector2(16,72))
		var pin := Ui.button("Yol göster",_pin_person.bind(i),true,"",20,Vector2(176,56))
		pin.disabled = r.at == Vector3.INF
		_put(pin,row+Vector2(716,24))
	_put(Ui.label("%d kişi   ·   Sayfa %d / %d" % [list.size(),people_page+1,pages],21,Ui.AMBER),at+Vector2(8,365))
	for i in 2:
		var button := Ui.button("Sonraki" if i else "Önceki",_turn_people.bind(1 if i else -1),false,"",19,Vector2(150,52))
		button.disabled = people_page == pages-1 if i else people_page == 0
		_put(button,at+Vector2(602+162*i,352))
	var tip := "Tanışıklık konuşarak, iyilikle ve tutulan sözle ilerler. Ahbabın olan yerde market fiyatı düşer; tutulmayan söz bunu siler."
	var note_ := Ui.label(tip,19,Ui.FADED)
	note_.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_put(note_,at+Vector2(8,416),Vector2(900,72))

func _pin_person(id: int) -> void:
	var r: Dictionary = game.residents.roster(game.day.minutes, game.freight)[id]
	if r.at == Vector3.INF: return
	game.mark = r.at
	close()
	game.say(r.name + " · Bulunduğu yer işaretlendi", 4)

var valley_offset := 0
var valley_history := false
var valley_revision := -1

func _turn_valley(change: int) -> void:
	valley_offset = maxi(0,valley_offset + change)
	draw_()

func _switch_valley() -> void:
	valley_history = not valley_history
	valley_offset = 0
	draw_()

func _valley_content(o: Vector2) -> void:
	var f := game.freight
	var v := f.valley
	valley_revision = v.revision
	for i in v.PLACES.size():
		var p := o + Vector2(184*i,2)
		_card(p,Vector2(176,94))
		var on := v.connected(i)
		var value := "%d / %d kasa" % [v.stock[i],v.LIMIT] if on else "Hat kapalı"
		var ink := Ui.AMBER if on and v.stock[i] < 2 else Ui.INK if on else Ui.FADED
		_put(Ui.label(v.PLACES[i],21,ink),p+Vector2(14,12))
		_put(Ui.label(value,19,ink),p+Vector2(14,51))
	_put(Ui.label("06.00 üretim     ·     12.00 sevkiyat     ·     18.00 tüketim",20,Ui.FADED),o+Vector2(6,108))
	var entries := v.recent.duplicate()
	if valley_history:
		entries.clear()
		for key in v.first: entries.append({at=v.first[key],text=v.MILESTONES[key]})
		entries.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a.at > b.at)
	var title := "Kalıcı değişiklikler" if valley_history else "Vadi günlüğü"
	_put(Ui.label(title,26,Ui.AMBER),o+Vector2(6,165))
	var toggle := Ui.button("Günlük" if valley_history else "Dönüm noktaları",_switch_valley,false,"",19,Vector2(218,52))
	_put(toggle,o+Vector2(696,153))
	valley_offset = mini(valley_offset,maxi(0,(entries.size()-1)/5*5))
	if not entries:
		var empty := "İlk kararın burada görünecek." if valley_history else "Bir sonraki üretim, sevkiyat veya tüketim burada görünecek."
		_put(Ui.label(empty,20,Ui.FADED),o+Vector2(6,235))
	for i in mini(5,entries.size()-valley_offset):
		var row: Dictionary = entries[i+valley_offset]
		var pos := o+Vector2(6,219+i*42)
		_put(Ui.label(v.stamp(row.at),18,Ui.FADED),pos)
		var item := Ui.label(row.text,19)
		item.clip_text = true
		_put(item,pos+Vector2(190,0),Vector2(716,32))
	_put(Ui.label("Taşınan %d kasa   ·   Karşılanamayan %d kasa" % [v.sent,v.unmet],19,Ui.FADED),o+Vector2(6,454))
	for i in 2:
		var btn := Ui.button("Daha yeni" if not i else "Daha eski",_turn_valley.bind(-5 if not i else 5),false,"",18,Vector2(145,52))
		btn.disabled = valley_offset == 0 if not i else valley_offset+5 >= entries.size()
		_put(btn,o+Vector2(608+156*i,440))

func _jobs() -> void:
	valley_revision = -1
	var f := game.freight
	var names := ["İşler", "Arsalar", "Geçit", "Kişiler"] if f.crossing.available() else ["İşler", "Arsalar"]
	if f.north.cycles and f.peak.market: names.append("Akdağ")
	if f.peak.last: names.append("İskele")
	if f.ferry.rounds: names.append("Tünel")
	names.append("Vadi")
	tab = mini(tab, names.size() - 1)
	var subtitle := note if note else "Kasada %s · %d teslimat" % [Freight.lira(f.money), f.deliveries]
	if tab == names.size()-1:
		f.valley.sync(game.day.day,game.day.minutes,f)
		subtitle = "Gün %d   ·   Öğle sevkiyat kapasitesi %d kasa" % [game.day.day,f.valley.capacity()]
		bulletin_day = game.day.day
	var o := _sheet(980,640,names[tab],subtitle)
	note = ""
	_tabs(o + Vector2(202, -97), names)
	if tab == names.size()-1:
		_valley_content(o)
		return
	if tab == 6: _tunnel(o); return
	if tab == 5: _port(o); return
	if tab == 4: _peak(o); return
	if tab == 3: _people(o); return
	var y := 8.0
	if tab == 2: _crossing(o); return
	if tab: _land(o); return
	for j in ([f.active] if f.active else []) + f.offers:
		var on: bool = j == f.active; _card(o + Vector2(0, y), Vector2(916, 98), on); _pic(Freight.spec(j).icon, o + Vector2(18, y + 25), 48, Ui.AMBER if j.express else Ui.INK); _put(Ui.label("%s → %s" % [j.from.name, j.to.name], 24), o + Vector2(86, y + 14))
		var kind := Freight.spec(j); var more := "%d %s · %s · %s içinde %%20 prim%s" % [j.logs, kind.name, Route.metres(j.distance), Freight.clock(j.par), " · ekspres" if j.express else ""]
		if on and f.logs: more = "Yük %%%d · süre %s / %s" % [roundi(f.condition), Freight.clock(f.elapsed), Freight.clock(j.par)]
		if j.has("tunnel") or j.has("ferry"): more = "%d %s · %s · Sabit ücret" % [j.logs,kind.name,Route.metres(j.distance)]
		if j.has("peak"): more = "Akdağ · %s · 4 kasa · Sabit ücret" % f.peak.ROUTES[f.peak.now]
		if j.has("north"): more = "Karadere · %d %s · %s · Sabit ücret" % [j.logs, kind.name, Route.metres(j.distance)]
		if j.get("crossing", false): more = "Geçit · %d %s · %d/4 kasa teslim" % [j.logs, kind.name, f.crossing.crates]
		var want := "" if on and f.logs else f.wanted(j).replace(" · kıtlık primi %", "kıtlık +%") # under the fare: the line beside it has no room left
		if want: var w := Ui.label(want, 16, Ui.AMBER); w.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(w, o + Vector2(560, y + 64), Vector2(180, 22))
		_put(Ui.label(more, 19, Ui.FADED), o + Vector2(86, y + 52)); _pays(f.quote() if on and f.logs else f.worth(j), o + Vector2(610, y + 31))
		if on: _put(Ui.button("Bırak", func() -> void: _act(f.abandon()); SaveGame.store(game), false, "", 22, Vector2(136, 56), true), o + Vector2(762, y + 21))
		else: var b := Ui.button("Al", func() -> void: var s := f.accept(j); game.mark = Vector3.INF; SaveGame.store(game); close(); game.say(s, 4), true, "", 22, Vector2(136, 56)); b.disabled = not f.active.is_empty(); b.modulate.a = .4 if b.disabled else 1.0; _put(b, o + Vector2(762, y + 21))
		y += 104
	_wood_share(o + Vector2(0, y + 4))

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
	var c := game.camp; var f := game.freight; var o := _sheet(990, 640, "Market", note if note else "Kasada " + Freight.lira(f.money)); note = ""; _tabs(o + Vector2(300, -82), ["Raf", "Araç", "Kamp", "Mutfak", "Gezi"], 100, true)
	# Whose standing makes the price, on a line of its own under the tabs.
	if patron.key: var known: String = Bonds.NAMES[patron.key]; var why := ("%s sana güveniyor · %%%d indirim" if patron.cut >= .1 else "%s ahbabın · %%%d indirim") % [known, roundi(patron.cut * 100)] if patron.cut > 0 else "%s sözünü bekliyor · indirim yok" % known if patron.get("owed", false) else ""; if why: _put(Ui.label(why, 18, Ui.AMBER), o + Vector2(302, -28))
	if tab == 1: _parts(o); return
	if tab == 2: _camp_gear(o); return
	if tab == 3: _galley(o); return
	if tab == 4: _outing(o); return
	tab = 0; var x := 0.0; var y := 8.0; _put(Ui.label("Testere", 24), o + Vector2(0, 236))
	for id in Freight.SHOP:
		if Outfit.model(id) or id in Kitchen.TOOLS or id in Kitchen.FOOD or Leisure.WARES.has(id): continue # camp gear and the kitchen have shelves of their own
		if id == "saw": x = 0; y = 276 # the saw and its fuel stand in a corner of their own
		var own: int = c.bag.count(id) + c.trunk.count(id); var once: bool = id in Freight.ONCE and own > 0
		_ware(id, "sende %d" % own, o + Vector2(x, y), "Var" if once else Freight.lira(f.cost(id)), once or f.money < f.cost(id), func() -> void: _act(f.buy(id, c.bag, c.trunk))); x += 187
	x = 561; _put(Ui.label("Sat", 24), o + Vector2(x, 236))
	for id in Freight.CATCH:
		var n := c.bag.count(id); _ware(id, "%d adet · tanesi %s" % [n, Freight.lira(Freight.CATCH[id])], o + Vector2(x, 276), "Sat · " + Freight.lira(n * Freight.CATCH[id]) if n else "Yok", n == 0, func() -> void: _act(c.sell(f, id))); x += 187
## The shelf of free time (K7): two things for the bag, each with what it is for, and the way to the notebook they fill.
func _outing(o: Vector2) -> void:
	var c := game.camp; var f := game.freight; var i := 0
	for id: String in Leisure.WARES:
		var at := o + Vector2(i * 318, 8); i += 1; var own: bool = c.bag.count(id) + c.trunk.count(id) > 0; var off: bool = own or f.money < f.cost(id)
		_card(at, Vector2(304, 300), own); _pic(Bag.ITEMS[id][2], at + Vector2(118, 26), 68, Ui.AMBER if own else Ui.INK)
		var name_ := Ui.label(Bag.ITEMS[id][0], 23); name_.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(name_, at + Vector2(0, 104), Vector2(304, 30))
		var use := Ui.label(Leisure.WARES[id], 16, Ui.FADED); use.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; use.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; use.vertical_alignment = VERTICAL_ALIGNMENT_TOP; use.clip_text = true; _put(use, at + Vector2(18, 140), Vector2(268, 88))
		var b := Ui.button("Var" if own else Freight.lira(f.cost(id)), func() -> void: _act(f.buy(id, c.bag, c.trunk)), not off, "", 21, Vector2(268, 48)); b.disabled = off; b.modulate.a = .4 if off else 1.0; _put(b, at + Vector2(18, 236))
	var at := o + Vector2(i * 318, 8); _card(at, Vector2(290, 300), true); _pic("book", at + Vector2(111, 26), 68, Ui.AMBER)
	var who := Ui.label("Kamp defteri", 23); who.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(who, at + Vector2(0, 104), Vector2(290, 30))
	var tl := game.leisure.tally().split(" · "); var said := Ui.label("%s · %s\n%s · %s" % [tl[0], tl[1], tl[2], tl[3]], 16, Ui.FADED); said.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; said.vertical_alignment = VERTICAL_ALIGNMENT_TOP; _put(said, at + Vector2(18, 140), Vector2(254, 92))
	_put(Ui.button("Bak", func() -> void: back = "shop"; page = "ways"; leaf = 2; turn = 0; big = -1; draw_(), false, "", 21, Vector2(254, 48)), at + Vector2(18, 236))
	_put(Ui.label("İkisi de çantada durur: çantadan seç, göze kalkar. Hiçbir iş bunları istemez; canın isterse.", 18, Ui.FADED), o + Vector2(2, 478))
## The camp shop (K6): every piece with what it is for. Bought into the truck, set out by hand; what the truck brings
## back is taken at half the price.
func _camp_gear(o: Vector2) -> void:
	var c := game.camp; var f := game.freight; var i := 0
	for id: String in Camping.WARES:
		var w: Array = Camping.WARES[id]; var at := o + Vector2(i % 5 * 187, 8 + i / 5 * 232); i += 1; var own := Camping.count(c, id); var once: bool = id in Freight.ONCE and own > 0; var off: bool = once or f.money < f.cost(id)
		_card(at, Vector2(176, 224)); _pic(Bag.ITEMS[id][2], at + Vector2(66, 24), 44); _put(Ui.label(w[0], 14, Ui.AMBER), at + Vector2(12, 7))
		if own: var have := Ui.label("sende %d" % own, 14, Ui.FADED); have.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(have, at + Vector2(0, 7), Vector2(164, 20))
		var name_ := Ui.label(Bag.ITEMS[id][0], 19); name_.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(name_, at + Vector2(0, 68), Vector2(176, 24))
		var use := Ui.label(w[1], 15, Ui.FADED); use.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; use.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; use.vertical_alignment = VERTICAL_ALIGNMENT_TOP; use.clip_text = true; _put(use, at + Vector2(8, 93), Vector2(160, 50))
		var b := Ui.button("Var" if once else Freight.lira(f.cost(id)), func() -> void: _act(f.buy(id, c.bag, c.trunk)), not off, "", 20, Vector2(152, 42)); b.disabled = off; b.modulate.a = .4 if off else 1.0; _put(b, at + Vector2(12, 146))
		if c.trunk.count(id): var g := Ui.button("Geri ver · " + Freight.lira(Camping.back(id)), func() -> void: _act(Camping.give_back(c, id)), false, "", 15, Vector2(152, 28), true); _put(g, at + Vector2(12, 192))
	# The last place on the shelf is the notebook: who one is by now, and the way to the page.
	var at := o + Vector2(i % 5 * 187, 8 + i / 5 * 232); _card(at, Vector2(176, 224), true); _pic("book", at + Vector2(66, 24), 44, Ui.AMBER); _put(Ui.label("Kamp defteri", 14, Ui.AMBER), at + Vector2(12, 7))
	var who := Ui.label(Camping.who(c), 17); who.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(who, at + Vector2(0, 68), Vector2(176, 24))
	var said := Ui.label("Beş yol: neyin var, neyin eksik.", 15, Ui.FADED); said.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; said.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; said.vertical_alignment = VERTICAL_ALIGNMENT_TOP; said.clip_text = true; _put(said, at + Vector2(8, 93), Vector2(160, 50))
	_put(Ui.button("Bak", func() -> void: back = "shop"; page = "ways"; leaf = 0; draw_(), false, "", 20, Vector2(152, 42)), at + Vector2(12, 146))
	_put(Ui.label("Eşya bagaja konur; eline al, baktığın yere kur. Bagajla geri getirdiğini market yarı fiyatına alır.", 18, Ui.FADED), o + Vector2(2, 478))
## The notebook has four leaves (K7): the ways of camping, the diary, what was watched and found, and the album.
var leaf := 0; var turn := 0; var big := -1 ## which leaf, which page of it, which picture is looked at
func _book(o: Vector2) -> void:
	var cross := body.get_child(body.get_child_count() - 1) as Control
	var b := Ui.button("Geri", func() -> void: page = back; draw_(), false, "", 21, Vector2(104, 54), true); _put(b, cross.position); b.position.x = cross.position.x - 10 - b.size.x
	var names := ["Yollar", "Günlük", "Gözlem", "Albüm", "Birlikte"]
	for i in names.size():
		var t := Ui.button(names[i], func() -> void: leaf = i; turn = 0; big = -1; draw_(), leaf == i, "", 19, Vector2(94, 50))
		for k in ["normal", "hover", "pressed", "disabled", "focus"]: var e := t.get_theme_stylebox(k); e.content_margin_left = 5; e.content_margin_right = 5
		_put(t, o + Vector2(236 + i * 98, -80), Vector2(94, 50))
	if leaf != 4: game.together.seek(false)
	match leaf:
		1: _diary(o)
		2: _seen(o)
		3: _album(o)
		4: _mates(o)
		_: _ways(o)

## Camping together (K8): open the camp, find one on the network or by its code, and see who is here.
var _code := ""
func _company() -> String:
	var t := game.together; var n := t.mates.size()
	return ("Kampın açık · %d arkadaş" % n if n else "Kampın açık") if t.phase == "open" else "Birlikte · %d kişi" % (n + 1) if t.phase == "joined" else "Kampa gidiliyor…" if t.phase == "joining" else "Aynı ağda buluşulur" # short: the leaves' tabs begin beside it
func company() -> void:
	if visible and page == "ways" and leaf == 4 and not get_viewport().gui_get_focus_owner() is LineEdit: draw_()
func _meet(s: String) -> void:
	if s: _say(s)
	draw_()
func _mates(o: Vector2) -> void:
	var t := game.together; t.seek(t.phase == "")
	if t.phase == "joining": _put(Ui.label("Kampa gidiliyor…", 28), o + Vector2(0, 40)); _put(Ui.button("Vazgeç", func() -> void: t.leave(); draw_(), false, "", 22, Vector2(170, 56)), o + Vector2(0, 100)); return
	if t.phase == "":
		_card(o, Vector2(452, 232)); _pic("tent", o + Vector2(20, 20), 40, Ui.AMBER); _put(Ui.label("Kampını aç", 26), o + Vector2(76, 22)); var l := Ui.label("Aynı Wi-Fi ya da birinizin hotspot'u gerekir. Arkadaşın kampı listede görür.", 19, Ui.FADED); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.vertical_alignment = VERTICAL_ALIGNMENT_TOP; l.clip_text = true; _put(l, o + Vector2(20, 72), Vector2(412, 84))
		_put(Ui.button("Kampı aç", func() -> void: _meet(t.open()), true, "", 22, Vector2(200, 56)), o + Vector2(20, 160))
		var r := o + Vector2(474, 0); _card(r, Vector2(452, 232)); _pic("map", r + Vector2(20, 20), 40); _put(Ui.label("Bir kampa katıl", 26), r + Vector2(76, 22)); var w := Ui.label("Arkadaşının ekranındaki kamp kodunu yaz.", 19, Ui.FADED); _put(w, r + Vector2(20, 72))
		var e := LineEdit.new(); e.placeholder_text = "Kamp kodu"; e.text = _code; e.virtual_keyboard_type = LineEdit.KEYBOARD_TYPE_NUMBER; e.max_length = 15; e.add_theme_font_size_override("font_size", 24); e.text_changed.connect(func(s: String) -> void: _code = s); _put(e, r + Vector2(20, 160), Vector2(230, 56))
		_put(Ui.button("Katıl", func() -> void: _meet(t.join(_code)), false, "", 22, Vector2(150, 56)), r + Vector2(262, 160))
		_put(Ui.label("Yakındaki kamplar", 22), o + Vector2(0, 254)); var y := 292.0
		if t.found.is_empty(): _put(Ui.label("Aranıyor… Açık bir kamp bulununca burada görünür.", 19, Ui.FADED), o + Vector2(0, y))
		for ip: String in t.found.keys().slice(0, 3):
			var f: Dictionary = t.found[ip]; var at := o + Vector2(0, y); _card(at, Vector2(926, 64)); _pic("truck", at + Vector2(16, 14), 36); _put(Ui.label("%s · %d kişi" % [Cars.title(f.car), f.n], 22), at + Vector2(66, 8)); _put(Ui.label("Kod " + Together.pretty(f.code), 18, Ui.FADED), at + Vector2(66, 36))
			_put(Ui.button("Katıl", func() -> void: _meet(t.join(ip)), true, "", 21, Vector2(140, 48)), at + Vector2(772, 8)); y += 74
		return
	var mine := t.phase == "open"; var c := Together.code(Together.home()); _card(o, Vector2(926, 112), true); _pic("tent", o + Vector2(20, 34), 44, Ui.AMBER)
	_put(Ui.label("Kamp kodu  " + Together.pretty(c) if mine and c else "Kampın açık" if mine else "Birlikte kamptasınız", 30), o + Vector2(84, 18)); _put(Ui.label(("Arkadaşın bu kodu yazar ya da kampı listede görür" if c else "Wi-Fi ya da hotspot yok · arkadaşın bu kampı bulamaz") if mine else "Ateşler ortak · elindekini ver · herkes yatınca sabah olur", 19, Ui.FADED), o + Vector2(84, 64))
	_put(Ui.button("Kampı kapat" if mine else "Ayrıl", func() -> void: t.leave("Kamp kapandı" if mine else "Kamptan ayrıldın"); draw_(), false, "", 21, Vector2(170, 52)), o + Vector2(738, 30))
	var y := 132.0; var here := game.place(); var rows := [["Sen", Cars.title(game.truck.id), ""]]
	for m: Dictionary in t.mates.values(): var s: Dictionary = t.pose(m) if m.b else {}; rows.append(["Arkadaşın", Cars.title(m.car), "%d m" % roundi(here.distance_to(s.foot if s.flags & Together.FOOT else s.at.origin)) if s else "geliyor…"])
	for r: Array in rows:
		var at := o + Vector2(0, y); _card(at, Vector2(926, 60)); _pic("truck", at + Vector2(16, 12), 36); _put(Ui.label(r[0], 22), at + Vector2(66, 14)); _put(Ui.label(r[1], 20, Ui.FADED), at + Vector2(220, 16)); var d := Ui.label(r[2], 20, Ui.FADED); d.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _put(d, at + Vector2(700, 16), Vector2(206, 28)); y += 68
	if mine: _put(Ui.label("Ateşler ortak · elindekini arkadaşına ver · herkes yatınca sabah olur", 19, Ui.FADED), o + Vector2(2, y + 6))
## Rows and cards of the notebook come in one after the other.
func _enter(n: Control, i: int, from := Vector2(26, 0)) -> void:
	var to := n.position; n.modulate.a = 0; n.position = to + from; var t := n.create_tween().set_parallel(); t.tween_property(n, "modulate:a", 1.0, .22).set_delay(i * .045); t.tween_property(n, "position", to, .34).set_delay(i * .045).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
func _box(at: Vector2, size_: Vector2, on := false) -> Control:
	var row := Control.new(); row.mouse_filter = MOUSE_FILTER_IGNORE; _put(row, at, size_); var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Ui.GLASS, 14, Ui.AMBER if on else Ui.EDGE, 2 if on else 0)); p.mouse_filter = MOUSE_FILTER_IGNORE; row.add_child(p); p.size = size_; return row
func _in(row: Control, n: Control, at: Vector2, size_ := Vector2.ZERO) -> Control: row.add_child(n); n.position = at; n.size = size_ if size_ else n.get_combined_minimum_size(); return n
func _art(name: String, px: float, c := Ui.INK) -> TextureRect: var t := TextureRect.new(); t.texture = Ui.icon(name, int(px * 1.5)); t.modulate = c; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; return t
func _pager(o: Vector2, pages: int) -> void:
	if pages < 2: return
	turn = clampi(turn, 0, pages - 1)
	var a := Ui.button("‹", func() -> void: turn -= 1; draw_(), false, "", 24, Vector2(58, 46), true); a.disabled = turn == 0; a.modulate.a = .35 if turn == 0 else 1.0; _put(a, o + Vector2(770, 498))
	var z := Ui.button("›", func() -> void: turn += 1; draw_(), false, "", 24, Vector2(58, 46), true); z.disabled = turn >= pages - 1; z.modulate.a = .35 if turn >= pages - 1 else 1.0; _put(z, o + Vector2(868, 498))
	var l := Ui.label("%d/%d" % [turn + 1, pages], 18, Ui.FADED); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(l, o + Vector2(828, 498), Vector2(40, 46))
## The diary: what one would tell of a day, newest first. Nobody writes in it but the days themselves.
const MARK := {star = "star", beast = "paw", mushroom = "mushroom", photo = "photo", sight = "view", sleep = "moon", sleephome = "home", fish = "fish", camp = "tent", tarp = "tarp", smoke = "smoked", brewed = "pot", fell = "axe", rain = "keg", wash = "clean"}
func _diary(o: Vector2) -> void:
	var d: Array = game.leisure.diary.duplicate(); d.reverse(); var per := 10
	if d.is_empty(): _put(Ui.label("Günlük boş. Bir yer bul, bir hayvana bak, bir gece dışarıda kal: kendiliğinden dolar.", 20, Ui.FADED), o + Vector2(2, 20)); return
	_pager(o, ceili(d.size() / float(per)))
	_put(Ui.label("Günlüğü günler yazar. Yapılacak iş listesi değildir.", 18, Ui.FADED), o + Vector2(2, 506))
	for i in mini(per, d.size() - turn * per):
		var e: Array = d[turn * per + i]; var row := _box(o + Vector2(0, 2 + i * 49), Vector2(926, 44))
		_in(row, _art(MARK.get(e[2], "book"), 26, Ui.AMBER), Vector2(14, 9), Vector2(26, 26)); _in(row, Ui.label("Gün %d · %s" % [e[0], Leisure.hour(e[1])], 17, Ui.FADED), Vector2(54, 0), Vector2(150, 44)); _in(row, Ui.label(e[3], 20), Vector2(204, 0), Vector2(470, 44)).clip_text = true
		var at := Ui.label(e[4], 17, Ui.FADED); at.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; at.clip_text = true; _in(row, at, Vector2(680, 0), Vector2(230, 44)); _enter(row, i)
## What was watched and found: the animals, the mushrooms, the shapes in the sky. What is not known yet is a question mark.
func _seen(o: Vector2) -> void:
	var l := game.leisure; var i := 0; var k := 0
	_put(Ui.label("Hayvanlar", 20, Ui.AMBER), o + Vector2(2, -2)); _put(Ui.label("Mantarlar", 20, Ui.AMBER), o + Vector2(2, 162)); _put(Ui.label("Takımyıldızlar", 20, Ui.AMBER), o + Vector2(2, 300))
	for id: String in Leisure.ANIMALS:
		var a: Array = Leisure.ANIMALS[id]; var got: bool = l.seen.has(id); var row := _box(o + Vector2(k * 233, 28), Vector2(226, 126), got); k += 1
		_in(row, _art("paw", 30, Ui.AMBER if got else Ui.FADED), Vector2(14, 12), Vector2(30, 30)); _in(row, Ui.label(a[0] if got else "?", 22, Ui.INK if got else Ui.FADED), Vector2(54, 10), Vector2(160, 30))
		var t := Ui.label(a[1] if got else "Dürbünle bakınca yazılır.", 14, Ui.FADED); t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; t.vertical_alignment = VERTICAL_ALIGNMENT_TOP; t.clip_text = true; _in(row, t, Vector2(14, 44), Vector2(200, 58))
		if got: var n := Ui.label("Gün %d · %d kez" % [l.seen[id][0], l.seen[id][1]], 14, Ui.AMBER); _in(row, n, Vector2(14, 102), Vector2(200, 20))
		_enter(row, i, Vector2(0, 18)); i += 1
	k = 0
	for id: String in Leisure.MUSHROOMS:
		var m: Array = Leisure.MUSHROOMS[id]; var got: bool = l.found.has(id); var row := _box(o + Vector2(k * 311, 192), Vector2(304, 100), got); k += 1
		_in(row, _art("mushroom", 30, (Ui.AMBER if m[1] else StoryHud.OPEN) if got else Ui.FADED), Vector2(14, 12), Vector2(30, 30)); _in(row, Ui.label(m[0] if got else "?", 22, Ui.INK if got else Ui.FADED), Vector2(54, 10), Vector2(150, 30))
		if got: var n := Ui.label(("yenir · %d" % l.found[id]) if m[1] else "zehirli", 15, Ui.AMBER if m[1] else StoryHud.OPEN); n.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; _in(row, n, Vector2(190, 12), Vector2(100, 26))
		var t := Ui.label(m[2] if got else "Ağaç diplerine ve çayıra bak.", 14, Ui.FADED); t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; t.vertical_alignment = VERTICAL_ALIGNMENT_TOP; t.clip_text = true; _in(row, t, Vector2(14, 48), Vector2(276, 46))
		_enter(row, i, Vector2(0, 18)); i += 1
	k = 0
	for c: Dictionary in Leisure.SKY:
		var got: bool = l.sky.has(c.id); var row := _box(o + Vector2(k * 133, 330), Vector2(126, 150), got); k += 1
		var fig := Control.new(); fig.mouse_filter = MOUSE_FILTER_IGNORE; _in(row, fig, Vector2(13, 10), Vector2(100, 92))
		fig.draw.connect(func() -> void:
			if not got: Ui.write(fig, Vector2(50, 46), "?", 40, Ui.FADED); return
			var pts := []; for s: Array in c.stars: pts.append(Vector2(50 + s[0] * 4.2, 46 - s[1] * 4.2))
			for a: Array in c.lines: fig.draw_line(pts[a[0]], pts[a[1]], Color(Ui.INK, .55), 1.4, true)
			for j in pts.size(): fig.draw_circle(pts[j], 1.6 + 1.6 * c.stars[j][2], Ui.AMBER))
		var n := Ui.label(c.name if got else "?", 18, Ui.INK if got else Ui.FADED); n.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _in(row, n, Vector2(0, 104), Vector2(126, 24))
		if got: var dd := Ui.label("Gün %d" % l.sky[c.id], 14, Ui.AMBER); dd.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _in(row, dd, Vector2(0, 126), Vector2(126, 20))
		_enter(row, i, Vector2(0, 18)); i += 1
	_put(Ui.label("Açık bir gecede başını göğe kaldır: gözün durduğu şekil kendini çizer.", 18, Ui.FADED), o + Vector2(2, 506))
## The album: the pictures the camera took, newest first; a tap looks at one closely.
func _shot(p: Dictionary) -> Texture2D:
	var path := Leisure.ALBUM + str(p.file); if not FileAccess.file_exists(path): return null
	var img := Image.load_from_file(path); return ImageTexture.create_from_image(img) if img else null
func _album(o: Vector2) -> void:
	var l := game.leisure; var d: Array = l.photos.duplicate(); d.reverse(); var per := 8
	if d.is_empty(): _put(Ui.label("Albüm boş. Marketten bir fotoğraf makinesi al, çantandan eline al, beğendiğin yeri çek.", 20, Ui.FADED), o + Vector2(2, 20)); return
	if big >= 0 and big < d.size():
		var p: Dictionary = d[big]; var row := _box(o + Vector2(63, 0), Vector2(800, 440), true); var pic := TextureRect.new(); pic.texture = _shot(p); pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; pic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; pic.clip_contents = true; pic.mouse_filter = MOUSE_FILTER_IGNORE; _in(row, pic, Vector2(8, 8), Vector2(784, 372))
		_in(row, Ui.label(l.caption(p), 21), Vector2(18, 386), Vector2(560, 28)); _in(row, Ui.label(p.air + (" · " + Leisure.ANIMALS[p.of][0] if p.of else ""), 17, Ui.FADED), Vector2(18, 412), Vector2(560, 22))
		row.pivot_offset = Vector2(400, 220); row.scale = Vector2(.94, .94); row.modulate.a = 0; var t := row.create_tween().set_parallel(); t.tween_property(row, "scale", Vector2.ONE, .3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); t.tween_property(row, "modulate:a", 1.0, .18)
		_put(Ui.button("Albüme dön", func() -> void: big = -1; draw_(), false, "", 20, Vector2(170, 50)), o + Vector2(63, 452))
		_put(Ui.button("Sil", func() -> void: var gone: Dictionary = l.photos[l.photos.size() - 1 - big]; l.photos.erase(gone); DirAccess.remove_absolute(Leisure.ALBUM + str(gone.file)); big = -1; draw_(), false, "", 20, Vector2(110, 50), true), o + Vector2(753, 452))
		return
	_pager(o, ceili(d.size() / float(per)))
	_put(Ui.label("%d/%d kare. Dolunca en eskisi yerini yenisine bırakır." % [d.size(), Leisure.KEPT], 18, Ui.FADED), o + Vector2(2, 506))
	for i in mini(per, d.size() - turn * per):
		var at := turn * per + i; var p: Dictionary = d[at]; var row := _box(o + Vector2(i % 4 * 233, 4 + i / 4 * 244), Vector2(226, 232))
		var pic := TextureRect.new(); pic.texture = _shot(p); pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; pic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; pic.clip_contents = true; pic.mouse_filter = MOUSE_FILTER_IGNORE; _in(row, pic, Vector2(8, 8), Vector2(210, 130))
		var name_ := Ui.label(p.place, 18); name_.clip_text = true; _in(row, name_, Vector2(12, 142), Vector2(202, 26)); _in(row, Ui.label("Gün %d · %s" % [p.day, Leisure.hour(p.minutes)], 15, Ui.FADED), Vector2(12, 166), Vector2(202, 22))
		var bt := Ui.button("Bak", func() -> void: big = at; draw_(), false, "", 17, Vector2(202, 32), true); _in(row, bt, Vector2(12, 192), Vector2(202, 32)); _enter(row, i, Vector2(0, 18))
func _camper() -> String: var c := game.camp; return "%s · %d/%d yol açık" % [Camping.who(c), Camping.state(c).filter(func(w: Dictionary) -> bool: return w.open).size(), Camping.WAYS.size()]
## The camp notebook (K6), a page of its own reached from the bag and from the camp shelf: the five ways, what of each
## is had, and what the rest would cost. Nothing here is a task: it only shows where one stands. The rows come in one
## after the other; "Geri" leads back to where one came from.
func _ways(o: Vector2) -> void:
	var c := game.camp; var st := Camping.state(c)
	_put(Ui.label("Hiçbiri zorunlu değil. Üstteki yol alttakini kapatmaz: karavanın olsa da çadır kurulur.", 18, Ui.FADED), o + Vector2(2, 506))
	for i in st.size():
		var w: Dictionary = Camping.WAYS[i]; var s: Dictionary = st[i]; var row := Control.new(); row.mouse_filter = MOUSE_FILTER_IGNORE; _put(row, o + Vector2(0, 2 + i * 100), Vector2(926, 94))
		var add := func(n: Control, at: Vector2, size_ := Vector2.ZERO) -> void: row.add_child(n); n.position = at; n.size = size_ if size_ else n.get_combined_minimum_size()
		var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.box(Ui.GLASS, 14, Ui.AMBER if s.open else Ui.EDGE, 2 if s.open else 0)); p.mouse_filter = MOUSE_FILTER_IGNORE; add.call(p, Vector2.ZERO, Vector2(926, 94))
		var pic := TextureRect.new(); pic.texture = Ui.icon(w.icon, 66); pic.modulate = Ui.AMBER if s.open else Ui.INK; pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; pic.mouse_filter = MOUSE_FILTER_IGNORE; add.call(pic, Vector2(22, 25), Vector2(44, 44))
		add.call(Ui.label(w.name, 23), Vector2(88, 6)); add.call(Ui.label(w.line, 17, Ui.FADED), Vector2(88, 36))
		var x := 88.0
		for k in w.marks.size(): # what it is made of: a tick by what is had
			if s.got[k]: var t := TextureRect.new(); t.texture = Ui.icon("tick", 24); t.modulate = Ui.AMBER; t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.mouse_filter = MOUSE_FILTER_IGNORE; add.call(t, Vector2(x, 66), Vector2(16, 16)); x += 20
			var l := Ui.label(w.marks[k][0], 17, Ui.INK if s.got[k] else Ui.FADED); add.call(l, Vector2(x, 61)); x += l.size.x + 18
		var side := Ui.label("Açık" if s.open else Freight.lira(s.left), 23, Ui.AMBER if s.open else Ui.INK); side.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; add.call(side, Vector2(706, 14), Vector2(200, 32))
		var under := Ui.label("%d/%d" % [s.n, w.marks.size()] if s.open else "eksik %d/%d" % [w.marks.size() - s.n, w.marks.size()], 17, Ui.FADED); under.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; add.call(under, Vector2(706, 48), Vector2(200, 24))
		var to: float = row.position.x; row.modulate.a = 0; row.position.x = to + 26; var t := row.create_tween().set_parallel(); t.tween_property(row, "modulate:a", 1.0, .22).set_delay(i * .055); t.tween_property(row, "position:x", to, .34).set_delay(i * .055).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		if s.open: pic.pivot_offset = Vector2(22, 22); pic.scale = Vector2(.6, .6); t.tween_property(pic, "scale", Vector2.ONE, .42).set_delay(.12 + i * .055).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
## The kitchen: seven things bought once, and what goes into them. All of it rides in a box in the truck.
func _galley(o: Vector2) -> void:
	var c := game.camp; var f := game.freight; var i := 0
	for id: String in Kitchen.TOOLS + Kitchen.FOOD:
		var own := c.galley.count(id); var once: bool = id in Freight.ONCE and own > 0; var at := o + Vector2(i % 7 * 133, 8 + i / 7 * 216); i += 1
		_ware(id, "sende %d" % own, at, "Var" if once else Freight.lira(f.cost(id)), once or f.money < f.cost(id), func() -> void: _act(f.buy(id, c.bag, c.trunk, c.galley)), 125)
	_put(Ui.label("Mutfak kutusu araçta durur. Yanan ocağa ya da ateşe bakıp “Pişir” de; hiçbiri zorunlu değil.", 19, Ui.FADED), o + Vector2(2, 446))
## What makes the truck better: a line each, fitted at once.
func _parts(o: Vector2) -> void:
	var f := game.freight; var y := 8.0
	for id in Freight.GEAR:
		var g: Array = Freight.GEAR[id]; var has: bool = f.gear.has(id); _card(o + Vector2(0, y), Vector2(926, 98), has); _pic(g[3], o + Vector2(18, y + 25), 48, Ui.AMBER if has else Ui.INK); _put(Ui.label(g[0], 24), o + Vector2(86, y + 14)); _put(Ui.label(g[1], 19, Ui.FADED), o + Vector2(86, y + 52))
		var b := Ui.button("Takılı" if has else Freight.lira(g[2]), func() -> void: _act(f.upgrade(id)), not has and f.money >= g[2], "", 22, Vector2(172, 56)); b.disabled = has or f.money < g[2]; b.modulate.a = .4 if b.disabled else 1.0; _put(b, o + Vector2(736, y + 21)); y += 110
func _ware(id: String, more: String, at: Vector2, price: String, off: bool, act: Callable, wide := 176.0) -> void:
	_card(at, Vector2(wide, 204)); _pic(Bag.ITEMS[id][2], at + Vector2(wide / 2 - 24, 14), 48)
	for t in [[Bag.ITEMS[id][0], 19 if wide > 150 else 17, Ui.INK, 68], [more, 15, Ui.FADED, 94]]: var w := Ui.label(t[0], t[1], t[2]); w.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _put(w, at + Vector2(0, t[3]), Vector2(wide, 26))
	var b := Ui.button(price, act, not off, "", 20 if wide > 150 else 18, Vector2(wide - 24, 56)); b.disabled = off; b.modulate.a = .4 if off else 1.0; _put(b, at + Vector2(12, 136))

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
	if visible and page == "jobs":
		if tab == 3 and people_clock != floori(game.day.minutes): draw_()
		elif valley_revision >= 0 and (valley_revision != game.freight.valley.revision or bulletin_day != game.day.day): draw_()
		elif valley_revision < 0 and tab in [4,5] and bulletin_day != game.day.day: draw_()
	if not visible or not live or Engine.get_process_frames() % 6: return
	var t := game.truck; var l := []
	for i in [1, 0, 3, 2]: l.append("%s   %.1f psi   %d °C   ezilme %d mm   yük %.1f kN   kayma %%%d" % [["Ön sağ", "Ön sol", "Arka sağ", "Arka sol"][i], t.tyre.psi[i], roundi(t.tyre.heat[i]), roundi(t.tyre.squash[i] * 1000), t.load_[i] / 1000, roundi(absf(t.lab.slip[i ^ 1]) * 100)])
	live.text = "\n".join(l)

static func part(h: float) -> Array:
	return ["Gece", "moon"] if h < 5 or h >= 21 else ["Şafak", "dusk"] if h < 7 else ["Sabah", "sun"] if h < 11.5 else ["Öğle", "sun"] if h < 16 else ["Akşamüstü", "sun"] if h < 18.5 else ["Gün batımı", "dusk"] if h < 20.25 else ["Alacakaranlık", "dusk"]
func _sleep() -> void:
	var d := game.day; var o := _sheet(720, 430, "Evinde uyu" if tent.has("look") else "Barınakta uyu" if tent.get("id", "") == "shelter" else "Karavanda uyu" if tent.get("id", "") == "berth" else "Tavan çadırında uyu" if tent.get("id", "") in ["roost", "camper"] else "Çadırda uyu", "Şu an: Gün %d · %02d:%02d · %s" % [d.day, int(d.minutes) / 60, int(d.minutes) % 60, part(d.minutes / 60)[0]]); var gone := hours * 60 if hours else until * 60 - d.minutes
	if gone <= 15: gone += 1440
	var m := fmod(d.minutes + gone, 1440); var p := part(m / 60); var t := TextureRect.new(); t.texture = Ui.icon(p[1], 80); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; _put(t, o + Vector2(0, 8), Vector2(56, 56)); _put(Ui.label("%02d:%02d" % [int(m) / 60, int(m) % 60], 40), o + Vector2(74, -2)); var n := Ui.label("%s · %d saat uyku" % [p[0], roundi(gone / 60)], 20, Ui.FADED); _put(n, o + Vector2(76, 48)); var x := 0.0
	for r in [[7, "Sabah 07:00"], [12, "Öğle 12:00"], [19, "Akşam 19:00"], [23, "Gece 23:00"]]: _put(Ui.button(r[1], func() -> void: hours = 0; until = r[0]; draw_(), hours == 0 and until == r[0], "", 18, Vector2(156, 54)), o + Vector2(x, 96)); x += 166
	_put(Ui.label("Uyku süresi", 21), o + Vector2(0, 170)); _put(Ui.slider(clampf(roundf(gone / 60), 1, 23), 1, 23, 1, func(v: float) -> void: hours = v; n.text = "%d saat uyku" % v, 470), o + Vector2(180, 156)).drag_ended.connect(func(_c: bool) -> void: draw_())
	_put(Ui.button("Uyu", rest, true, "moon", 26, Vector2(200, 62)), o + Vector2(456, 236)); _put(Ui.button("Vazgeç", close, false, "", 24, Vector2(160, 62)), o + Vector2(282, 236))

## A night together (K8): everybody asked for it, and it passes for all at once.
func nap(t: Dictionary, h: float) -> void:
	if asleep: return
	tent = t; hours = h; until = 0.0; page = "sleep"; visible = true; hud.visible = false; hud.let_go()
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	rest(true)
func rest(all := false) -> void:
	if asleep: return
	if not all and game.together.lie(tent, until, hours): close(); game.say("Arkadaşın da yatınca sabah olur", 4); return
	asleep = true; words.text = "Uyunuyor…"; var t := create_tween(); t.tween_property(veil, "modulate:a", 1.0, .7); await t.finished
	var v := game.freight.valley
	v.sync(game.day.day,game.day.minutes,game.freight)
	var before := v.runs
	var h := game.camp.sleep(game.day,tent,until,hours)
	v.sync(game.day.day,game.day.minutes,game.freight)
	words.text = "%s\n%d saat uyudun" % [v.stamp(v.minute),roundi(h)]
	SaveGame.store(game)
	for c in body.get_children(): body.remove_child(c); c.queue_free()
	await get_tree().create_timer(1.3).timeout; game.day.wake(); t = create_tween(); t.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT); t.tween_property(veil, "modulate:a", 0.0, 2.4); await t.finished; asleep = false; close()
	if v.runs > before and v.recent: game.say(v.recent[0].text,5)

func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close.call_deferred()
func _unhandled_key_input(e: InputEvent) -> void: if visible and e.is_action_pressed("ui_cancel"): close(); get_viewport().set_input_as_handled()
