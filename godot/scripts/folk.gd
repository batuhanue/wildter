class_name Folk
extends RefCounted
## Who each of the five hundred is (docs/gameplay/KONUSMA.md): one of four kinds of people, a trade or a way of being
## old, young or passing through, a temper, the word they call a stranger by and two things of their own life.
## Nothing is drawn by lot: the number a person has in the valley decides all of it, the same on every phone and in
## every save. What they say with it is chatter.gd's.

const KINDS := ["isci", "yasli", "genc", "gezgin"]
const KIND_NAMES := {isci = "İşçiler", yasli = "Yaşlılar", genc = "Gençler", gezgin = "Gezginler", kisi = "Tanıdıklar"}
const TEMPERS := ["konuskan", "ketum", "sakaci", "huysuz", "merakli", "agirbasli"]
## The trades, by the building a pair works at: what the lines call it, what the sheet writes.
const TRADES := {
	market = [["manav", "Manav"], ["pazarci", "Pazarcı"], ["bakkal", "Bakkal"], ["kasap", "Kasap"]],
	repair_shop = [["kaportaci", "Kaportacı"], ["lastikci", "Lastikçi"], ["motorcu", "Motor ustası"], ["elektrikci", "Oto elektrikçi"]],
	workshop = [["demirci", "Demirci"], ["kaynakci", "Kaynakçı"], ["marangoz", "Marangoz"], ["nalbant", "Nalbant"]],
	red_farm = [["ciftci", "Çiftçi"], ["bahcivan", "Bahçıvan"], ["arici", "Arıcı"], ["sutcu", "Sütçü"]],
	barn = [["coban", "Çoban"], ["seyis", "Seyis"], ["peynirci", "Peynirci"]],
	hay_store = [["depocu", "Depocu"], ["harmanci", "Harmancı"], ["hamal", "Hamal"]],
	fuel_station = [["pompaci", "Pompacı"], ["sofor", "Şoför"]],
	lumber_mill = [["hizarci", "Hızarcı"], ["dogramaci", "Doğramacı"], ["oduncu", "Oduncu"]],
	chalet_inn = [["hanci", "Hancı"], ["firinci", "Fırıncı"], ["asci", "Aşçı"]],
	wooden_cabin = [["balikci", "Balıkçı"], ["sazci", "Saz işçisi"], ["kayikci", "Kayıkçı"]]
}
## What a trade belongs to: lines written for the family are said by all of its trades.
const FAMILY := {market = "esnaf", repair_shop = "oto", workshop = "zanaat", red_farm = "toprak", barn = "hayvan", hay_store = "toprak", fuel_station = "yol", lumber_mill = "orman", chalet_inn = "han", wooden_cabin = "su"}
const OLD := {
	market = ["emekli_esnaf", "Emekli esnaf"], repair_shop = ["emekli_usta", "Emekli usta"], workshop = ["emekli_usta", "Emekli usta"],
	red_farm = ["eski_ciftci", "Eski çiftçi"], hay_store = ["eski_ciftci", "Eski çiftçi"], barn = ["eski_coban", "Eski çoban"],
	fuel_station = ["eski_sofor", "Emekli şoför"], lumber_mill = ["eski_oduncu", "Eski oduncu"], chalet_inn = ["eski_hanci", "Eski hancı"],
	wooden_cabin = ["eski_balikci", "Eski balıkçı"]
}
const YOUNG := {
	market = [["tezgahtar", "Tezgâhtar"], ["ogrenci", "Öğrenci"]], repair_shop = [["cirak", "Çırak"]], workshop = [["cirak", "Çırak"], ["ogrenci", "Öğrenci"]],
	red_farm = [["yamak", "Çiftlik yamağı"], ["ogrenci", "Öğrenci"]], barn = [["yamak", "Çoban yamağı"]], hay_store = [["yamak", "Yamak"], ["ogrenci", "Öğrenci"]],
	fuel_station = [["cirak", "Çırak"]], lumber_mill = [["cirak", "Çırak"]], chalet_inn = [["garson", "Garson"]], wooden_cabin = [["cirak", "Balıkçı çırağı"]]
}
## Who passes through, and where such people are found: an inn has guests, a pump has drivers, a cabin by the water
## campers, a market somebody with a bundle to sell. Out of a hundred who work there, this many are not from here.
const PASSING := {
	chalet_inn = [["yuruyuscu", "Yürüyüşçü"], ["fotografci", "Fotoğrafçı"], ["kuscu", "Kuş gözlemcisi"]],
	fuel_station = [["kamyoncu", "Kamyon şoförü"]], wooden_cabin = [["kampci", "Kampçı"], ["oltaci", "Olta meraklısı"]], market = [["seyyar", "Seyyar satıcı"]]
}
const GUESTS := {chalet_inn = 42, fuel_station = 34, wooden_cabin = 50, market = 7}
const AGED := 16; const YOUTH := 15 ## out of a hundred who are from here
## What they call somebody they do not know. None of them says whether the player is a man or a woman.
const CALLS := {isci = ["usta", "kardeş", "hemşerim"], yasli = ["evlat", "yeğenim", "çocuğum"], genc = ["usta", "kaptan", "hocam"], gezgin = ["kardeş", "hemşerim", "arkadaş"], kisi = ["usta"]}
## Two of these are a person's own: what they bring up when there is nothing else to say.
const LIVES := {
	isci = ["diz", "gurbet", "yerli", "borc", "kopek", "bahce", "cay", "radyo", "tavla", "olta", "motor", "kis"],
	yasli = ["diz", "gurbet", "yerli", "bahce", "cay", "radyo", "tavla", "kis", "saz", "kopek"],
	genc = ["motor", "okuma", "saz", "olta", "kopek", "sehir", "telefon", "top"],
	gezgin = ["ilk", "mudavim", "okuma", "radyo", "kopek", "cay", "harita"]
}
## The twelve with a story and the two with a trouble: their temper is their own, written by hand.
const NAMED := {
	cem = "agirbasli", murat = "konuskan", salih = "konuskan", orhan = "sakaci", vedat = "huysuz", halil = "agirbasli", yusuf = "sakaci",
	bekir = "ketum", ibrahim = "merakli", osman = "agirbasli", ali = "ketum", kemal = "konuskan", feride = "agirbasli", seher = "ketum"
}
## What the sheet writes under the name for what somebody is at: the old sit, a guest has no work to be at.
const DOING := {
	yasli = {"İş başında": "Oturuyor", "İşe gidiyor": "Çarşıya iniyor", "Molaya gidiyor": "Yürüyüşte", "İşe dönüyor": "Yürüyüşte"},
	gezgin = {"İş başında": "Geziyor", "İşe gidiyor": "Yolda", "Eve dönüyor": "Dönüyor", "Molaya gidiyor": "Geziyor", "İşe dönüyor": "Geziyor"},
	ogrenci = {"İş başında": "Yardım ediyor", "İşe gidiyor": "Yolda", "İşe dönüyor": "Yolda"}
}
const AT := {"İş başında": "is", "Sohbette": "mola", "İşe gidiyor": "gidis", "Eve dönüyor": "donus", "Molaya gidiyor": "ara", "İşe dönüyor": "ara", "Evde": "ev"}

## The same number gives the same answer everywhere: a hash, not dice.
static func mix(a: int, salt: int) -> int:
	var x := (a * 2654435761 + salt * 40503 + 12345) & 0xFFFFFFFF
	x = ((x ^ (x >> 15)) * 2246822519) & 0xFFFFFFFF
	x = ((x ^ (x >> 13)) * 3266489917) & 0xFFFFFFFF
	return x ^ (x >> 16)

## One of every way of being somebody at such a place, in the order they are handed out: the first few who work
## there take these, so that no trade, no age and no passer-by is missing from the valley however few the place has.
static var _rosters := {}
static func roster(place: String) -> Array:
	if _rosters.has(place): return _rosters[place]
	var trades: Array = TRADES[place]; var rest := [["yasli", OLD[place]]]
	for y: Array in YOUNG[place]: rest.append(["genc", y])
	for p: Array in PASSING.get(place, []): rest.append(["gezgin", p])
	var out := []
	for i in maxi(trades.size(), rest.size()):
		if i < trades.size(): out.append(["isci", trades[i]])
		if i < rest.size(): out.append(rest[i])
	_rosters[place] = out; return out

## Who the person with this number is: `first` is the lower number of their pair, `place` the kind of building the
## pair works at, `k` whether they are its first or second, `rank` how many of that kind of place came before them.
static func of(id: int, first: int, place: String, k: int, rank := -1) -> Dictionary:
	var kind := "isci"; var guest: Array = PASSING.get(place, []); var from_here := mix(id, 2) % 100; var sub: Array; var given: Array = roster(place)
	if rank >= 0 and rank < given.size(): kind = given[rank][0]; sub = given[rank][1]
	else:
		if guest and mix(id, 1) % 100 < int(GUESTS[place]): kind = "gezgin"
		elif from_here < AGED: kind = "yasli"
		elif from_here < AGED + YOUTH: kind = "genc"
		match kind:
			"gezgin": sub = guest[mix(id, 5) % guest.size()]
			"yasli": sub = OLD[place]
			"genc": sub = YOUNG[place][mix(id, 4) % YOUNG[place].size()]
			_: sub = TRADES[place][(mix(first, 3) + k) % TRADES[place].size()]
	var pool: Array = LIVES[kind]; var a := mix(id, 8) % pool.size(); var b := (a + 1 + mix(id, 9) % (pool.size() - 1)) % pool.size()
	return {kind = kind, sub = sub[0], label = sub[1], fam = family(kind, sub[0], place), temper = TEMPERS[mix(id, 6) % TEMPERS.size()], call = CALLS[kind][mix(id, 7) % CALLS[kind].size()], life = [pool[a], pool[b]]}

## What somebody's lines are shared with: those who work at such a place now share the place's; the old no longer
## work there and a schoolchild never did; whoever passes through is either seeing the valley or has business on its road.
static func family(kind: String, sub: String, place: String) -> String:
	if kind == "gezgin": return "yolcu" if sub in ["kamyoncu", "seyyar"] else "turist"
	return "" if kind == "yasli" or sub == "ogrenci" else FAMILY[place]

## One of the fourteen with a name: the lines written for them are theirs alone.
static func named(key: String) -> Dictionary: return {kind = "kisi", sub = key, label = "", fam = "", temper = NAMED.get(key, "agirbasli"), call = "usta", life = []}

static func doing(kind: String, sub: String, activity: String) -> String:
	var t: Dictionary = DOING.get("ogrenci" if sub == "ogrenci" else kind, {}); return t.get(activity, activity)

## Every kind, every way of being it, as the book of lines must know them (chatter_test.gd).
static func subs() -> Dictionary:
	var all := {isci = [], yasli = [], genc = [], gezgin = []}
	for p: String in TRADES: for t: Array in TRADES[p]: all.isci.append(t[0])
	for p: String in OLD: if not OLD[p][0] in all.yasli: all.yasli.append(OLD[p][0])
	for p: String in YOUNG: for t: Array in YOUNG[p]: if not t[0] in all.genc: all.genc.append(t[0])
	for p: String in PASSING: for t: Array in PASSING[p]: all.gezgin.append(t[0])
	return all
