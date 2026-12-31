extends Node
## Camping, the faults first: under the shelter the eye stays below the canvas as it hangs, waking is gentle on the
## eye, a mission that waits near by is marked in the world, and eight vehicles carry a bed inside.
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
	print("kampçılık: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
