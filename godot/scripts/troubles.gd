class_name Troubles
## The troubles of the valley's two new named people (Adım 3). Feride runs the crew camp at Karadere: a pine lies
## across the ridge path. Seher keeps Gölhisar's shore: the lamp that brings the boats home is dark. Each is three
## steps, waits on the map, is nobody's freight, can be answered in more than one way, and leaves the valley changed.
## The valley does not wait for ever: three days after it was told, its own people see to it, and the thanks are theirs.
const LEADS := {feride = 481, seher = 507}
const PINE := Vector2(-106.1, 486.7); const FALL := Vector2(.90, -.43) ## where the pine lies on the ridge path, and the line it fell along
const HEAD := Vector2(-84.2, 503.5) ## the head of that path: where a bench may come to stand
const POST := Vector2(908.0, 104.0) ## the lamp post above the water at Gölhisar
const WAIT := 3 * 1440.0 ## how long the valley waits once the trouble was told
const MEAL := Vector2(1080, 1260); const PLATE := 45.0 ## when the camp's pot is on, and what a plate is worth
const LANTERN := 90 ## what a lamp costs when Seher has it sent for
var g: Game
var laid := false ## the pine was put across the path once; from then on it is the world's own
var road := 0; var road_seen := false; var road_at := -1.0; var gift := ""; var plate := 0; var road_told := false ## 0 waits, 1 told, 3 cleared, 4 settled, 5 the crew did it
var lamp := 0; var lamp_at := -1.0; var arrives := -1.0; var hung_at := -1.0; var lit_by := ""; var fish := 0; var lamp_told := false ## 0 waits, 1 told, 2 a lamp hangs, 3 burns, 5 the captain sent one
var post := {}; var bench := {}

func clock() -> float: return (g.day.day - 1) * 1440.0 + g.day.minutes
static func dusk(m: float) -> bool: return m >= 1110 or m < 330
func _log(text: String) -> void: var v = g.freight.valley; if v.minute >= 0: v._log(v.minute, text)
func _news(text: String, note: String, kind := "way") -> void: g.story.news.append({kind = kind, text = text, pay = 0, note = note})

## After the world stands and a save was read: the pine, the post and the bench are where this state says.
func setup(game: Game) -> void:
	g = game; var t := g.camp.things
	if not laid:
		laid = true; var foot := PINE - FALL * 3.9
		if road < 3: for s in Things.felled({id = "spruce", x = foot.x, z = foot.y, h = 12.0}, FALL.x, FALL.y): if s.id != "tree_stump": t.put(s)
	if post.is_empty(): post = Things.piece("lantern_post", POST.x, World.height(POST.x, POST.y), POST.y, 0.0, Vector3(.8, 2.33, .38)); post.world = true; t.put(post, true)
	post.lit = lamp in [3, 5] and dusk(g.day.minutes)
	if gift == "bench": _bench()
func _bench() -> void:
	if bench: return
	bench = Things.piece("bench", HEAD.x, World.height(HEAD.x, HEAD.y), HEAD.y, PI * .5, Vector3(1.57, .96, .76)); bench.world = true; g.camp.things.put(bench)
## The pine as it still lies across the path: the whole trunk. Limbed, it falls into logs and the path is open (camp.gd).
func _pine() -> Array: return g.camp.things.placed.filter(func(s: Dictionary) -> bool: return Things.kind(s) == "trunk" and Vector2(s.x - PINE.x, s.z - PINE.y).length() < 5.0)
## What is left of it goes where it was decided: logs and boughs are carried off the path.
func _carry_off() -> void:
	for s in g.camp.things.placed.filter(func(s: Dictionary) -> bool: return (Things.kind(s) in ["trunk", "bough"] or s.id == "fallen_log") and Vector2(s.x - PINE.x, s.z - PINE.y).length() < 7.0): g.camp.things.take(s)

## Once a second.
func tick() -> void:
	if g == null: return
	var now := clock(); var me := g.place(); var b := g.bonds
	for key: String in b.tick(now): _news(Bonds.NAMES[key] + " sözünü bekliyor", b.word(key).text, "offer"); g.hearth.mark(g.day.day, "gecikti", Bonds.NAMES[key])
	if road < 3:
		var d := Vector2(me.x - PINE.x, me.z - PINE.y).length()
		if d < 9 and not road_seen: road_seen = true; if road == 0: g.say("Devrilen çam patikayı kapatmış", 4)
		if _pine().is_empty():
			road = 3; b.deed("feride", "patika"); var kept := b.keep("feride", "patika", now); g.hearth.mark(g.day.day, "patika"); if kept == "kept": g.hearth.mark(g.day.day, "tutuldu", "Feride")
			_log("Karadere · Sırt patikasındaki çamı dallarından ayırıp doğradın."); _news("Sırt patikası açıldı", "Sözünü tuttun · Feride’ye uğra" if kept == "kept" else "Feride’ye uğra")
		elif road == 1 and now > road_at + WAIT and d > 60:
			_carry_off(); road = 5; b.broke("feride", "patika", now); _log("Karadere · Testereciler sırt patikasındaki çamı kaldırdı.")
	if lamp == 1 and arrives >= 0 and now >= arrives: arrives = -1.0; _hang("")
	elif lamp == 1 and arrives < 0 and now > lamp_at + WAIT: lamp = 5; b.broke("seher", "fener", now); _log("Gölhisar · Kemal Kaptan’ın yolladığı fener kıyıya asıldı.")
	elif lamp == 2 and now > (floorf(hung_at / 1440) + 1) * 1440 + 330: lamp = 3; lit_by = "seher"; _log("Gölhisar · Seher kıyı fenerini yaktı.") # a whole night went by: she lit it herself
	var on: bool = lamp in [3, 5] and dusk(g.day.minutes)
	if post and post.lit != on: post.lit = on; g.camp.changed += 1
func _hang(by: String) -> void:
	lamp = 2; hung_at = clock(); arrives = -1.0
	if by == "": _log("Gölhisar · Ismarlanan fener kıyı direğine asıldı."); _news("Kıyı feneri asıldı", "Akşam hava kararırken yak"); return
	g.bonds.deed("seher", "fener"); var kept := g.bonds.keep("seher", "fener", clock()); g.hearth.mark(g.day.day, "fener"); if kept == "kept": g.hearth.mark(g.day.day, "tutuldu", "Seher")
	_log("Gölhisar · Kıyı direğine kendi fenerini astın."); _news("Kıyı feneri asıldı", "Sözünü tuttun · akşam yak" if kept == "kept" else "Akşam hava kararırken yak")

## The player's own gas lamp: in the hand, or in the boot of a truck standing near.
func has_lamp() -> bool:
	var c := g.camp; return c.hand.get("id", "") == "oil_lantern" or (c.trunk.count("lantern") > 0 and g.truck.global_position.distance_to(g.place()) < 60)
func _give_lamp() -> bool:
	var c := g.camp
	if c.hand.get("id", "") == "oil_lantern": c.hand = {}; c.changed += 1; return true
	if c.trunk.count("lantern") > 0 and g.truck.global_position.distance_to(g.place()) < 60: c.trunk.remove("lantern"); return true
	return false

## What the hand finds at the lamp post (camp.gd): its name and what can be done.
func prompt(_s: Dictionary) -> Dictionary:
	match lamp:
		0, 1: return {name = "Kıyı feneri · sönük", e = "Fenerini as" if has_lamp() else "Bak"}
		2: return {name = "Kıyı feneri" if dusk(g.day.minutes) else "Kıyı feneri · akşam yakılır", e = "Yak" if dusk(g.day.minutes) else ""}
	return {name = "Kıyı feneri", e = ""}
func use(_s: Dictionary) -> String:
	match lamp:
		0, 1:
			if not _give_lamp(): return "Camı çatlak, fitili bitmiş. İçine yeni bir fener lazım."
			_hang("player"); return "Fenerini direğe astın"
		2:
			if not dusk(g.day.minutes): return "Akşam hava kararırken yakılır"
			lamp = 3; lit_by = "player"; post.lit = true; g.camp.changed += 1; g.bonds.deed("seher", "isik"); g.hearth.mark(g.day.day, "isik")
			_log("Gölhisar · Kıyı fenerini yaktın. Kayıklar ışığa döndü."); _news("Kıyı feneri yanıyor", "Gölhisar’da her akşam yanacak"); g.leisure.note(g.day.day, g.day.minutes, "sight", "Gölhisar’ın kıyı fenerini yaktın", "Gölhisar")
			return "Fener yandı · kayıklar bu ışığa dönecek"
	return ""

## What is true for a talk with one of the two (talk.gd). Every name the file may ask for is here.
func facts(key: String) -> Dictionary:
	var b := g.bonds; var m := g.day.minutes; var v = g.freight.valley
	var f := {met = int(b.met(key)), level = b.level(key), owed = int(b.owes(key)), word = int(not b.word(key).is_empty()), tip = int(b.of(key).tip), hungry = 0, road = 0, seen = 0, gift = 0, fed = 0, mealtime = 0, told = 0, lamp = 0, have = 0, money = g.freight.money, ordered = 0, fish = 0, dusk = int(dusk(m)), byher = 0}
	if key == "feride": f.merge({hungry = int(v.hungry(2)), road = road, seen = int(road_seen), gift = {meal = 1, bench = 2}.get(gift, 0), fed = int(plate == g.day.day), mealtime = int(m >= MEAL.x and m < MEAL.y), told = int(road_told)}, true)
	else: f.merge({hungry = int(v.hungry(4)), lamp = lamp, have = int(has_lamp()), ordered = int(arrives >= 0), fish = int(fish == g.day.day), byher = int(lit_by == "seher"), told = int(lamp_told)}, true)
	return f
## What an answer does. Only these names; anything else in the file is not done.
func act(key: String, e: String) -> void:
	var b := g.bonds; var now := clock(); var road_ := key == "feride"
	match e:
		"hear":
			if road_ and road == 0: road = 1; road_at = now; _news("Sırt patikası", "Feride’nin derdi · haritada bekliyor", "offer")
			if not road_ and lamp == 0: lamp = 1; lamp_at = now; _news("Kıyı feneri", "Seher’in derdi · haritada bekliyor", "offer")
		"promise": b.promise(key, "patika" if road_ else "fener", g.day.day * 1440.0 + 1200, "Sırt patikasını aç" if road_ else "Kıyıya fener getir")
		"meal": if road == 3: road = 4; gift = "meal"; _carry_off(); _log("Karadere · Çamın odunu kampın ocağına gitti. Akşam sofrasında yerin var.")
		"bench": if road == 3: road = 4; gift = "bench"; _carry_off(); _bench(); _log("Karadere · Çamdan patikanın başına bir bank çakıldı."); _news("Patika başı", "Haritaya işlendi")
		"eat": if plate != g.day.day: plate = g.day.day; g.camp.needs.hunger = minf(100, g.camp.needs.hunger + PLATE); g.camp.needs.thirst = minf(100, g.camp.needs.thirst + 8); g.say("Kampın sofrasında sıcak yemek yedin", 4)
		"give": if lamp < 2 and _give_lamp(): _hang("player")
		"pay":
			if lamp < 2 and arrives < 0 and g.freight.money >= LANTERN:
				g.freight.money -= LANTERN; arrives = g.day.day * 1440.0 + 720; b.deed("seher", "fener"); b.keep("seher", "fener", now)
		"fish":
			if fish != g.day.day:
				if g.camp.bag.add("fish", 1): fish = g.day.day
				else: g.say("Çantan dolu · balık Seher’de kaldı", 4)
		"tip":
			if not b.of(key).tip:
				b.of(key).tip = true; var s := Guide.near(g.sights.left() + g.retreats.left(), g.place())
				if s: g.mark = Vector3(s.x, World.height(s.x, s.z), s.z)
				else: g.freight.money += 120; g.say("Gösterecek yer kalmamış · 120 ₺ yol parası", 4)
		"told":
			if road_: road_told = true
			else: lamp_told = true

## What the map shows: the two who have something to say, and where their trouble lies once it was told or seen.
func marks() -> Array:
	var out := []
	if g == null or g.story.guided(): return out
	if road == 0 or road == 3: out.append(["stranger", Bonds.PLACE.feride.x, Bonds.PLACE.feride.y, "Feride · Kamp şefi"])
	if road == 1 or (road == 0 and road_seen): out.append(["stranger", PINE.x, PINE.y, "Sırt patikası · devrilen çam"])
	if gift == "bench": out.append(["camp", HEAD.x, HEAD.y, "Patika başı"])
	if lamp == 0: out.append(["stranger", Bonds.PLACE.seher.x, Bonds.PLACE.seher.y, "Seher · İskele sorumlusu"])
	if lamp in [1, 2]: out.append(["stranger", POST.x, POST.y, "Kıyı feneri"])
	return out

func snapshot() -> Dictionary:
	return {laid = laid, road = road, seen = road_seen, road_at = road_at, gift = gift, plate = plate, road_told = road_told, lamp = lamp, lamp_at = lamp_at, arrives = arrives, hung_at = hung_at, lit_by = lit_by, fish = fish, lamp_told = lamp_told}
func restore(d: Variant) -> void:
	if not d is Dictionary: return
	var n := func(k: String, def: float) -> float: return float(d[k]) if Things.number(d.get(k)) else def
	laid = d.get("laid") is bool and d.laid; road = int(n.call("road", 0)) if int(n.call("road", 0)) in [0, 1, 3, 4, 5] else 0; road_seen = d.get("seen") is bool and d.seen; road_at = n.call("road_at", -1); gift = d.get("gift") if d.get("gift") in ["meal", "bench"] else ""
	plate = int(n.call("plate", 0)); road_told = d.get("road_told") is bool and d.road_told; lamp = int(n.call("lamp", 0)) if int(n.call("lamp", 0)) in [0, 1, 2, 3, 5] else 0; lamp_at = n.call("lamp_at", -1); arrives = n.call("arrives", -1); hung_at = n.call("hung_at", -1)
	lit_by = d.get("lit_by") if d.get("lit_by") in ["player", "seher"] else ""; fish = int(n.call("fish", 0)); lamp_told = d.get("lamp_told") is bool and d.lamp_told
	if gift == "" and road == 4: road = 3 # the thanks were never settled: she asks again
