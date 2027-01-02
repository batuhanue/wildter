extends Node
## The acquaintance ledger and the talk file (Adım 3), without the world: standing, good turns, a word kept, late and
## broken, the price at a shop, the save; and data/people.json walked in every state. No scene is loaded.
## godot --headless --path godot res://tests/bonds_test.tscn
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)

## The state a talk reads and changes, stood in for troubles.gd: the same names, the same effects.
var f := {}
func facts(_key: String) -> Dictionary: return f
func act(key: String, e: String) -> void:
	match e:
		"hear":
			if key == "feride" and f.road == 0: f.road = 1
			if key == "seher" and f.lamp == 0: f.lamp = 1
		"promise": f.word = 1
		"meal": f.road = 4; f.gift = 1
		"bench": f.road = 4; f.gift = 2
		"eat": f.fed = 1
		"give": f.lamp = 2; f.have = 0
		"pay": f.ordered = 1; f.money -= 90
		"fish": f.fish = 1
		"tip": f.tip = 1
		"told": f.told = 1
## Every way through one talk from this state: each answer in turn, to the end. How many talks were walked; -1 when one never ends.
func walk(key: String, state: Dictionary, path: Array, depth := 0) -> int:
	f = state.duplicate(); var t := Talk.new(key, facts, act); t.start()
	if t.at == "": return -1 # whoever is spoken to says something
	for i: int in path:
		if not t.pick(i): return 1 # the talk ended on that answer
	if t.line().strip_edges() == "": return -1
	var a := t.answers()
	if a.is_empty(): return 1 # she has said it; "Görüşürüz" closes
	if depth > 8: return -1
	var total := 0
	for o: Dictionary in a:
		var r := walk(key, state, path + [o.i], depth + 1); if r < 0: return -1
		total += r
	return total

func _ready() -> void:
	var b := Bonds.new()
	check("kimse tanımaz", b.level("feride") == 0 and b.title("feride") == "Yabancı" and not b.met("feride") and b.score("feride") == 0)
	check("ilk konuşma", b.spoke("feride", 1) and b.level("feride") == 1 and b.title("feride") == "Tanış")
	check("aynı gün bir kez sayılır", not b.spoke("feride", 1) and b.of("feride").days == 1)
	for d in [2, 3, 4, 5]: b.spoke("feride", d)
	check("en çok üç gün sayılır", b.of("feride").days == 3 and b.level("feride") == 1)
	check("iyilik bir kez", b.deed("feride", "patika") and not b.deed("feride", "patika") and b.score("feride") == 5 and b.title("feride") == "Ahbap")
	# A word kept in time.
	b.promise("feride", "erzak", 2000, "Karadere deposuna erzak"); check("söz yazılır", b.word("feride").id == "erzak" and not b.owes("feride") and b.tick(1999).is_empty())
	check("defter sözü söyler", "Söz: Karadere deposuna erzak" in b.line("feride", 1500) and "bugün" in b.line("feride", 1500) and "1 iyilik" in b.line("feride", 1500))
	check("başka iş sözü tutmaz", b.keep("feride", "patika", 1800) == "" and b.word("feride").id == "erzak")
	check("vaktinde tutulur", b.keep("feride", "erzak", 1800) == "kept" and b.of("feride").kept == 1 and b.word("feride").is_empty() and b.score("feride") == 8 and b.title("feride") == "Güvenilen")
	# A word that runs late.
	b.promise("feride", "erzak", 3000, "Karadere deposuna erzak"); check("vakti geçer", b.tick(3001) == ["feride"] and b.owes("feride") and b.tick(3002).is_empty())
	check("borçluya güvenilmez", b.level("feride") == 2 and b.score("feride") == 5 and "Söz bekliyor" in b.line("feride", 3001))
	check("geç tutulan söz borcu siler, puan vermez", b.keep("feride", "erzak", 3100) == "late" and b.of("feride").kept == 1 and not b.owes("feride") and b.level("feride") == 3)
	b.promise("feride", "erzak", 4000, "x"); b.tick(4001); check("iyilik borcu unutturur", b.owes("feride") and b.deed("feride", "erzak9") and not b.owes("feride") and b.word("feride").is_empty())
	# A word somebody else made good on: it can only be made up for, or fades.
	b.promise("seher", "fener", 5000, "Kıyıya fener getir"); b.spoke("seher", 1); b.broke("seher", "patika", 4500); check("başka söz bozulmaz", b.word("seher").id == "fener")
	b.broke("seher", "fener", 4500); check("söz bozulur", b.owes("seher") and b.word("seher").id == "borc" and "Tutulmayan söz" in b.line("seher", 4500) and b.keep("seher", "fener", 4600) == "")
	check("beş gün konuşulur", b.tick(4500 + Bonds.FADE - 1).is_empty() and b.owes("seher")); b.tick(4500 + Bonds.FADE + 1); check("sonra unutulur", not b.owes("seher") and b.word("seher").is_empty() and b.of("seher").kept == 0)
	# The price at a shop: the best standing of those who work beside it; nothing while a word is owed to one of them.
	var camp := Vector2(-77, 435); var lake := Vector2(1045, -48)
	check("ahbabın dükkânı", b.patron(camp).key == "feride" and is_equal_approx(b.patron(camp).cut, .10)); check("uzak dükkân", b.patron(lake).cut == 0.0 and b.patron(lake).key == "")
	check("fiyat", Bonds.price(100, .10) == 90 and Bonds.price(100, .05) == 95 and Bonds.price(100, 0) == 100 and Bonds.price(3, .10) == 3 and Bonds.price(1, .10) == 1)
	b.spoke("yusuf", 1); b.promise("yusuf", "erzak", 100, "x"); b.tick(101); var p := b.patron(camp); check("söz borcu indirimi siler", p.cut == 0.0 and p.get("owed", false) and p.key == "yusuf")
	for c in [0, 1, 2, 3]: check("indirim basamağı %d" % c, Bonds.CUT[c] == [0.0, 0.0, .05, .10][c])
	for key: String in Bonds.PLACE: check("adı var: " + key, Bonds.NAMES.has(key))
	for place: int in Bonds.FED: for key: String in Bonds.FED[place]: check("sofrası belli: " + key, Bonds.PLACE.has(key))
	# Saved and read back; rubbish is refused.
	var kept: Variant = JSON.parse_string(JSON.stringify(b.snapshot())); var e := Bonds.new(); e.restore(kept)
	check("kayıt aynen döner", e.score("feride") == b.score("feride") and e.level("feride") == b.level("feride") and e.owes("yusuf") and e.word("yusuf").id == "erzak" and e.of("feride").deeds == b.of("feride").deeds and e.of("feride").last == 5)
	e.restore({feride = {days = 99, kept = -3, deeds = ["a", 4, "a"], word = {id = 5}}, hayalet = {days = 2}, cem = "x"}); check("bozuk kayıt reddedilir", e.of("feride").days == 3 and e.of("feride").kept == 0 and e.of("feride").deeds == ["a"] and e.word("feride").is_empty() and not e.who.has("hayalet") and not e.met("cem"))
	e.restore(null); check("boş kayıt", e.who.is_empty())

	# The talk file: nothing missing, nothing that cannot be reached or left, no name nobody declared.
	var wrong := Talk.problems(); for w: String in wrong: printerr("  ", w)
	check("konuşma dosyası sağlam", wrong.is_empty())
	check("koşullar beyaz listeden", Talk.holds(["road >= 3", "gift == 0"], {road = 3, gift = 0}) and not Talk.holds(["road > 3"], {road = 3}) and not Talk.holds(["yok == 1"], {road = 3}) and not Talk.holds(["road ; 1"], {road = 1}) and not Talk.holds(["OS.kill(1) == 1"], {}))
	var book := Talk.book(); check("iki kişi", book.people.keys() == ["feride", "seher"])
	# Nothing of love in it, in no line (Yön · 5).
	var banned := ["aşk", "âşık", "sevgili", "sevda", "gönül", "öpü", "öptü", "flört", "evlen", "nişanl", "kalbim", "güzelim", "canım"]; var words := 0 # a word that begins so
	for who: String in book.people: for id: String in book.people[who].nodes:
		var node: Dictionary = book.people[who].nodes[id]; var said: Array = [node.get("line", "")]; for c: Dictionary in node.get("choices", []): said.append(c.text)
		for s: String in said: for word: String in s.to_lower().split(" ", false): words += 1; for w: String in banned: if word.begins_with(w): check("yasak söz %s/%s: %s" % [who, id, word], false)
	for k: String in Hearth.LINES: for word: String in Hearth.LINES[k].to_lower().split(" ", false): for w: String in banned: if word.begins_with(w): check("yasak söz ateş başı/%s: %s" % [k, word], false)
	check("konuşmalarda aşk yok · %d sözcük tarandı" % words, words > 400)
	# Every state the world can be in, every answer in turn: each talk says something and ends.
	var base := {met = 1, level = 1, owed = 0, word = 0, hungry = 0, tip = 0, road = 0, seen = 0, gift = 0, fed = 0, mealtime = 0, told = 0, lamp = 0, have = 0, money = 0, ordered = 0, fish = 0, dusk = 0, byher = 0}
	var talks := 0; var stuck := []
	var flags := {feride = ["met", "owed", "word", "hungry", "tip", "seen", "fed", "mealtime", "told"], seher = ["met", "owed", "word", "hungry", "tip", "have", "ordered", "fish", "dusk", "byher", "told"]}
	var steps := {feride = [[0, 0], [1, 0], [3, 0], [4, 1], [4, 2], [5, 0]], seher = [[0, 0], [1, 0], [2, 0], [3, 0], [5, 0]]}
	for who: String in flags:
		var bits: Array = flags[who]
		for step: Array in steps[who]: for level in [1, 3]: for money in [0, 500]: for mask in 1 << bits.size():
			var s := base.duplicate(); s.level = level; s.money = money
			if who == "feride": s.road = step[0]; s.gift = step[1]
			else: s.lamp = step[0]
			for i in bits.size(): s[bits[i]] = mask >> i & 1
			var r := walk(who, s, []); if r < 0: stuck.append("%s %s" % [who, s])
			else: talks += r
	for s: String in stuck.slice(0, 5): printerr("  takıldı: ", s)
	check("her hâlde konuşur ve biter · %d konuşma" % talks, stuck.is_empty() and talks > 5000)
	# What an answer costs is paid once, on the answer.
	f = base.duplicate(); f.merge({met = 1, money = 100}, true); var t := Talk.new("seher", facts, act); t.start(); check("Seher derdini söyler", t.at == "ask" and t.answers().size() == 3)
	check("parası yetmeyene o cevap görünmez", not t.answers().any(func(a: Dictionary) -> bool: return a.text.begins_with("Benim fenerimi")))
	var pay: Dictionary = t.answers().filter(func(a: Dictionary) -> bool: return a.text.begins_with("Parasını"))[0]; check("bedel seçimde ödenir", t.pick(pay.i) and f.money == 10 and f.ordered == 1 and f.lamp == 1 and t.at == "ordered" and t.answers().is_empty())
	t.start(); check("aynı satır yeniden gösterilince bir daha ödenmez", t.at == "ordered_wait" and f.money == 10)
	f = base.duplicate(); f.merge({met = 0}, true); t = Talk.new("feride", facts, act); t.start(); check("Feride kendini tanıtır", t.at == "intro" and t.line().begins_with("Sen Çamlıgöl’den gelen sürücü") and t.answers() == [{text = "Devam", i = -1}])
	check("sonra derdini söyler", t.pick(-1) and t.at == "ask" and t.answers().size() == 3); check("söz verilir", t.pick(0) and f.road == 1 and f.word == 1 and t.at == "word")
	f.merge({met = 1, road = 3}, true); t.start(); check("açılınca sorar", t.at == "cleared" and t.answers().size() == 2); t.pick(1); check("bank seçilir", f.road == 4 and f.gift == 2 and t.at == "bench_set")
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
