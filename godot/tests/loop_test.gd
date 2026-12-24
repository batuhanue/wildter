extends Node
## The loop of 3.0: roads that really meet, real distances, places to find, three kinds of load, parts for the truck, missions
## that open one another, and a save from an earlier valley:
## godot --headless --path godot --fixed-fps 60 res://tests/loop_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func start() -> void: main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5); for o in main.find_children("*", "", true, false): if o is Menu: o.close()
func house(x: float, z: float, room: float) -> bool: return SaveGame.clear_of(x, z, room) != Vector2(x, z)

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await start(); await wait(20)
	# Roads: one network, every haul has its length, and a way over the roads is as long as the table says.
	var net := Route.net(); var seen := {0: true}; var front := [0]
	while front: var u: int = front.pop_back(); for v in net.links[u]: if not seen.has(v): seen[v] = true; front.append(v)
	check("yollar tek ağ %d/%d" % [seen.size(), net.p.size()], seen.size() == net.p.size())
	var stops: Array = World.t.yards + World.t.depots + World.t.shops; var worst := 0.0
	for a in stops: for b in stops: if a.id < b.id: check("uzaklık var %s %s" % [a.id, b.id], World.t.hauls.has(a.id + "|" + b.id)); worst = maxf(worst, Vector2(a.x - b.x, a.z - b.z).length() - Freight.road(a, b))
	check("yol kuş uçuşundan kısa değil %.1f" % worst, worst < 8)
	for i in 6: var a: Dictionary = stops[i * 3 % stops.size()]; var b: Dictionary = stops[(i * 5 + 7) % stops.size()]; if a.id != b.id: var w := net.route(Vector3(a.x, a.y, a.z), Vector3(b.x, b.y, b.z)); check("rota = tablo %s %s %.0f %.0f" % [a.id, b.id, w.length, Freight.road(a, b)], absf(w.length - Freight.road(a, b)) < 25 and not w.has("cut"))
	# Places to find.
	check("14 seyir noktası", World.t.sights.size() == 14 and World.t.shops.size() >= 10); var s: Dictionary = World.t.sights[0]
	for v in World.t.sights: check("seyir noktası açıkta: " + v.name, not house(v.x, v.z, .8) and World.kind(v.x, v.z) != 6 and absf(World.height(v.x, v.z) - v.y) < .3)
	g.leave_walk(); g.stand(Vector3(s.x + 1.5, World.height(s.x + 1.5, s.z) + .1, s.z), 0); await wait(30); check("hemen sayılmaz", g.sights.found.is_empty()); await wait(130); check("bulundu", g.sights.found.has(s.id)); await wait(20)
	check("bildirim: " + str(main.hud.story.told.get("note")), main.hud.story.told.get("note", "") == "Seyir noktası 1/14"); main.hud.chart.emit(); await wait(3); check("haritada", main.find_children("*", "BigMap", true, false)[0].list().any(func(m: Array) -> bool: return m[0] == "view" and m[3] == s.name)); main.find_children("*", "BigMap", true, false)[0].close()
	# Missions: two to begin with, what is done early counts, the lead can change, nothing pays twice.
	var t := Story.new(); check("iki açık görev", t.open().map(func(m: Dictionary) -> String: return m.id) == ["barinak", "koy"]); t.tell("fuel", 5); check("önde olmayan da sayar", t.counts.koy[1] == 5 and t.now().id == "barinak")
	t.choose("koy"); check("öne alınır", t.now().id == "koy"); var paid := [0]; t.pay = func(k: int) -> void: paid[0] += k
	t.fact = func(w: String) -> float: return 1.0 if w == "sights" else 0.0
	t.tell("start"); t.tell("board"); check("köy biter, önceki keşif sayılır, para %d" % paid[0], t.done.has("koy") and t.done.has("manzara") and paid[0] == 100); check("sıradaki görev var: " + t.now().get("id", ""), t.now().id in ["ilkis", "daggolu", "kasif"])
	var twin := Story.new(); twin.restore(JSON.parse_string(JSON.stringify(t.snapshot()))); check("görev kaydı", twin.done.keys() == t.done.keys() and twin.now().id == t.now().id and twin.counts.keys().size() == t.counts.keys().size())
	var old := Story.new(); old.restore({chapter = 0.0, xp = 420.0, done = ["barinak", "su", "odunluk"], at = "aksam", count = [1.0, 0.0, 0.0]}); check("eski görev kaydı", old.now().id == "aksam" and old.count[0] == 1 and old.ready(old.missions().filter(func(m: Dictionary) -> bool: return m.id == "koy")[0]))
	for m in Story.book[0].missions: for q in m.get("needs", []): check("bağ geçerli " + q, Story.book[0].missions.any(func(k: Dictionary) -> bool: return k.id == q))
	# Loads, parts, and what two hours bring.
	var f := Freight.new(); check("başta yalnız tomruk", f.offers.size() == 3 and f.offers.all(func(j: Dictionary) -> bool: return j.load == "log")); f.deliveries = 5; f.refresh(); var kinds := {}; for j in f.offers: kinds[j.load] = true
	check("üç çeşit yük %s" % [kinds.keys()], kinds.size() == 3)
	var c := Freight.job(World.t.shops[0], World.t.shops[1], 3, false, "glass"); f.active = c; f.logs = 3; f.condition = 100; f.last = Vector3.ZERO; f.step(.016, Vector3.ZERO, Vector3(4, 0, 0), 1, false); var glass := f.condition; f.condition = 100; f.active = Freight.job(World.t.shops[0], World.t.shops[1], 3, false, "crate"); f.last = Vector3.ZERO; f.step(.016, Vector3.ZERO, Vector3(4, 0, 0), 1, false); check("cam daha nazik %.0f %.0f" % [glass, f.condition], glass < f.condition - 15)
	f.active = {}; f.logs = 0; f.money = 1300; check("raf takılır", f.upgrade("rack").contains("takıldı") and f.money == 400 and not f.upgrade("rack").contains("takıldı")); f.money = 4000; f.upgrade("cable"); f.upgrade("tank"); check("parçalar işler", Winch.reach == 45 and Fuel.size == 120)
	var back := Freight.new(); check("yeni oyunda parça yok", Fuel.size == 80); back.restore(JSON.parse_string(JSON.stringify(f.snapshot()))); check("parça kaydı", back.gear.size() == 3 and Fuel.size == 120 and Winch.reach == 45)
	var line := []; var e := Freight.new(); var time := 0.0; var at: Vector3 = Vector3(World.t.shops[0].x, 0, World.t.shops[0].z); var bought := []
	for goal in [30, 60, 120]:
		while time < goal * 60.0:
			var j: Dictionary = e.offers[0]; time += 90 + (Vector2(at.x - j.from.x, at.z - j.from.z).length() * 1.42 + j.distance) / 8.0; at = Vector3(j.to.x, 0, j.to.z); e.active = j; e.logs = j.logs; e.condition = 90; e.elapsed = j.distance / 8.0; e.at = at; e._deliver()
			for id in Freight.GEAR: if not e.gear.has(id) and e.money >= Freight.GEAR[id][2]: e.upgrade(id); bought.append("%s %d dk" % [id, time / 60]); break
		line.append("%d dk: %d sefer, kasa %d" % [goal, e.deliveries, e.money])
	print("ekonomi (benzetim, ortalama 8 m/sn): ", line, " parçalar ", bought); check("para akışı ölçülü", e.deliveries >= 12 and bought.size() == 3)
	# A save from before: the truck in what is now a house, a stone at the old height.
	Freight.new(); var b: PackedFloat32Array = World.t.blocks; var h := Vector2.ZERO; for q in range(0, b.size(), 8): if b[q] == 3 and Vector2(b[q + 1] - 30, b[q + 3] + 30).length() < 120: h = Vector2(b[q + 1], b[q + 3]); break
	SaveGame.store(g); var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SaveGame.FILE)); d.erase("world"); d.erase("sights"); d.truck[0] = h.x; d.truck[1] = h.y; d.foot = []; d.story = {chapter = 0, xp = 500, done = ["barinak", "su"], at = "odunluk", count = [1, 0, 0, 0, 0]}; d.camp.racks = [[70, 0, 5]]
	d.work = {money = 640, deliveries = 4, round = 3, job = [World.t.yards[0].id, World.t.depots[0].id, 4, false, true, 88.0, 12.0]}; d.camp.fires = [[h.x, h.y, 0, 50, 1]]
	var one: Dictionary = d.duplicate(true); SaveGame.migrate(one); var two: Dictionary = one.duplicate(true); two.erase("world"); two.camp.racks = []; SaveGame.migrate(two); check("iki kez taşımak bir şey değiştirmez", JSON.stringify(one) == JSON.stringify(two))
	var file := FileAccess.open(SaveGame.FILE, FileAccess.WRITE); file.store_string(JSON.stringify(d)); file.close(); main.free(); await wait(3); await start(); await wait(60)
	var p := g.truck.global_position; check("araç evden çıktı %s" % p, not house(p.x, p.z, 2.4) and p.distance_to(Vector3(h.x, p.y, h.y)) < 40 and g.truck.global_basis.y.y > .8)
	check("eski iş sürer", g.freight.logs == 4 and g.freight.active.load == "log" and g.freight.money == 640); check("eski görev sürer: " + g.story.now().get("id", ""), g.story.now().id == "odunluk" and g.story.done.size() >= 2)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
