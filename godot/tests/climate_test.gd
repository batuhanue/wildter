extends Node
## The weather of a place (K5): mist that pools in hollows and by still water and lies under a ridge, snow where the
## ground is snow, breath in the cold, rain that wets whoever and whatever is out in it, a canvas that keeps dry and
## a fire that dries. The rules are asked as numbers first, then lived through in the game.
## godot --headless --path godot --fixed-fps 60 res://tests/climate_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp; var heard: Array[String] = []
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Until the scenery has taken in every change asked of it, and a few frames more.
func drawn() -> void:
	for k in 600:
		await get_tree().physics_frame
		if g.scenery.edits.is_empty(): break
	await wait(8)
func go(x: float, z: float) -> void:
	var p := Vector3(x, World.height(x, z) + .1, z)
	if g.walker: g.walker.global_position = p; g.walker.velocity = Vector3.ZERO
	else: g.stand(p, 0)
	await wait(3); g.day.base = NAN; g.day.place = Vector2.INF; await wait(6) # the camera follows a frame late; then the mist of the new place at once
func sky(cloud: float, rain: float, wet := -1.0) -> void: g.day.hold = Vector4(cloud, rain, rain if wet < 0 else wet, 0); g.day.weather = g.day.hold
func hour(h: float) -> void: g.day.minutes = h * 60; g.day.state = g.day.calc()
func site(id: String) -> Dictionary: return Retreat.list().filter(func(q: Dictionary) -> bool: return q.id == id)[0]
func told(what: String) -> bool: return heard.any(func(m: String) -> bool: return m.contains(what))
func gear(id: String, x: float, z: float) -> Dictionary:
	c.hand = Outfit.one(id); var say := c.set_down({x = x, y = World.height(x, z), z = z, yaw = 0.0, why = "", on = {}}); check("%s kurulur %s" % [id, say], say == ""); return c.kit[-1]
func rows(t: Dictionary) -> int:
	var k := Vector2i(floori(t.x / Scenery.CELL), floori(t.z / Scenery.CELL)); var b: PackedFloat32Array = g.scenery.extra.get(t.id, {}).get(k, PackedFloat32Array()); var m := 0
	for i in b.size() / 16: m += int(absf(b[i * 16 + 3] - t.x) < .002 and absf(b[i * 16 + 11] - t.z) < .002)
	return m
func shade(t: Dictionary) -> float:
	var k := Vector2i(floori(t.x / Scenery.CELL), floori(t.z / Scenery.CELL)); var b: PackedFloat32Array = g.scenery.extra.get(t.id, {}).get(k, PackedFloat32Array())
	for i in b.size() / 16: if absf(b[i * 16 + 3] - t.x) < .002 and absf(b[i * 16 + 11] - t.z) < .002: return b[i * 16 + 12]
	return -1.0

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g.phase = "RUNNING"; g.said.connect(func(t: String, _s: float) -> void: heard.append(t))
	# --- The rules as numbers ---
	var sis := site("sis"); var sazlik := site("sazlik"); var aksam := site("aksam"); var nehir := site("nehir"); var dawn := Day.mist_at(6.3, 0); var noon := Day.mist_at(12.5, 0)
	check("şafakta sis yere yatar, öğlen yatmaz %.2f %.2f" % [Climate.lying(dawn), Climate.lying(noon)], Climate.lying(dawn) == 1 and Climate.lying(noon) == 0 and Climate.lying(Day.mist_at(20, 0)) > .5 and Climate.lying(Day.mist_at(1, 1)) > .5)
	check("Sisli Çukur çukurdur %.2f, sisi %.2f kat" % [Climate.hollow(sis.x, sis.z), Climate.mist(sis.x, sis.z)], Climate.hollow(sis.x, sis.z) > .8 and Climate.mist(sis.x, sis.z) > 1.7)
	check("Sazlık durgun suyun yanında %.2f, sisi %.2f kat" % [Climate.lake(sazlik.x, sazlik.z), Climate.mist(sazlik.x, sazlik.z)], Climate.lake(sazlik.x, sazlik.z) > .8 and Climate.mist(sazlik.x, sazlik.z) > 1.8)
	check("Akşam Sırtı çukur değil %.2f, sisi %.2f kat" % [Climate.hollow(aksam.x, aksam.z), Climate.mist(aksam.x, aksam.z)], Climate.hollow(aksam.x, aksam.z) < .1 and Climate.mist(aksam.x, aksam.z) < 1.1)
	var up := Climate.ground(aksam.x, aksam.z) - Climate.floor_of(aksam.x, aksam.z, dawn); check("sırt şafakta sisin üstünde %.1f m" % up, up > 10 and up <= Climate.SINK + .01)
	check("çukurda sis ayak altında", absf(Climate.floor_of(sis.x, sis.z, dawn) - Climate.ground(sis.x, sis.z)) < .5)
	var same := true; var least := INF; var lakes := 0
	for i in range(-1400, 1401, 200): for j in range(-1400, 1401, 200): same = same and absf(Climate.floor_of(i, j, noon) - Climate.ground(i, j)) < 1e-4; least = minf(least, Climate.mist(i, j)); lakes += int(Climate.lake(i, j) > 0)
	check("öğlen pusu her yerde eskisi gibi", same); check("hiçbir yer eskisinden az sisli değil %.2f" % least, least >= 1); check("göl sisi her yeri kaplamaz %d / 225" % lakes, lakes > 5 and lakes < 90)
	for l in World.t.lakes: check("%s üstünde sis çok" % l.name, Climate.lake(l.x, l.z) == 1)
	check("nehir sis tutmaz %.2f" % Climate.lake(nehir.x, nehir.z), Climate.lake(nehir.x, nehir.z) < .2)
	var peak := Vector2(-382, 700); check("karlı tepede kar yağar", Climate.snow(peak.x, peak.y) == 1 and World.kind(peak.x, peak.y) == 8)
	for q in Retreat.list(): check("%s karda değil" % q.name, Climate.snow(q.x, q.z) == 0)
	var day_ := {daylight = 1.0, twilight = 0.0}; var night := {daylight = 0.0, twilight = 0.0}
	check("hava: öğlen %.0f°, gece %.0f°" % [Climate.air(day_), Climate.air(night)], Climate.air(day_) == 17 and Climate.air(night) == 1)
	check("nefes gece görünür, öğlen görünmez", Climate.breath(Climate.air(night)) == 1 and Climate.breath(Climate.air(day_)) == 0)
	check("karda gündüz kar yağarken nefes görünür %.2f" % Climate.breath(Climate.air(day_, .7, Climate.chill(1, 0))), Climate.breath(Climate.air(day_, .7, Climate.chill(1, 0))) > .25 and Climate.breath(Climate.air(day_, .7)) == 0)
	check("ıslak giysi soğuk", Climate.chill(0, 1) == Climate.SOGGY and Climate.chill(1, 0) == Climate.SNOW and Climate.chill(0, 0) == 0)
	var w := 0.0
	for k in 100: w = Climate.soak(w, 1, 1, 0, false, false, false, 1)
	check("en sert yağmur 100 saniyede sırılsıklam eder %.2f" % w, absf(w - 1) < .001)
	check("örtü altında ıslanmaz", Climate.soak(.3, 10, 0, 0, false, false, true, 1) < .3); check("ateş kurutur %.2f" % Climate.soak(1, 14, 1, 0, true, false, false, 0), absf(Climate.soak(1, 14, 1, 0, true, false, false, 0) - .5) < .001)
	check("kar dörtte bir ıslatır", absf(Climate.soak(0, 40, 1, 1, false, false, false, 1) - .1) < .001); check("güneş geceden çabuk kurutur", Climate.soak(1, 10, 0, 0, false, false, false, 1) < Climate.soak(1, 10, 0, 0, false, false, false, 0))
	w = 0.0
	for k in 3000: w = Climate.soak(w, 1, 0, 0, false, false, false, .2, 1.0)
	check("çiy nemlendirir, sırılsıklam etmez %.2f" % w, w >= Climate.DAMP and w <= .4 and Climate.level(w) == 1); check("çiy örtü altına inmez", Climate.soak(0, 100, 0, 0, false, false, true, .2, 1.0) == 0)
	check("çiy şafakta, açık gökte", Climate.dew(5.9, 0) == 1 and Climate.dew(12, 0) < .01 and Climate.dew(5.9, 1) == 0)
	check("söz: kuru, nemli, ıslak", Climate.word(0) == "" and Climate.word(.3) == " · nemli" and Climate.word(.9) == " · ıslak")
	check("ateş böceği durgun suda, açık gecede, karsız yerde", Climate.fireflies(1, 0, 0) == 1 and Climate.fireflies(1, 1, 0) == 0 and Climate.fireflies(1, 0, 1) == 0 and Climate.fireflies(0, 0, 0) == 0)
	# --- Mist in the game: the hollow at dawn, the ridge above it, noon as it was ---
	hour(6.3); sky(0, 0); await go(sis.x, sis.z); await wait(20); var plain := Day.mist_at(g.day.state.hours, g.day.state.night)
	check("Sisli Çukur'da şafak sisi %.4f, düz yerin %.2f katı" % [g.day.mist, g.day.mist / plain], g.day.mist / plain > 1.7); check("sis tabanı ayak altında", absf(g.day.base - Climate.ground(sis.x, sis.z)) < 1.5)
	await go(aksam.x, aksam.z); await wait(20); check("Akşam Sırtı'nda sis kat %.2f, taban %.1f m aşağıda" % [g.day.mist / plain, Climate.ground(aksam.x, aksam.z) - g.day.base], g.day.mist / plain < 1.12 and Climate.ground(aksam.x, aksam.z) - g.day.base > 10)
	hour(12.5); await go(sis.x, sis.z); await wait(20); check("öğlen Sisli Çukur'da pus eskisi gibi %.5f" % g.day.mist, absf(g.day.mist - Day.mist_at(g.day.state.hours, g.day.state.night)) < 1e-6 and absf(g.day.base - Climate.ground(sis.x, sis.z)) < .5)
	hour(6.0); await wait(8); check("şafakta çiy %.2f" % g.day.dewy, g.day.dewy > .9); check("çiy lastiğin tutuşunu değiştirmez", g.truck.wetness == 0)
	# --- Rain on whoever is out in it ---
	hour(12.5); c.rain = 0; c.messages.clear(); await go(nehir.x + 9, nehir.z + 4); g.needs.wet = 0; g.needs.warmth = 100; sky(1, 1); await wait(600)
	check("açıkta on saniyede ıslanır %.2f" % g.needs.wet, absf(g.needs.wet - .1) < .02); g.needs.wet = .64; heard.clear(); await wait(150); check("ıslandığı söylenir: %s" % [heard], g.needs.soaked and told("Islandın"))
	var shed := c.hangar.site; await go(shed.x, shed.z); check("hangarın içi örtülü", c.roofed(shed.x, shed.z)); var before: float = g.needs.wet; await wait(300); check("çatı altında ıslanmaz %.3f -> %.3f" % [before, g.needs.wet], g.needs.wet < before)
	var f: Dictionary = c.fires.filter(func(k: Dictionary) -> bool: return k.id == "retreat-nehir")[0]; f.lit = true; f.fuel = 400; g.needs.wet = .9; g.needs.soaked = true; sky(0, 0); await go(f.x + 1.6, f.z); await wait(600)
	check("ateşin başında on saniyede kurur %.2f" % g.needs.wet, absf(g.needs.wet - (.9 - 10 / Climate.FIRE)) < .03); heard.clear(); await wait(900); check("kuruduğu söylenir: %s" % [heard], not g.needs.soaked and g.needs.wet < Climate.DAMP and told("Kurudun"))
	# --- Gear: wet in the open, dry under a roof, dried by the fire ---
	f.lit = false; var chair := gear("camp_chair", f.x + 6, f.z + 1); var rug := gear("camp_rug", shed.x + 1, shed.z + 1); await wait(6)
	check("sandalye bir kez çizilir, kuru renkte %.2f" % shade(chair), rows(chair) == 1 and absf(shade(chair) - 1) < .001)
	sky(1, 1); await wait(4); c.aired = 0; c._air(30); await drawn(); c.aired = 0; check("otuz saniye yağmurda nemli %.2f, renk %.2f, %d kez" % [chair.wet, shade(chair), rows(chair)], Climate.level(chair.wet) == 1 and absf(shade(chair) - Scenery.WET[1]) < .001 and rows(chair) == 1)
	c.aired = 0; c._air(40); await drawn(); c.aired = 0; check("yetmiş saniyede ıslak %.2f, koyu %.2f" % [chair.wet, shade(chair)], Climate.level(chair.wet) == 2 and absf(shade(chair) - Scenery.WET[2]) < .001 and rows(chair) == 1)
	check("çatı altındaki kilim kuru", rug.get("wet", 0.0) == 0 and absf(shade(rug) - 1) < .001)
	await go(chair.x, chair.z - 1.3); var e := g.walker.eye(); var at := Vector3(chair.x, chair.y + .5, chair.z); g.yaw = atan2(at.x - e.x, at.z - e.z); g.pitch = atan2(at.y - e.y, Vector2(at.x - e.x, at.z - e.z).length()); g._aim()
	check("bakınca: %s" % g.aim.get("name", ""), g.aim.get("name", "") == "Kamp sandalyesi · ıslak")
	g.needs.wet = 0; c.messages.clear(); c.sit(chair, g.walker.global_position); check("ıslak sandalye nemlendirir %.2f" % g.needs.wet, g.needs.wet == .45 and c.messages.any(func(m: String) -> bool: return m.contains("ıslak")))
	g.needs.wet = 0; c.seated = {}; var kept: float = chair.wet; c._pick(chair); check("ele alınınca ıslaklığı gider gelmez", c.hand.wet == kept)
	c.set_down({x = f.x + 2.2, y = World.height(f.x + 2.2, f.z + .4), z = f.z + .4, yaw = 0.0, why = "", on = {}}); chair = c.kit[-1]; check("yere konunca ıslak kalır", chair.wet == kept); await drawn(); check("ıslak çizilir", absf(shade(chair) - Scenery.WET[2]) < .001)
	f.lit = true; f.fuel = 400; sky(0, 0); await wait(4); c.aired = 0; c._air(5); check("ateşin yanında buharı tüter", chair.steam and chair.wet < kept); c.aired = 0; c._air(30); await drawn()
	check("ateş kurutur %.2f, rengi döner %.2f" % [chair.wet, shade(chair)], chair.wet == 0 and absf(shade(chair) - 1) < .001 and rows(chair) == 1); c._air(2); check("kuruyunca buhar biter", not chair.steam)
	f.lit = false; c.dewy = 1; c.daylight = .2; c.rain = 0
	for k in 40: c.aired = 0; c._air(30)
	check("çiy sandalyeyi nemlendirir %.2f" % chair.wet, Climate.level(chair.wet) == 1); check("çiy çatı altına inmez", rug.get("wet", 0.0) == 0); c.dewy = 0
	# --- Dry under a roof while it rains is rest ---
	c.rain = 1; c.seated = rug; c.messages.clear(); check("çatı altında kuru oturmak dinlendirir", c.sheltered(Vector3(rug.x, rug.y, rug.z)) and c.messages == ["Yağmur dışarıda kaldı · kuru yerde dinleniyorsun"])
	check("bir kez söylenir", c.sheltered(Vector3(rug.x, rug.y, rug.z)) and c.messages.size() == 1); c.seated = chair; check("açıkta oturmak sayılmaz", not c.sheltered(Vector3(chair.x, chair.y, chair.z)))
	c.rain = 0; c.seated = rug; check("yağmur yokken sayılmaz", not c.sheltered(Vector3(rug.x, rug.y, rug.z))); c.seated = {}
	# --- A hand-tied canvas keeps the rain off and sheds it ---
	var tx: float = f.x + 14; var tz: float = f.z + 6; c.shelter.restore([tx, tz, .6, [1, 1, 1, 1], [1, 1, 1, 1], 1]); c._roof_up(); await wait(240); sky(1, 1); await go(tx, tz); g.yaw = .6; g.pitch = .5; await wait(240)
	check("bez gerili", g.rain.tarp() and c.roofed(tx, tz)); var over := g.rain.covers(g.cam.global_position); check("en yakın örtü bez", over.size() > 0 and over[0][0] < 2.5 and absf(over[0][1].x - tx) < .01)
	var top := -INF
	for i in 4: top = maxf(top, c.shelter.corner(i).y)
	check("yağmur çizgileri bezin altına inmez", g.rain.mats[0].get_shader_parameter("u_roof").z >= top and g.rain.mats[0].get_shader_parameter("u_roof").x > 1.3)
	check("damlalar bezin üstünde patlar %d" % g.rain.cloth, g.rain.cloth > 0); check("bezin alçak kenarından su süzülür %d" % g.rain.pours.multimesh.visible_instance_count, g.rain.pours.multimesh.visible_instance_count == 3 and g.rain.pours.visible and g.rain.mouths.size() == 3)
	var low := INF
	for i in 4: low = minf(low, c.shelter.corner(i).y)
	var edge := [c.shelter.corner(3), c.shelter.corner(2)]; var under := true
	for i in 2: under = under and Vector2(g.rain.mouths[i].x - edge[i].x, g.rain.mouths[i].z - edge[i].z).length() < .3 and absf(g.rain.mouths[i].y - World.height(g.rain.mouths[i].x, g.rain.mouths[i].z)) < .1 and absf(edge[i].y - low) < .5
	check("su alçak kenarın altına dökülür", under); var stays: float = g.needs.wet; await wait(240); check("bezin altında ıslanmaz", g.needs.wet <= stays)
	check("yağmurda yağmur çizgisi çizilir", not g.rain.white and g.rain.streaks.material_override == g.rain.mats[0] and g.rain.crowns.visible)
	# --- Over the snow what falls is snow ---
	c.rain = 0; c.messages.clear(); sky(0, 0); await go(peak.x, peak.y); await wait(10); sky(1, .8); g.air.breaths = 0; g.air.breath = 0; await wait(300)
	check("karlı tepede kar yağar %.2f" % g.day.snowy, g.day.snowy > .95 and g.rain.white and g.rain.streaks.visible and g.rain.streaks.material_override == g.rain.flakes)
	check("karda damla patlamaz, oluk akmaz", not g.rain.crowns.visible and not g.rain.pours.visible)
	check("gündüz karda nefes görünür %d" % g.air.breaths, g.air.breaths >= 1); g.needs.wet = 0; await wait(600); check("kar yavaş ıslatır %.3f" % g.needs.wet, absf(g.needs.wet - 10 * .8 * .25 / Climate.SOAK) < .006)
	check("karda ateş böceği yok", float(g.air.bug.get_shader_parameter("u_flies")) == 0)
	hour(12.5); sky(0, 0); g.air.breaths = 0; await go(nehir.x + 9, nehir.z + 4); await wait(300); check("vadide öğlen nefes görünmez", g.air.breaths == 0)
	hour(1.0); g.air.breath = 0; await wait(300); check("vadide gece nefes görünür %d" % g.air.breaths, g.air.breaths >= 1)
	await go(sazlik.x, sazlik.z); await wait(20); check("Sazlık'ta açık gecede ateş böceği çok %.2f" % float(g.air.bug.get_shader_parameter("u_flies")), float(g.air.bug.get_shader_parameter("u_flies")) > .8)
	sky(1, 0); await wait(10); check("kapalı gecede yok", float(g.air.bug.get_shader_parameter("u_flies")) < .05)
	# --- The save: how wet one is rides along; an old save is dry ---
	g.needs.wet = .73; var snap: Dictionary = c.snapshot(); check("kayıtta altı sayı", snap.needs.size() == 6 and absf(snap.needs[5] - .73) < .006); g.needs.wet = 0; c.restore(snap, c.clock); check("ıslaklık geri gelir", absf(g.needs.wet - .73) < .006 and g.needs.soaked)
	snap.needs = snap.needs.slice(0, 5); c.restore(snap, c.clock); check("eski kayıt kuru açılır", g.needs.wet == 0 and not g.needs.soaked and g.needs.warmth > 0)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
