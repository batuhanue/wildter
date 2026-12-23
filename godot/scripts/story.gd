class_name Story
## Chapters (a map each), missions in a row, steps inside a mission (story.ts). The game only tells what happened
## (`tell("fish")`) and answers how things stand (`fact`); what that means is in data/chapters.json, the web game's own.
const LEVELS := [0, 100, 250, 450, 700, 1000, 1400, 1850, 2350, 2900, 3500, 4200]
const SIDE := {fish = 10, fell = 12, deliver = 50, sell = 4, stack = 1, sleep = 10, boil = 6, tie = 3}
static var book: Array = []
var chapter := 0; var xp := 0.0; var done := {}; var count := PackedFloat64Array(); var news: Array[Dictionary] = []; var shown := ""
var fact := func(_what: String) -> float: return 0.0
var pay := func(_n: int) -> void: pass

## Things that stay done: the axe may be in the bag before the story asks for it, the job taken, the rack full.
const HELD := ["axe", "tarp", "accept", "load", "stack"]

func _init() -> void:
	if book.is_empty(): book = JSON.parse_string(FileAccess.get_file_as_string("res://data/chapters.json"))
	_begin()
func missions() -> Array: return book[chapter].missions
func now() -> Dictionary:
	for m in missions(): if not done.has(m.id): return m
	return {}
func _begin() -> void: count = PackedFloat64Array(); count.resize(now().get("steps", []).size())
static func need(s: Dictionary) -> float: return s.get("n", 1.0)
func full(i: int) -> bool: var m := now(); return not m.is_empty() and count[i] >= need(m.steps[i])
func level() -> int:
	var l := 1
	while l < LEVELS.size() and xp >= LEVELS[l]: l += 1
	return l
## The way from this level to the next, 0 to 1.
func part() -> float: var l := level(); return 1.0 if l >= LEVELS.size() else (xp - LEVELS[l - 1]) / (LEVELS[l] - LEVELS[l - 1])
## Number of the first step still open, or -1.
func turn() -> int:
	for i in count.size(): if not full(i): return i
	return -1
func step() -> Dictionary: var i := turn(); return now().steps[i] if i >= 0 else {}

## Something was done. Every step of the mission listens, whatever its turn.
func tell(what: String, n := 1.0) -> void:
	if not n > 0: return
	_gain(SIDE.get(what, 0) * n); var m := now()
	for i in count.size(): if m.steps[i].get("on", "") == what: count[i] = minf(need(m.steps[i]), count[i] + n)
	look()
func _gain(n: float) -> void:
	var l := level(); xp += n
	if level() > l: news.append({kind = "level", text = "Seviye %d" % level(), pay = 0})

## Reads how things stand and moves on when all is done.
func look() -> void:
	for guard in 40:
		var m := now(); if m.is_empty(): return
		# What has to be so is looked at only when its turn comes, and once it was so it counts.
		for i in count.size():
			if full(i): continue
			if m.steps[i].has("has"): count[i] = minf(need(m.steps[i]), maxf(0, fact.call(m.steps[i].has)))
			elif m.steps[i].get("on", "") in HELD: count[i] = maxf(count[i], minf(need(m.steps[i]), fact.call(m.steps[i].on)))
			if not full(i): break
		var i := turn()
		if i >= 0:
			var key := "%s%d" % [m.id, i]
			if key != shown: shown = key; news.append({kind = "step", text = m.steps[i].text, pay = 0})
			return
		var coins := int(m.get("pay", 0)); done[m.id] = true; news.append({kind = "mission", text = m.name, pay = coins})
		if coins: pay.call(coins)
		_gain(m.xp)
		if now().is_empty() and chapter + 1 < book.size() and book[chapter + 1].missions: chapter += 1; news.append({kind = "chapter", text = book[chapter].name, pay = 0})
		_begin()

func snapshot() -> Dictionary: return {chapter = chapter, xp = roundi(xp), done = done.keys(), at = now().get("id", ""), count = Array(count)}
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	if Things.number(d.get("chapter")): chapter = clampi(int(d.chapter), 0, book.size() - 1)
	if Things.number(d.get("xp")): xp = clampf(d.xp, 0, 1e6)
	if d.get("done") is Array: for c in book: for m in c.missions: if d.done.has(m.id): done[m.id] = true
	_begin(); var l: Variant = d.get("count"); var m := now()
	# A mission that has changed since the save begins again.
	if m and d.get("at") == m.id and l is Array and l.size() == count.size() and l.all(Things.number): for i in l.size(): count[i] = clampf(l[i], 0, need(m.steps[i]))
