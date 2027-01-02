class_name Chatter
extends RefCounted
## What people say when spoken to (docs/gameplay/KONUSMA.md). Every line in data/talk is a rule: what must be so for
## it to be said, and the words. Asked for something to say, the book is read against what is so just now (who
## speaks and what they are at, who the player has become, what the day is like) and the line that asks for the most
## wins: somebody soaked is told so before the weather is spoken of. What this person has said of late is not said
## again, and what anybody has just said comes less readily to the next. Nothing is drawn by lot, and nothing here
## runs unless somebody is spoken to.

const FILES := ["selam", "is", "yasli", "genc", "gezgin", "hal", "dunya", "ahbap", "kisi", "veda"]
## Everything a line may ask about; a line asking about anything else is a slip of the pen (problems()).
const KEYS := ["sinif", "alt", "aile", "mizac", "hal", "hayat", "kisi", "kasaba", "n", "tanis", "bugun", "sira", "gun", "oyun", "para", "seviye", "sefer", "yardim", "kopru", "gecit", "tunel", "iskele", "arac", "fiyat", "agir", "garaj", "yeni_arac", "aracsiz", "camur", "arsa", "ev", "kamp", "komsu", "islak", "usumus", "ac", "susuz", "yorgun", "kirli", "yaya", "saat", "vakit", "hava", "sis", "kitlik", "dag", "cam", "fener", "soz", "bag", "manzara", "kamp_yeri", "hayvan", "foto"]
const PARTS := ["selam", "soz", "veda"]
const TURNS := {konuskan = 4, merakli = 4, sakaci = 3, agirbasli = 3, huysuz = 2, ketum = 2} ## how much somebody of that temper says before they have had enough
## What a thing that is so weighs when a line asks for it; anything not named here weighs one. Who speaks comes
## before what they do, what they do before what their kind does; a player who stands there soaked, worn out or in
## a car they have not been seen in is spoken to about that before the weather.
const WEIGH := {kisi = 3.0, alt = 2.5, aile = 1.5, hayat = 2.0, tanis = 1.5, islak = 3.5, usumus = 3.5, ac = 3.0, susuz = 3.0, yorgun = 3.0, kirli = 3.0, yeni_arac = 3.0, kitlik = 3.0, soz = 4.0, aracsiz = 2.5, camur = 2.0, komsu = 2.0, ev = 2.0, arsa = 1.5, para = 1.5, garaj = 1.5, sefer = 1.5, yardim = 1.5, kamp = 1.5, kasaba = .5}
## Who somebody is, as against what is so just now: a talk may come back to the first as often as it likes, but
## what is so just now (the rain, the mud on the car, the player's money) is spoken of once in one talk.
const SELF := ["sinif", "alt", "aile", "mizac", "kisi", "hal", "hayat", "kasaba", "n", "tanis", "bugun", "sira", "bag"]
const KEPT := 32; const GREETED := 4; const HEARD := 12; const ROOM := 170; const LONG := 150 ## things one person keeps from telling again; greetings and goodbyes they keep from repeating; lines anybody said of late; letters a greeting and a line may take together; letters one line may take
## What is so of the valley, as against what is so of the player; and how far a talk leans back to the speaker's own
## life after a line about the player, and to the player after a line about themselves, so that it goes to and fro.
const WORLD := ["hava", "vakit", "saat", "sis", "kopru", "gecit", "tunel", "iskele", "kitlik", "dag", "cam", "fener"]
const OWN := ["alt", "aile", "kisi", "hayat"]; const BACK := 4.0
const NEAR := 380.0 ## metres: a house or a camp this close to where somebody works makes the player a neighbour
static var book := {}

var mem := {} ## who -> {n, days, day, today, car, said, hi, once}
var recent: Array = [] ## what anybody said of late
var played := 0.0 ## seconds the game has been played
var turn := 0; var limit := 0; var ended := true; var was := {}; var touched := {}; var about := "" ## the talk going on: how far it is, how far it goes, what was so when it began, what has been spoken of, whom the last line was about

static func read() -> void:
	if not book.is_empty(): return
	for p: String in PARTS: book[p] = []
	for name: String in FILES:
		var d: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/talk/%s.json" % name))
		if not d is Dictionary: push_error("konuşma dosyası okunamadı: " + name); continue
		for p: String in d: for row: Array in d[p]: book[p].append(rule(row, name))

## "alt=demirci hava=yagmur|kar para>=4000 bir tek +2": all of it must be so; `bir` is said once to one person;
## `tek` stands alone, with no greeting before it; `+2` lets a line weigh more than what it asks for. What a line
## asks not to be so (`!=`) weighs nothing, and asking twice about one thing weighs as once.
static func rule(row: Array, file := "") -> Dictionary:
	var need := []; var weight := 0.0; var once := false; var alone := false; var weighed := {}
	for t: String in str(row[0]).split(" ", false):
		if t == "bir": once = true; continue
		if t == "tek": alone = true; continue
		if t.begins_with("+"): weight += float(t); continue
		var op := ""
		for o: String in [">=", "<=", "!=", "=", ">", "<"]:
			if o in t: op = o; break
		if op == "": need.append([t, "?", 0.0]); continue
		var kv := t.split(op, true, 1); var v: String = kv[1]
		need.append([kv[0], op, float(v) if v.is_valid_float() else Array(v.split("|"))])
		if op != "!=" and not weighed.has(kv[0]): weighed[kv[0]] = true; weight += float(WEIGH.get(kv[0], 1.0)) # "from five to twenty" asks one thing, not two
	# Whoever passes through has words of their own (gezgin.json): what the valley says of itself is not theirs to say.
	var bare := need.is_empty()
	if file != "gezgin" and not need.any(func(n: Array) -> bool: return n[1] != "!=" and n[0] in ["sinif", "alt", "aile", "kisi"]): need.append(["sinif", "!=", ["gezgin"]])
	var you := need.any(func(n: Array) -> bool: return n[1] != "!=" and not n[0] in SELF and not n[0] in WORLD); var own := need.any(func(n: Array) -> bool: return n[1] != "!=" and n[0] in OWN)
	return {bare = bare, you = you, own = own, id = (str(row[0]) + "/" + str(row[1])).hash() & 0x7FFFFF, need = need, weight = weight, once = once, alone = alone, say = row.slice(1), file = file, ask = str(row[0])}

static func fits(need: Array, f: Dictionary) -> bool:
	for n: Array in need:
		var have: Variant = f.get(n[0]); var want: Variant = n[2]
		if want is Array:
			var hit := false
			if have is Array:
				for h: Variant in have: if str(h) in want: hit = true
			else: hit = str(have) in want
			if hit != (n[1] == "="): return false
			continue
		var x := float(have) if have is float or have is int else 0.0
		match n[1]:
			"=": if x != want: return false
			"!=": if x == want: return false
			">=": if x < want: return false
			"<=": if x > want: return false
			">": if x <= want: return false
			"<": if x >= want: return false
			_: return false
	return true

## What is wrong with the book: nothing, when it is sound.
static func problems() -> Array[String]:
	read(); var bad: Array[String] = []; var seen := {}
	for p: String in book:
		if not p in PARTS: bad.append("bilinmeyen bölüm: " + p)
		for r: Dictionary in book[p]:
			var at := "%s/%s [%s]" % [r.file, p, r.ask]
			if seen.has(r.id): bad.append("aynı satır iki kez: " + at)
			seen[r.id] = true
			if r.say.is_empty(): bad.append("sözü yok: " + at)
			for n: Array in r.need:
				if not n[0] in KEYS: bad.append("bilinmeyen koşul %s: %s" % [n[0], at])
				if n[1] == "?": bad.append("okunamayan koşul %s: %s" % [n[0], at])
				if n[2] is Array and n[1] in [">=", "<=", ">", "<"]: bad.append("sayı bekleyen koşul %s: %s" % [n[0], at])
			for s: Variant in r.say:
				if not s is String or s.strip_edges().is_empty(): bad.append("boş söz: " + at)
				elif s.length() > LONG: bad.append("uzun söz (%d): %s" % [s.length(), s])
	for p: String in PARTS:
		if not book.get(p, []).any(func(r: Dictionary) -> bool: return r.bare): bad.append("koşulsuz satırı olmayan bölüm: " + p)
		if not book.get(p, []).any(func(r: Dictionary) -> bool: return r.ask == "sinif=gezgin"): bad.append("gezginin koşulsuz satırı olmayan bölüm: " + p)
	return bad

func _of(key: String) -> Dictionary:
	if not mem.has(key): mem[key] = {n = 0, days = 0, day = 0, today = 0, car = "", said = [], hi = [], once = []}
	return mem[key]

## How well somebody among the five hundred knows the player: 0 never spoke, 1 has, 2 on three days, 3 on six.
func known(key: String) -> int:
	var m: Dictionary = mem.get(key, {}); var days := int(m.get("days", 0))
	return 3 if days >= 6 else 2 if days >= 3 else 1 if int(m.get("n", 0)) > 0 else 0

## What is so just now, for the book to be read against.
func facts(g: Game, who: Dictionary) -> Dictionary:
	var fr := g.freight; var d := g.day; var nd := g.needs; var m: Dictionary = mem.get(who.key, {}); var hours := d.minutes / 60.0; var w: Vector4 = d.weather
	var owned: Array = g.camp.hangar.owned; var car: Dictionary = Cars.of(g.truck.id); var here := g.place(); var at: Vector2 = who.get("at", Vector2.INF)
	var named: bool = who.kind == "kisi"; var today := int(m.get("day", 0)) == d.day
	var f := {sinif = who.kind, alt = who.sub, aile = who.fam, mizac = who.temper, hal = who.get("hal", "is"), hayat = who.life, kisi = who.sub if named else "", kasaba = str(who.get("town", "")).replace(" ", "_"), sira = turn}
	f.n = int(m.get("n", 0)); f.bugun = int(m.get("today", 0)) if today else 0
	f.tanis = g.bonds.level(who.sub) if named else known(who.key); f.bag = g.bonds.level(who.sub) if named else 0; f.soz = int(named and g.bonds.owes(who.sub))
	f.gun = d.day; f.oyun = played / 3600.0; f.para = fr.money; f.seviye = g.story.level(); f.sefer = fr.deliveries; f.yardim = g.director.helped
	f.kopru = int(fr.north.open()); f.gecit = int(fr.crossing.complete()); f.tunel = int(fr.tunnel.opened); f.iskele = int(fr.ferry.built)
	f.aracsiz = int(owned.is_empty()); f.arac = "" if owned.is_empty() else g.truck.id; f.fiyat = 0 if owned.is_empty() else int(car.get("price", 0)); f.agir = int(not owned.is_empty() and float(car.get("kg", 0)) >= 2600)
	f.garaj = owned.size(); f.yeni_arac = int(not owned.is_empty() and str(m.get("car", "")) != "" and m.car != g.truck.id); f.camur = 0.0 if owned.is_empty() else g.fx.dirt
	f.yaya = int(owned.is_empty() or g.truck.global_position.distance_to(here) > 120)
	var own := g.plots.list.filter(func(p: Dictionary) -> bool: return p.owned); var camp: Dictionary = g.camp.campsite.at
	f.arsa = own.size(); f.ev = own.filter(func(p: Dictionary) -> bool: return p.stage >= Plots.DONE).size(); f.kamp = g.camp.campsite.level()
	f.komsu = int(at.is_finite() and (own.any(func(p: Dictionary) -> bool: return Vector2(p.x, p.z).distance_to(at) < NEAR) or not camp.is_empty() and Vector2(camp.x, camp.z).distance_to(at) < NEAR))
	f.islak = int(nd.wet > .5); f.usumus = int(nd.warmth < 35); f.ac = int(nd.hunger < 25); f.susuz = int(nd.thirst < 25); f.yorgun = int(nd.energy < 25); f.kirli = int(nd.hygiene < 25)
	f.saat = hours; f.vakit = "gece" if hours < 5 or hours >= 21.5 else "sabah" if hours < 11 else "ogle" if hours < 16.5 else "aksam"
	f.hava = "kar" if w.y > .08 and d.snowy > .5 else "yagmur" if w.y > .08 else "islak" if w.z > .3 else "kapali" if w.x > .55 else "acik"
	f.sis = int(Climate.lying(Day.mist_at(hours, float(f.vakit == "gece"), w.y)) > .6 and d.thick > 1.25)
	var i: int = fr.valley.TOWNS.find(who.get("town", "")); f.kitlik = int(i > 0 and fr.valley.hungry(i)); f.dag = fr.peak.now
	f.cam = g.troubles.road; f.fener = g.troubles.lamp
	f.manzara = g.sights.found.size(); f.kamp_yeri = g.retreats.found.size(); f.hayvan = g.leisure.seen.size(); f.foto = g.leisure.photos.size()
	return f

## The rule of this part that asks for the most of what is so. What this person said of late stands back behind
## everything they have not; what somebody else has just said stands back a step and a half.
func choose(part: String, f: Dictionary, key: String) -> Dictionary:
	read(); var m: Dictionary = mem.get(key, {}); var said: Array = m.get("said" if part == "soz" else "hi", []); var once: Array = m.get("once", []); var best := []; var top := -1e9
	for r: Dictionary in book[part]:
		if r.once and once.has(float(r.id)): continue
		if r.alone and int(f.get("sira", 0)) > 0: continue # how a talk is opened is not said in the middle of one
		if part != "veda" and not touched.is_empty() and r.need.any(func(n: Array) -> bool: return touched.has(n[0])): continue
		if not fits(r.need, f): continue
		var s: float = r.weight; var i := said.rfind(float(r.id))
		if i >= 0: s -= 50.0 + i
		elif recent.has(float(r.id)): s -= 1.5
		if part == "soz" and (about == "you" and r.own and not r.you or about == "own" and r.you): s += BACK
		if s > top + .01: top = s; best = [r]
		elif s > top - .01: best.append(r)
	return {} if best.is_empty() else best[Folk.mix(key.hash() + int(f.get("n", 0)) * 31 + int(f.get("sira", 0)) * 7 + int(f.get("gun", 0)), 11) % best.size()]

func _note(key: String, r: Dictionary, part := "soz") -> void:
	var m := _of(key); var list: Array = m.said if part == "soz" else m.hi; list.append(float(r.id)); recent.append(float(r.id))
	for n: Array in r.need: if not n[0] in SELF: touched[n[0]] = true
	if part == "soz": about = "you" if r.you else "own" if r.own else ""
	while list.size() > (KEPT if part == "soz" else GREETED): list.pop_front()
	while recent.size() > HEARD: recent.pop_front()
	if r.once: m.once.append(float(r.id))

## The words of a rule as this person says them: one of its wordings, and what they call the player.
func words(r: Dictionary, f: Dictionary, who: Dictionary) -> String:
	if r.is_empty(): return ""
	var s: String = r.say[Folk.mix(str(who.key).hash() + int(f.get("n", 0)), 13) % r.say.size()]
	var call: String = "komşu" if int(f.get("komsu", 0)) and who.kind == "isci" else who.get("call", "usta")
	return s.replace("{H}", capital(call)).replace("{h}", call).replace("{es}", who.get("mate", "bizimki"))

static func capital(s: String) -> String: return ("İ" if s.begins_with("i") else s.left(1).to_upper()) + s.substr(1)

## The player walks up to `who` {key, kind, sub, fam, temper, call, life, town, hal, at, mate}: a greeting, when one
## is due and there is room, and what is most on their mind.
func open(g: Game, who: Dictionary) -> String:
	turn = 0; ended = false; touched = {}; about = ""; var f := facts(g, who); was = f; limit = maxi(1, int(TURNS.get(who.temper, 3)) - int(f.bugun > 0))
	var body := choose("soz", f, who.key); var b := words(body, f, who)
	if not body.is_empty(): _note(who.key, body)
	var hi := {} if body.get("alone", false) else choose("selam", f, who.key); var a := words(hi, f, who)
	var m := _of(who.key); if m.day != g.day.day: m.days += 1; m.today = 0
	m.n += 1; m.day = g.day.day; m.today += 1; if not g.camp.hangar.owned.is_empty(): m.car = g.truck.id
	if a == "" or a.length() + b.length() + 1 > ROOM: return b
	_note(who.key, hi, "selam"); return a + " " + b if b else a

## The player asks what else there is: the next thing on their mind, or a word to end it when they have had enough.
func more(g: Game, who: Dictionary) -> String:
	turn += 1; var f := facts(g, who)
	for k: String in ["n", "bugun", "tanis", "yeni_arac"]: f[k] = was.get(k, f[k]) # as it was when the talk began, not as the talk itself has made it
	var last := turn >= limit; var r := choose("veda" if last else "soz", f, who.key); ended = last
	if not r.is_empty(): _note(who.key, r, "veda" if last else "soz")
	return words(r, f, who)

func left() -> bool: return not ended

func snapshot() -> Dictionary: return {mem = mem, recent = recent, played = played}
func restore(d: Variant) -> void:
	mem = {}; recent = []; played = 0.0; ended = true; touched = {}; about = ""
	if not d is Dictionary: return
	if d.get("mem") is Dictionary:
		for k: String in d.mem:
			var v: Variant = d.mem[k]; if not v is Dictionary: continue
			var m := _of(k); m.n = int(v.get("n", 0)) if Things.number(v.get("n")) else 0; m.days = int(v.get("days", 0)) if Things.number(v.get("days")) else 0; m.day = int(v.get("day", 0)) if Things.number(v.get("day")) else 0; m.today = int(v.get("today", 0)) if Things.number(v.get("today")) else 0
			m.car = str(v.get("car", "")); m.said = (v.said as Array).filter(Things.number) if v.get("said") is Array else []; m.hi = (v.hi as Array).filter(Things.number) if v.get("hi") is Array else []; m.once = (v.once as Array).filter(Things.number) if v.get("once") is Array else []
	if d.get("recent") is Array: recent = (d.recent as Array).filter(Things.number)
	if Things.number(d.get("played")): played = maxf(0, d.played)
