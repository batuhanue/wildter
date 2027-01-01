class_name Camping
## The five ways of camping and the camp shop (docs/gameplay/KAMPCILIK.md, K6). A way is a handful of things one owns;
## it opens when all of them are had. Money is the only gate: nothing on the shelf is locked, no way has to be opened
## before another, and a later one never makes an earlier one worthless. Rules only: the market sheet draws them, the
## camp remembers which were open, the game says so once.
## A mark is [what it is called, how it is had, what]: an item counted wherever it lies, one of several, a part fitted
## to the truck, a vehicle one sleeps in, a plot, the house on it.
const WAYS: Array[Dictionary] = [
	{id = "bare", name = "İlkel kampçılık", who = "İlkel kampçı", icon = "tarp", line = "Branda, ateş ve balta. Her şey elle hazırlanır.", marks = [["Branda", "item", "tarp"], ["Kibrit", "item", "matches"], ["Tencere", "item", "pot"], ["Balta", "item", "axe"]]},
	{id = "kit", name = "Donanımlı kampçılık", who = "Donanımlı kampçı", icon = "table", line = "Masa, sandalye, ocak, lamba ve bir fincan kahve.", marks = [["Sandalye", "item", "chair"], ["Masa", "item", "table"], ["Ocak", "item", "stove"], ["Lamba", "item", "lantern"], ["Kahve ya da çay takımı", "any", ["cezve", "moka", "dripper", "teapot"]]]},
	{id = "over", name = "Overlanding", who = "Overlander", icon = "truck", line = "Araç kampın merkezi: suyu, yiyeceği ve yakıtı günlerce yeter.", marks = [["Su deposu", "item", "keg"], ["Buzluk", "item", "cooler"], ["Büyük yakıt deposu", "part", "tank"]]},
	{id = "van", name = "Karavan yaşamı", who = "Karavancı", icon = "bed", line = "İçinde uyunan bir araç: yağmurda da evindesin.", marks = [["Yataklı araç", "berth", ""]]},
	{id = "home", name = "Kendi yerin", who = "Yer sahibi", icon = "home", line = "Bir arsa ve üstünde kendi kurduğun ahşap ev.", marks = [["Arsa", "plot", ""], ["Ahşap ev", "house", ""]]}]
## The camp shelf of the market, in the order it is shown: item -> [what kind of thing, what it is for].
const WARES := {
	chair = ["Mobilya", "Oturup manzaraya bakılır."], table = ["Mobilya", "Lamba ve ocak üstünde durur."], stove = ["Mutfak", "Odun yakmadan pişirir, kaynatır."], lantern = ["Aydınlatma", "Elde taşınır, masada yanar."], chest = ["Depolama", "Kampta kalır, eşyanı saklar."],
	rug = ["Dekorasyon", "Yere serilir, üstünde oturulur."], hammock = ["Barınma", "İçinde uzanılır, uyunur."], keg = ["Su", "Yirmi litre: kampta iç, bidonu doldur."], cooler = ["Depolama", "Mutfağı araçtan uzağa taşır."]}
const BACK := .5 ## what the shop gives for gear brought back in the truck: half

## How many of an item there are, wherever they are: on the back, in the truck, in the chest, in the kitchen box,
## set out at the camp, in the hand; the tarp also as the roof it was tied into, the pot also on a fire.
static func count(c: Camp, item: String) -> int:
	var m := Outfit.model(item); var held: String = c.hand.get("id", ""); var n := c.bag.count(item) + c.trunk.count(item) + c.store.count(item) + c.galley.count(item)
	if m: n += c.kit.filter(func(t: Dictionary) -> bool: return t.id == m and not t.has("guest")).size() + int(held == m)
	if item == "tarp": n += int(c.shelter.out)
	if item == "pot": n += int(held == "pot") + Kitchen.heats(c).filter(func(h: Dictionary) -> bool: return h.has("pot") or h.has("brew") and Kitchen.MENU[h.brew.of][1] == "pot").size()
	return n
static func had(c: Camp, m: Array) -> bool:
	match m[1]:
		"item": return count(c, m[2]) > 0
		"any": return (m[2] as Array).any(func(id: String) -> bool: return count(c, id) > 0)
		"part": return c.plots.purse.gear.has(m[2])
		"berth": return c.hangar.owned.any(func(id: String) -> bool: return Cars.of(id).has("berth"))
		"plot": return c.plots.list.any(func(p: Dictionary) -> bool: return p.owned)
		"house": return c.plots.list.any(func(p: Dictionary) -> bool: return p.owned and p.stage >= Plots.DONE)
	return false
## What a mark not yet had would cost: the price on the shelf, the cheapest of several, the cheapest van in the
## catalogue, the cheapest plot. A house is built, not bought: only the builder's fee is money.
static func price(c: Camp, m: Array) -> int:
	match m[1]:
		"item": return Freight.SHOP.get(m[2], 0)
		"any": return (m[2] as Array).map(func(id: String) -> int: return Freight.SHOP[id]).min()
		"part": return Freight.GEAR[m[2]][2]
		"berth": return Cars.table().values().filter(func(v: Dictionary) -> bool: return v.has("berth")).map(func(v: Dictionary) -> int: return int(v.price)).min()
		"plot": return c.plots.list.map(func(p: Dictionary) -> int: return p.price).min() if c.plots.list else 0
		"house": return Plots.FEE
	return 0
## Every way as it stands now: which marks are had, whether it is open, what the rest would cost.
static func state(c: Camp) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for w in WAYS:
		var got: Array = w.marks.map(func(m: Array) -> bool: return had(c, m)); var left := 0
		for i in got.size(): if not got[i]: left += price(c, w.marks[i])
		out.append({id = w.id, got = got, n = got.count(true), open = c.ways.has(w.id) or not got.has(false), left = left})
	return out
## The ways that have just become whole: remembered from now on, and named so that the game can say it once.
static func look(c: Camp) -> Array[String]:
	var fresh: Array[String] = []
	for w in WAYS: if not c.ways.has(w.id) and w.marks.all(func(m: Array) -> bool: return had(c, m)): c.ways[w.id] = true; fresh.append(w.name)
	return fresh
## What one is called: after the furthest way that is open.
static func who(c: Camp) -> String:
	for i in range(WAYS.size() - 1, -1, -1): if c.ways.has(WAYS[i].id): return WAYS[i].who
	return "Yolcu"

## What the shop gives back for a piece.
static func back(item: String) -> int: return int(Freight.SHOP[item] * BACK / 5) * 5
## Gear the truck brought back to the shop door: taken off the shelf price by half. A chest goes back empty.
static func give_back(c: Camp, item: String) -> String:
	if not WARES.has(item): return ""
	if not c.trunk.count(item): return "Bagajda yok · topla, araca koy, sonra getir"
	if item == "chest" and c.store.slots.any(func(s: Variant) -> bool: return s != null): return "Önce sandığı boşalt"
	c.trunk.remove(item); c.plots.purse.money += back(item); if item == "keg": c.keg = 0.0
	c.changed += 1; return "%s geri verildi · +%s" % [Bag.ITEMS[item][0], Freight.lira(back(item))]
