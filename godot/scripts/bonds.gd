class_name Bonds
## The acquaintance ledger (Adım 3). For each of the valley's fourteen named people: whether they know the player, the
## good turns the player has done them, and what the player has given their word on. Talk and prices read it.
## Nothing here is about love: the ties are neighbourliness, a good turn and a word kept (YOL-HARITASI · Yön 5).
## Plain rules, no dice: the same deeds always make the same standing.
const LEVELS := ["Yabancı", "Tanış", "Ahbap", "Güvenilen"]
const DAYS := 3 ## days of talk that count towards knowing somebody
const TURN := 2; const KEPT := 3; const OWED := 3 ## what a good turn, a word kept, and a word still owed weigh
const AHBAP := 4; const TRUST := 8 ## the score at which one is a familiar face, and at which one's word is taken
const CUT := [0.0, 0.0, .05, .10] ## what a shop takes off for somebody its people know that well
const FADE := 5 * 1440.0 ## how long a word that was not kept is still spoken of, if no good turn makes it good sooner
const REACH := 350.0 ## how far from their place of work a person's good word carries to a shop
## Where each of them works: the shop next door gives their friends a better price.
const PLACE := {cem = Vector2(4, -17), murat = Vector2(388, -416), salih = Vector2(17, -12), orhan = Vector2(-28, -11), vedat = Vector2(399, -410), halil = Vector2(388, -511), yusuf = Vector2(-11, 511), bekir = Vector2(-13, 505),
	ibrahim = Vector2(18, 1156), osman = Vector2(35, 1124), ali = Vector2(877, 115), kemal = Vector2(1062, 105), feride = Vector2(-12, 522), seher = Vector2(887, 109)}
const NAMES := {cem = "Cem Usta", murat = "Murat", salih = "Salih", orhan = "Orhan", vedat = "Vedat", halil = "Halil", yusuf = "Yusuf", bekir = "Bekir", ibrahim = "İbrahim", osman = "Osman", ali = "Ali", kemal = "Kemal", feride = "Feride", seher = "Seher"}
## Whose table a crate run to each place fills (valley.gd's places 1 to 4).
const FED := {1: ["vedat", "halil", "murat"], 2: ["yusuf", "bekir", "feride"], 3: ["ibrahim", "osman"], 4: ["ali", "seher"]}
var who := {} ## key -> {days, last, deeds, word, kept, tip}

func of(key: String) -> Dictionary:
	if not who.has(key): who[key] = {days = 0, last = 0, deeds = [], word = {}, kept = 0, tip = false}
	return who[key]
func met(key: String) -> bool: return who.has(key) and who[key].days > 0
## A talk. Only the first of a day counts, and only three days' worth. True the first time ever.
func spoke(key: String, day: int) -> bool:
	var r := of(key); var first: bool = r.days == 0
	if r.last != day: r.last = day; r.days = mini(DAYS, r.days + 1)
	return first
## A good turn, each kind once. It also makes a broken word good: a late promise is forgotten over a favour.
func deed(key: String, id: String) -> bool:
	var r := of(key); if id in r.deeds: return false
	r.deeds.append(id); if r.word.get("late", false): r.word = {}
	return true
## The player's word: what for, until when (minutes since day one), and how it is spoken of in the ledger.
func promise(key: String, id: String, due: float, text: String) -> void: of(key).word = {id = id, due = due, text = text, late = false}
func word(key: String) -> Dictionary: return who[key].word if who.has(key) else {}
func owes(key: String) -> bool: return word(key).get("late", false)
## What was promised is done. "kept" in time, "late" after it (the debt is cleared, no more), "" when nothing was promised.
func keep(key: String, id: String, clock: float) -> String:
	var w := word(key); if w.get("id", "") != id: return ""
	var late: bool = w.late or clock > w.due; who[key].word = {}
	if not late: who[key].kept += 1
	return "late" if late else "kept"
## What was promised was done by somebody else: it can no longer be kept, only made good by a favour or forgotten in time.
func broke(key: String, id: String, clock: float) -> void:
	var w := word(key); if w.get("id", "") != id: return
	who[key].word = {id = "borc", due = minf(w.due, clock), text = "Tutulmayan söz", late = true}
## The clock runs past a promise: it is owed from now on, and after FADE it is no longer spoken of. Whose word just fell due.
func tick(clock: float) -> Array:
	var out := []
	for key in who:
		var w: Dictionary = who[key].word
		if w and not w.late and clock > w.due: w.late = true; out.append(key)
		elif w and w.late and clock > w.due + FADE: who[key].word = {}
	return out
func score(key: String) -> int:
	if not who.has(key): return 0
	var r: Dictionary = who[key]; return r.days + TURN * r.deeds.size() + KEPT * r.kept - (OWED if r.word.get("late", false) else 0)
## 0 a stranger, 1 met, 2 a familiar face, 3 trusted. Nobody trusts a word that is still owed.
func level(key: String) -> int:
	if not met(key): return 0
	var s := score(key); return 3 if s >= TRUST and not owes(key) else 2 if s >= AHBAP else 1
func title(key: String) -> String: return LEVELS[level(key)]
## The ledger's line for one person: standing, good turns, the word given.
func line(key: String, clock := 0.0) -> String:
	var r := of(key); var parts := [title(key)]
	if r.deeds.size(): parts.append("%d iyilik" % r.deeds.size())
	if r.kept: parts.append("%d söz tutuldu" % r.kept)
	if r.word: parts.append("Tutulmayan söz · bir iyilik unutturur" if r.word.id == "borc" else "Söz bekliyor: " + r.word.text if r.word.late else "Söz: %s · %s" % [r.word.text, until(r.word.due, clock)])
	return " · ".join(parts)
static func until(due: float, clock: float) -> String:
	var day := int(due / 1440) - int(clock / 1440); var hour := "%02d.%02d" % [int(fmod(due, 1440)) / 60, int(fmod(due, 1440)) % 60]
	return ("bugün " if day <= 0 else "yarın " if day == 1 else "%d gün sonra " % day) + hour
## The better price at a shop standing here: the best standing among the people who work near it, unless a word is owed
## to one of them. {cut, key}.
func patron(at: Vector2) -> Dictionary:
	var best := {cut = 0.0, key = ""}
	for key in PLACE:
		if PLACE[key].distance_to(at) > REACH or not who.has(key): continue
		if owes(key): return {cut = 0.0, key = key, owed = true}
		var c: float = CUT[level(key)]; if c > best.cut: best = {cut = c, key = key}
	return best
static func price(n: int, cut: float) -> int: return maxi(1, roundi(n * (1.0 - cut))) if cut > 0 else n

func snapshot() -> Dictionary:
	var out := {}
	for key in who:
		var r: Dictionary = who[key]; if r.days or r.deeds or r.word or r.kept: out[key] = {days = r.days, last = r.last, deeds = r.deeds.duplicate(), word = r.word.duplicate(), kept = r.kept, tip = r.tip}
	return out
func restore(d: Variant) -> void:
	who.clear(); if not d is Dictionary: return
	for key in d:
		var v: Variant = d[key]; if not ((key is String or key is StringName) and PLACE.has(key) and v is Dictionary): continue
		var r := of(str(key))
		if Things.number(v.get("days")): r.days = clampi(int(v.days), 0, DAYS)
		if Things.number(v.get("last")): r.last = maxi(0, int(v.last))
		if Things.number(v.get("kept")): r.kept = clampi(int(v.kept), 0, 1000)
		if v.get("deeds") is Array: for id in v.deeds.slice(0, 400): if id is String and not id in r.deeds: r.deeds.append(id.left(24))
		r.tip = v.get("tip") is bool and v.tip
		var w: Variant = v.get("word")
		if w is Dictionary and w.get("id") is String and w.get("text") is String and Things.number(w.get("due")): r.word = {id = w.id.left(24), due = float(w.due), text = w.text.left(80), late = w.get("late") is bool and w.late}
