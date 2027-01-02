extends Node
## Who the five hundred are and what they say (docs/gameplay/KONUSMA.md): the four kinds of people and every way of
## being one of them, the book of lines and the rule that picks from it, what the player's own state does to what is
## said, what nobody in the valley may say, and what one talk costs.
## godot --headless --path godot --fixed-fps 60 res://tests/chatter_test.tscn
const Population := preload("res://scripts/population.gd")
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Chatter; var town; var sh: Sheet
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Somebody of this kind, way and temper among the five hundred; -1 when the valley has none.
func find(kind: String, sub := "", temper := "", skip := 0) -> int:
	for id: int in town.citizens:
		var f: Dictionary = town.citizens[id].folk
		if f.kind == kind and (sub == "" or f.sub == sub) and (temper == "" or f.temper == temper):
			if skip == 0: return id
			skip -= 1
	return -1
## The player as somebody who came yesterday with nothing: dry, fed, rested, a little money, the first car, no deeds.
func plain(forget := true) -> void:
	if forget: c.restore(null)
	c.played = 0.0; g.day.day = 2; g.day.minutes = 600; g.day.hold = Vector4.ZERO; g.day.weather = Vector4.ZERO; g.day.snowy = 0.0; g.day.thick = 1.0
	var nd := g.needs; nd.wet = 0.0; nd.warmth = 100; nd.hunger = 100; nd.thirst = 100; nd.energy = 100; nd.hygiene = 100
	g.freight.till = 500; g.freight.deliveries = 0; g.director.helped = 0; g.fx.dirt = .1; g.bonds.who.clear()
	if g.camp.hangar.owned.is_empty(): g.camp.hangar.own(Cars.FIRST)
	for p: Dictionary in g.plots.list: p.owned = false; p.stage = 0
## The rule behind a line that was said: what it asked for.
func asked(text: String) -> String:
	for p: String in ["soz", "veda", "selam"]:
		for r: Dictionary in Chatter.book[p]:
			for s: String in r.say:
				var cut := s.get_slice("{", 0)
				if s in text or (cut != s and cut.length() > 12 and cut in text): return r.ask
	return "?"
func body(w: Dictionary) -> String: return c.words(c.choose("soz", c.facts(g, w), w.key), c.facts(g, w), w)

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); Freight.demo = false; main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; await wait(5)
	for o in main.find_children("*", "", true, false):
		if o is Menu: o.close()
		if o is Sheet: sh = o
	await wait(40); c = g.chatter; town = g.residents.town
	await classes(); await book(); await rule(); await player(); await memory(); await named(); await words(); await sheet(); cost()
	if "--ornek" in OS.get_cmdline_user_args(): samples()
	print("chatter_test: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)

## Four kinds of people, every way of being one of them, six tempers: all of them are somebody in the valley.
func classes() -> void:
	var kinds := {}; var subs := {}; var tempers := {}; var signs := {}; var calls := {}
	for id: int in town.citizens:
		var p = town.citizens[id]; var f: Dictionary = p.folk
		check("kim olduğu belli %d" % id, f.has("kind") and f.has("sub") and f.has("temper") and f.has("call") and f.has("life"))
		if f.kind == "kisi": continue
		kinds[f.kind] = int(kinds.get(f.kind, 0)) + 1; subs[f.sub] = int(subs.get(f.sub, 0)) + 1; tempers[f.temper] = int(tempers.get(f.temper, 0)) + 1; calls[f.call] = true
		signs["%s/%s/%s/%s/%s" % [f.sub, f.temper, f.call, f.life[0], f.life[1]]] = true
		if f.life.size() != 2 or f.life[0] == f.life[1]: check("iki ayrı hayat %d" % id, false)
		if p.job != f.label or f.label == "": check("unvanı alt sınıfından %d" % id, false)
	print("sınıflar ", kinds); print("alt sınıflar ", subs); print("mizaçlar ", tempers)
	check("dört sınıf da var", Folk.KINDS.all(func(k: String) -> bool: return int(kinds.get(k, 0)) >= 12))
	check("işçiler çoğunluk", int(kinds.isci) > int(kinds.yasli) + int(kinds.genc) and int(kinds.yasli) >= 50 and int(kinds.genc) >= 50)
	var all := Folk.subs(); var count := 0
	for k: String in all: for s: String in all[k]: count += 1; check("vadide bir %s var" % s, int(subs.get(s, 0)) >= 1)
	check("elli üç alt sınıf: %d" % count, count == 53)
	check("her mizaçtan en az kırk kişi", Folk.TEMPERS.all(func(t: String) -> bool: return int(tempers.get(t, 0)) >= 40))
	check("dört yüzden çok ayrı kişilik: %d" % signs.size(), signs.size() >= 400)
	check("aynı numara hep aynı kişi", Folk.of(77, 76, "workshop", 1) == Folk.of(77, 76, "workshop", 1) and Folk.of(77, 76, "workshop", 1) != Folk.of(78, 78, "workshop", 0))
	check("on dört adlı kişi kendi mizacında", Folk.NAMED.size() == 14 and town.citizens[2].folk.kind == "kisi" and town.citizens[2].folk.temper == "konuskan" and town.citizens[481].folk.sub == "feride")
	check("yaşlı oturur, gezgin gezer", Folk.doing("yasli", "eski_coban", "İş başında") == "Oturuyor" and Folk.doing("gezgin", "kampci", "İş başında") == "Geziyor" and Folk.doing("isci", "demirci", "İş başında") == "İş başında")
	await wait(1)

## The book of lines is sound, and nobody is left without words of their own.
func book() -> void:
	var p := Chatter.problems(); for s: String in p: printerr("  ", s)
	check("kitap sağlam", p.is_empty())
	var rules: Array = Chatter.book.soz; var total := 0
	for part: String in Chatter.book: for r: Dictionary in Chatter.book[part]: total += r.say.size()
	print("satır ", total); check("yedi yüzden çok söz: %d" % total, total >= 700)
	var own := func(key: String, v: String) -> int: return rules.filter(func(r: Dictionary) -> bool: return r.need.any(func(q: Array) -> bool: return q[0] == key and q[1] == "=" and q[2] is Array and v in q[2])).size()
	var all := Folk.subs()
	for k: String in all:
		check("%s sınıfının kendi sözü var" % k, own.call("sinif", k) >= 12 if k != "gezgin" else rules.filter(func(r: Dictionary) -> bool: return r.file == "gezgin").size() >= 60)
		for s: String in all[k]: check("%s alt sınıfının üç sözü var: %d" % [s, own.call("alt", s)], own.call("alt", s) >= 3)
	for fam: String in ["esnaf", "oto", "zanaat", "toprak", "hayvan", "yol", "orman", "han", "su", "turist", "yolcu"]: check("%s ailesinin sözü var" % fam, own.call("aile", fam) >= 3)
	for t: String in Folk.TEMPERS:
		check("%s mizacının sözü var" % t, own.call("mizac", t) >= 8)
		check("%s mizacının selamı ve vedası var" % t, Chatter.book.selam.any(func(r: Dictionary) -> bool: return t in r.ask) and Chatter.book.veda.any(func(r: Dictionary) -> bool: return t in r.ask))
	var lives := {}; for k: String in Folk.LIVES: for l: String in Folk.LIVES[k]: lives[l] = true
	for l: String in lives: check("%s hayatının sözü var" % l, own.call("hayat", l) >= 1)
	for key: String in ["salih", "orhan", "vedat", "halil", "yusuf", "bekir", "ibrahim", "osman", "ali", "kemal"]:
		check("%s kendi sözleriyle konuşur: %d" % [key, own.call("kisi", key)], own.call("kisi", key) >= 6)
		check("%s ilk karşılaşmada ne der" % key, rules.any(func(r: Dictionary) -> bool: return r.ask.begins_with("kisi=%s n=0" % key) and r.once and r.alone))
	var towns := {}; for id: int in town.citizens: towns[town.citizens[id].town] = true
	for t: String in towns: check("%s için söylenecek söz var" % t, own.call("kasaba", t.replace(" ", "_")) >= 1)
	await wait(1)

## The rule: what asks for the most of what is so is said first, and it is the same every time.
func rule() -> void:
	plain(); var id := find("isci", "demirci"); check("demirci var", id >= 0); var w: Dictionary = town.who(id)
	check("kim olduğu kitaba gider", w.key == str(id) and w.kind == "isci" and w.sub == "demirci" and w.fam == "zanaat" and w.town != "" and w.mate != "" and w.at.is_finite())
	var a := c.open(g, w); plain(); var b := c.open(g, w)
	check("aynı hâl aynı söz: " + a, a == b and a != "")
	check("ilk karşılaşmada tanış gibi konuşulmaz [%s]" % asked(a), not "tanis>" in asked(a) and not "n>=" in asked(a) and not "n=1" in asked(a))
	var f := c.facts(g, w); check("kişi, oyuncu ve gün kitabın sorduğu her şeyi verir", Chatter.KEYS.all(func(k: String) -> bool: return f.has(k)))
	check("sayılar sayı, adlar ad", f.para == 500 and f.gun == 2 and f.vakit == "sabah" and f.hava == "acik" and f.sinif == "isci" and f.alt == "demirci" and f.tanis == 1 and f.n == 1 and f.aracsiz == 0 and f.arac == g.truck.id)
	check("koşul okunur", Chatter.fits(Chatter.rule(["alt=demirci|nalbant para>=300 gun<4 hava!=kar", "x"]).need, f) and not Chatter.fits(Chatter.rule(["alt=nalbant", "x"]).need, f) and not Chatter.fits(Chatter.rule(["para>500", "x"]).need, f) and Chatter.fits(Chatter.rule(["hayat=%s" % w.life[1], "x"]).need, f))
	var r := Chatter.rule(["kisi=ali sis=1 bir tek +2", "a", "b"]); check("kural ağırlığı: kişi 3, sis 1, artı 2", is_equal_approx(r.weight, 6.0) and r.once and r.alone and r.say.size() == 2)
	# The same person, three things that are so: the soaked player first, the trade and the rain next, the plain trade last.
	plain(); c.open(g, w); g.day.hold = Vector4(1, .6, 1, 0); g.day.weather = g.day.hold; g.needs.wet = .9; g.day.day = 3
	var one := c.open(g, w); var two := c.more(g, w)
	check("önce ıslak oyuncu [%s]: %s" % [asked(one), one], "islak" in asked(one))
	check("sonra başka şeyden söz eder, ıslaklığı yinelemez [%s]: %s" % [asked(two), two], not "islak" in asked(two) and two != one and two != "")
	var three := c.more(g, w); check("bir konuşmada yağmurdan bir kez söz edilir [%s] [%s]" % [asked(two), asked(three)], not ("hava" in asked(two) and "hava" in asked(three)))
	plain(); var ket := find("isci", "", "ketum"); var kon := find("isci", "", "konuskan"); var wk: Dictionary = town.who(ket); var wo: Dictionary = town.who(kon)
	c.open(g, wk); c.more(g, wk); check("ketum iki söz söyler", c.left()); var bye := c.more(g, wk); check("üçüncüde vedalaşır: " + bye, not c.left() and Chatter.book.veda.any(func(r: Dictionary) -> bool: return r.say.any(func(s: String) -> bool: return s.get_slice("{", 0) in bye)))
	c.open(g, wo); c.more(g, wo); c.more(g, wo); c.more(g, wo); check("konuşkan dört söz söyler", c.left()); var last := c.more(g, wo); check("beşincide vedalaşır: " + last, not c.left() and last != "")
	g.day.day = 2; c.open(g, wo); check("aynı gün ikinci gelişte bir söz eksik", c.limit == 3)
	await wait(1)

## Who the player has become changes what is said: the same person, another answer.
func player() -> void:
	var id := find("isci", "lastikci"); if id < 0: id = find("isci", "kaportaci")
	var w: Dictionary = town.who(id); var said := {}
	var say := func(tag: String, want: String) -> void:
		c.mem[w.key] = {n = 3, days = 1, day = 1, today = 0, car = g.truck.id, said = [], once = []}; c.recent.clear()
		var s := body(w); said[tag] = s; check("%s [%s]: %s" % [tag, asked(s), s], want == "" or want in asked(s))
	plain(); say.call("sıradan gün", ""); check("sıradan günde işinden ya da kendinden söz eder", ["alt=", "aile=", "sinif=", "hayat="].any(func(k: String) -> bool: return k in asked(said["sıradan gün"])))
	plain(); g.needs.wet = .9; say.call("ıslak", "islak=1")
	plain(); g.needs.warmth = 10; say.call("üşümüş", "usumus=1")
	plain(); g.needs.hunger = 5; say.call("aç", "ac=1")
	plain(); g.needs.energy = 5; say.call("yorgun", "yorgun=1")
	plain(); g.needs.hygiene = 5; say.call("kirli", "kirli=1")
	plain(); g.fx.dirt = .95; say.call("çamurlu araç", "camur")
	plain(); c.mem[w.key] = {n = 3, days = 1, day = 1, today = 0, car = "başka", said = [], once = []}; var s := body(w); said["yeni araç"] = s; check("yeni araç [%s]: %s" % [asked(s), s], "yeni_arac=1" in asked(s))
	plain(); g.camp.hangar.owned.clear(); say.call("araçsız", "aracsiz=1"); g.camp.hangar.own(Cars.FIRST)
	check("on hâlde en az sekiz ayrı söz", said.values().reduce(func(acc: Dictionary, v: String) -> Dictionary: acc[v] = true; return acc, {}).size() >= 8)
	# Money, land, a house, the road behind: none of it shouts, all of it is there to be said.
	var opens := func(key: String) -> bool:
		var f := c.facts(g, w); return Chatter.book.soz.any(func(r: Dictionary) -> bool: return r.need.any(func(q: Array) -> bool: return q[0] == key) and Chatter.fits(r.need, f))
	plain(); check("az parayla para sözü açılmaz", not opens.call("para")); g.freight.till = 20000; check("para birikince açılır", opens.call("para") and c.facts(g, w).para == 20000)
	plain(); check("seferi olmayana sefer sözü yok", not opens.call("sefer")); g.freight.deliveries = 25; check("sefer yapana var", opens.call("sefer"))
	plain(); var plot: Dictionary = g.plots.list[0]; plot.owned = true; check("arsa alana arsa sözü", c.facts(g, w).arsa == 1 and c.facts(g, w).ev == 0 and opens.call("arsa")); plot.stage = Plots.DONE; check("evi bitene ev sözü", c.facts(g, w).ev == 1 and opens.call("ev"))
	var here: Dictionary = town.who(id); plot.x = here.at.x + 40; plot.z = here.at.y; check("evi yakınsa komşudur", c.facts(g, w).komsu == 1 and opens.call("komsu")); plot.x += 2000; check("uzaksa değil", c.facts(g, w).komsu == 0)
	plain(); g.day.day = 45; c.played = 12 * 3600.0; var f := c.facts(g, w); check("gün ve saat sayılır", f.gun == 45 and is_equal_approx(f.oyun, 12.0) and opens.call("gun") and opens.call("oyun"))
	plain(); g.director.helped = 3; check("yolda yardım duyulur", opens.call("yardim"))
	plain(); g.day.minutes = 1380; check("gece ayrı konuşulur", c.facts(g, w).vakit == "gece"); g.day.minutes = 1110; check("akşam da", c.facts(g, w).vakit == "aksam")
	plain(); var before: int = c.facts(g, w).garaj; g.camp.hangar.own("10"); check("garaj büyür", c.facts(g, w).garaj == before + 1); g.camp.hangar.owned.erase("10")
	plain(); g.day.hold = Vector4(1, .6, 1, 0); g.day.weather = g.day.hold; check("yağmur", c.facts(g, w).hava == "yagmur"); g.day.snowy = 1.0; check("kar", c.facts(g, w).hava == "kar"); g.day.hold = Vector4(.2, 0, .6, 0); g.day.weather = g.day.hold; g.day.snowy = 0.0; check("ıslak yol", c.facts(g, w).hava == "islak")
	# The same day, four kinds of people: four different things to say.
	plain(); var four := {}
	for k: String in Folk.KINDS:
		var o: Dictionary = town.who(find(k)); c.mem[o.key] = {n = 3, days = 1, day = 1, today = 0, car = g.truck.id, said = [], once = []}; four[body(o)] = true
	check("dört sınıf dört ayrı söz", four.size() == 4)
	await wait(1)

## What was said is not said again; who is spoken to comes to know the player; all of it is kept.
func memory() -> void:
	plain(); var id := find("isci", "manav"); var w: Dictionary = town.who(id); var heard := {}; var lines := 0
	for day in 6:
		g.day.day = 2 + day; var s := c.open(g, w); heard[s] = true; lines += 1
		while true:
			s = c.more(g, w); if not c.left(): break # the word that ends it may be the same on two days; what is told may not
			heard[s] = true; lines += 1
	check("altı günde %d söz, %d ayrı" % [lines, heard.size()], heard.size() == lines and lines >= 12)
	check("altı gün konuşulan ahbap olur", c.known(w.key) == 3 and c.mem[w.key].days == 6 and c.mem[w.key].n == 6)
	check("adı konuşunca öğrenilir", town.shown(id) == town.citizens[id].job and not town.met.has(str(id)))
	var same := c.open(g, w); check("aynı gün ikinci gelişte selam değişir: " + same, c.was.bugun == 1)
	var other: Dictionary = town.who(find("isci", "manav", "", 1) if find("isci", "manav", "", 1) >= 0 else find("isci", "pazarci")); check("tanımadığı hâlâ yabancı", c.known(other.key) == 0)
	var snap: Dictionary = JSON.parse_string(JSON.stringify(c.snapshot())); var kept: Dictionary = c.mem[w.key].duplicate(true); c.played = 7200
	snap = JSON.parse_string(JSON.stringify(c.snapshot())); c.restore(null); check("boş kayıt boş defter", c.mem.is_empty() and c.played == 0.0)
	c.restore(snap); check("kayıt geri gelir", c.known(w.key) == 3 and c.mem[w.key].said.size() == kept.said.size() and c.mem[w.key].car == kept.car and c.played == 7200.0)
	c.restore({mem = {a = 5, b = {n = "x", said = "y"}}, recent = "z", played = -4}); check("bozuk kayıt zarar vermez", c.mem.has("b") and c.mem.b.n == 0 and c.mem.b.said.is_empty() and c.recent.is_empty() and c.played == 0.0)
	# What one said a moment ago comes less readily to the next.
	plain(); var a := find("isci", "manav"); var b := find("isci", "manav", "", 1)
	if b >= 0:
		var wa: Dictionary = town.who(a); var wb: Dictionary = town.who(b); for k: String in [wa.key, wb.key]: c.mem[k] = {n = 3, days = 1, day = 1, today = 0, car = g.truck.id, said = [], once = []}
		var ra := c.choose("soz", c.facts(g, wa), wa.key); c._note(wa.key, ra); var rb := c.choose("soz", c.facts(g, wb), wb.key)
		check("iki manav art arda aynı şeyi söylemez", ra.id != rb.id)
	await wait(1)

## The ten with a story: how each takes a stranger, then what is their own, and the news of their place when asked.
func named() -> void:
	plain(); var r := g.residents; var f := g.freight; var firsts := {}
	for i in range(2, 12):
		var key: String = r.PEOPLE[i].key; r.heard[i] = ""; var first := r.dialogue(i, f, g); firsts[first] = true
		check("%s yabancıyı kendi bildiği gibi karşılar [%s]: %s" % [key, asked(first), first], asked(first).begins_with("kisi=%s n=0" % key))
		var news := r.more(i, f, g); check("%s sorulunca kendi işinden söz eder: %s" % [key, news], news == Population.news(key, f) and news != "")
		var more := r.more(i, f, g); check("%s sonra kendi sözüyle sürdürür [%s]: %s" % [key, asked(more), more], more != "" and more != news and more != first)
		g.day.day += 1; var again := r.dialogue(i, f, g); check("%s ikinci gün başka söz söyler: %s" % [key, again], again != first and again != "")
		g.day.day -= 1
	check("on kişi on ayrı karşılama", firsts.size() == 10)
	check("tanıdığın adı hep görünür", town.shown(2) == "Salih" and town.shown(481) == "Feride")
	plain(); g.bonds.spoke("salih", 1); g.bonds.deed("salih", "a"); g.bonds.deed("salih", "b"); g.bonds.deed("salih", "c")
	var w: Dictionary = r.who(2); check("tanışıklık defteri kitaba gider", c.facts(g, w).bag == g.bonds.level("salih") and c.facts(g, w).kisi == "salih")
	await wait(1)

## What nobody in the valley may say: nothing of love, no reciting of one's own name and hours, nothing too long.
func words() -> void:
	var banned := ["aşk", "âşık", "sevgili", "sevda", "gönül", "öpü", "öptü", "flört", "evlen", "nişanl", "kalbim", "güzelim", "canım", "karım", "kocam", "hanımım", "yavuklu"]
	var stiff := ["Ben ", "Benim adım", "Adım ", "Mesaim", "mesaim", "İsmim", "saatlerinde", "her sabah saat", "Görevim", "Mesleğim", "tarafında çalışıyorum", "panodaki", "Vadi günlüğü", "görebilirsin", "bulabilirsin", "basılı tut", "dokun"]
	var all: Array[String] = []; var words_ := 0
	for p: String in Chatter.book: for r: Dictionary in Chatter.book[p]: for s: String in r.say: all.append(s)
	for pair: Array in town.SOCIAL + town.WET + town.SCARCE: all.append_array(pair)
	for s: String in all:
		for word: String in s.to_lower().split(" ", false): words_ += 1; for b: String in banned: if word.begins_with(b): check("yasak söz: " + s, false)
		for t: String in stiff: if s.begins_with(t) or (t.length() > 5 and t in s): check("yapay kalıp “%s”: %s" % [t, s], false)
		var digits := 0; for ch in s: if ch >= "0" and ch <= "9": digits += 1
		if digits: check("rakamla konuşan yok: " + s, false)
		if s.length() > Chatter.LONG: check("uzun söz: " + s, false)
		if s.count(".") + s.count("?") + s.count("!") > 4: check("dört cümleden uzun söz: " + s, false)
	check("taranan söz %d, kelime %d" % [all.size(), words_], all.size() >= 780 and words_ >= 5000)
	var seen := {}; var twice := 0; var bodies: Array[String] = []
	for r: Dictionary in Chatter.book.soz: for s: String in r.say: bodies.append(s)
	for pair: Array in town.SOCIAL + town.WET + town.SCARCE: bodies.append_array(pair)
	for s: String in bodies:
		if seen.has(s): twice += 1; printerr("  iki kez: ", s)
		seen[s] = true
	check("aynı söz iki kez yazılmamış", twice == 0)
	check("kulak misafiri olunan söz çoğaldı", town.SOCIAL.size() >= 12 and town.WET.size() >= 4 and town.SCARCE.size() >= 4)
	check("adını ve mesaisini sayan satır kalmadı", not FileAccess.get_file_as_string("res://scripts/neighborhood.gd").contains("Mesaim") and not FileAccess.get_file_as_string("res://scripts/population.gd").contains("intro="))
	await wait(1)

## On the screen: a trade until spoken to once and a name after, what they are at, and the asking for more.
func sheet() -> void:
	plain(); check("konuşma ekranı var", sh != null); if sh == null: return
	g.leave_walk(); g.stand(Vector3(20, World.road_height(20, -20) + .08, -20), 0.0); g.day.minutes = 730; await wait(20)
	g.residents.update_stops(730, g.freight, g.place(), g.day.day); var id := -1
	for k: int in town.live: if k >= 12 and not Population.LEADS.has(k): id = k; break
	check("yakında bir komşu var", id >= 0); if id < 0: return
	town.met.erase(str(id)); sh.open("neighbor", {citizen = id}); await wait(2)
	var person = town.citizens[id]; var texts := []; for ch in sh.body.get_children(): if ch is Label: texts.append(ch.text)
	var buttons := []; for ch in sh.body.get_children(): if ch is Button and ch.visible: buttons.append(ch.text)
	check("ilk konuşmada adı değil işi yazar: %s" % [texts], person.job in texts and not person.title in texts)
	check("söylediği ekranda: " + sh.speech, sh.speech != "" and sh.speech in texts)
	check("başka ne var diye sorulur: %s" % [buttons], "Başka ne var?" in buttons and "Görüşürüz" in buttons)
	var first: String = sh.speech; sh._more(); await wait(2); check("sorunca başka söz: " + sh.speech, sh.speech != first and sh.speech != "")
	for k in 5:
		if g.chatter.left(): sh._more()
	await wait(2); buttons = []; for ch in sh.body.get_children(): if ch is Button and ch.visible: buttons.append(ch.text)
	check("söyleyeceği bitince yalnız vedalaşılır: %s" % [buttons], buttons == ["Görüşürüz"])
	sh.close(); await wait(2); sh.open("neighbor", {citizen = id}); await wait(2); texts = []; for ch in sh.body.get_children(): if ch is Label: texts.append(ch.text)
	check("ikinci konuşmada adı yazar", person.title in texts and town.met.has(str(id)))
	sh.close(); await wait(2)
	var save: Dictionary = JSON.parse_string(JSON.stringify(g.chatter.snapshot())); check("konuşulan kayda geçer", save.mem.has(str(id)) and save.mem[str(id)].n == 2.0)

## What one talk costs: the whole book read once against what is so.
func cost() -> void:
	plain(); var ids: Array = town.citizens.keys().filter(func(k: int) -> bool: return k >= 12 and town.citizens[k].folk.kind != "kisi"); var t := Time.get_ticks_usec(); var firsts := {}; var talks := {}; var steps := 0
	for id: int in ids:
		var w: Dictionary = town.who(id); var s := c.open(g, w); firsts[s] = true; var all := s; steps += 1
		while c.left(): all += "|" + c.more(g, w); steps += 1
		talks[all] = true
	var us := float(Time.get_ticks_usec() - t) / steps
	print("bir söz %.0f µs (%d kişi, %d söz), ilk söz %d ayrı, konuşma %d ayrı" % [us, ids.size(), steps, firsts.size(), talks.size()])
	check("bir söz bir karenin onda birinden kısa: %.0f µs" % us, us < 1600)
	check("beş yüz kişide yüzden çok ayrı ilk söz: %d" % firsts.size(), firsts.size() >= 100)
	check("beş yüz kişide dört yüzden çok ayrı konuşma: %d" % talks.size(), talks.size() >= 400)

## For reading, not for checking (`-- --ornek`): one of every way of being somebody, on an ordinary day and on a day
## when a good deal is so.
func talk(w: Dictionary, label: String) -> void:
	var s := c.open(g, w); print("· %s — %s" % [label, s])
	while c.left(): print("      %s" % c.more(g, w))
func samples() -> void:
	var all := Folk.subs(); var k := 0; c.restore(null)
	for kind: String in all:
		for sub: String in all[kind]:
			k += 1; var id := find(kind, sub, "", k % 3); if id < 0: id = find(kind, sub)
			var p = town.citizens[id]; var w: Dictionary = town.who(id); var label := "%s %s, %s, %s, %s" % [p.title, p.job, w.temper, w.life, p.town]
			plain(false); g.day.minutes = [480, 700, 1050, 1320][k % 4]; print("— sıradan gün, ilk karşılaşma"); talk(w, label)
			g.day.day = 3; g.day.minutes = [480, 700, 1050][k % 3]; print("— ertesi gün"); talk(w, label)
			g.day.day = 9; g.day.hold = Vector4(1, .6, 1, 0); g.day.weather = g.day.hold; g.needs.wet = .9 if k % 2 else 0.0; g.freight.deliveries = 12; g.freight.north.open() ; print("— dokuzuncu gün, yağmur%s, on iki sefer" % (", ıslak" if k % 2 else "")); talk(w, label)
			g.day.day = 30; g.day.hold = Vector4.ZERO; g.day.weather = Vector4.ZERO; g.needs.wet = 0.0; g.freight.till = 18000; c.mem[w.key].car = "eski"; c.mem[w.key].days = 6; c.played = 20 * 3600.0; var plot: Dictionary = g.plots.list[0]; plot.owned = true; plot.stage = Plots.DONE; plot.x = w.at.x + 30; plot.z = w.at.y
			print("— otuzuncu gün, ahbap, yeni araç, on sekiz bin lira, ev komşusu"); talk(w, label); print("")
	for i in range(2, 12):
		var r := g.residents; var key: String = r.PEOPLE[i].key; plain(); r.heard[i] = ""
		print("· %s — %s" % [key, r.dialogue(i, g.freight, g)]); for n_ in 5: if c.left() or not r.told: print("      %s" % r.more(i, g.freight, g))
		g.day.day = 8; g.day.hold = Vector4(1, .6, 1, 0); g.day.weather = g.day.hold; g.bonds.spoke(key, 3); g.bonds.spoke(key, 5); g.bonds.spoke(key, 8)
		print("· %s, sekizinci gün yağmur — %s" % [key, r.dialogue(i, g.freight, g)]); for n_ in 5: if c.left() or not r.told: print("      %s" % r.more(i, g.freight, g))
		print("")
