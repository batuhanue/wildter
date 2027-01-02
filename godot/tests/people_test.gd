extends Node
## Adım 3 · İnsanlar, in the world: the two women who have a trouble of their own (Feride at Karadere, Seher at
## Gölhisar), every way each trouble can go, the ledger behind talk and prices, the talk by the fire, and the save.
## godot --headless --path godot --fixed-fps 60 res://tests/people_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var sheet: Sheet; var tr: Troubles; var b: Bonds; var th: Things
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func at(x: float, z: float, yaw := 0.0) -> void: g.leave_walk(); g.stand(Vector3(x, World.height(x, z) + .08, z), yaw); await wait(14)
func clock(day: int, minutes: float) -> void: g.day.day = day; g.day.minutes = minutes
func now() -> float: return (g.day.day - 1) * 1440.0 + g.day.minutes
func buttons() -> Array:
	var out := []
	for c in sheet.body.get_children(): if c is Button and c.visible and c.text != "": out.append(c.text)
	return out
func talk(id: int) -> String: sheet.close(); sheet.open("neighbor", {citizen = id}); return sheet.speech
func answer(text: String) -> void:
	var a: Array = sheet.chat.answers().filter(func(o: Dictionary) -> bool: return o.text.begins_with(text))
	check("cevap var: " + text, a.size() == 1); if a: sheet._answer(a[0].i)
func news(text: String) -> Dictionary:
	for e: Dictionary in g.story.news: if e.text == text: return e
	return {}
## What the axe does to the pine (camp.gd): each bough off, then the bare trunk falls into logs.
func limb() -> void:
	var t: Dictionary = tr._pine()[0]
	for bough: Dictionary in th.boughs(t): th.take(bough)
	th.take(t); for l in Things.logs(t): th.put(l)
func near(id: String, p: Vector2, r: float) -> Array: return th.placed.filter(func(s: Dictionary) -> bool: return s.id == id and Vector2(s.x - p.x, s.z - p.y).length() < r)
## The trouble as it stood on day one, for the next way through it.
func again_road() -> void:
	tr._carry_off(); if tr.bench: th.take(tr.bench); tr.bench = {}
	tr.laid = false; tr.road = 0; tr.road_seen = false; tr.road_at = -1.0; tr.gift = ""; tr.plate = 0; tr.road_told = false; tr.setup(g); b.who.erase("feride"); g.story.news.clear()
func again_lamp() -> void:
	tr.lamp = 0; tr.lamp_at = -1.0; tr.arrives = -1.0; tr.hung_at = -1.0; tr.lit_by = ""; tr.fish = 0; tr.lamp_told = false; tr.post.lit = false; b.who.erase("seher"); g.story.news.clear(); g.camp.hand = {}

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; await wait(5)
	for o in main.find_children("*", "", true, false):
		if o is Menu: o.close()
		if o is Sheet: sheet = o
	await wait(40); tr = g.troubles; b = g.bonds; th = g.camp.things; var town := g.residents.town; var s := g.story; var lights := main.find_children("*", "Light3D", true, false).size()

	# Who they are and where they stand.
	var fe = town.citizens[481]; var se = town.citizens[507]
	check("Feride, kamp şefi, Karadere", fe.title == "Feride" and fe.job == "Kamp şefi" and fe.town == "Karadere"); check("Seher, iskele sorumlusu, Gölhisar", se.title == "Seher" and se.job == "İskele sorumlusu" and se.town == "Gölhisar")
	fe.evaluate(600); se.evaluate(600); check("gündüz iş başında", fe.activity == "İş başında" and fe.point.distance_to(Bonds.PLACE.feride) < 6 and se.activity == "İş başında" and se.point.distance_to(Bonds.PLACE.seher) < 6)
	fe.evaluate(1320); se.evaluate(200); check("gece evde", fe.activity == "Evde" and se.activity == "Evde")
	for key: String in Troubles.LEADS: check("nüfus kaydı: " + key, Population_.LEADS[Troubles.LEADS[key]].key == key)
	var list: Array = g.residents.roster(600, g.freight); check("on dört kişi", list.size() == 14 and list[12].key == "feride" and list[13].key == "seher" and list[12].at != Vector3.INF and list[13].plan.begins_with("05.30–21.30"))
	check("gece yol gösterilmez", g.residents.roster(200, g.freight)[13].at == Vector3.INF)

	# The world as it stands on day one: a pine across the ridge path, a dark lamp post above the water.
	check("çam patikada yatıyor", tr.laid and tr._pine().size() == 1 and th.boughs(tr._pine()[0]).size() == 6 and near("tree_stump", Troubles.PINE, 12).is_empty())
	var trunk: Dictionary = tr._pine()[0]; check("gövde patikanın tam üstünde", Vector2(trunk.x - Troubles.PINE.x, trunk.z - Troubles.PINE.y).length() < .2 and trunk.w > 5)
	check("fener direği kıyıda, sönük", near("lantern_post", Troubles.POST, 1).size() == 1 and tr.post.has("world") and Things.kind(tr.post) == "lamp" and not tr.post.lit and World.kind(Troubles.POST.x, Troubles.POST.y) != 6)
	check("dünyanın eşyası kayda girmez", not JSON.stringify(th.snapshot()).contains("lantern_post")); tr.setup(g); check("ikinci kez kurulmaz", tr._pine().size() == 1 and near("lantern_post", Troubles.POST, 1).size() == 1)
	check("zincir sürerken haritada yok", tr.marks().is_empty()); s.roam = true; s.release()
	var marks := tr.marks(); check("iki dert haritada bekler", marks.size() == 2 and marks.all(func(m: Array) -> bool: return m[0] == "stranger") and marks[0][3] == "Feride · Kamp şefi" and marks[1][3] == "Seher · İskele sorumlusu")
	for o in main.find_children("*", "", true, false): if o is BigMap: check("büyük harita da gösterir", o.list().any(func(m: Array) -> bool: return m.size() > 3 and m[3] is String and m[3] == "Feride · Kamp şefi"))

	# Feride, the way of a word given and kept.
	clock(2, 600); await at(-12.5, 519.5); await wait(30); check("adı olan kalabalıkta dışarıda kalmaz", town.live.has(481))
	check("kendini tanıtır", talk(481).begins_with("Sen Çamlıgöl’den gelen sürücü") and sheet.visible and sheet.page == "neighbor" and sheet.chat != null and buttons() == ["Devam"]); check("deftere girer", b.met("feride") and b.title("feride") == "Tanış")
	sheet._answer(-1); check("derdini anlatır", sheet.speech.begins_with("Sırt patikasına") and buttons().size() == 3 and tr.road == 0)
	answer("Söz"); check("söz yazılır", tr.road == 1 and b.word("feride").id == "patika" and b.word("feride").due == 2 * 1440.0 + 1200 and sheet.speech.begins_with("Sözünü deftere") and buttons() == ["Görüşürüz"])
	check("haber düşer", news("Sırt patikası").get("kind", "") == "offer"); sheet.close(); check("konuşma kapanır", town.speaking == -1 and sheet.chat == null and not sheet.visible)
	marks = tr.marks(); check("artık çam işaretli", marks.any(func(m: Array) -> bool: return m[3] == "Sırt patikası · devrilen çam") and not marks.any(func(m: Array) -> bool: return m[3].begins_with("Feride")))
	check("ikinci kez söz istenmez", talk(481).begins_with("Çam hâlâ") and buttons() == ["Uğraşıyorum"]); answer("Uğraşıyorum"); check("uğraşıyorum der, kapanır", not sheet.visible)
	await at(Troubles.PINE.x + 2, Troubles.PINE.y + 2); tr.tick(); check("çamı görür", tr.road_seen and tr.road == 1)
	clock(5, 700); tr.tick(); check("başındayken ekip gelmez", tr.road == 1 and tr._pine().size() == 1); clock(2, 660); b.of("feride").word.late = false
	limb(); check("gövde kütük oldu", tr._pine().is_empty() and near("fallen_log", Troubles.PINE, 7).size() == 3); g._people()
	check("patika açıldı, söz tutuldu", tr.road == 3 and "patika" in b.of("feride").deeds and b.of("feride").kept == 1 and b.word("feride").is_empty() and news("Sırt patikası açıldı").get("note", "").begins_with("Sözünü tuttun"))
	check("ateş başına yazıldı", g.hearth.log.any(func(e: Array) -> bool: return e[1] == "patika") and g.hearth.log.any(func(e: Array) -> bool: return e[1] == "tutuldu" and e[2] == "Feride"))
	check("ahbap oldu", b.score("feride") == 6 and b.title("feride") == "Ahbap")
	await at(-12.5, 519.5); await wait(20); check("ne olsun diye sorar", talk(481).begins_with("Patika açılmış") and buttons() == ["Ocağa gitsin", "Bank olsun"])
	answer("Bank"); check("bank çakılır", tr.road == 4 and tr.gift == "bench" and near("bench", Troubles.HEAD, 1).size() == 1 and tr.bench.has("world") and sheet.speech.begins_with("Bekir bugün"))
	check("kütükler yoldan kalkar", near("fallen_log", Troubles.PINE, 7).is_empty() and near("bough_fir", Troubles.PINE, 7).is_empty()); check("patika başı haritada", tr.marks().any(func(m: Array) -> bool: return m[0] == "camp" and m[3] == "Patika başı"))
	check("sonra bankı konuşur", talk(481).begins_with("Banka sabah")); sheet.close()

	# The ledger is read by the shop next door and by the people page.
	var shop := Vector2(-77, 435); var f := g.freight; f.money = 1000; sheet.open("shop", {shop = shop}); check("ahbabın dükkânı yüzde beş indirir", is_equal_approx(f.cut, .05) and f.cost("axe") == 171 and sheet.patron.key == "feride")
	f.buy("nails", g.camp.bag, g.camp.trunk); check("indirimli ödenir", f.money == 1000 - f.cost("nails") and f.cost("nails") == 24); sheet.close(); check("dükkândan çıkınca liste fiyatı", f.cut == 0.0 and f.cost("axe") == Freight.SHOP.axe)
	sheet.open("shop", {shop = Vector2(640, -309)}); check("tanıdığı olmayan dükkân indirmez", f.cut == 0.0); sheet.close(); sheet.open("shop", {}); check("yeri bilinmeyen dükkân da", f.cut == 0.0); sheet.close()
	b.spoke("feride", 3); b.spoke("feride", 4); check("üç gün konuşunca güvenilen", b.score("feride") == 8 and b.title("feride") == "Güvenilen"); sheet.open("shop", {shop = shop}); check("güvenilene yüzde on", is_equal_approx(f.cut, .10) and f.cost("axe") == 162); sheet.close()
	sheet.open("jobs", {}); sheet.tab = 3; sheet.people_page = 4; sheet.draw_(); var labels: Array = sheet.body.get_children().filter(func(c: Node) -> bool: return c is Label).map(func(c: Label) -> String: return c.text)
	check("kişiler sayfasında defter satırı", labels.any(func(t: String) -> bool: return t.begins_with("Feride")) and labels.any(func(t: String) -> bool: return t.begins_with("Güvenilen · 1 iyilik · 1 söz tutuldu")) and labels.any(func(t: String) -> bool: return t.begins_with("14 kişi")))
	g.mark = Vector3.INF; sheet._pin_person(12); check("yol göster Feride'ye götürür", g.mark != Vector3.INF and Vector2(g.mark.x, g.mark.z).distance_to(fe.point) < 1); sheet.close()
	var money := f.money; g.mark = Vector3.INF; check("güvenilene bir yer söyler", talk(481).begins_with("Sana bir yer") and b.of("feride").tip and (g.mark != Vector3.INF or f.money == money + 120)); check("bir kez söyler", talk(481).begins_with("Banka sabah")); sheet.close()

	# Feride, the other thanks: the wood goes to the camp's pot.
	again_road(); check("çam yine yatıyor", tr._pine().size() == 1 and tr.road == 0); limb(); clock(6, 1100); g._people(); check("sormadan da açılır", tr.road == 3 and b.of("feride").kept == 0 and "patika" in b.of("feride").deeds)
	check("tanışmadan açana da teşekkür eder", talk(481).begins_with("Sen Çamlıgöl’den gelen sürücü")); sheet._answer(-1); check("sonra sorar", sheet.speech.begins_with("Patika açılmış")); answer("Ocağa")
	check("odun ocağa gider", tr.road == 4 and tr.gift == "meal" and tr.bench.is_empty() and near("fallen_log", Troubles.PINE, 7).is_empty() and sheet.speech.begins_with("Akşam altıyla"))
	g.camp.needs.hunger = 20; check("akşam tabağı hazır", talk(481).begins_with("Kazan ocakta")); answer("Eline"); check("sıcak yemek doyurur", is_equal_approx(g.camp.needs.hunger, 65) and tr.plate == 6 and sheet.speech.begins_with("Afiyet"))
	check("günde bir tabak", talk(481).begins_with("Akşam altıda")); clock(7, 700); check("gündüz kazan yok", talk(481).begins_with("Akşam altıda")); clock(7, 1100); check("ertesi akşam yine var", talk(481).begins_with("Kazan ocakta")); sheet.close()

	# Feride, the word not kept: the valley does not wait, the sawyers open the path, and the ledger remembers.
	again_road(); clock(10, 600); talk(481); sheet._answer(-1); answer("Söz"); sheet.close(); check("söz yarın akşama", b.word("feride").due == 10 * 1440.0 + 1200)
	clock(11, 1201); g._people(); check("vakti geçince haber gelir", b.owes("feride") and news("Feride sözünü bekliyor").get("kind", "") == "offer" and tr.road == 1); check("geç kalana gün sordurmaz", talk(481).begins_with("Yarın akşam demiştin") and buttons() == ["Görüşürüz"]); sheet.close()
	sheet.open("shop", {shop = shop}); check("söz borcu indirimi siler", f.cut == 0.0 and sheet.patron.get("owed", false)); sheet.close()
	clock(13, 601); g._people(); check("üç gün sonra ekip açar", tr.road == 5 and tr._pine().is_empty() and near("fallen_log", Troubles.PINE, 7).is_empty() and b.word("feride").id == "borc" and b.owes("feride"))
	check("sitem eder", talk(481).begins_with("Çamı testereciler kaldırdı. Sen söz") and tr.road_told); check("bir kez eder", talk(481).begins_with("Ekip kesimde")); sheet.close()
	f.valley.arrived.append([2, 2, true]); g._people(); check("kıtlıkta getirilen erzak borcu unutturur", not b.owes("feride") and "erzak13" in b.of("feride").deeds and "erzak13" in b.of("yusuf").deeds and f.valley.arrived.is_empty())
	check("ateş başı erzakı bilir", g.hearth.log.any(func(e: Array) -> bool: return e[1] == "erzak" and e[2] == "Karadere"))
	# Feride, "not now": nothing is owed, the sawyers do it, she only says so.
	again_road(); clock(20, 600); talk(481); sheet._answer(-1); answer("Şimdi olmaz"); sheet.close(); clock(23, 601); g._people(); check("söz vermeyene sitem yok", tr.road == 5 and not b.owes("feride") and talk(481) == "Çamı testereciler dönünce kaldırdı. Patika açık artık."); sheet.close()

	# Seher: her own lamp given in the talk, then lit at dusk at the post.
	clock(30, 600); await at(887.5, 107.0); await wait(30); check("Seher de kalabalıkta kalmaz", town.live.has(507)); f.money = 500; g.camp.hand = {id = "oil_lantern", lit = false, turn = 0.0}
	check("kendini tanıtır", talk(507).begins_with("Buraya yabancı araç")); sheet._answer(-1); check("derdini anlatır", sheet.speech.begins_with("Kıyı fenerimiz söndü") and buttons().size() == 4 and buttons()[0] == "Benim fenerimi as")
	answer("Benim fenerimi"); check("fener direğe asılır", tr.lamp == 2 and g.camp.hand.is_empty() and "fener" in b.of("seher").deeds and tr.hung_at == now() and sheet.speech.begins_with("Ellerine sağlık")); sheet.close()
	check("gündüz yakılmaz", tr.prompt(tr.post).e == "" and tr.use(tr.post) == "Akşam hava kararırken yakılır" and tr.lamp == 2 and talk(507).begins_with("Fener direkte")); sheet.close()
	clock(30, 1130); check("akşam yakmaya çağırır", talk(507).begins_with("Hava kararıyor")); sheet.close()
	await at(Troubles.POST.x - 1.7, Troubles.POST.y); var to := Vector3(tr.post.x, tr.post.y + 1.5, tr.post.z) - g.walker.eye(); g.yaw = atan2(to.x, to.z); g.pitch = atan2(to.y, Vector2(to.x, to.z).length()); g.eye_next = g.walker.eye(); g._aim()
	check("direğe bakınca Yak der: %s" % g.aim, g.aim.get("kind", "") == "lamp" and g.aim.get("e", "") == "Yak" and g.aim.get("name", "") == "Kıyı feneri"); g.press("act")
	check("fener yanar", tr.lamp == 3 and tr.lit_by == "player" and tr.post.lit and "isik" in b.of("seher").deeds and news("Kıyı feneri yanıyor").size() > 0)
	await wait(20); check("ışık sayısı değişmez", main.find_children("*", "Light3D", true, false).size() == lights)
	check("iki iyilik, ahbap", b.score("seher") == 5 and b.title("seher") == "Ahbap"); clock(31, 400); g._people(); check("sabah söner", not tr.post.lit); clock(31, 1120); g._people(); check("her akşam yanar", tr.post.lit)
	await at(887.5, 107.0); clock(31, 600); g._people(); var fish: int = g.camp.bag.count("fish"); check("kayıklar döndü der", talk(507).begins_with("Dün gece üç kayık") and tr.lamp_told); sheet._answer(-1); check("balıktan pay ayırır", sheet.speech.begins_with("Akşam balığından"))
	answer("Sağ ol"); check("balık çantada", g.camp.bag.count("fish") == fish + 1 and tr.fish == 31); check("günde bir pay", talk(507).begins_with("Fener her akşam")); clock(32, 600); check("ertesi gün yine", talk(507).begins_with("Akşam balığından")); sheet.close()

	# Seher: the lamp paid for, and a night nobody came to light it.
	again_lamp(); clock(40, 600); f.money = 500; talk(507); sheet._answer(-1); check("feneri olmayana o cevap yok", buttons().size() == 3 and not "Benim fenerimi as" in buttons())
	answer("Parasını"); check("doksan lira ödenir", f.money == 410 and tr.arrives == 40 * 1440.0 + 720 and tr.lamp == 1 and "fener" in b.of("seher").deeds and sheet.speech.begins_with("Doksan lira")); check("yolda der, bir daha ödetmez", talk(507).begins_with("Fener yolda") and buttons() == ["Görüşürüz"] and f.money == 410); sheet.close()
	clock(41, 721); g._people(); check("ertesi öğlen asılır", tr.lamp == 2 and tr.arrives < 0 and news("Kıyı feneri asıldı").size() > 0); clock(42, 329); g._people(); check("gece boyu bekler", tr.lamp == 2)
	clock(42, 331); g._people(); check("gelmezsen Seher yakar", tr.lamp == 3 and tr.lit_by == "seher" and not "isik" in b.of("seher").deeds); check("söyler", talk(507).begins_with("Gelmedin, feneri ben yaktım")); check("kendi yaktıysa pay yok", talk(507).begins_with("Fener her akşam")); sheet.close()
	f.money = 50; again_lamp(); clock(50, 600); talk(507); sheet._answer(-1); check("parası yetmeyene o cevap da yok", buttons() == ["Söz, yarın akşama getiririm", "Şimdi olmaz"])

	# Seher: a word given, then the lamp hung at the post itself in time.
	answer("Söz"); sheet.close(); check("söz yazılır", b.word("seher").id == "fener" and tr.lamp == 1 and tr.marks().any(func(m: Array) -> bool: return m[3] == "Kıyı feneri"))
	check("direk sönük, bak der", tr.prompt(tr.post).e == "Bak" and tr.use(tr.post).begins_with("Camı çatlak")); g.camp.hand = {id = "oil_lantern", lit = false, turn = 0.0}; check("elinde fener varsa as der", tr.prompt(tr.post).e == "Fenerini as")
	clock(51, 900); check("direğe asılır, söz tutulur", tr.use(tr.post) == "Fenerini direğe astın" and tr.lamp == 2 and b.of("seher").kept == 1 and g.camp.hand.is_empty() and news("Kıyı feneri asıldı").note.begins_with("Sözünü tuttun"))
	# Seher: a word not kept. Kemal sends a lamp over the water, and the ledger remembers for five days.
	again_lamp(); clock(60, 600); talk(507); sheet._answer(-1); answer("Söz"); sheet.close(); clock(61, 1201); g._people(); check("vakti geçer", b.owes("seher")); check("fener nerede der", talk(507).begins_with("Dün akşam demiştin") and buttons() == ["Getireceğim"]); sheet.close()
	clock(63, 601); g._people(); check("kaptan yollar", tr.lamp == 5 and b.word("seher").id == "borc"); clock(63, 1130); g._people(); check("o fener de her akşam yanar", tr.post.lit); check("sitem eder", talk(507).begins_with("Feneri Kemal Kaptan yolladı, dün astık. Sen söz")); sheet.close()
	clock(66, 1100); g._people(); check("beş gün konuşulur", b.owes("seher")); clock(66, 1300); g._people(); check("sonra unutulur", not b.owes("seher") and b.title("seher") == "Tanış")

	# The named people of before: a first talk counts, and a word can be given where a depot went without.
	clock(70, 600)
	var before: int = b.of("yusuf").days; sheet.open("resident", {resident = 6}); check("eski tanıdıklar da deftere girer", b.met("yusuf") and b.of("yusuf").last == 70 and b.of("yusuf").days == mini(3, before + 1)); sheet.close()
	check("kıtlık yokken söz düğmesi yok", not buttons().any(func(t: String) -> bool: return t.begins_with("Söz")))
	# The good turns the valley has seen.
	f.wood_share = "village"; g._people(); check("kereste ve odun Cem'e iyilik", "kereste" in b.of("cem").deeds and "odun" in b.of("cem").deeds)

	# The talk by the fire: what the day was, the weightiest first, and a quiet day told as one.
	var h := g.hearth; clock(80, 1200); h.log.clear(); var said := h.lines(g); check("sakin gün: %s" % [said], said.size() >= 1 and (said == [Hearth.LINES.quiet] or g.day.weather.y > .2 or not f.valley.hungry_towns().is_empty()))
	h.mark(80, "sefer", "1"); h.mark(80, "sefer", "2"); h.mark(80, "patika"); h.mark(80, "erzak", "Karadere"); h.mark(80, "erzak", "Karadere"); h.mark(79, "isik"); h.mark(80, "yok"); said = h.lines(g)
	check("o gün olanı anlatır: %s" % [said], said[0].begins_with("Karadere’den haber geldi") and said[1].begins_with("Karadere bugün erzağına kavuşmuş") and said.any(func(t: String) -> bool: return t.begins_with("Bugün 2 sefer")) and not said.any(func(t: String) -> bool: return t.contains("feneri")) and not said.has(Hearth.LINES.quiet))
	var first := h.tell(g); var second := h.tell(g); check("sırayla anlatır", first == said[0] and second == said[1]); for k in said.size() - 2: h.tell(g)
	check("bitince söyler, sonra susar", h.tell(g) == Hearth.LAST and h.tell(g) == ""); clock(81, 1200); check("ertesi akşam yeni gün", h.tell(g) != "" and h.night == 81)
	g.residents.stations[0] = "camp"; g.residents.walking[0] = false; clock(82, 1200); h.mark(82, "isik"); var cem := g.residents.dialogue(0, f); check("Cem Usta ateş başında anlatır: " + cem, cem.begins_with("Gölhisar’ın feneri"))

	# Saved and read back; rubbish is refused; an old save lays the pine.
	SaveGame.store(g); var file: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); check("kayıtta üçü de var", file.has("bonds") and file.has("troubles") and file.has("hearth"))
	var t2 := Troubles.new(); t2.restore(file.troubles); check("dertler aynen döner", t2.laid and t2.road == tr.road and t2.lamp == tr.lamp and t2.gift == tr.gift and t2.lit_by == tr.lit_by and t2.road_told == tr.road_told and t2.lamp_at == tr.lamp_at)
	var b2 := Bonds.new(); b2.restore(file.bonds); check("defter aynen döner", b2.score("feride") == b.score("feride") and b2.title("seher") == b.title("seher") and b2.of("cem").deeds == b.of("cem").deeds)
	var h2 := Hearth.new(); h2.restore(file.hearth); check("ateş başı aynen döner", h2.log == h.log and h2.night == h.night and h2.said == h.said)
	t2.restore({road = 2, lamp = 9, gift = "altın", lit_by = 4, laid = "evet", road_at = "x"}); check("bozuk kayıt reddedilir", t2.road == 0 and t2.lamp == 0 and t2.gift == "" and t2.lit_by == "" and not t2.laid and t2.road_at == -1)
	t2.restore({road = 4, lamp = 3}); check("teşekkürü seçilmemişse yine sorar", t2.road == 3); h2.restore({log = [[1, "patika", ""], [2, "yalan", ""], "x", [3, "erzak", 5]], night = "x"}); check("ateş başı bozuk kaydı almaz", h2.log.size() == 2 and h2.night == 0)
	t2.restore(null); check("eski kayıtta çam henüz serilmemiş sayılır", not t2.laid or t2.road == 0)
	# The game's own second hand calls it: nobody in this file does from here on.
	b.who.clear(); tr.restore({laid = true, road = 5, lamp = 5}); g.freight.wood_share = "camp"; clock(70, 1200); await wait(75)
	check("oyunun kendi sayacı defteri işletir", "kereste" in b.of("cem").deeds and tr.post.lit)
	clock(71, 600); await wait(75); check("fener sabah kendi söner", not tr.post.lit)
	g.director.helped += 1; await wait(75); check("yolda yardım ateş başına düşer", g.hearth.log.any(func(l: Array) -> bool: return l[1] == "yardim"))
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
const Population_ := preload("res://scripts/population.gd")
