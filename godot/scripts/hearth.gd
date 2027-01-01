class_name Hearth
## The talk by the camp fire (Adım 3). Of an evening Cem Usta sits at the first camp and tells what the day was: not
## a fixed line, but what really happened, the weightiest first. Nothing is drawn by lot; a quiet day is told as one.
const KEEP := 40
const ORDER := ["gecikti", "patika", "isik", "fener", "erzak", "yardim", "tutuldu", "kitlik", "seyir", "fish", "fell", "sefer", "rain", "quiet"]
const LINES := {
	gecikti = "%s sözünü bekliyormuş. Geç kalan söz yaş odun gibidir. Yanmaz, tüter.",
	patika = "Karadere’den haber geldi. Sırt patikasındaki çamı sen kaldırmışsın. Ekip bu akşam kuru ayakla dönmüş.",
	isik = "Gölhisar’ın feneri bu gece yanıyormuş. Kayıkçı ışığı görünce evini bulur. İyi iş.",
	fener = "Seher’in direğine fener asılmış. O kıyı yıllardır o ışığa bakar.",
	erzak = "%s bugün erzağına kavuşmuş. Aç yatan olmadı, senin sayende.",
	yardim = "Yolda birine el uzatmışsın: %s. Vadide haber arabadan hızlı gider.",
	tutuldu = "Sözünü tutmuşsun, %s anlattı. Burada söz senetten sağlamdır.",
	kitlik = "%s iki akşamdır aç yatıyor. Yarın yolun düşerse arabaya bir kasa at.",
	seyir = "Bugün yukarı çıkmışsın: %s. Ben oraya en son babamla gitmiştim.",
	fish = "Balık tutmuşsun. Ateş hazır, tuzu da bende.",
	fell = "Ağaç kesmişsin bugün. Odunu kurumaya bırak, yaş odun ateşi boğar.",
	sefer = "Bugün %d sefer yaptın. Yük yerine varınca insanın içi rahat eder.",
	rain = "Yağmur odunu ıslattı ama ateş tuttu. Yarın yollar çamur, ağırdan al.",
	quiet = "Sakin bir gün oldu. Vadide her gün bir şey olmak zorunda değil."
}
const LAST := "Bugünlük anlatacağım bu kadar. Ateşe bir odun at, otur."
var log: Array = [] ## [day, what, of whom or where], oldest first
var night := 0; var said := 0 ## the evening he is telling of, and how much of it he has told

func mark(day: int, what: String, of := "") -> void:
	if not LINES.has(what) or log.any(func(e: Array) -> bool: return e[0] == day and e[1] == what and e[2] == of): return
	log.append([day, what, of]); if log.size() > KEEP: log.pop_front()
## What there is to tell of this day, the weightiest first.
func lines(g: Game) -> Array:
	var day: int = g.day.day; var seen := {}; var out := []; var trips := 0
	for e: Array in log:
		if e[0] != day: continue
		if e[1] == "sefer": trips += 1
		else: seen[e[1]] = seen.get(e[1], []) + [e[2]]
	for t: String in g.freight.valley.hungry_towns(): seen["kitlik"] = seen.get("kitlik", []) + [t]
	for e: Array in g.leisure.diary:
		if e[0] != day: continue
		if e[2] == "sight" and e[4] != "" and e[4] != "Gölhisar": seen["seyir"] = seen.get("seyir", []) + [e[4]]
		elif e[2] in ["fish", "fell"]: seen[e[2]] = [""]
	if trips: seen["sefer"] = [trips]
	if g.day.weather.y > .2: seen["rain"] = [""]
	for k: String in ORDER: for of in seen.get(k, []): out.append(LINES[k] % of if "%" in LINES[k] else LINES[k])
	return out if out else [LINES.quiet]
## The next thing he says tonight; "" once he has told it all and said so.
func tell(g: Game) -> String:
	if night != g.day.day: night = g.day.day; said = 0
	var l := lines(g); said += 1
	return l[said - 1] if said <= l.size() else LAST if said == l.size() + 1 else ""

func snapshot() -> Dictionary: return {log = log, night = night, said = said}
func restore(d: Variant) -> void:
	log.clear(); night = 0; said = 0; if not d is Dictionary: return
	for e in (d.get("log") if d.get("log") is Array else []).slice(0, KEEP):
		if e is Array and e.size() == 3 and Things.number(e[0]) and e[1] is String and LINES.has(e[1]) and (e[2] is String or Things.number(e[2])): log.append([int(e[0]), e[1], e[2].left(40) if e[2] is String else int(e[2])])
	if Things.number(d.get("night")): night = int(d.night)
	if Things.number(d.get("said")): said = clampi(int(d.said), 0, 99)
