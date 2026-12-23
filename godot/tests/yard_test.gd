extends Node
## The player's own camp: a place for it, every piece through all levels, what they are for, a save, and moving it:
## godot --headless --path godot --fixed-fps 60 res://tests/yard_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var main: Node3D; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func start() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
func look(to: Vector3) -> void: var d := to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g.eye_next = g.walker.eye(); g._aim()
## Round the thing until it can be picked out.
func face(p: Dictionary, h: float, ok: Callable) -> bool:
	for off in [1.0, 1.5, 2.1, 2.7]: for t in 12:
		var q := Vector3(p.x + sin(t * .5236) * off, 0, p.z + cos(t * .5236) * off); q.y = World.height(q.x, q.z) + .15
		if not Walker.clear(g.get_world_3d().direct_space_state, q): continue
		g.walker.global_position = q; await wait(1); look(Vector3(p.x, World.height(p.x, p.z) + h, p.z))
		if ok.call(): return true
	return false
func piece(id: String) -> void:
	var o := c.campsite; var p: Dictionary = Campsite.PART[id]; var at := Campsite.place(p, o.at); var mine := func() -> bool: return g.aim.get("kind", "") == "camp" and g.aim.part.get("id", "") == id
	for k in 8:
		if o.lack(p).is_empty() or o.done.has(id): break
		for e in o.lack(p): if e[0] == "stone": c.hand = {id = "boulder", w = .4, h = .35, d = .4, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}
		else: c.bag.add(e[0], e[1])
		var seen: bool = await face(at, minf(.75, p.h * .6), mine); check("%s görülür: %s" % [id, g.aim.get("name", "")], seen and g.aim.e == "Koy"); if not seen: return
		g.press("act"); await wait(2)
	if p.how == "lay": check(id + " dizildi", o.done.has(id)); return
	var seen: bool = await face(at, minf(.75, p.h * .6), mine); check("%s hazır: %s" % [id, g.aim.get("e", "")], seen and g.aim.e == ("Çak" if p.how == "nail" else "Ger"))
	if p.how == "raise":
		g.press("act"); g.held.hold = 1.0; await wait(60); check(id + " yarım", o.part(p) > .2 and not o.done.has(id)); await wait(1); g.yard.update(); check(id + " görünür", g.yard.nodes[p.thing].solid.visible and g.yard.mallet.visible); await wait(140); g.held.erase("hold")
	else:
		g.press("act"); check(id + " tokmak", c.work != null and c.work.job == "nail")
		for i in 3000:
			if c.work == null: break
			if not c.work.stroke and absf(c.work.needle() - c.work.at) < c.work.wide * .3: g.press("act")
			await wait(1)
	await wait(2); check(id + " kuruldu", o.done.has(id) and o.sites.has(id))

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); await start(); await wait(60); var o := c.campsite; var me := g.HOME
	c.bag.clear(); g.freight.money = 2000
	# The shop and what it sells.
	main.find_children("*", "Sheet", true, false); check("bez alınır: " + g.freight.buy("canvas", c.bag, c.trunk), c.bag.count("canvas") == 1 and g.freight.money == 1650); c.bag.add("nails", 6); check("para görevi", c.camp_fact("tentmoney") > 1000 and c.camp_fact("tentkit") == 2)
	# Around the valley: most open places will do, towns and roads will not.
	check("kampta yer yok", c.campground({x = me.x, z = me.z, yaw = 0.0}) != ""); var spots := []; var why := {}; var since := Time.get_ticks_usec(); var tries := 0
	for i in 16: for r in [60, 90, 120, 150, 180]:
		var s := {x = me.x + cos(i * .3927) * r, z = me.z + sin(i * .3927) * r, yaw = i * .8}; g.ground.update(Vector3(s.x, 0, s.z)); var w := c.campground(s); tries += 1; why[w] = why.get(w, 0) + 1
		if not w: spots.append(s)
	print("yerler ", why, "  %.2f ms" % ((Time.get_ticks_usec() - since) / 1000.0 / tries)); check("kurulacak yer var", spots.size() > 2)
	var s: Dictionary = spots[0]; var car := Vector3(s.x + 14, 0, s.z); g.reset(car); await wait(30); var p := Vector3(s.x - sin(s.yaw) * Campsite.AHEAD, 0, s.z - cos(s.yaw) * Campsite.AHEAD); p.y = World.height(p.x, p.z) + .1; g.stand(p, s.yaw); await wait(5); g.yaw = s.yaw; g.pitch = -.3; g.eye_next = g.walker.eye(); g._aim()
	check("plan: %s / %s" % [g.aim.get("name", ""), g.aim.get("e", "")], g.aim.get("e", "") == "Kampı buraya kur"); g.yard.update(); check("plan görünür", g.yard.nodes.size() == 10 and g.yard.nodes.values().all(func(q: Dictionary) -> bool: return q.parts.size() > 0) and g.yard.nodes.camp_tent.plan.visible)
	g.press("act"); await wait(2); check("kamp kuruldu", o.level() == 1 and o.open().size() == 3 and c.camp_fact("camp") == 1); g.yard.update(); await wait(3); check("ot temizlendi", g.scenery.cover.bare.size() == 1 or not g.scenery.edits.is_empty())
	for id in ["hearth", "tent", "rack"]: await piece(id)
	check("ikinci seviye", o.level() == 2); check("rehber masada", o.open().size() == 3 and c.tents.any(func(t: Dictionary) -> bool: return t.has("own")) and c.racks.any(func(k: Dictionary) -> bool: return k.has("camp")))
	c.bag.clear(); for id in ["table", "lamp", "smoke"]: await piece(id)
	check("üçüncü seviye", o.level() == 3); c.bag.clear(); for id in ["deck", "barrel", "awning"]: await piece(id)
	check("son seviye", o.level() == 4 and o.open().is_empty()); g.yard.update(); check("plan kalmaz", g.yard.nodes.values().all(func(q: Dictionary) -> bool: return not q.plan.visible and not q.solid.visible))
	# What they are for.
	c.bag.clear(); c.bag.add("fish", 4); c.bag.add("brush"); var pick := func(kind: String) -> Callable: return func() -> bool: return g.aim.get("kind", "") == kind
	check("tütsü rafı", await face(o.sites.smoke, 1.0, pick.call("smoker"))); g.press("act"); check("asıldı: " + said, o.fish == 4 and o.sites.smoke.id == "smoke_rack_full"); o.hung -= 300; await wait(8); g._aim(); g.press("act"); check("tütsülendi: " + said, c.bag.count("smokedFish") == 4 and o.sites.smoke.id == "smoke_rack")
	needs_low(); c.eat(); check("doyurur", g.needs.hunger == 54 and c.bag.count("smokedFish") == 3); var had := g.freight.money; c.sell(g.freight, "smokedFish"); check("satılır", g.freight.money == had + 135)
	c.bag.add("can"); c.can = 0; check("fıçı", await face(o.sites.barrel, .8, pick.call("barrel"))); g.press("act"); check("içilir %.1f" % o.water, c.can == 5 and absf(o.water - 6.5) < .01); g.press("alt"); check("yıkanır", g.needs.hygiene == 100 and absf(o.water - 3.5) < .01)
	check("fener", await face(o.sites.lamp, 1.5, pick.call("lamp"))); g.press("act"); g.works.update(.016); check("fener yanar", o.lit and g.works.glass.any(func(q: Node3D) -> bool: return q.visible))
	check("çadır", await face(o.sites.tent, .7, pick.call("tent"))); check("masa", await face(o.sites.table, .5, pick.call("seat"))); check("ocak", await face(o.sites.hearth, .35, pick.call("fire")))
	# Through the file.
	for k in c.racks: if k.has("camp"): k.left = 7
	SaveGame.store(g); var x: float = o.at.x; main.queue_free(); await wait(5); await start(); await wait(5); o = c.campsite; check("kamp yerinde", o.at and absf(o.at.x - x) < .01 and o.level() == 4 and o.lit and o.sites.size() == 11)
	check("bir kez durur", c.things.placed.filter(func(q: Dictionary) -> bool: return q.id == "camp_table").size() == 1 and c.racks.any(func(k: Dictionary) -> bool: return k.has("camp") and k.left == 7))
	# Taken down, and put up elsewhere with the nails half in.
	if not g.walker: g.stand(p, s.yaw)
	check("tabela", await face(o.sites.sign, .9, pick.call("sign"))); g.reset(car); g.stand(g.place(), 0); await wait(5); await face(o.sites.sign, .9, pick.call("sign")); g.press("alt"); check("sorar: " + said, o.at.size() > 0); g.press("alt"); check("toplandı: " + said, o.at.is_empty() and not c.things.placed.any(func(q: Dictionary) -> bool: return q.has("own")) and c.stash == 7)
	check("malzeme durur", o.lack(Campsite.PART.table).is_empty() and o.nails.table == 4); DirAccess.remove_absolute(SaveGame.FILE)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
func needs_low() -> void: g.needs.hunger = 20; g.needs.thirst = 50
