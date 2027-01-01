class_name Leisure extends RefCounted
## Free time (K7): what one does for no reason but liking it. A pair of binoculars and a camera in the bag, the stars
## of clear nights, mushrooms under the trees, rain caught in the keg, and a notebook that keeps what was seen. Nobody
## asks for any of it and nothing is paid: the pages fill by living in the valley.

## The animals of the valley, as the notebook tells of them: name, what watching teaches.
const ANIMALS := {
	cow = ["İnek", "Yaylada sürüyle otlar. İnsana alışkındır, araca kolay yol vermez."],
	sheep = ["Koyun", "Sürüden ayrılmaz. Biri ürkerse hepsi birden koşar."],
	reindeer = ["Ren geyiği", "Yüksek düzlüklerde gezer. Motoru uzaktan duyar; yaya ve yavaş yaklaşılır."],
	crow = ["Karga", "Tellerde ve köy üstünde toplanır. Yaklaşınca hep birden havalanır."]}
## Mushrooms: model -> [name, eaten, where it grows]. Picked ones come back after three days.
const MUSHROOMS := {
	mushroom_pine = ["Çam mantarı", true, "İğne yapraklıların dibinde, yosunda çıkar. Tavada sote olur."],
	mushroom_field = ["Çayır mantarı", true, "Açık çayırda, otun arasında. Tavada sote olur."],
	mushroom_fly = ["Sinek mantarı", false, "Kırmızı şapkalı, beyaz benekli. Zehirlidir: toplanmaz, yalnız bakılır."]}
const REGROW := 4320.0
## What the market sells for it: thing -> what it is for.
const WARES := {
	binoculars = "Uzağı sekiz kat yaklaştırır. Baktığın hayvanın adı ve uzaklığı görünür; biraz bakınca gözlem defterine yazılır.",
	camera = "Göze kalkar, kare çeker. Fotoğraf albümde durur: neresi, hangi gün, saat kaç, hava nasıl."}
## The valley's own constellations, fixed in its sky: where the middle stands (degrees round from the south-facing
## axis, degrees up), the stars as [right, up, brightness] in degrees from it, and which are joined.
const SKY := [
	{id = "pusula", name = "Pusula", line = "Parlak ucu hep kuzeyi gösterir.", az = 180.0, alt = 47.0, stars = [[0, 8, 1.5], [0, -8, .8], [7, 0, .9], [-7, 0, .9], [0, 0, .7]], lines = [[0, 4], [4, 1], [2, 4], [4, 3]]},
	{id = "cadir", name = "Çadır", line = "İki etek, bir tepe: gökte ilk bulunan şekil.", az = 118.0, alt = 55.0, stars = [[-7, -5, 1.0], [0, 6, 1.3], [7, -5, 1.0], [0, -5, .7]], lines = [[0, 1], [1, 2], [0, 3], [3, 2], [1, 3]]},
	{id = "balta", name = "Balta", line = "Sapı aşağıda, ağzı yukarıda durur.", az = 62.0, alt = 40.0, stars = [[-6, -8, .8], [-2, -2, .9], [2, 4, 1.1], [7, 7, 1.2], [8, 1, 1.0]], lines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]]},
	{id = "geyik", name = "Geyik", line = "Boynuzları doğuya bakar.", az = 5.0, alt = 44.0, stars = [[-6, -2, 1.0], [4, -2, 1.0], [-6, -8, .7], [4, -8, .7], [7, 4, 1.2], [5, 9, .8], [10, 8, .8]], lines = [[0, 1], [0, 2], [1, 3], [1, 4], [4, 5], [4, 6]]},
	{id = "kanca", name = "Kanca", line = "Vinç kancası: ucu batıya kıvrılır.", az = -55.0, alt = 50.0, stars = [[0, 9, 1.0], [0, 2, .9], [0, -4, 1.0], [3, -8, 1.1], [7, -6, .9], [8, -2, .8]], lines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]},
	{id = "kazan", name = "Kazan", line = "Ateşin üstündeki kazan, sapı tepede.", az = -112.0, alt = 38.0, stars = [[-7, 3, 1.0], [7, 3, 1.0], [-4, -5, .9], [4, -5, .9], [0, 9, 1.2]], lines = [[0, 2], [2, 3], [3, 1], [0, 1], [0, 4], [4, 1]]},
	{id = "olta", name = "Olta", line = "Tam tepede durur; kamışın ucundan misina sarkar.", az = -160.0, alt = 76.0, stars = [[-9, -7, .9], [-2, 0, .8], [6, 7, 1.2], [8, -3, .8], [6, -6, 1.0]], lines = [[0, 1], [1, 2], [2, 3], [3, 4]]}]
const GLASS := 8.0; const LENS := 38.0 ## the binoculars bring things this many times nearer; the camera's angle of view
const FAR := 520.0; const HOLD := 1.1; const READ := 1.4; const CLEAR := .35 ## how far the glass tells a beast, seconds on it, seconds on a shape of stars, how closed the sky may be
const KEPT := 24; const PAGES := 60 ## pictures in the album, lines in the diary
const ALBUM := "user://album/"
const NIGHT := .62 ## the stars are read when the night is this deep

var tool := "" ## what is held to the eye: "glass", "camera" or nothing
var seen := {}; var found := {}; var sky := {}; var grown := {} ## animal -> [day first seen, times]; mushroom -> picked; constellation -> day; picked spot -> minute it was picked
var diary: Array = []; var photos: Array = [] ## [day, minutes, kind, text, place], newest last; {file, day, minutes, place, air, of}
var eye := {}; var held := 0.0; var star := ""; var read := 0.0 ## what the glass is on and for how long; the shape of stars looked at
var news: Array = [] ## what has just been written down, for the screen

## Where somebody stands, in a word or two: a town, a quiet camp place, a viewpoint, a lake; else the open land.
static func where(x: float, z: float) -> String:
	for t in World.t.towns: if Vector2(x - t.x, z - t.z).length() < t.span + 30: return t.name
	var q := Retreat.at(x, z, 40); if q: return q.name
	for s in World.t.sights: if Vector2(x - s.x, z - s.z).length() < 40: return s.name
	for l in World.t.lakes: if Vector2((x - l.x) / l.rx, (z - l.z) / l.rz).length() < 1.25: return "Göl kıyısı" if World.t.towns.any(func(t: Dictionary) -> bool: return t.name == l.name) else l.name
	var h := World.height(x, z)
	return "Yüksek yayla" if h > 150 else "Orman" if World.kind(x, z) == 5 and wooded(x, z) else "Kır"
static func wooded(x: float, z: float) -> bool:
	for id in ["spruce", "fir", "scots_pine", "larch", "birch", "oak"]:
		for s in World.t.sites: if s.id == id:
			var at = s.cells.get(Vector2i(floori(x / 32), floori(z / 32))); if at != null and at.y >= 3: return true
	return false
static func air(w: Vector4, night: float, snowy: float, mist: float) -> String:
	return ("Kar" if snowy > .5 else "Yağmur") if w.y > .15 else "Sis" if mist > .6 else "Kapalı" if w.x > .6 else ("Yıldızlı gece" if w.x < CLEAR else "Gece") if night > NIGHT else "Açık"
static func hour(minutes: float) -> String: return "%02d:%02d" % [int(minutes) / 60 % 24, int(minutes) % 60]

## A line in the diary. The same thing on the same day is written once.
func note(day: int, minutes: float, kind: String, text: String, place := "") -> void:
	if diary.any(func(e: Array) -> bool: return e[0] == day and e[2] == kind and e[3] == text): return
	diary.append([day, snappedf(minutes, 1), kind, text, place]); if diary.size() > PAGES: diary = diary.slice(diary.size() - PAGES)

## The centre of a constellation and its stars as directions in the world.
static func dir(az: float, alt: float) -> Vector3: var a := deg_to_rad(az); var e := deg_to_rad(alt); return Vector3(sin(a) * cos(e), sin(e), cos(a) * cos(e))
static func stars_of(c: Dictionary) -> Array:
	var mid := dir(c.az, c.alt); var right := Vector3.UP.cross(mid).normalized(); var up := mid.cross(right); var out := []
	for s: Array in c.stars: out.append((mid + (right * s[0] + up * s[1]) * deg_to_rad(1.0)).normalized())
	return out
## How well the stars can be read: 0 by day, under cloud or in rain; 1 in a clear deep night.
static func clear(night: float, w: Vector4) -> float: return clampf((night - .35) / .4, 0, 1) * clampf(1 - w.x / .7, 0, 1) * (1.0 if w.y < .05 else 0.0)

## Looking up: the shape whose middle is nearest the middle of the view, or nothing. Held for a breath it is read
## and written down; `new` then says so once.
func gaze(dt: float, way: Vector3, night: float, w: Vector4, day: int, minutes: float) -> Dictionary:
	var best := {}; var least := cos(deg_to_rad(13.0 if tool == "" else 7.0))
	if clear(night, w) > .5 and way.y > .3:
		for c: Dictionary in SKY: var d := way.dot(dir(c.az, c.alt)); if d > least: least = d; best = c
	if best.is_empty() or best.id != star: read = 0.0
	star = best.get("id", ""); if best.is_empty(): return {}
	read += dt; var fresh: bool = read >= READ and not sky.has(star)
	if fresh:
		sky[star] = day; note(day, minutes, "star", best.name + " takımyıldızını buldun"); news.append({kind = "star", text = best.name, note = "Takımyıldız · %d/%d" % [sky.size(), SKY.size()]})
	return {of = best, t = clampf(read / READ, 0, 1), known = sky.has(star), new = fresh}

## Through the glass: the beast nearest the middle of what is seen. `beasts` are [kind, place] pairs; `half` is half the
## angle the glass shows. Watched for a breath it is written down.
func watch(dt: float, from: Vector3, way: Vector3, beasts: Array, half: float, day: int, minutes: float, sees := Callable()) -> Dictionary:
	var best := {}; var least := cos(half * .55)
	for b: Array in beasts:
		var to: Vector3 = b[1] - from; var l := to.length(); if l < 2 or l > FAR: continue
		var d := to.dot(way) / l; if d > least: least = d; best = {kind = b[0], far = l, at = b[1]}
	if best and sees.is_valid() and not sees.call(best.at): best = {}
	if best.is_empty() or best.kind != eye.get("kind", ""): held = 0.0
	eye = best; if best.is_empty(): return {}
	held += dt; var fresh: bool = held >= HOLD and held - dt < HOLD
	if fresh:
		var first := not seen.has(best.kind); var e: Array = seen.get(best.kind, [day, 0]); e[1] += 1; seen[best.kind] = e
		if first: note(day, minutes, "beast", ANIMALS[best.kind][0] + " gözledin", where(from.x, from.z)); news.append({kind = "beast", text = ANIMALS[best.kind][0], note = "Gözlem defterine yazıldı · %d/%d" % [seen.size(), ANIMALS.size()]})
	best.t = clampf(held / HOLD, 0, 1); best.known = seen.has(best.kind); best.new = fresh; best.name = ANIMALS[best.kind][0] if best.known else "?"
	return best

## A mushroom was picked, or only looked at (the red one).
func pick(id: String, key: String, day: int, minutes: float, place: String) -> String:
	var m: Array = MUSHROOMS[id]; var first := not found.has(id); found[id] = found.get(id, 0) + 1
	if first: note(day, minutes, "mushroom", m[0] + " buldun", place); news.append({kind = "mushroom", text = m[0], note = ("Yenir · " if m[1] else "Zehirli · ") + "%d/%d tür" % [found.size(), MUSHROOMS.size()]})
	if m[1]: grown[key] = (day - 1) * 1440 + minutes
	return m[0]
## The spots where a picked mushroom has come up again.
func regrown(now: float) -> Array:
	var out := []
	for k: String in grown: if now - grown[k] >= REGROW: out.append(k)
	for k: String in out: grown.erase(k)
	return out

## A picture was taken. The oldest gives way when the album is full; its file is what the caller removes.
func keep(file: String, day: int, minutes: float, place: String, air_: String, of := "") -> String:
	photos.append({file = file, day = day, minutes = snappedf(minutes, 1), place = place, air = air_, of = of})
	note(day, minutes, "photo", "Fotoğraf: " + (ANIMALS[of][0] + " · " if ANIMALS.has(of) else "") + place, place)
	if photos.size() <= KEPT: return ""
	var old: Dictionary = photos.pop_front(); return old.file
func caption(p: Dictionary) -> String: return "%s · Gün %d · %s" % [p.place, p.day, hour(p.minutes)]

## How full the notebook is, for its heading.
## One short line for a leaf of the notebook: 1 the diary, 2 what was seen, 3 the album.
func brief(leaf: int) -> String:
	match leaf:
		1: return "%d kayıt" % diary.size()
		2: return "%d/%d bulundu" % [seen.size() + found.size() + sky.size(), ANIMALS.size() + MUSHROOMS.size() + SKY.size()]
		_: return "%d/%d kare" % [photos.size(), KEPT]
func tally() -> String: return "%d hayvan · %d mantar · %d takımyıldız · %d fotoğraf" % [seen.size(), found.size(), sky.size(), photos.size()]

func snapshot() -> Dictionary: return {seen = seen, found = found, sky = sky, grown = grown, diary = diary, photos = photos}
func restore(d: Variant) -> void:
	seen = {}; found = {}; sky = {}; grown = {}; diary = []; photos = []; tool = ""; eye = {}; star = ""; held = 0; read = 0; news = []
	if not d is Dictionary: return
	var num := func(v: Variant) -> bool: return (v is float or v is int) and is_finite(v) and absf(v) < 1e8
	var q: Variant = d.get("seen"); if q is Dictionary: for k in q: if ANIMALS.has(k) and q[k] is Array and q[k].size() == 2 and q[k].all(num): seen[k] = [int(q[k][0]), int(q[k][1])]
	q = d.get("found"); if q is Dictionary: for k in q: if MUSHROOMS.has(k) and num.call(q[k]): found[k] = int(q[k])
	q = d.get("sky"); if q is Dictionary: for k in q: if SKY.any(func(c: Dictionary) -> bool: return c.id == k) and num.call(q[k]): sky[k] = int(q[k])
	q = d.get("grown"); if q is Dictionary: for k in q: if k is String and k.length() < 40 and num.call(q[k]) and grown.size() < 400: grown[k] = float(q[k])
	q = d.get("diary"); if q is Array: for e in q.slice(maxi(0, q.size() - PAGES)): if e is Array and e.size() == 5 and num.call(e[0]) and num.call(e[1]) and e[2] is String and e[3] is String and e[4] is String and e[3].length() < 120: diary.append([int(e[0]), float(e[1]), e[2], e[3], e[4]])
	q = d.get("photos"); if q is Array: for p in q.slice(maxi(0, q.size() - KEPT)): if p is Dictionary and p.get("file") is String and p.file.is_valid_filename() and num.call(p.get("day")) and num.call(p.get("minutes")) and p.get("place") is String and p.get("air") is String: photos.append({file = p.file, day = int(p.day), minutes = float(p.minutes), place = p.place.left(60), air = p.air.left(20), of = p.get("of", "") if p.get("of", "") is String and ANIMALS.has(p.get("of", "")) else ""})
