extends Node
## Work, money, land, the winch and the truck's settings: godot --headless --path godot res://tests/trade_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D; var said := ""; var sheet: Sheet
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func face(x: float, z: float, up: float, off: float) -> void:
	for t in 8:
		var a := t * .785; var p := Vector3(x + sin(a) * off, 0, z + cos(a) * off); p.y = World.height(p.x, p.z) + .1
		if not Walker.clear(g.get_world_3d().direct_space_state, p): continue
		g.leave_walk(); g.stand(p, 0); await wait(4); var d := Vector3(x, World.height(x, z) + up, z) - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); g._aim(); if g.aim.get("kind", "") in ["shop", "board", "plot"]: return
func fits(page: String) -> void:
	for size in [Vector2(1600, 720), Vector2(1280, 720)]:
		get_window().content_scale_size = size; await wait(2); sheet.draw_(); await wait(1); var s := Rect2(Vector2.ZERO, sheet.get_viewport_rect().size); var in_: Array = []
		for c: Control in sheet.body.get_children():
			if not s.encloses(c.get_rect()): in_.append("%s %s" % [c.get("text"), c.get_rect()])
			if c is Button: for o: Control in sheet.body.get_children(): if o is Button and o != c and o.get_rect().intersects(c.get_rect()): in_.append("%s x %s" % [c.text, o.text])
		check("%s %s: %s" % [page, size, in_], in_.is_empty())
	get_window().content_scale_size = Vector2(1600, 720); await wait(2)

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false):
		if o is Menu: o.close()
		if o is Sheet: sheet = o
	await wait(10); var f := g.freight; var c := g.camp; print("panolar %d, marketler %d, arsalar %d" % [c.boards.size(), c.shops.size(), g.plots.list.size()], " ", c.boards[0], " ", c.shops[0]); check("üç iş", f.offers.size() == 3)
	# The board, a job, loading, a knock, unloading.
	await face(c.boards[0].x, c.boards[0].z, 1.3, 1.8); check("pano: " + g.aim.get("kind", ""), g.aim.get("kind", "") == "board"); g.press("act"); check("iş penceresi", sheet.visible and sheet.page == "jobs"); await fits("işler"); sheet.tab = 1; await fits("arsalar"); sheet.tab = 0; sheet.close()
	var j: Dictionary = f.offers[0]; f.accept(j); check("iş alındı", f.active == j and g.goal() != Vector3.INF); var bare := g.truck.mass
	g.reset(Vector3(j.from.x, 0, j.from.z)); g.phase = "RUNNING"; g.truck.handbrake = true; await wait(30); check("yükleniyor %.2f" % f.progress, f.progress > 0); await wait(440); check("yüklendi: " + said, f.logs == j.logs); await wait(3); check("ağırlık %.0f" % (g.truck.mass - bare), is_equal_approx(g.truck.mass - bare, 70.0 * j.logs))
	await get_tree().process_frame; await get_tree().process_frame; check("tomruk tavanda", g.trade.rack.visible and g.trade.beam.visible); await fits_none()
	f.step(.016, g.truck.global_position, Vector3(4, 0, 0), 1, false); f.step(.016, g.truck.global_position, Vector3.ZERO, 1, false); check("darbe yükü yorar %.0f" % f.condition, f.condition < 90 and f.condition > 40); f.condition = 100
	var save := JSON.stringify([f.snapshot(), g.truck.setup]); var twin := Freight.new(); twin.restore(JSON.parse_string(save)[0]); check("iş kaydı", twin.logs == f.logs and twin.active.to.id == j.to.id)
	var h := g.truck.global_basis.get_euler().y; g.reset(Vector3(j.to.x, 0, j.to.z), h); g.phase = "RUNNING"; await wait(420); g.truck.handbrake = false; check("teslim: %s %d ₺" % [said, f.money], f.money > 0 and f.deliveries == 1 and f.active.is_empty()); await wait(3); check("yük iner", is_equal_approx(g.truck.mass, bare))
	await wood_share(f, c)
	f.accept(f.offers[0]); f.logs = 4; g.press("rescue"); check("kurtarınca iş biter", f.active.is_empty())
	# Shop.
	f.money = 130; c.trunk.remove("rod"); await face(c.shops[0].x, c.shops[0].z, 1.1, 2.0); check("market: " + g.aim.get("kind", ""), g.aim.get("kind", "") == "shop"); g.press("act"); check("market penceresi", sheet.visible and sheet.page == "shop"); await fits("market"); sheet.close()
	check("olta alınır", f.buy("rod", c.bag, c.trunk).contains("alındı") and f.money == 10 and c.bag.count("rod") == 1); check("ikincisi olmaz", f.buy("rod", c.bag, c.trunk).contains("zaten")); check("para yetmez", f.buy("axe", c.bag, c.trunk).contains("yetmiyor") and f.money == 10)
	# Land and the cabin.
	var p: Dictionary = g.plots.list[0]; await face(p.x, p.z, .9, 4.0); check("arsa: %s %s" % [g.aim.get("kind", ""), g.aim.get("e", "")], g.aim.get("kind", "") == "plot" and g.aim.e == "Satın al"); g.press("act"); check("parasız olmaz", not p.owned)
	f.money = 5000; g.press("act"); check("arsa alındı", p.owned and f.money == 5000 - p.price); c.bag.clear(); c.bag.add("wood", 18); c.bag.add("metal", 6); g._aim(); g.press("act"); check("malzeme", p.wood == 18 and p.metal == 6 and c.bag.count("wood") == 0); g.press("act"); check("inşaat başlar: " + g.aim.get("e", ""), p.stage == 1)
	var tris := []; for step in 31: p.stage = 1 + step / 10; p.progress = step % 10 / 10.0 if step < 30 else 0.0; var m := TradeView.mesh(p, step % 10 if step < 30 else 0); tris.append(m.surface_get_array_len(0) / 3)
	var grows := true; for i in 30: grows = grows and tris[i + 1] >= tris[i]
	check("ev büyür %s" % [tris], grows and tris[30] > 3000); print("ev üçgenleri ", tris)
	p.stage = 1; p.progress = 0.0; g.plots.step(19.9); check("aşama 1", p.stage == 1); for i in 3: g.plots.step(20.0)
	check("ev biter", p.stage == Plots.DONE); g.leave_walk(); g.stand(Vector3(p.x, World.height(p.x, p.z), p.z) + Basis(Vector3.UP, p.yaw) * Vector3(0, 0, 4.6), p.yaw + PI); await get_tree().process_frame; await get_tree().process_frame; await wait(5); g._aim(); check("evde uyu: %s %s" % [g.aim.get("kind", ""), g.aim.get("e", "")], g.aim.get("e", "") == "Uyu"); g.press("act"); check("uyku penceresi", sheet.visible and sheet.page == "sleep"); sheet.close()
	var q := PhysicsRayQueryParameters3D.create(Vector3(p.x, p.y + 1.5, p.z) + Basis(Vector3.UP, p.yaw) * Vector3(0, 0, 9), Vector3(p.x, p.y + 1.5, p.z), 1); check("duvar katı", not g.get_world_3d().direct_space_state.intersect_ray(q).is_empty())
	var land := Plots.new(Freight.new()); land.restore(JSON.parse_string(JSON.stringify(g.plots.snapshot()))); check("arsa kaydı", land.list[0].owned and land.list[0].stage == Plots.DONE and land.grown.size() == 1)
	# The truck waits where it was left while the player is far off, and drives again.
	g.reset(Vector3(NAN, 0, 0)); g.phase = "RUNNING"; await wait(60); var left := g.truck.global_position; g.stand(Vector3(178, World.height(178, 239) + .05, 239), 0); await wait(300); check("uzaktaki araç yerinde %s" % (g.truck.global_position - left), g.walker != null and g.truck.global_position.distance_to(left) < .5)
	g.stand(left + Vector3(4, 0, 0), 0); await wait(60); check("dönünce de %s" % (g.truck.global_position - left), g.truck.global_position.distance_to(left) < .5 and not g.truck.freeze and g.truck.global_basis.y.y > .97); g.leave_walk(); await wait(5)
	# The winch, on a tree ahead.
	var trees := c.things.all("tree"); trees.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return Vector2(a.x - g.HOME.x, a.z - g.HOME.z).length() < Vector2(b.x - g.HOME.x, b.z - g.HOME.z).length()); var hooked := false
	for t in trees.slice(0, 40):
		g.reset(Vector3(t.x, 0, t.z - 12)); g.phase = "RUNNING"; g.truck.handbrake = false; await wait(50); if g.truck.global_basis.y.y < .97: continue
		g.press("winch"); if g.winch.attached() and g.winch.length > 5: hooked = true; break
		g.winch.release()
	check("vinç bağlanır", hooked); var from := g.winch.length; g.held.reel = 1.0; await wait(300); var most := g.winch.tension; g.held.clear(); check("vinç çeker %.2f m, %.0f N" % [from - g.winch.length, most], from - g.winch.length > 1.2 and g.truck.global_position.is_finite()); print("vinç %.2f m, gergi %.0f N" % [from - g.winch.length, most])
	var len_ := g.winch.length; g.held.pay = 1.0; await wait(60); g.held.clear(); check("vinç boşalır", g.winch.length > len_ + .8); await get_tree().process_frame; await get_tree().process_frame; check("halat görünür", g.trade.cable.visible); g.press("winch"); check("vinç bırakılır", not g.winch.attached())
	# A manual box, the locks, every drive and the lab's springs.
	g.reset(Vector3(-17.3, 0, -93)); g.phase = "RUNNING"; g.truck.handbrake = false; await wait(60); g.press("gears"); g.truck.box.shift(0); await wait(30); g.held.gas = 1.0; await wait(60); check("boşta gitmez %.2f" % g.truck.speed, absf(g.truck.speed) < .5); g.press("up"); await wait(170); var one := g.truck.speed; check("birde gider %.1f" % one, one > 3); g.press("up"); await wait(30); check("ikiye geçer", g.truck.box.gear == 2); await wait(100); check("hızlanır %.1f" % g.truck.speed, g.truck.speed > one); g.held.clear()
	g.held.back = 1.0; await wait(200); g.held.clear(); check("düz viteste geri tuşu fren %.1f" % g.truck.speed, g.truck.speed > -.5 and g.truck.speed < 2); g.press("down"); g.press("down"); g.press("down"); await wait(30); check("geri vites", g.truck.box.gear == -1); g.held.gas = 1.0; await wait(120); check("geri gider %.1f" % g.truck.speed, g.truck.speed < -1); g.held.clear(); g.press("gears"); check("otomatik", g.truck.box.auto)
	for k in 3: g.press("lock"); if k == 0: check("arka kilit", g.truck.box.lock_rear and not g.truck.box.lock_front)
	check("kilitler açılır", not g.truck.box.lock_rear and not g.truck.box.lock_front)
	for d in ["fwd", "4open", "4lsd", "4lock"]:
		g.reset(Vector3(-17.3, 0, -93)); g.phase = "RUNNING"; g.truck.setup.drive = d; g.truck.setup.springs = "lab" if d == "4open" else "valley"; g.held.gas = 1.0; await wait(200); g.held.clear(); var low := g.truck.length[0]; check("%s: %.1f m/s, yay %.2f, dik %.2f" % [d, g.truck.speed, low, g.truck.global_basis.y.y], g.truck.speed > 4 and g.truck.global_basis.y.y > .9 and low > .05 and low < .45); print(d, " %.1f m/s yay %.3f" % [g.truck.speed, low])
	g.truck.setup.springs = "valley"; g.asked.emit("setup", {}); check("araç ayarı", sheet.visible); for t in 3: sheet.tab = t; await fits("ayar %d" % t)
	g.truck.setup.springs = "lab"; g.truck.setup.clutch = "manual"; for t in 3: sheet.tab = t; await fits("ayar tam %d" % t)
	sheet.close(); g.truck.setup.merge(Truck.STOCK, true)
	# Demo mode: everything can be bought, and the real till comes back untouched.
	var real := f.money; var m: Menu = main.find_children("*", "Menu", true, false)[0]; m.draft = {demo = true}; m.apply(); f.money -= 5000; check("demo: para bitmez", f.money == Freight.FULL and f.till == real and f.snapshot().money == real); f.money += 40; check("demo: kazanç birikir", f.till == real + 40)
	m.draft = {demo = false}; m.apply(); check("demo kapanır, gerçek kasa döner", f.money == real + 40 and Freight.lira(Freight.FULL) == "Sınırsız ₺"); f.money = real
	# All of it through the file.
	g.truck.setup.psi = 20.0; g.truck.box.lock_rear = true; f.accept(f.offers[1]); SaveGame.store(g); g.truck.setup.psi = 14.0; g.truck.box.lock_rear = false; f.money = 0; var to: String = f.active.to.id; f.active = {}; check("kayıt yüklenir", SaveGame.load_into(g) and g.truck.setup.psi == 20.0 and g.truck.box.lock_rear and f.money > 0 and f.active.get("to", {}).get("id", "") == to)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)

func fits_none() -> void: # the drive's own screen with a load and the cable buttons
	for size in [Vector2(1600, 720), Vector2(1280, 720)]:
		get_window().content_scale_size = size
		for auto in [true, false]:
			g.truck.box.auto = auto; g.winch.anchor = g.truck.global_position + Vector3(0, 0, 9); g.winch.length = 20; await wait(3); await get_tree().process_frame; await get_tree().process_frame; var h: Hud = main.hud; var l := h.pads.values().filter(func(p: Control) -> bool: return p.visible)
			var hits := []; for a: Control in l: for b: Control in l + [h.wheel, h.task, h.map]: if a != b and a.get_rect().intersects(b.get_rect()): hits.append("%s x %s" % [a.name_, b.get("name_")])
			check("tuşlar %s düz=%s %s" % [size, not auto, hits], hits.is_empty() and h.pads.reel.visible and h.pads.up.visible != auto and h.task.visible)
	g.winch.release(); g.truck.box.auto = true; get_window().content_scale_size = Vector2(1600, 720); await wait(2)

func wood_share(f: Freight, c: Camp) -> void:
	check("teslimat odun payını açar", f.wood_share == "pending")
	var old := f.snapshot()
	old.erase("wood_share")
	var legacy := Freight.new()
	legacy.restore(old)
	check("eski kayıtta teklif", legacy.wood_share == "pending")
	var home := c.racks.filter(func(k: Dictionary) -> bool: return k.own and not k.has("camp"))
	var public := c.racks.filter(func(k: Dictionary) -> bool: return not k.own)
	check("iki odunluk türü", not home.is_empty() and not public.is_empty())
	if home.is_empty() or public.is_empty(): return
	sheet.open("jobs", {})
	await fits("odun payı")
	var choice := sheet.body.get_children().filter(func(b: Node) -> bool: return b is Button and b.text.begins_with("İlk kamp"))
	check("panoda kamp seçeneği", choice.size() == 1)
	if choice: choice[0].pressed.emit()
	sheet.close()
	var rack: Dictionary = home[0]
	check("dört odun görünür", rack.left == 4 and rack.site.get("id") == "wood_rack_4")
	check("ikinci seçim reddedilir", c.assign_wood_share("village").is_empty())
	var saved: Dictionary = JSON.parse_string(JSON.stringify(f.snapshot()))
	legacy.restore(saved)
	check("karar kaydı", legacy.wood_share == "camp")
	var time := floorf(c.clock); c.clock = time # a whole minute: the clock is a sum of frame times, and the hours counted below must come out to the last bit
	c._from_rack(rack, 4)
	c.clock += 179
	c._refill_racks()
	check("boş odunluğun süresi kayıtlı", rack.left == 0 and c.snapshot().racks.has([c.racks.find(rack), 0, 179.0]))
	c.clock += 1
	c._refill_racks()
	check("üç saatte bir odun", rack.left == 1)
	c.clock = time
	f.restore(old)
	var shared: Dictionary = public[0]
	shared.left = 2
	c.assign_wood_share("village")
	check("köy odunluğu doldu", shared.left == Camp.RACK.full)
	c._from_rack(shared, 2)
	c.clock += 45
	c._refill_racks()
	check("köyde hızlandı", shared.left == Camp.RACK.full - 1 and rack.left == 1)
	c.clock = time
