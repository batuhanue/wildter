extends Node
## Everything a hand can do at the camp, through the same two buttons a player has:
## godot --headless --path godot res://tests/camp_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## Stands a step away from a thing, looking at it.
func face(x: float, z: float, up := .4, off := 1.3, from := 0.0) -> void:
	for t in 8:
		var a := from + t * .785; var p := Vector3(x + sin(a) * off, 0, z + cos(a) * off); p.y = World.height(p.x, p.z) + .1
		if not Walker.clear(g.get_world_3d().direct_space_state, p): continue
		g.leave_walk(); g.stand(p, 0); await wait(4); var e := g.walker.eye(); var d := Vector3(x, World.height(x, z) + up, z) - e; g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim(); return
	check("durulacak yer yok %.1f %.1f" % [x, z], false)
func kind() -> String: return g.aim.get("kind", "")

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	var menu: Menu; for o in main.find_children("*", "", true, false): if o is Menu: menu = o
	check("önce ana menü", menu.visible and g.frozen and menu.page == "main"); var home := g.truck.global_position; await get_tree().create_timer(.5).timeout; check("menüde araç kıpırdamaz", g.truck.global_position == home); menu.close(); await wait(90)
	var c := g.camp; var at := Vector2(g.HOME.x, g.HOME.z); var near := func(l: Array) -> Dictionary: l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return at.distance_to(Vector2(a.x, a.z)) < at.distance_to(Vector2(b.x, b.z))); return l[0]
	# The map holds the truck where it stands.
	var p := g.truck.global_transform; g.frozen = true; await get_tree().create_timer(.6).timeout; g.frozen = false; var most := 0.0
	for i in 40: await wait(1); most = maxf(most, p.origin.distance_to(g.truck.global_position))
	check("harita sonrası araç zıplamaz %.4f" % most, most < .01)
	# The camp's own fire, with its pot.
	var f: Dictionary = near.call(c.fires.duplicate()); await face(f.x, f.z, .35, 1.6); check("ocak boş başlar: " + kind(), kind() == "fire" and g.aim.e == "" and f.fuel == 0); c.bag.add("brush", 3); c.bag.add("matches"); g._aim(); check("çalı atılır", g.aim.x == "Çalı at"); for i in 3: g.press("alt")
	check("yakılır: " + g.aim.e, g.aim.e == "Yak"); g.press("act"); check("kazanlı ateş yanar", f.lit)
	# Its tent: sleep until seven. It is nine in the morning (a new game opens before six now), so seven is tomorrow's.
	var t: Dictionary = near.call(c.tents.duplicate()); await face(t.x, t.z, .6, 2.4); check("kurulu çadır: " + kind(), kind() == "tent" and g.aim.e == "İçeri gir"); g.day.minutes = 540.0; var day := g.day.day; g.needs.energy = 20; c.sleep(g.day, t, 7); check("sabah yedi", g.day.day == day + 1 and is_equal_approx(g.day.minutes, 420) and g.needs.energy > 90)
	# Seats: a bench or a log, then the camp chair into the trunk and out again.
	var seats := c.things.all("seat"); check("oturulacak yerler %d" % seats.size(), seats.size() > 20)
	for id in ["bench", "camp_chair", "log_seat", "picnic_table"]:
		var l := seats.filter(func(s: Dictionary) -> bool: return s.id == id); if l.is_empty(): continue
		var s: Dictionary = near.call(l); await face(s.x, s.z, .5, 1.2 if id != "picnic_table" else 2.0); check("%s: %s" % [id, g.aim.get("name", "")], kind() == "seat")
		if kind() != "seat": continue
		g.press("act"); await wait(3); check(id + " oturulur", g.walker.seat != Vector3.INF); g._aim(); g.aim = {kind = "stand", e = "Kalk"}; g.press("act"); await wait(3); check(id + " kalkılır", g.walker.seat == Vector3.INF)
	var chair: Dictionary = near.call(c.things.all("seat").filter(func(s: Dictionary) -> bool: return s.id == "camp_chair")); await face(chair.x, chair.z, .5, 1.2); g.press("alt"); check("sandalye elde", c.hand.get("id", "") == "camp_chair")
	var tail := c.beside(0, -3.5); await face(tail.x, tail.z, .4, .01); var tp := c.beside(0, -2.08); g.yaw = atan2(tp.x - g.place().x, tp.z - g.place().z); g.pitch = -.5; g._aim(); check("bagaja koy: " + kind(), kind() == "stow"); g.press("act"); check("sandalye bagajda", c.hand.is_empty() and c.trunk.count("chair") == 1)
	g._aim(); check("bagaj: " + kind(), kind() == "trunk"); for i in c.trunk.slots.size(): if c.trunk.slots[i] and c.trunk.slots[i][0] == "chair": c.swap_slot(false, i); break
	check("sandalye geri alınır", c.hand.get("id", "") == "camp_chair" and c.trunk.count("chair") == 0); c.put_down(g.place() + Vector3(3, 0, 3), 0); check("sandalye kurulur", c.hand.is_empty() or said != "")
	c.hand = {}
	# A lantern: up, lit, carried, set down.
	var lamps := c.things.all("lantern"); check("gaz lambaları %d" % lamps.size(), lamps.size() > 0); var lamp: Dictionary = near.call(lamps); await face(lamp.x, lamp.z, .2, 1.1); check("lamba: " + kind(), kind() == "lantern"); g.press("act"); check("lamba elde yanar", c.hand.get("id", "") == "oil_lantern" and c.hand.lit); await wait(3); g.works.update(.1); check("lamba görünür ve aydınlatır", g.works.held.visible and g.fx.borrow != Vector3.INF); g.press("torch"); check("lamba söner", not c.hand.lit)
	var placed := c.things.placed.size(); for i in 8: if c.hand: c.put_down(g.place(), i * .785)
	check("lamba bırakılır", c.hand.is_empty() and c.things.placed.size() == placed + 1)
	# A rack loses its logs as they are taken.
	var k: Dictionary = near.call(c.racks.filter(func(q: Dictionary) -> bool: return not q.own)); c.bag.clear(); await face(k.x, k.z, .8, 1.5); check("odunluk: " + kind(), kind() == "rack"); var looks := {}
	for i in 3: g.press("act"); looks[k.site.get("id", "")] = true
	check("odunluk azalır %d %s" % [k.left, looks.keys()], k.left == 6 and c.bag.count("wood") == 6 and looks.size() == 3 and k.site.id == "wood_rack_6")
	for i in 90: # the lists are packed on another thread, in its own time
		await get_tree().process_frame; if g.scenery.extra.has("wood_rack_6") and g.scenery.extra.wood_rack_6.values().any(func(b: PackedFloat32Array) -> bool: return b.size() > 0): break
	var up := []; for id in g.scenery.extra: if id.begins_with("wood_rack") and id != "wood_rack_0" and g.scenery.extra[id].values().any(func(b: PackedFloat32Array) -> bool: return b.size() > 0): up.append(id)
	check("tek odunluk çizilir %s" % [up], up == ["wood_rack_6"]); print("odunluk üçgenleri ", Things.RACKS.map(func(id: String) -> int: return g.scenery.batches.filter(func(b: Dictionary) -> bool: return b.id == id)[0].mm.mesh.surface_get_array_index_len(0) / 3))
	await get_tree().process_frame; await get_tree().process_frame
	# The axe from the block, a log into firewood, a tree down.
	c.bag.clear(); var block: Dictionary = near.call(c.things.all("block")); await face(block.x, block.z, .7, 1.2); check("kütükte balta: " + kind(), kind() == "axe"); g.press("act"); check("balta çantada", c.bag.count("axe") == 1 and block.id == "chop_block_bare")
	var logs := c.things.all("timber").filter(func(s: Dictionary) -> bool: return s.id == "fallen_log"); var log_: Dictionary = near.call(logs)
	# Plays the arc without a miss until the piece of work at hand is over.
	var play := func(until: Callable) -> void:
		for i in 3000:
			if until.call(): return
			var w := c.work; if w and not w.stroke and absf(w.needle() - w.at) < w.wide * .4: c.strike()
			await wait(1)
	await face(log_.x, log_.z, .3, 1.4); check("kütük: " + kind(), kind() == "chop"); g.press("act"); check("iş başlar", c.work != null and c.work.job == "split"); for i in 3: await get_tree().process_frame
	check("balta ve kesim halkası görünür", g.works.axe.visible and g.works.cuts.ring.visible); await play.call(func() -> bool: return c.work == null)
	check("kütük odun oldu %d" % c.bag.count("wood"), c.bag.count("wood") == 6 and c.things.taken.has(log_.key)); check("odun parçaları uçar", g.works.cuts.bits.size() > 0)
	var tree: Dictionary = near.call(c.things.all("tree")); await face(tree.x, tree.z, 1.2, 1.1); check("ağaç: " + kind(), kind() == "chop"); g.press("act"); var job := c.work; await wait(30)
	# A tap beside the painted part costs time, not the tree.
	job.phase = -PI / 2 if job.at > 0 else PI / 2; c.strike(); check("boşa vuruş", job.stroke and not job.stroke.clean); await wait(80); check("boşa vuruş kesmez", job.done == 0 and c.work == job); await play.call(func() -> bool: return job.done >= 2); await get_tree().process_frame; await get_tree().process_frame; check("çentik açılır", g.works.cuts.notch.visible and g.works.cuts.trunk.r > .08 and g.works.cuts.trunk.r < .7); await play.call(func() -> bool: return c.falls.size() == 1)
	check("ağaç devrilir", c.falls.size() == 1 and c.work == null); await wait(130); var lie := func(k: String) -> Array: return c.things.placed.filter(func(s: Dictionary) -> bool: return Things.kind(s) == k and Vector2(s.x, s.z).distance_to(Troubles.PINE) > 12) # the pine across the ridge path is the valley's own
	check("gövde ve dalları kalır %d" % lie.call("bough").size(), lie.call("trunk").size() == 1 and lie.call("bough").size() >= 4); var body: Dictionary = lie.call("trunk")[0]
	for b: Dictionary in lie.call("bough"): if c.things.placed.has(b): c.feet = Vector3(b.x, b.y, b.z); c.work = Chop.new(b, 3); g.walker.global_position = Vector3(b.x, b.y + 1.2, b.z); await play.call(func() -> bool: return c.work == null)
	check("temiz gövde kütük olur", lie.call("trunk").is_empty() and lie.call("bough").is_empty() and c.things.placed.filter(func(s: Dictionary) -> bool: return s.id == "fallen_log").size() >= 2); check("gövdenin çarpışması kalkar", not g.ground.index.values().any(func(l: PackedInt32Array) -> bool: return Array(l).any(func(q: int) -> bool: return absf(g.ground.blocks[q * 8 + 1] - body.x) < .01 and absf(g.ground.blocks[q * 8 + 3] - body.z) < .01 and absf(g.ground.blocks[q * 8 + 4] - body.w * .88) < .01)))
	var saved: Dictionary = c.things.snapshot(); check("kayıtta eğim var", saved.placed.all(func(e: Array) -> bool: return e.size() == 11)); c.bag.clear(); c.bag.add("axe"); c.bag.add("wood", 6)
	# Firewood on the roof.
	var s_ := c.beside(1.75, -.1); await face(s_.x, s_.z, 1, .01); var rp := c.beside(.95, -.1) + Vector3(0, 1.15, 0); g.yaw = atan2(rp.x - g.place().x, rp.z - g.place().z); g.pitch = atan2(rp.y - g.walker.eye().y, .8); g._aim(); check("tavan: " + kind(), kind() == "roof"); g.press("act"); check("odun tavanda %d" % c.roof, c.roof == 6); 
	for i in 3: await get_tree().process_frame
	check("tavanda görünür", g.works.stack.visible); g._aim(); g.press("alt"); check("odun iner", c.roof == 0 and c.bag.count("wood") == 6)
	# Any stone, the undergrowth's own too: lifted here, put down there.
	c.bag.clear(); var stones := c.things.near(g.HOME.x, g.HOME.z, 60).filter(func(s: Dictionary) -> bool: return Things.kind(s) == "stone" and s.h >= .16 and Things.kg(s) < 45); check("taşınır taş %d" % stones.size(), stones.size() > 3)
	for loose in [false, true]:
		var l := stones.filter(func(s: Dictionary) -> bool: return s.has("loose") == loose); if l.is_empty(): print("taş yok, serbest=", loose); continue
		var s: Dictionary = near.call(l); await face(s.x, s.z, .1, .9); check("taş: " + kind(), kind() == "stone"); g.press("act"); check("taş elde", Things.kind(c.hand) == "stone"); check("yerinden kalkar", c.things.near(s.x, s.z, .1).filter(func(o: Dictionary) -> bool: return Things.kind(o) == "stone").is_empty()); var was := c.things.placed.size()
		for i in 8: if c.hand: c.put_down(g.place(), i * .785)
		check("taş bırakılır", c.hand.is_empty() and c.things.placed.size() == was + 1)
	# The truck's own kit: air down at a wheel, a cut tyre plugged and filled, boards off the roof rack, under a tyre and back.
	var kit := g.truck.kit; var side := func(q: Vector3, to: Vector3) -> void: g.leave_walk(); q.y = World.height(q.x, q.z) + .1; g.stand(q, 0); await wait(4); var d: Vector3 = to - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim()
	var hub := func(i: int) -> Vector3: var q := c.beside(Gear.HUBS[i].x * 1.15, Gear.HUBS[i].y); q.y = World.height(q.x, q.z) + .36; return q
	await side.call(c.beside(1.95, 1.3), hub.call(1)); check("lastik: %s %s" % [kind(), g.aim.get("name", "")], kind() == "wheel" and g.aim.wheel == 1)
	if kind() == "wheel":
		g.press("act"); check("kompresör 11 psi", kit.pump.get("goal") == 11.0); await wait(3)
		for i in 3: await get_tree().process_frame
		check("kompresör ve hortumlar görünür", g.tools.pump.visible and g.tools.lines.visible); await wait(140); check("hava indi %.2f" % kit.cold[2], absf(kit.cold[2] - 11) < .001 and g.truck.setup.psi == 11.0)
		kit.hole[1] = true; await wait(480); check("patlak iner %.2f, ezilir %.3f" % [kit.cold[1], g.truck.tyre.squash[1]], kit.cold[1] == 0 and g.truck.tyre.squash[1] > .055); g._aim(); check("onar: " + str(g.aim.get("e")), g.aim.get("e") == "Onar"); g.press("act"); await wait(20); check("tıkaç görünür", g.tools.tool.visible); await wait(260); check("delik kapanır, hava basılır", not kit.hole[1] and kit.blowing() == 1)
	await side.call(c.beside(-2, -.95), c.beside(-.95, -1.05) + Vector3(0, .75, 0)); check("levha: " + kind(), kind() == "boards"); g.press("act"); check("levha elde", c.hand.get("id") == "boards" and not kit.stowed); await wait(3)
	await side.call(c.beside(-1.9, -1.8), hub.call(2)); check("levha tekere: %s %s" % [kind(), g.aim.get("e")], kind() == "wheel" and g.aim.side == -1); g.press("act"); check("levha yerde", kit.boards.size() == 2 and c.hand.is_empty() and kit.on(kit.boards[0].x, kit.boards[0].z))
	# Diesel: off the pump, into the neck, back on the hook; the can poured in; an empty tank stops the engine.
	var fuel := c.fuel; var home_ := g.truck.global_position; check("üç benzinlik", fuel.pumps.size() == 3); var pump_: Dictionary = near.call(fuel.pumps.map(func(p: Dictionary) -> Dictionary: return {x = p.at.x, z = p.at.z, p = p})).p
	var spot := Fuel.at_pump(pump_, Vector3(-.6, 0, 2.7)); g.leave_walk(); g.reset(spot, pump_.yaw + PI / 2); await wait(90); g.phase = "OFF"; fuel.tank = 74; g.freight.money = 300
	await side.call(Fuel.at_pump(pump_, Vector3(1.35, 0, .1)), pump_.at + Vector3(0, 1.2, 0)); check("pompa: %s %s" % [kind(), g.aim.get("name")], kind() == "fuel" and g.aim.what == "pump")
	if kind() == "fuel":
		g.press("act"); await wait(4); check("tabanca elde, hortum arkasında", c.hand.get("id") == "nozzle" and g.diesel.gun.visible and g.diesel.line.visible and g.diesel.hook[1].visible)
		var neck := c.beside(Fuel.FILLER.x, Fuel.FILLER.z); neck.y += Fuel.FILLER.y; await side.call(c.beside(2.0, -1.25), neck); check("depo ağzı: %s %s" % [kind(), g.aim.get("e")], kind() == "fuel" and g.aim.what == "filler"); g.press("act"); await wait(200)
		check("depo dolar %.2f, para %d" % [fuel.tank, g.freight.money], fuel.tank > 79.99 and not fuel.nozzle.flow and g.freight.money == 276 and c.hand.is_empty()); g._aim(); g.press("act"); check("tabanca çıkar", c.hand.get("id") == "nozzle")
		await side.call(Fuel.at_pump(pump_, Vector3(1.35, 0, .1)), pump_.at + Vector3(0, 1.2, 0)); g.press("act"); await wait(3); check("yerine asılır", c.hand.is_empty() and fuel.nozzle.is_empty() and not g.diesel.line.visible and g.diesel.hook[0].visible)
		neck = c.beside(Fuel.SHELF.x, Fuel.SHELF.z); neck.y += Fuel.SHELF.y + .22; await side.call(c.beside(-1.0, -3.0), neck); check("bidon: %s %s" % [kind(), g.aim.get("name")], kind() == "fuel" and g.aim.what == "can"); g.press("act"); await wait(3); check("bidon elde, tek", c.hand.get("id") == "jerrycan" and g.diesel.can.visible and g.works.held.get_child_count() == 0); fuel.tank = 0
		g.phase = "CRANKING"; g.clock = 0; await wait(100); check("boş depo çalışmaz", g.phase == "OFF"); neck = c.beside(Fuel.FILLER.x, Fuel.FILLER.z); neck.y += Fuel.FILLER.y; await side.call(c.beside(2.0, -1.25), neck); g.press("act"); check("bidon dökülür", fuel.pouring); await wait(120); check("depoya geçer %.2f" % fuel.tank, absf(fuel.tank - 3.2) < .1)
		g.phase = "CRANKING"; g.clock = 0; await wait(130); check("motor çalışır", g.phase == "RUNNING"); var was_ := fuel.tank; await wait(60); check("rölanti yakar %.5f" % (was_ - fuel.tank), fuel.pouring or fuel.tank < was_); fuel.pouring = false; c.put_down(g.place(), 0); check("bidon yerde", fuel.at is Array and c.hand.is_empty()); fuel.tank = .0001; await wait(5); check("yakıt bitince durur", g.phase == "OFF" and fuel.tank == 0); fuel.tank = 33
	g.leave_walk(); g.reset(home_, 0); await wait(30); g.stand(home_ + Vector3(4, .3, 0), 0)
	# All of it is still so after leaving and coming back.
	g.mark = Vector3(200, 0, 100); f.lit = true; f.fuel = 100; c.bag.add("axe"); c.bag.add("can"); SaveGame.store(g); var snap := c.snapshot(); main.free(); await wait(3); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; var now := c.snapshot()
	check("yakıt kalır %s" % [c.fuel.snapshot()], absf(c.fuel.tank - 33) < .2 and c.fuel.at is Array); check("levha ve basınç kalır", g.truck.kit.boards.size() == 2 and not g.truck.kit.stowed and absf(g.truck.kit.cold[2] - snap.gear.cold[2]) < .05); for key in ["bag", "trunk", "roof", "racks", "camps", "found", "axe"]: check("kayıt %s %s %s" % [key, JSON.stringify(snap[key]).left(60), JSON.stringify(now[key]).left(60)], JSON.stringify(snap[key]) == JSON.stringify(now[key]) or key in ["racks", "camps"] and snap[key].size() == now[key].size())
	check("eşyalar yerinde", snap.things.placed.size() == now.things.placed.size() and snap.things.gone.size() == now.things.gone.size()); check("işaret kalır", g.mark.x == 200)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
