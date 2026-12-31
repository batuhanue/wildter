extends Node
## Camping, the faults first: under the shelter the eye stays below the canvas as it hangs, waking is gentle on the
## eye, a mission that waits near by is marked in the world, eight vehicles carry a bed inside, and the driving
## camera stands where the player sets it.
## godot --headless --path godot --fixed-fps 60 res://tests/camping_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; var c := g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g.phase = "RUNNING"
	# --- The shelter: the canvas sags once it hangs, and the eye goes down with it ---
	var x := 112.0; var z := 52.0; g.stand(Vector3(x - 3, World.height(x - 3, z) + .1, z), 0); await wait(3)
	c.shelter.restore([x, z, .6, [1, 1, 1, 1], [1, 1, 1, 1], 1]); c._roof_up(); await wait(240) # the cloth settles
	var t: Dictionary = c.tents[c.tents.size() - 1]; check("barınak çadır sayılır", t.id == "shelter" and c.shelter.done())
	for lie in [false, true]:
		g.walker.seat = c.enter(t, lie); await wait(30); var e := g.walker.eye(); var top: float = c.shelter.head(e.x, e.z); var floor_ := World.height(e.x, e.z)
		check("%s: göz bezin altında %.2f < %.2f" % ["uzanırken" if lie else "otururken", e.y, top], top < INF and e.y <= top - .30)
		check("%s: göz yerin üstünde %.2f" % ["uzanırken" if lie else "otururken", e.y - floor_], e.y >= floor_ + .29 and e.y <= floor_ + .90)
	check("bez yoksa baş serbest", c.shelter.head(x + 30, z) == INF and c.under(Vector3(x + 30, 9, z)).y == 9.0)
	g.walker.seat = Vector3.INF; await wait(3); check("kalkınca barınaktan çıkılır", c.den.is_empty())
	# --- Waking: the exposure comes up over six seconds, and is whole again after ---
	var d := g.day; check("gün içinde poz tam", d.rouse() == 1.0); d.wake(); var first := d.rouse(); check("uyanınca kısık %.2f" % first, first > .5 and first < .6)
	await wait(90); var mid := d.rouse(); check("yavaşça açılır %.2f" % mid, mid > first and mid < 1.0); await wait(330); check("altı saniyede tam", d.rouse() == 1.0)
	var seen := d.env.tonemap_exposure; d.wake(); d.tick(0.0, Vector3.ZERO); check("pozlama uyanışı izler %.2f → %.2f" % [seen, d.env.tonemap_exposure], d.env.tonemap_exposure < seen * .62)
	d.doze = Day.ROUSE
	# --- What waits near by is marked in the world: the axe at its block, without a mission leading ---
	g.walker.global_position = Vector3(100, World.height(100, 44) + .1, 44); var s := g.story; s.roam = true; s.release(); s.off.clear(); g.primed = false; g.inside.clear(); g.guide = Guide.find(g); g._waits(); await wait(10)
	check("serbest dolaşımda bekleyen görev var", not g.waits.is_empty() and g.guide == Vector3.INF); var near_: Array = g.waits.filter(func(w: Dictionary) -> bool: return w.at.distance_to(g.cam.global_position) < StoryHud.NEAR)
	var hud: StoryHud; for o in main.find_children("*", "", true, false): if o is StoryHud: hud = o
	check("yakında bekleyen görev %d" % near_.size(), near_.size() > 0 and hud != null); await wait(5); check("dünyadaki işaret çizilir", hud != null and hud.near_was)
	# --- Beds inside: eight vans and campers, and nothing else ---
	var beds: Array = Cars.table().keys().filter(func(id: String) -> bool: return Cars.of(id).has("berth")); beds.sort(); check("içinde yatılan araçlar %s" % [beds], beds == ["20", "25", "30", "35", "40", "41", "45", "50"])
	for id: String in beds: var q: Dictionary = Cars.of(id); check(id + " yatağı tabanın üstünde, tavanın altında", q.berth[0] >= q.spots.boards[1] and q.berth[0] + .74 < q.spots.high - .1 and q.berth[1] > q.spots.ends[1] and q.berth[1] < 0.0)
	# --- Rain, from inside a camper: the tin roof drums, the rain outside is far off, and nothing falls within the body ---
	g.drive("25"); g.reset(Vector3(104, World.height(104, 40) + 1.2, 40), .4); g.phase = "RUNNING"; g.truck.handbrake = true; await wait(50); g.toggle_seat(); await wait(3)
	var l := g.life; d.hold = Vector4(0, .8, 0, 0); d.weather = d.hold; l.rain.volume_db = -80; l.drum.volume_db = -80; for k in 200: l._rain(.05)
	var out := db_to_linear(l.rain.volume_db); check("dışarıda yağmur duyulur %.2f, tavan sesi yok" % out, out > .3 and db_to_linear(l.drum.volume_db) < .01)
	g.walker.seat = c.enter(c.bed(false), false); await wait(3); for k in 200: l._rain(.05)
	var inn := db_to_linear(l.rain.volume_db); check("içeride yağmur kısılır %.2f → %.2f" % [out, inn], c.den.get("id", "") == "berth" and inn < out * .5 and inn > .05)
	check("içeride teneke tavan çalar %.2f" % db_to_linear(l.drum.volume_db), l.drum.stream == g.sound.clips.drum and db_to_linear(l.drum.volume_db) > .25)
	c.trunk_open = true; for k in 200: l._rain(.05)
	check("kapak açılınca yağmur yaklaşır %.2f" % db_to_linear(l.rain.volume_db), db_to_linear(l.rain.volume_db) > inn * 1.3 and db_to_linear(l.rain.volume_db) < out); c.trunk_open = false
	check("araç gövdesinin altı kuru", c.roofed(c.den.x, c.den.z)); c.cabin_lit = true; await wait(12)
	check("iç lamba eldeki tek ışığı kullanır", g.fx.lights[1].visible and g.fx.lights[1].light_energy > .5 and g.fx.lights[1].global_position.distance_to(g.view.global_transform * Cars.at.lamp) < .05)
	d.hold = null; g.walker.seat = Vector3.INF; await wait(3); g.toggle_seat(); await wait(3); check("direksiyona geçince iç lamba söner", g.walker == null and not c.cabin_lit); g.toggle_seat(); await wait(3)
	# --- The driving camera: as it was made at 1, farther, higher and wider when asked ---
	check("kamera ayarı ilk hâlinde", g.zoom == Vector3.ONE and Prefs.read("cam_far") == 1.0 and Prefs.read("cam_high") == 1.0 and Prefs.read("cam_wide") == 1.0)
	g.leave_walk(); g.mode = 0; g.snap = true; await wait(60); var p0 := g.cam.global_position - g.truck.global_position; var f0 := g.cam.fov
	g.zoom = Vector3(1.2, 1.5, 1.5); g.snap = true; await wait(60); var p1 := g.cam.global_position - g.truck.global_position
	check("kamera uzaklaşır %.2f → %.2f" % [Vector2(p0.x, p0.z).length(), Vector2(p1.x, p1.z).length()], Vector2(p1.x, p1.z).length() > Vector2(p0.x, p0.z).length() * 1.25)
	check("kamera yükselir %.2f → %.2f" % [p0.y, p1.y], p1.y > p0.y + .5); check("görüş açısı genişler %.1f → %.1f" % [f0, g.cam.fov], absf(g.cam.fov - f0 * 1.2) < .6)
	g.zoom = Vector3.ONE; g.snap = true; await wait(60); var p2 := g.cam.global_position - g.truck.global_position; check("ayar geri alınınca eski yerinde %.3f" % p2.distance_to(p0), p2.distance_to(p0) < .05 and absf(g.cam.fov - f0) < .01)
	for id: String in beds: var q: Dictionary = Cars.of(id); check(id + " koridoru modelden ölçülmüş %s" % [q.berth.slice(3)], q.berth.size() == 9 and q.berth[4] < q.berth[1] and q.berth[1] < q.berth[5] and q.berth[7] >= q.berth[4] and q.berth[7] <= q.berth[5] and q.berth[8] >= 0.0)
	check("Kamper'de yatak döşeğin üstünde", Cars.of("45").berth[8] > .3)
	print("kampçılık: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
