class_name Story
## Chapters (a map each), missions that open one another, steps inside a mission (story.ts). Several are open at once and
## all of them listen; the player leads with the one they like. The game only tells what happened
## (`tell("fish")`) and answers how things stand (`fact`); what that means is in data/chapters.json, the web game's own;
## data/prologue.json comes before it and is only here.
const LEVELS := [0, 100, 250, 450, 700, 1000, 1400, 1850, 2350, 2900, 3500, 4200]
const SIDE := {fish = 10, fell = 12, deliver = 50, sell = 4, stack = 1, sleep = 10, boil = 6, tie = 3, discover = 40}
static var book: Array = []
var chapter := 1; var xp := 0.0; var done := {}; var counts := {}; var lead := ""; var news: Array[Dictionary] = []; var shown := ""
## Free roaming, as the game is played: no mission leads until the player goes to where it waits or picks it from the list.
## Everything still counts in silence. Off in the tests of the old chain and for the test driver, which follow one mission after the other.
var roam := false
## Where a mission waits for the player (a place Guide knows). "" waits nowhere: it only counts along.
const WAITS := {barinak = "home", su = "campfire", odunluk = "campaxe", aksam = "campshore", gece = "home", koy = "pump", daggolu = "pump", ilkis = "board", donus = "board", karadere = "board", akdag = "board", golhisar = "board", tunel = "board",
	yenikamp = "shop", atolye = "shop", anakamp = "shop", yerlesik = "part", arsa = "plot", malzeme = "plot", ev = "plot", manzara = "", kasif = "", vadi = "", nakliye = "", erzak = "", birikim = "", balikci = ""}
func guided() -> bool: return not roam or book[chapter].id == "prolog"
## Lets the mission at hand go: it waits where it was, with what was done for it.
func release() -> void:
	var id: String = now().get("id", "")
	if id: off[id] = true
	lead = ""; shown = ""; _now = {}
## What the player has let go: it waits on the map, and walking past does not start it again. Picked from the list it is back.
var off := {}
var fact := func(_what: String) -> float: return 0.0
var pay := func(_n: int) -> void: pass

## Things that stay done: the axe may be in the bag before the story asks for it, the job taken, the rack full.
const HELD := ["axe", "tarp", "accept", "load", "stack"]

func _init() -> void:
	if book.is_empty(): for f in ["prologue", "chapters"]: book.append_array(JSON.parse_string(FileAccess.get_file_as_string("res://data/%s.json" % f)))
	chapter = place("camligol"); _begin()
## Where in the book a chapter is. The prologue came first later on: a game that knows nothing of it is past it.
static func place(id: String) -> int:
	for i in book.size(): if book[i].id == id: return i
	return -1
func start(id: String) -> void: chapter = maxi(0, place(id)); done.clear(); counts.clear(); xp = 0; lead = ""; shown = ""; news.clear(); _begin(); look()
func missions() -> Array: return book[chapter].missions
## Not done yet, and all it waits for is.
func ready(m: Dictionary) -> bool: return not done.has(m.id) and m.get("needs", []).all(func(id: String) -> bool: return done.has(id))
func open() -> Array: return missions().filter(ready)
## The one on the screen: the player's choice, or the first that is open.
func now() -> Dictionary:
	if lead != _at or not _now or done.has(_now.id):
		_now = {}; _at = lead
		for m in missions(): if ready(m) and (m.id == lead or (not _now and guided())): _now = m
	return _now
func choose(id: String) -> void: if open().any(func(m: Dictionary) -> bool: return m.id == id): lead = id; off.erase(id); shown = ""; look()
var _now := {}; var _at := ""
var count: PackedFloat64Array:
	get: return counts.get(now().get("id", ""), PackedFloat64Array())
func _begin() -> void:
	_now = {}
	for m in open(): if not counts.has(m.id): var c := PackedFloat64Array(); c.resize(m.steps.size()); counts[m.id] = c
static func need(s: Dictionary) -> float: return s.get("n", 1.0)
func full(i: int, m := now()) -> bool: return not m.is_empty() and counts[m.id][i] >= need(m.steps[i])
func level() -> int:
	var l := 1
	while l < LEVELS.size() and xp >= LEVELS[l]: l += 1
	return l
## The way from this level to the next, 0 to 1.
func part() -> float: var l := level(); return 1.0 if l >= LEVELS.size() else (xp - LEVELS[l - 1]) / (LEVELS[l] - LEVELS[l - 1])
## Number of the first step still open, or -1.
func turn(m := now()) -> int:
	for i in m.get("steps", []).size(): if not full(i, m): return i
	return -1
func step() -> Dictionary: var i := turn(); return now().steps[i] if i >= 0 else {}

## Something was done. Every step of every open mission listens, whatever its turn.
func tell(what: String, n := 1.0) -> void:
	if not n > 0: return
	_gain(SIDE.get(what, 0) * n)
	for m in open(): for i in m.steps.size(): if m.steps[i].get("on", "") == what: counts[m.id][i] = minf(need(m.steps[i]), counts[m.id][i] + n)
	look()
func _gain(n: float) -> void:
	var l := level(); xp += n
	if level() > l: news.append({kind = "level", text = "Seviye %d" % level(), pay = 0})

## Reads how things stand and closes what is done. A mission that opens another passes the lead on to it.
func look() -> void:
	for guard in 40:
		var ended := {}
		for m in open():
			var c: PackedFloat64Array = counts[m.id]
			# What has to be so is looked at only when its turn comes, and once it was so it counts.
			for i in c.size():
				if c[i] >= need(m.steps[i]): continue
				if m.steps[i].has("has"): c[i] = minf(need(m.steps[i]), maxf(0, fact.call(m.steps[i].has)))
				elif m.steps[i].get("on", "") in HELD: c[i] = maxf(c[i], minf(need(m.steps[i]), fact.call(m.steps[i].on)))
				if c[i] < need(m.steps[i]): break
			counts[m.id] = c
			if turn(m) < 0: ended = m; break
		if not ended:
			var i := turn(); var key := "%s%d" % [now().get("id", ""), i]
			if i >= 0 and key != shown: shown = key; news.append({kind = "step", text = step().text, pay = 0})
			return
		var coins := int(ended.get("pay", 0)); var led: bool = now().get("id", "") == ended.id; var before := open().map(func(m: Dictionary) -> String: return m.id); var tutor := guided(); done[ended.id] = true; counts.erase(ended.id); news.append({kind = "mission", text = ended.name, pay = coins})
		if ended.has("message"): news.back().note = ended.message
		if coins: pay.call(coins)
		_gain(ended.xp)
		if not tutor: # free: nothing takes the lead by itself, what has opened is only announced
			if led: lead = ""
			for m in open(): if not m.id in before and WAITS.get(m.id, "x") != "": news.append({kind = "offer", text = m.name, pay = 0, note = "Yeni görev · haritada bekliyor"})
		elif led: # on with what this one opened, or with whatever is first
			lead = ""
			for id in ended.get("next", []):
				if not lead and open().any(func(m: Dictionary) -> bool: return m.id == id): lead = id
			for m in open(): if not lead and ended.id in m.get("needs", []): lead = m.id
		if open().is_empty() and chapter + 1 < book.size() and book[chapter + 1].missions:
			chapter += 1; news.append({kind = "chapter", text = book[chapter].name, pay = 0}); _begin()
			if tutor and roam and open(): lead = open()[0].id # the first one after the prologue is handed over; from then on the valley is the player's
		_begin()

func snapshot() -> Dictionary:
	var all := {}
	for id in counts: all[id] = Array(counts[id])
	return {chapter = chapter, book = book[chapter].id, xp = roundi(xp), done = done.keys(), at = now().get("id", ""), count = Array(count), all = all, off = off.keys()}
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	if d.get("book") is String and place(d.book) >= 0: chapter = place(d.book)
	elif Things.number(d.get("chapter")): chapter = clampi(int(d.chapter) + place("camligol"), 0, book.size() - 1)
	if Things.number(d.get("xp")): xp = clampf(d.xp, 0, 1e6)
	if d.get("done") is Array: done.clear(); for c in book: for m in c.missions: if d.done.has(m.id): done[m.id] = true
	off.clear(); if d.get("off") is Array: for id in d.off: if id is String: off[id] = true
	counts.clear(); _begin(); var at: Variant = d.get("at"); lead = at if at is String and counts.has(at) else ""
	# Before 3.0 only the mission at hand was kept. A mission that has changed since the save begins again.
	var all: Dictionary = d.all if d.get("all") is Dictionary else {at: d.get("count")} if at is String else {}
	for m in open():
		var l: Variant = all.get(m.id); if not l is Array or l.size() != m.steps.size() or not l.all(Things.number): continue
		for i in l.size(): counts[m.id][i] = clampf(l[i], 0, need(m.steps[i]))
