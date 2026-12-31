extends Node
## The quiet places to camp (K4): six, each out of sight of every house, and each with what its name promises measured
## on the land itself. They are found by halting there, kept by the save and marked on the map; a ring of stones and a
## log wait at each; the first sip there turns to the view the place was chosen for; and whoever looks for a place of
## their own is told how many houses would be in sight of it.
## godot --headless --path godot --fixed-fps 60 res://tests/retreat_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func boot() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
func way(yaw: float) -> Vector2: return Vector2(sin(yaw), cos(yaw))
## How much of the sky's edge is clear of land and trees, how much forest stands around, and how deep the spot lies.
func open(x: float, z: float) -> float:
	var h := World.height(x, z) + 1.6; var free := 0
	for i in 16:
		var up := -1.0
		for d: float in [20.0, 40.0, 70.0, 110.0, 160.0, 230.0, 320.0, 450.0, 600.0]:
			var p := Vector2(x, z) + way(i * TAU / 16) * d; if maxf(absf(p.x), absf(p.y)) > World.HALF - 4: break
			up = maxf(up, (World.height(p.x, p.y) + Retreat.top(p.x, p.y) - h) / d)
		free += int(up < .14)
	return free / 16.0
func cover(x: float, z: float) -> float:
	var k := 0
	for r: float in [14.0, 26.0, 38.0]: for i in 8: var p := Vector2(x, z) + way(i * TAU / 8 + r) * r; k += int(Retreat.top(p.x, p.y) > 4)
	return k / 24.0
func hollow(x: float, z: float) -> float:
	var s := 0.0
	for i in 8: var p := Vector2(x, z) + way(i * TAU / 8) * 80; s += World.height(p.x, p.y)
	return s / 8 - World.height(x, z)
## Power lines in sight of a spot. A wire is drawn a pixel wide however far it is, so a line on the skyline spoils a
## view more than its size says: a quiet place has none within six hundred metres.
var cables := PackedVector3Array()
func wires(x: float, z: float, far := 600.0) -> int:
	if cables.is_empty(): cables = (load("res://world/scene.res") as Pack).data.infra.cables
	var eye := Vector3(x, World.height(x, z) + Retreat.EYE, z); var n := 0
	for i in range(0, cables.size(), 2):
		var m := (cables[i] + cables[i + 1]) / 2; var d := Vector2(m.x - x, m.z - z).length(); if d > far: continue
		var hid := false; var hits := 0; var steps := int(d / 4.0)
		for k in range(2, steps):
			var p := eye.lerp(m, float(k) / steps); var g := World.height(p.x, p.z)
			if g > p.y: hid = true; break
			if g + Retreat.top(p.x, p.z) > p.y: hits += 1
			if hits >= 3: hid = true; break
		n += int(not hid)
	return n
## The tallest thing standing over a spot, within nine metres: a place for the stars has nothing overhead.
func roof(x: float, z: float) -> float:
	var m := 0.0
	for r: float in [0.0, 3.0, 6.0, 9.0]: for i in 12: var p := Vector2(x, z) + way(i * TAU / 12) * r; m = maxf(m, Retreat.top(p.x, p.y))
	return m
func near_house(x: float, z: float) -> float: return Retreat.lots().reduce(func(m: float, l: Dictionary) -> float: return minf(m, Vector2(l.x - x, l.z - z).length()), INF)
func water(x: float, z: float, far: float, flowing := false) -> float:
	for r in range(2, int(far) + 1, 2): for i in 24:
		var p := Vector2(x, z) + way(i * TAU / 24) * r
		if World.kind(p.x, p.y) == 6 and (not flowing or World.flow(p.x, p.y) != Vector2.ZERO): return r
	return INF

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await boot(); g.phase = "RUNNING"; g.fresh = false
	var l := Retreat.list(); var ids := {}; for q in l: ids[q.id] = true
	check("altı yer, her biri ayrı: %d" % l.size(), l.size() == 6 and ids.size() == 6)
	check("her birinin adı, türü, havası ve saati var", l.all(func(q: Dictionary) -> bool: return q.name != "" and q.kind != "" and q.mood != "" and q.hour >= 0 and q.hour < 24 and maxf(absf(q.x), absf(q.z)) < World.HALF - 40))
	# The measure itself: a village square sees its village, and looking less far never shows more.
	var square: int = Retreat.seen(14, -10); check("köy meydanından evler görünür: %d" % square, square >= 10)
	check("yakına bakınca daha az ev: %d ≤ %d" % [Retreat.seen(14, -10, 60), square], Retreat.seen(14, -10, 60) <= square and Retreat.seen(14, -10, 60) >= 1)
	var home: Array = World.t.campgrounds[0]; var first: int = Retreat.seen(home[1], home[2]); check("tesisli kamp köyü görür (%s: %d ev)" % [home[0], first], first >= 5)
	for q in World.t.campgrounds: print("  %s: %d ev görünüyor, en yakını %d m, %d tel parçası" % [q[0], Retreat.seen(q[1], q[2]), near_house(q[1], q[2]), wires(q[1], q[2])])
	# Every place: no house in sight, none near, and room on dry level ground for the fire and the log.
	var hub := Vector3(14, World.height(14, -10), -10); var roads := {}
	for q in l:
		var s := Retreat.seen(q.x, q.z); var far := near_house(q.x, q.z); roads[q.id] = Route.net().route(hub, Vector3(q.x, q.y, q.z)).length
		print("  %s (%s): ev %d · 2,2 km içinde %d · en yakın ev %d m · yol %d m · açıklık %.2f · orman %.2f · çukur %.1f m · yükseklik %.1f m" % [q.name, q.kind, s, Retreat.seen(q.x, q.z, 2200), far, roads[q.id], open(q.x, q.z), cover(q.x, q.z), hollow(q.x, q.z), q.y])
		var lines := wires(q.x, q.z); check("%s: elektrik teli görünmüyor (%d)" % [q.name, lines], lines == 0)
		check("%s: ev görünmüyor" % q.name, s == 0); check("%s: en yakın ev %d m" % [q.name, far], far >= 230)
		var ring := Retreat.ring(q); var seat := Retreat.seat(q); var back := Vector2(seat.x - ring.x, seat.z - ring.z)
		check("%s: kütük ocağın manzaraya uzak yanında" % q.name, absf(back.dot(way(q.yaw)) + 2) < .05 and absf(back.length() - 2) < .05)
		for o: Dictionary in [Campsite.PART.hearth, Campsite.LOG]:
			var f := Campsite.foot(o, q, .15); var hs := f.map(func(v: Vector2) -> float: return World.height(v.x, v.y))
			check("%s: %s düz zeminde (%.2f m)" % [q.name, o.thing, hs.max() - hs.min()], hs.max() - hs.min() <= .2 + maxf(o.w, o.d) * .13)
			check("%s: %s kuruda, yolun dışında" % [q.name, o.thing], f.all(func(v: Vector2) -> bool: return World.kind(v.x, v.y) in [3, 4, 5, 7]))
		check("%s: ocağın ve kütüğün yerinde ağaç ya da kaya yok" % q.name, c.things.near(ring.x, ring.z, 1.9).all(func(t: Dictionary) -> bool: return t.has("land") or t.has("loose")) and c.things.near(seat.x, seat.z, 1.4).all(func(t: Dictionary) -> bool: return t.has("land") or t.has("loose")))
		var fire: Array = c.fires.filter(func(f: Dictionary) -> bool: return f.id == "retreat-" + q.id)
		check("%s: ocak taşı hazır, sönük" % q.name, fire.size() == 1 and fire[0].fixed and not fire[0].lit and Vector2(fire[0].x - q.x, fire[0].z - q.z).length() < .01 and fire[0].site.id == "camp_fire")
		check("%s: kütük oturulur" % q.name, c.things.near(seat.x, seat.z, .3).any(func(t: Dictionary) -> bool: return t.id == "log_seat" and Things.SEAT.has(t.id)))
	# What each name promises, on the land itself.
	var by := {}; for q in l: by[q.id] = q
	var q: Dictionary = by.sazlik; var sun: Vector3 = g.day.calc(1140).sun; var set_ := atan2(sun.x, sun.z); var wet := 0
	for d in range(14, 80, 6): var p := Vector2(q.x, q.z) + way(q.yaw) * d; wet += int(World.kind(p.x, p.y) == 6)
	check("Sazlık Koyu: güneş bakılan yönde batar (%.0f°), önü su (%d/11)" % [rad_to_deg(angle_difference(set_, q.yaw)), wet], absf(angle_difference(set_, q.yaw)) < .2 and wet >= 6 and water(q.x, q.z, 20) <= 16)
	q = by.nehir; check("Nehir Çayırı: akan su %d m, sesi duyulur" % water(q.x, q.z, 30, true), water(q.x, q.z, 30, true) <= 14)
	q = by.sis; check("Sisli Çukur: çukurda (%.1f m), ormanın içinde (%.2f)" % [hollow(q.x, q.z), cover(q.x, q.z)], hollow(q.x, q.z) >= 8 and cover(q.x, q.z) >= .25 and open(q.x, q.z) <= .3)
	q = by.aksam; var rise := -1.0 # how high anything stands in the way of the setting sun, as a slope
	for d in range(20, 620, 20): var p := Vector2(q.x, q.z) + way(q.yaw) * d; rise = maxf(rise, (World.height(p.x, p.y) + Retreat.top(p.x, p.y) - q.y - 1.6) / d)
	check("Akşam Sırtı: yüksekte (%.0f m), batan güneşe açık (önündeki en yüksek şey %.3f, açıklık %.2f)" % [q.y, rise, open(q.x, q.z)], q.y >= 60 and rise < .08 and absf(angle_difference(set_, q.yaw)) < .2 and open(q.x, q.z) >= .7)
	q = by.yildiz; check("Yıldız Düzlüğü: gök açık (%.2f), tepesinde ağaç yok (%.1f m), 2,2 km içinde %d ev" % [open(q.x, q.z), roof(q.x, q.z), Retreat.seen(q.x, q.z, 2200)], open(q.x, q.z) >= .85 and roof(q.x, q.z) <= 3 and Retreat.seen(q.x, q.z, 2200) <= 1)
	q = by.kuytu; check("Kuzey Kuytusu: yolu en uzun olan (%d m), en yakın ev %d m" % [roads.kuytu, near_house(q.x, q.z)], roads.values().max() == roads.kuytu and near_house(q.x, q.z) >= 480 and Retreat.seen(q.x, q.z, 2200) == 0)
	# Finding one: not in passing, once when halted, and the save keeps it.
	var r := Retreat.new(); q = by.sazlik; var at := Vector3(q.x + 5, q.y, q.z - 4); var got := {}
	for i in 12: got = r.step(.25, at, 9.0)
	check("geçerken bulunmaz", got.is_empty() and r.found.is_empty())
	for i in 5: got = r.step(.25, at, 0.0)
	check("durunca henüz değil", got.is_empty()); got = r.step(.25, at, 0.0); check("bir buçuk saniyede bulunur: " + got.get("name", ""), got.get("id", "") == "sazlik" and r.found.size() == 1 and r.left().size() == 5)
	for i in 12: got = r.step(.25, at, 0.0)
	check("ikinci kez bulunmaz", got.is_empty() and r.found.size() == 1); check("uzakta yer yok", Retreat.at(14, -10).is_empty() and Retreat.at(q.x + 12, q.z).get("id", "") == "sazlik" and r.step(.25, Vector3(q.x, q.y + 30, q.z), 0).is_empty())
	var e := Retreat.new(); e.restore(JSON.parse_string(JSON.stringify(r.snapshot() + ["yok", 3]))); check("kayıt aynen döner, bilinmeyen atılır", e.found.keys() == ["sazlik"]); e.restore("x"); check("bozuk kayıt reddedilir", e.found.is_empty())
	# The count for a spot being chosen: the same number, a little each frame.
	var calls := 0; var most := 0; var a := -1
	while a < 0 and calls < 4000: var t0 := Time.get_ticks_usec(); a = r.alone(home[1], home[2]); most = maxi(most, Time.get_ticks_usec() - t0); calls += 1
	print("  sayım: %d ev, %d karede, karede en çok %d µs" % [a, calls, most]); check("sayım kare kare biter", a == first and calls > 1 and most < 9000)
	q = by.kuytu; a = r.alone(q.x, q.z); check("başka yere bakınca baştan sayar", r.count.x == q.x and (a < 0 or a == 0)); calls = 0
	while a < 0 and calls < 4000: a = r.alone(q.x, q.z); calls += 1
	check("orada kimse yok: " + Retreat.word(a), a == 0 and Retreat.word(a) == "ev görünmüyor" and Retreat.word(3) == "3 ev görünüyor")
	var title := ""; for i in 4000: title = c._quiet({x = float(home[1]) + 2, z = float(home[2])}); if title != "Kamp yeri": break
	check("kendi kampını seçerken söylenir: " + title, title == "Kamp yeri · " + Retreat.word(Retreat.seen(home[1] + 2, home[2])))
	title = ""; q = by.sis; for i in 4000: title = c._quiet({x = q.x + 30.0, z = q.z}); if title != "Kamp yeri": break
	check("ıssız yerde: " + title, title.begins_with("Kamp yeri · ") and Retreat.seen(q.x + 30, q.z) == 0 and title.ends_with("ev görünmüyor"))
	# In the game: come upon on foot, said once, on the map, kept by the save; a rumour may point there.
	q = by.nehir; var map: BigMap; for o in main.find_children("*", "", true, false): if o is BigMap: map = o
	var marks := func() -> Array: return map.list().filter(func(m: Array) -> bool: return m[0] == "camp" and m.size() > 3 and m[3] == q.name)
	check("bulunmadan haritada yok", marks.call().is_empty() and g.retreats.found.is_empty())
	g.stand(Vector3(q.x + 3, q.y + .1, q.z - 3), 0); var said := []; for i in 200: await wait(1); said.append_array(g.story.news.filter(func(m: Dictionary) -> bool: return m.text == q.name)); if g.retreats.found.has(q.id) and i > 150: break
	var story: StoryHud; for o in main.find_children("*", "", true, false): if o is StoryHud: story = o
	var heard: Array = said + story.queue.filter(func(m: Dictionary) -> bool: return m.text == q.name) + ([story.told] if story.told.get("text", "") == q.name else [])
	check("yürüyerek bulunur", g.retreats.found.has(q.id)); check("bir kez söylenir: %s" % [heard.map(func(m: Dictionary) -> String: return m.note)], heard.size() >= 1 and heard[0].note == "Yalnız kamp yeri 1/6 · " + q.mood)
	check("haritada adıyla durur", marks.call().size() == 1 and absf(marks.call()[0][1] - q.x) < .01)
	g.mark = Vector3.INF; g.director.restore({now = {id = "yol", x = g.place().x, y = g.place().y, z = g.place().z, until = 9000000, told = true}}); g.director.talk(g)
	check("söylenti bulunmamış bir yeri işaretler", g.mark != Vector3.INF and not (absf(g.mark.x - q.x) < 1 and absf(g.mark.z - q.z) < 1))
	# The first sip there turns to the view the place has; anywhere else to the widest one.
	await wait(4); c.flask = {of = "turk", n = 2, at = c.clock}; Kitchen.pour(c); Kitchen.begin(c, 2.0); check("ilk yudum yerin manzarasına döner", not c.sip.is_empty() and absf(angle_difference(c.gaze, q.yaw)) < .001)
	c.sip = {}; c.hand = {}; g.stand(Vector3(q.x + 60, World.height(q.x + 60, q.z - 40) + .1, q.z - 40), 0); await wait(6); Kitchen.pour(c); Kitchen.begin(c, 2.0)
	check("başka yerde en geniş manzaraya", not c.sip.is_empty() and absf(angle_difference(c.gaze, Kitchen.vista(c.feet.x, c.feet.z, 2.0))) < .001); c.sip = {}; c.hand = {}
	# The fire burns like any other and the save keeps it; the stones and the log are the world's, not the player's.
	var f: Dictionary = c.fires.filter(func(k: Dictionary) -> bool: return k.id == "retreat-nehir")[0]; f.fuel = 60.0; f.lit = true; var snap := c.snapshot()
	check("yanan ocak kayda girer", snap.camps.any(func(k: Array) -> bool: return k[0] == "retreat-nehir" and k[1] == 60 and k[2] == 1)); check("taşlar ve kütük oyuncunun eşyası sayılmaz", snap.things.placed.all(func(k: Array) -> bool: return not k[0] in ["camp_fire", "log_seat"]))
	SaveGame.store(g); var kept: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); check("kayıtta: %s" % [kept.get("retreats")], kept.get("retreats") == ["nehir"])
	main.free(); await wait(3); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	check("yeniden açınca bulunmuş durur", g.retreats.found.keys() == ["nehir"]); f = c.fires.filter(func(k: Dictionary) -> bool: return k.id == "retreat-nehir")[0]; check("ateş kaldığı gibi", f.lit and absf(f.fuel - 60) < 2)
	check("ocaklar bir kez kurulur", c.fires.filter(func(k: Dictionary) -> bool: return k.id.begins_with("retreat-")).size() == 6 and c.things.placed.filter(func(t: Dictionary) -> bool: return t.id == "camp_fire" and t.has("land")).size() == 6)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
