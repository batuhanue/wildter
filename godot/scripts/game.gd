class_name Game extends Node3D
## The truck, the player and the camera (game.ts, view.ts). Physics runs at 60 Hz; frames blend
## the last two poses so nothing steps on a 120 Hz screen.
signal said(text: String, seconds: float)
const DOORS := [[1.55, .05], [-1.55, .05], [1.6, -1.2], [-1.6, -1.2], [0.0, -3.1], [0.0, 3.1]]
## A new game starts on foot by the camp's fire with the truck parked beside (src/home.ts).
static var EYE := Vector3(.355, .79, -.30) ## the driver's, in the vehicle in use (Cars.use)
const HOME := {x = 104.4, z = 43.3, yaw = -1.72, truck = [103.8, 40.4, -1.571]}
var ground := Ground.new()
var truck := Truck.new()
var view := TruckView.new()
var fx := Effects.new()
var brush := Brush.new()
var sound := Sound.new()
var herds := Herds.new(); var crows := Crows.new(); var life := LifeSound.new()
var fallen := 0.0 ## seconds the truck has lain on its side or roof
var mired := 0.0; var ashore := Transform3D(); var landed := false ## seconds it has stood in water it cannot leave; where it last stood dry
var about: Array[Dictionary] = [] ## things nearby that something can be done with
var chocked := true; var rested := 0.0 ## left without its handbrake it rolls until it has come to rest
var chase := Chase.new(); var trail := 0.0; var rise := 0.0; var pull := 0.0; var drift_look := 0.0 ## chase camera: heading, height, stretch and cabin drift look
var low := PackedFloat64Array([0, 0, 0, 0]); var squash_was := PackedFloat64Array([0, 0, 0, 0]); var squash_now := squash_was ## tyre squash as drawn, and a tick ago
var drawn: Array[Transform3D] = [] ## truck and axles as drawn this frame
var walker: Walker; var afloat := Afloat.new() ## the truck in water
var scenery: Scenery
var residents := preload("res://scripts/residents.gd").new()
var director := Director.new() ## chance meetings by the road
var hearth := Hearth.new(); var _counted := {trips = -1, helped = -1} ## what the day was, for the talk by the fire; what of it was already counted
var chatter := Chatter.new() ## what people say when spoken to, and what they have said (chatter.gd)
var bonds := Bonds.new(); var troubles := Troubles.new() ## who knows the player how well, and the two troubles that wait in the valley (Adım 3)
var gait := Gait.new()
var camp: Camp; var works := CampView.new(); var tools := GearView.new(); var boat := Boat.new(); var gates := BarnView.new(); var hall := HangarView.new(); var vents := VentView.new(); var mill := MillView.new(); var diesel := FuelView.new() ## what the player does by hand, and how it looks
var _swing := 0.0; var freight: Freight; var plots: Plots; var winch := Winch.new(); var trade := TradeView.new(); var kick := Kick.new(); var felt := 0; var air := Air.new(); var rain := Rain.new(); var hook := false; var riding := Vector2i(-1, -1) ## work, land, the cable, and what is on the roof
var aim := {} ## what the eye is on
var mark := Vector3.INF ## place put on the map
var cinema := Cinema.new(); var hud: Hud; var fresh := false ## filmed moments; the screen; nobody has pressed start on a new game yet
var story := Story.new(); var sights := Sights.new(); var retreats := Retreat.new(); var roofs := ShelterView.new(); var yard := CampsiteView.new(); var guide := Vector3.INF; var heard: Array[String] = [] ## the missions, the roof as it is built, where the step at hand is, sounds the screen asks for
var together := Together.new(); var friends := TogetherView.new() ## camping together (K8): who is here, and how they look
var leisure := Leisure.new(); var raised := 0.0; var lens := 70.0; var seeing := {}; var reading := {}; var shot := -1; var snapped := 0.0 ## free time (K7): how far the glass or the camera is up; its angle; what the glass is on; the stars being read; frames until the picture is taken; when the last one was
var _seen := {running = false, job = "", load = false, trips = 0, litres = 0.0}
var cam: Camera3D
var day: Day
var zoom := Vector3.ONE ## the driving camera as the player set it: view angle, height, distance; all 1 as it was made
var phase := "RUNNING"; var clock := 0.0; var radio := -1e9 ## ignition; when the radio last spoke
var mode := 0 ## camera: 0 chase, 1 cabin, 2 far, 3 close
var yaw := 0.0; var pitch := 0.0; var idle := 0.0
var settle := Vector3.ZERO; var tail := 0.0; var lifted := 0.0; var _stowed := true; var hood := 0.0; var tent := 0.0; var door := 0.0
var last: Array[Transform3D] = []; var next: Array[Transform3D] = []; var eye_last := Vector3.ZERO; var eye_next := Vector3.ZERO
var snap := true
## Menus and the map hold the whole world still; the truck keeps its place on its springs.
var frozen := false:
	set(v):
		frozen = v; PhysicsServer3D.set_active(not v)
var aloud := false ## the world stands still, but the screen has sounds of its own
var focus := Vector3.ZERO
var held := {} ## inputs held on the screen: gas, brake, back, jump
var wheel := NAN ## touch steering, -1..1, left positive
var stick := Vector2.ZERO; var ramp := 0.0
var reverse := false; var sprint := false; var lamps := -1 ## -1: on after dark
var needs := Needs.new(); var quick := 1.0

func _ready() -> void:
	add_child(ground); truck.ruts = ground.ruts; add_child(truck); add_child(view); add_child(fx); add_child(brush); sound.game = self; add_child(sound); add_child(herds); crows.game = self; add_child(crows); life.game = self; add_child(life)
	var things := Things.new(); things.scenery = scenery; things.ground = ground; things.brush = brush; camp = Camp.new(things, needs, truck); camp.leisure = leisure; camp.troubles = troubles; residents.hearth = _hearth; works.game = self; add_child(works); tools.game = self; add_child(tools); boat.game = self; add_child(boat); camp.sail = boat.sail; gates.game = self; add_child(gates); hall.game = self; add_child(hall); vents.game = self; add_child(vents); mill.game = self; add_child(mill); diesel.game = self; add_child(diesel); roofs.game = self; add_child(roofs); yard.game = self; add_child(yard); freight = Freight.new(); plots = Plots.new(freight); camp.plots = plots; camp.fuel.purse = freight; trade.game = self; add_child(trade); add_child(air); rain.game = self; add_child(rain); camp.tell = func(what: String, n := 1.0) -> void: story.tell(what, n); _diary(what)
	story.pay = func(n: int) -> void: freight.money += n
	add_child(residents); add_child(director)
	camp.locals = residents.actors.duplicate()
	for slot in residents.town.pool: camp.locals.append(slot.actor)
	cinema.game = self; add_child(cinema); story.fact = _fact
	together.game = self; add_child(together); friends.game = self; add_child(friends); camp.give = together.give; together.told.connect(func(s: String) -> void: say(s, 3.2))
	reset(Vector3(NAN, 0, 0)); go_home(); recall()

func recall() -> void: Freight.demo = Prefs.read("demo") and not Bot.on; quick = Prefs.read("pedal"); day.speed = Prefs.read("day_speed"); kick.amount = Prefs.read("shake"); zoom = Vector3(Prefs.read("cam_wide"), Prefs.read("cam_high"), Prefs.read("cam_far")); sound.recall()
func lamps_on() -> bool: return lamps == 1 or lamps < 0 and day.state.get("night", 0.0) > .28
func near_truck() -> bool:
	if camp.hangar.owned.is_empty(): return false
	var d := walker.global_position - truck.global_position; return Vector2(d.x, d.z).length() < Cars.at.reach and absf(d.y) < 2.5

## Another vehicle from now on, where this one stands; `pack` when its model has been read already.
var garage := {} ## the player's other vehicles as they were left
func drive(id: String, pack: Resource = null) -> void:
	camp.pitched = false; camp.cabin_lit = false; tent = 0; truck.fit(id); Cars.use(truck.id); view.wear(truck.id, pack); sound.wear(truck.id); var t := truck.global_transform; var foot := walker.global_position if walker else Vector3.INF; var way := yaw; reset(t.origin, t.basis.get_euler().y)
	if foot != Vector3.INF: stand(foot, way)
	if hud: hud.refit()
## How the levers and the settings were left, from a save.
func refit(b: Variant, s: Variant) -> void:
	var x := truck.box
	if b is Array and b.size() > 2: x.auto = b[0] != false; x.lock_front = b[1] == true and "f" in x.locks; x.lock_rear = b[2] == true and "r" in x.locks; x.lock_centre = b.size() > 3 and b[3] == true and "c" in x.locks
	if s is Dictionary: for k in Truck.STOCK: if typeof(s.get(k)) == typeof(Truck.STOCK[k]): truck.setup[k] = s[k]
## Out of one of the player's vehicles into another. Each keeps its own tyres, tank and settings while it waits; what
## lies in the back and on the roof comes along.
func change(id: String) -> void:
	if id == truck.id or not Cars.has(id): return
	var x := truck.box; garage[truck.id] = {gear = truck.kit.snapshot(), tank = camp.fuel.tank, setup = truck.setup.duplicate(), box = [x.auto, x.lock_front, x.lock_rear, x.lock_centre], mode = x.mode}
	var w: Variant = garage.get(id); garage.erase(id); drive(id); camp.fuel.tank = Fuel.size
	if not w is Dictionary: return
	refit(w.get("box"), w.get("setup")); truck.kit.restore(w.get("gear"), truck.setup)
	if w.get("mode") in truck.box.modes: truck.box.mode = w.mode
	if Things.number(w.get("tank")): camp.fuel.tank = clampf(w.tank, 0, Fuel.size)

## Puts the truck on its wheels at a place, or at the camp.
func reset(at: Vector3, heading := 0.0) -> void:
	if freight.travelling(): return
	if is_nan(at.x): at = Vector3(HOME.truck[0], 0, HOME.truck[1]); heading = HOME.truck[2]
	var b := Basis(Vector3.UP, heading); var y := -INF
	for i in 4: var w := b * Vector3(Gear.HUBS[i].x, 0, Gear.HUBS[i].y) + at; y = maxf(y, World.road_height(w.x, w.z))
	at.y = y + .13 + .3 + truck.radius + .035; ground.update(at, true); truck.place(Transform3D(b, at)); afloat.flood = 0; chocked = true; brush.step(truck, fx, sound, false, at, true); leave_walk(); snap = true; winch.release(); kick.reset(); if air.glass.multimesh: air.clean()
	_capture(); _capture()

func go_home() -> void: phase = "OFF"; stand(Vector3(HOME.x, World.height(HOME.x, HOME.z), HOME.z), HOME.yaw)
## The radio's word about the sky, and about the pass once the north is reached.
func radio_says() -> String: return "Radyo: " + Weather.forecast(day.day + day.shift, day.minutes) + (["", " · Akdağ’da kar geçidi kapattı", " · Akdağ yolunda kaya düşmesi var"][freight.peak.now] if freight.north.open() else "")
## Where the line on the map leads.
func blocked_road() -> int:
	var crossing := freight.crossing
	return crossing.closed_node if crossing.blocked(truck.mass + truck.under_kg) else -1

func goal() -> Vector3:
	if freight.travelling(): return Vector3.INF
	if mark != Vector3.INF or freight.active: return mark if mark != Vector3.INF else freight.goal()
	return guide if guide != Vector3.INF and Vector2(guide.x - focus.x, guide.z - focus.z).length() > (16 if Prologue.on(self) else 90) else Vector3.INF
## How things stand, for the story.
func _fact(what: String) -> float:
	var first := Prologue.fact(self, what); if first >= 0: return first
	var own := plots.list.filter(func(p: Dictionary) -> bool: return p.owned); var psi := 0.0
	match what:
		"timber_accept": return float(not freight.wood_share.is_empty() or freight.active.get("load") == "log")
		"timber_load": return float(not freight.wood_share.is_empty() or (freight.active.get("load") == "log" and freight.logs > 0))
		"timber_deliver": return float(not freight.wood_share.is_empty())
		"wood_choice": return float(freight.wood_share in ["camp", "village"])
		"pass_plan": return float(not freight.crossing.plan.is_empty())
		"pass_crates": return freight.crossing.crates
		"tunnel_start": return float(freight.tunnel.opened or freight.active.get("tunnel") == "repair")
		"tunnel_open": return float(freight.tunnel.opened)
		"tunnel_pass": return float(freight.tunnel.trips > 0 or (freight.tunnel.passed and freight.active.get("tunnel") == "supply"))
		"tunnel_done": return float(freight.tunnel.trips > 0)
		"port_start": return float(freight.active.has("ferry") or freight.ferry.built)
		"port_built": return float(freight.ferry.built)
		"port_supply": return float(freight.ferry.supplied or freight.ferry.rounds > 0)
		"port_done": return float(freight.ferry.rounds > 0)
		"peak_start": return float(freight.peak.day > 0 or freight.peak.last > 0)
		"peak_loaded": return float(freight.peak.last > 0 or (freight.peak.day > 0 and freight.logs > 0))
		"peak_pass": return float(freight.peak.passed or freight.peak.last > 0)
		"peak_done": return float(freight.peak.last > 0)
		"north_start": return float(freight.north.phase > 0)
		"north_timber": return float(freight.north.phase >= Freight.North.PARTS)
		"north_open": return float(freight.north.open())
		"north_supply": return float(freight.north.supplied())
		"north_export": return freight.north.cycles
		"camp_story": return float(freight.crossing.complete() and residents.evening == freight.crossing.plan)
		"money": return freight.till # what was really earned, demo or not
		"plot": return own.size()
		"stock": return own.map(func(p: Dictionary) -> float: return 100.0 if p.stage else 50.0 * p.wood / Plots.WOOD + 50.0 * p.metal / Plots.METAL).max() if own else 0.0
		"built": return float(own.any(func(p: Dictionary) -> bool: return p.stage >= Plots.DONE))
		"level": return story.level()
		"accept": return float(not freight.active.is_empty())
		"load": return freight.logs
		"sights": return sights.found.size()
		"goods": return freight.goods - int(freight.north.open()) # Hardware is cargo, not food.
		"gear": return freight.gear.size()
		"soft", "hard":
			for v in truck.kit.cold: psi += v / 4
			return float(psi < 18 if what == "soft" else psi > 25)
	return camp.camp_fact(what)
## What happened with the truck since the last tick, for the story.
func _watch() -> void:
	var s := _seen; var f := freight; var on := phase == "RUNNING"; var job: String = f.active.from.id + f.active.to.id if f.active else ""; var l: float = camp.fuel.nozzle.get("litres", 0.0); var n := Engine.get_physics_frames()
	if on and not s.running and not walker: story.tell("start")
	if job and job != s.job: story.tell("accept")
	if f.logs and not s.load: story.tell("load")
	if f.deliveries > s.trips and s.job: story.tell("deliver")
	if l > s.litres: story.tell("fuel", l - s.litres)
	Prologue.step(self); s.running = on and not walker; s.job = job; s.load = f.logs > 0; s.trips = f.deliveries; s.litres = l
	if n % 15: return
	var seen_ := sights.step(.25, place(), 0.0 if walker else truck.linear_velocity.length())
	if seen_: leisure.note(day.day, day.minutes, "sight", seen_.name + " seyir noktasını buldun", seen_.name)
	if seen_: story.tell("discover"); story.news.append({kind = "sight", text = seen_.name, pay = 0, note = "Seyir noktası %d/%d" % [sights.found.size(), sights.list().size()]})
	var quiet := retreats.step(.25, place(), 0.0 if walker else truck.linear_velocity.length()) # a quiet place to camp, come upon (K4)
	if quiet: leisure.note(day.day, day.minutes, "sight", quiet.name + ": yalnız bir kamp yeri buldun", quiet.name)
	if quiet: story.news.append({kind = "sight", text = quiet.name, pay = 0, note = "Yalnız kamp yeri %d/%d · %s" % [retreats.found.size(), Retreat.list().size(), quiet.mood]})
	for way in Camping.look(camp): story.news.append({kind = "way", text = way, pay = 0, note = "Kamp defterinde yeni bir yol açıldı"}) # a way of camping made whole (K6)
	if story.step().get("on", "") == "summit": var c: Array = World.t.campgrounds[1]; if Vector2(truck.global_position.x - c[1], truck.global_position.z - c[2]).length() < 32: story.tell("summit")
	story.look()
	if n % 30 == 0: guide = Guide.find(self)
	if n % 60 == 15: _waits()
	if n % 60 == 30: camp.regrow(leisure.regrown((day.day - 1) * 1440 + day.minutes))
	if n % 60 == 45: director.tick(self)
	if n % 60 == 0: _people() # only every fifteenth frame gets this far: 0, 15, 30 and 45 are the slots there are
func _hearth() -> String: return hearth.tell(self) ## what Cem Usta tells by the fire tonight
## Once a second: the good turns the valley has seen of the player, and the two troubles (Adım 3).
func _people() -> void:
	var f := freight; var b := bonds; var now := (day.day - 1) * 1440.0 + day.minutes; chatter.played += 1.0 # how long the valley has been lived in is one of the things people speak to (chatter.gd)
	if f.wood_share != "": b.deed("cem", "kereste")
	if f.wood_share == "village": b.deed("cem", "odun")
	if residents.evening != "": b.deed("cem", "ates")
	if f.crossing.complete(): b.deed("murat", "gecit")
	if f.north.open(): for k in ["yusuf", "bekir"]: b.deed(k, "kopru")
	if f.tunnel.opened: for k in ["ibrahim", "osman"]: b.deed(k, "tunel")
	if f.ferry.built: for k in ["ali", "kemal"]: b.deed(k, "iskele")
	for a: Array in f.valley.arrived: # crates brought to a depot that was short: everybody who eats from it remembers
		for k: String in Bonds.FED.get(a[0], []):
			if b.keep(k, "erzak", now) == "kept": hearth.mark(day.day, "tutuldu", Bonds.NAMES[k]); story.news.append({kind = "way", text = "Sözünü tuttun", pay = 0, note = Bonds.NAMES[k] + " · " + f.valley.PLACES[a[0]]})
			if a[2]: b.deed(k, "erzak%d" % day.day); hearth.mark(day.day, "erzak", f.valley.PLACES[a[0]])
	f.valley.arrived.clear()
	if _counted.trips >= 0 and f.deliveries > _counted.trips: for i in f.deliveries - _counted.trips: hearth.mark(day.day, "sefer", str(_counted.trips + i))
	if _counted.helped >= 0 and director.helped > _counted.helped: hearth.mark(day.day, "yardim", director.case(director.now.get("id", "")).get("who", "yolcu"))
	_counted.trips = f.deliveries; _counted.helped = director.helped
	troubles.tick()
## Missions that wait in the world, and the one the player has just come to. Coming to a stop inside a mark starts it;
## whoever is already there when the game opens, or lets a mission go on the spot, has to come back for it.
var waits: Array = []; var inside := {}; var primed := false
func _waits() -> void:
	waits = Guide.waits(self); var me := place(); var slow := walker != null or truck.linear_velocity.length() < 2.0; var here: Array = []
	for w in waits: if Vector2(w.at.x - me.x, w.at.z - me.z).length() < (5.0 if walker else 9.0): here.append(w)
	for id in inside.keys(): if not here.any(func(w: Dictionary) -> bool: return w.id == id): inside.erase(id)
	var fresh := here.filter(func(w: Dictionary) -> bool: return not inside.has(w.id) and not story.off.has(w.id))
	if not primed: primed = true; for w in here: inside[w.id] = true
	elif slow and fresh and story.now().is_empty() and not cinema.on:
		for w in here: inside[w.id] = true
		story.choose(fresh[0].id); story.news.append({kind = "start", text = fresh[0].name, pay = 0, note = "Görev başladı" if fresh.size() == 1 else "Görev başladı · burada %d görev daha var" % (fresh.size() - 1)}); guide = Guide.find(self); waits = Guide.waits(self)
func place() -> Vector3: return walker.global_position if walker else truck.global_position
func say(text: String, seconds := 2.2) -> void: said.emit(text, seconds)

func press(what: String) -> void:
	if freight.travelling(): return
	match what:
		"seat": toggle_seat()
		"cam":
			if not walker: mode = 1 if mode == 3 else (mode + 1) % 3; yaw = 0; pitch = 0; snap = true
		"close": mode = 0 if mode == 3 else 3; snap = true
		"range":
			var m := truck.box.modes; truck.box.mode = m[(m.find(truck.box.mode) + 1) % m.size()]
		"ignition":
			if phase == "RUNNING": phase = "STOPPING"; clock = 0
			elif phase == "OFF": phase = "CRANKING"; clock = 0
		"2H", "4H", "4L" when truck.box.modes.has(what): # out of reverse as well: the lever stands in one place only
			truck.box.mode = what; reverse = false; if not truck.box.auto and truck.box.target < 0: truck.box.shift(1)
		"reverse":
			if truck.box.auto: reverse = true
			elif absf(truck.speed) < 1.5: truck.box.shift(-1)
			else: say("Önce dur")
		"run": sprint = not sprint
		"act" when leisure.tool == "camera": shoot()
		"act" when leisure.tool == "glass": lower()
		"alt" when leisure.tool != "": lower()
		"act": act()
		"alt" when camp.line: camp.line = null; _aim()
		"alt" when aim.get("kind", "") == "den": walker.seat = camp.enter(camp.den, not camp.lying); _aim()
		"alt": var t := aim; if t: _told(camp.alt(t)); _aim()
		"torch": _told(camp.toggle_torch())
		"lights": lamps = 0 if lamps_on() else 1
		"park": truck.handbrake = not truck.handbrake
		"lock" when truck.box.locks: say(truck.box.next_lock(), 1.6)
		"gears": truck.box.auto = not truck.box.auto; reverse = false; if truck.box.auto and truck.box.gear > 0: truck.box.shift(maxi(1, truck.box.gear))
		"up": if not truck.box.auto: truck.box.up()
		"down": if not truck.box.auto: truck.box.down()
		"winch":
			if winch.attached(): winch.release()
			elif not winch.attach(truck): say("Vinç: önünde 28 m içinde ağaç ya da kaya yok")
		"rescue": rescue()

## The lever of the transfer gate: a range, or R.
func lever() -> String: return "reverse" if (reverse if truck.box.auto else truck.box.target < 0) else truck.box.mode
func drowned() -> bool: var p := truck.global_position; return World.water_level(p.x, p.z) > p.y - .45
## What the rescue button would do now, or nothing.
func plight() -> String:
	if fallen > .6: return "Doğrult"
	if mired > 2 and place().distance_to(truck.global_position) < 40: return "Sudan çıkar"
	return "Kurtar" if not walker and phase == "OFF" and camp.fuel.tank <= 0 and camp.fuel.can <= 0 else ""
func rescue() -> void:
	if freight.travelling(): return
	if camp.hangar.owned.is_empty(): return
	if walker and camp.hands_full(): say("Önce elindekini bırak"); return
	var wet := drowned(); var p := truck.global_position; var h := atan2(truck.global_basis.z.x, truck.global_basis.z.z)
	truck.kit.rescue(); camp.fuel.rescue(); freight.spill("Araç kurtarıldı · yük geride kaldı"); director.hardship(self)
	if wet: var t := _bank(p); p = t.origin; h = t.basis.get_euler().y
	camp.den = {}; mired = 0; reset(p, h); say("Araç sudan çıkarıldı" if wet else "Araç kurtarıldı")
	if phase == "OFF": press("ignition")
## Dry ground for a drowned truck: where it stood before it drove in, looking away from the water, else the nearest
## level spot that is free.
func _bank(p: Vector3) -> Transform3D:
	if landed and Vector2(ashore.origin.x - p.x, ashore.origin.z - p.z).length() < 160: return Transform3D(ashore.basis * Basis(Vector3.UP, PI), ashore.origin)
	for d in range(6, 200, 4): for i in 24:
		var a := i * TAU / 24; var x := p.x + sin(a) * d; var z := p.z + cos(a) * d
		if maxf(absf(x), absf(z)) > World.HALF - 14 or not dry(x, z, 4) or World.normal(x, z).y < .975: continue
		ground.update(Vector3(x, 0, z), true)
		if not camp.blocked(x, z, 2.4): return Transform3D(Basis(Vector3.UP, a), Vector3(x, 0, z))
	return Transform3D(Basis(Vector3.UP, HOME.truck[2]), Vector3(HOME.truck[0], 0, HOME.truck[1]))
static func dry(x: float, z: float, r: float) -> bool:
	for i in 8: var u := x + sin(i * PI / 4) * r; var v := z + cos(i * PI / 4) * r; if World.kind(u, v) == 6 or World.water_level(u, v) > World.height(u, v): return false
	return World.kind(x, z) != 6
## Where the truck stands in water, and where it last stood out of it.
func _wade(dt: float) -> void:
	var v := truck.linear_velocity.length()
	if drowned(): mired = 0.0 if v > 1.5 else mired + dt if phase == "OFF" or absf(truck.throttle) > .3 else mired; return
	mired = 0; if Engine.get_physics_frames() % 30 or truck.global_basis.y.y < .9 or truck.touch.has(false): return
	var t := truck.global_transform; if (not landed or t.origin.distance_to(ashore.origin) > 2) and dry(t.origin.x, t.origin.z, 5): ashore = Transform3D(Basis(Vector3.UP, atan2(t.basis.z.x, t.basis.z.z)), t.origin); landed = true

signal browse ## the order book in the hangar is opened
signal asked(what: String, t: Dictionary) ## a window is wanted: "sleep" or "bag"
func _told(s: String) -> void: if s: say(s)
func act() -> void:
	if camp.work: camp.strike(); return
	if camp.line: return # the button is held, not pressed: `holding`
	var t := aim
	if t.get("kind", "") == "stand": walker.seat = Vector3.INF; aim = {}; return
	if t.is_empty() or not t.e: return
	match t.kind:
		"seat": walker.seat = camp.sit(t.site, walker.global_position)
		"tent":
			if camp.loaded(): say("Önce elindekini bırak"); return
			walker.seat = camp.enter(t.tent)
		"den":
			match t.get("does", ""):
				"lamp": camp.cabin_lit = not camp.cabin_lit; sound.ui("lamp", .5)
				"tail": camp.trunk_open = not camp.trunk_open
				"radio": sound.shot("radio", .5, 1, "Tyres"); say(radio_says(), 4)
				"sip": Kitchen.begin(camp, yaw)
				_: asked.emit("sleep", {tent = camp.den})
		"resident", "neighbor": asked.emit(t.kind, t)
		"stranger": director.talk(self)
		"shop": asked.emit("shop", t)
		"board": story.tell("board"); asked.emit("jobs", t)
		"plot":
			if t.plot.stage >= Plots.DONE: asked.emit("sleep", {tent = t.plot})
			else: _told(camp.at_plot(t.plot))
		"catalogue": browse.emit()
		"roost" when camp.pitched: # up the ladder: one sits in the roof tent first and sleeps from there
			if camp.loaded(): say("Önce elindekini bırak"); return
			walker.seat = camp.enter(camp.bed(true, t.get("side", 1.0)))
		"berth":
			if camp.loaded(): say("Önce elindekini bırak"); return
			walker.seat = camp.enter(camp.bed(false, t.get("side", 1.0)))
		"trunk": camp.trunk_open = true; asked.emit("bag", t)
		"chest": camp.chest_open = true; asked.emit("bag", t)
		"fire", "stove" when t.e == "Pişir": asked.emit("kitchen", t)
		"hammock":
			if camp.loaded(): say("Önce elindekini bırak"); return
			var s: Dictionary = t.site; walker.seat = camp.enter({id = "hammock", x = s.x, y = s.y, z = s.z, yaw = s.yaw, site = s}, true)
		_: _told(camp.use(t))
	_aim()

func _aim() -> void:
	if walker and leisure.tool: var g := leisure.tool == "glass"; aim = {kind = "glass", name = "", icon = "binoculars" if g else "photo", e = "İndir" if g else "Çek", x = "" if g else "İndir", x_icon = "" if g else "down"}; return
	if walker and camp.line: aim = {kind = "rod", name = "", icon = "rod", e = "", x = "Kaldır", x_icon = "rod"}; return
	if walker and camp.den:
		aim = {kind = "den", name = "Hamak" if camp.den.id == "hammock" else "Barınak" if camp.den.id == "shelter" else Cars.at.cabin if camp.den.id == "berth" else Cars.at.bed if camp.den.id == "roost" else "Çadır", icon = "moon", e = "Uyu", x = "Otur" if camp.lying else "Uzan", x_icon = "tent" if camp.lying else "bed"}.merged(camp.within(yaw, pitch), true)
		if Kitchen.SERVE.has(camp.hand.get("id", "")) and camp.sip.is_empty() and not aim.has("does"): var d: bool = Kitchen.drink(camp.hand.of); aim.merge({does = "sip", name = Kitchen.MENU[camp.hand.of][0], icon = "mug" if d else "plate", e = "İç" if d else "Ye"}, true) # the cup first, sleep after
		return
	if boat.aboard: aim = {kind = "boat", name = "", icon = "boat", e = "Kayıktan in" if boat.ashore else "", x = "Olta at" if camp.bag.count("rod") else "", x_icon = "rod"}; return
	aim = camp.target(eye_next, yaw, pitch) if walker and not camp.work else {}; if walker and walker.seat != Vector3.INF and (aim.is_empty() or not aim.e): aim = {kind = "stand", name = "", icon = "chair", e = "Kalk", x = "", x_icon = ""}

## Free time (K7). The binoculars or the camera go up to the eye and come down again; nothing else is in the hands then.
func raise(what: String) -> void:
	if not walker or camp.work or camp.line: return
	if camp.hands_full(): say("Önce elindekini bırak"); return
	if leisure.tool == what: lower(); return
	leisure.tool = what; lens = rad_to_deg(2 * atan(tan(deg_to_rad(35.0)) / Leisure.GLASS)) if what == "glass" else Leisure.LENS; herds.reach = Leisure.FAR if what == "glass" else Herds.REACH; herds.look = 0; _aim()
func lower() -> void: leisure.tool = ""; herds.reach = Herds.REACH; seeing = {}; _aim()
## The picture is taken two frames on, when the screen's own marks are out of it.
func shoot() -> void: if shot < 0 and clock - snapped > .6: shot = 2; hud.visible = false
func _develop() -> void:
	var p := place(); var img: Image = null; var file := "f%d_%d.jpg" % [day.day, Time.get_ticks_msec() % 100000000]
	if DisplayServer.get_name() != "headless": img = get_viewport().get_texture().get_image()
	hud.visible = true; snapped = clock
	if img: img = img.get_region(Rect2i(LeisureView.frame(Vector2(img.get_size())))); img.resize(640, maxi(1, roundi(640.0 * img.get_height() / img.get_width())), Image.INTERPOLATE_LANCZOS); DirAccess.make_dir_recursive_absolute(Leisure.ALBUM); img.save_jpg(Leisure.ALBUM + file, .88)
	var old := leisure.keep(file, day.day, day.minutes, Leisure.where(p.x, p.z), Leisure.air(day.weather, day.state.night, day.snowy, day.mist), seeing.get("kind", ""))
	if old: DirAccess.remove_absolute(Leisure.ALBUM + old)
	say("Albüme eklendi · %d/%d" % [leisure.photos.size(), Leisure.KEPT], 2.2)
## Whether the land and what stands on it let the eye reach a place. Asked four times a second: a house does not move.
var _sight := [-9.0, Vector3.INF, false]
func _sees(at: Vector3) -> bool:
	if clock - _sight[0] < .25 and at.distance_squared_to(_sight[1]) < 9: return _sight[2]
	var e := cam.global_position; var ok := not ground.hides(e, at + Vector3(0, .35, 0))
	if ok: for i in range(1, 12): var q := e.lerp(at, i / 12.0); if World.height(q.x, q.z) > q.y + .4: ok = false; break
	_sight = [clock, at, ok]; return ok
## Each frame: what the glass is on, and which stars the eye rests on in a clear night.
func _leisure(dt: float) -> void:
	raised = move_toward(raised, 1.0 if leisure.tool and walker else 0.0, dt * 3.6)
	if shot >= 0: shot -= 1; if shot < 0: _develop()
	if leisure.tool and (not walker or camp.work != null or camp.line != null or cinema.on or camp.hands_full()): lower()
	var way := -cam.global_basis.z
	if leisure.tool and not frozen:
		var beasts := []; var e := cam.global_position; var far := Leisure.FAR if leisure.tool == "glass" else 90.0
		for b in herds.near: if b.at.distance_squared_to(Vector2(e.x, e.z)) < far * far: beasts.append([b.kind, Vector3(b.at.x, World.height(b.at.x, b.at.y) + .7 * b.size, b.at.y)])
		for k in crows.parties.size(): if crows.gone[k] < 0: var b: Array = crows.parties[k][1]; if Vector2(b[0] - e.x, b[2] - e.z).length_squared() < far * far: beasts.append(["crow", Vector3(b[0], b[1], b[2])])
		seeing = leisure.watch(dt, e, way, beasts, deg_to_rad(cam.fov * .5), day.day, day.minutes, _sees)
	elif not seeing.is_empty(): seeing = {}
	reading = leisure.gaze(dt, way, day.state.night, day.weather, day.day, day.minutes) if walker and not frozen and leisure.tool != "glass" and day.state.night > .3 and way.y > .25 else {} # a shape is for the bare eye: the glass shows a tenth of it
	if leisure.news: for n: Dictionary in leisure.news: story.news.append({kind = "sight", text = n.text, pay = 0, note = n.note}); leisure.news.clear()
## What the diary keeps of a day: only what one would tell of it.
const DIARY := {sleep = "Geceyi geçirdin", sleephome = "Evinde uyudun", fish = "Balık tuttun", camp = "Kamp kurdun", tarp = "Tente gerdin", smoke = "Balık tütsüledin", brewed = "Ocakta bir şey pişirdin", fell = "Ağaç kestin", rain = "Yağmur suyu topladın", wash = "Aracını yıkadın"}
func _diary(what: String) -> void:
	if not DIARY.has(what) or day == null: return
	var p := place(); leisure.note(day.day, day.minutes, what, DIARY[what], Leisure.where(p.x, p.z))
func toggle_seat() -> void:
	if freight.travelling(): return
	if walker:
		if boat.aboard: _told(boat.sail({})); _aim(); return
		if walker.seat != Vector3.INF: walker.seat = Vector3.INF; return
		if camp.hands_full(): say("Önce elindekini bırak"); return
		if near_truck() and truck.kit.spare.lift() > 0: say("Araç krikoda · önce tekerleği bitir")
		elif near_truck():
			truck.kit.spare.job = {}; leave_walk()
			if phase == "OFF": press("ignition")
		return
	if truck.linear_velocity.length() > 1.6: say("Önce dur"); return
	var h := truck.global_basis.get_euler().y; var b := Basis(Vector3.UP, h)
	for o in Cars.at.doors:
		var p: Vector3 = truck.global_position + b * Vector3(o[0], 0, o[1]); p.y = maxf(World.height(p.x, p.z), truck.global_position.y - .6)
		if not Walker.clear(get_world_3d().direct_space_state, p): continue
		door = .65; stand(p, h); chocked = false; rested = 0
		if not truck.handbrake and absf(truck.global_basis.z.y) > .05: say("El freni inik · araç kayıyor", 3)
		return

func stand(p: Vector3, h: float) -> void:
	walker = Walker.new(); add_child(walker); walker.global_position = p; yaw = h; pitch = 0; stick = Vector2.ZERO; held.clear(); wheel = NAN; eye_last = walker.eye(); eye_next = eye_last

func leave_walk() -> void:
	if not walker: return
	boat.moor(); walker.queue_free(); walker = null; aim = {}; camp.den = {}; camp.work = null; camp.line = null; camp.trunk_open = false; camp.chest_open = false; camp.cabin_lit = false; camp.hood_open = false; camp.pitched = false; camp.torch_on = false; yaw = 0; pitch = 0; door = .65; snap = true; held.clear(); stick = Vector2.ZERO

func look(d: Vector2, k: float) -> void:
	if not walker and mode != 1: return
	if walker and raised > 0: k *= lerpf(1.0, lens / 70.0, raised)
	yaw -= d.x * k; pitch -= d.y * k; idle = 0; if d.length() * k > .004: camp.gaze = NAN # the view is offered, not held
	if walker: pitch = clampf(pitch, -1.45, 1.45)
	else: yaw = clampf(yaw, -2.1, 2.1); pitch = clampf(pitch, -.9, .7)

func _capture() -> void:
	squash_was = squash_now; squash_now = truck.tyre.squash.duplicate(); last = next; next = [truck.global_transform]; for b in truck.axles: next.append(b.global_transform)
	if last.size() != next.size(): last = next
	boat.capture()
	if walker: eye_last = eye_next; eye_next = walker.eye()
	else:
		truck.feel(); var i := truck.impact; kick.step(1.0 / 60, i)
		# A hard landing or a crash: dust off the ground, the slam, the hands, and a real flight gets its length told.
		if i.hits != felt:
			felt = i.hits; var part := minf(1, i.force / 8); fx.burst(self, i); sound.shot("crash" if i.crashed else "slam", .2 + 1.0 * part, 1.12 - .24 * part + randf() * .06, "Tyres")
			if kick.amount > 0: Input.vibrate_handheld(roundi(30 + 95 * part), clampf(.3 + .7 * part, 0, 1)); Input.start_joy_vibration(0, .3 * part, .25 + .75 * part, .06 + .19 * part)
			if not i.crashed and i.time > 1: say("Uçuş · %d m" % roundi(i.metres), 2.6)

func key(a: Key, b: Key) -> float: return float(Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b))

func _depart() -> void:
	SaveGame.store(self)
	winch.release()
	held.clear()
	freight.progress = 0
	var bore := freight.tunnel
	if freight.at_pass() or freight.mouth:
		bore.free = not freight.at_pass(); bore.back = freight.mouth == 2 if bore.free else bore.leg() == "fish"
		freight.wait = 0; freight.mouth = 0
		bore.seconds = 0
		bore.moving = true
		if bore.free: say("Tünel · Gazla hızlan, frenle yavaşla", 4)
	else:
		freight.ferry.seconds = 0
		freight.ferry.sailing = true
	for body: RigidBody3D in [truck] + truck.axles: body.freeze = true
	_sail(0)
	_capture()
	snap = true

func _sail(dt: float) -> void:
	var bore := freight.tunnel
	var line := freight.ferry
	var road := bore.moving
	if road:
		var boost := key(KEY_W, KEY_UP) + float(held.get("gas",0))
		var brake := key(KEY_SPACE, KEY_DOWN) + float(held.get("brake",0))
		var pace := clampf(1 + boost * .5 - brake * .7,.3,1.5)
		bore.seconds += dt * pace
		bore.speed = pace * bore.MOUNTAIN.distance_to(bore.LAKE) / bore.TRIP
	else:
		line.seconds += dt
	clock += dt
	freight.elapsed += dt
	freight.chapter_seconds += dt
	var heading := PI/2 if line.supplied else -PI/2
	if road: heading = bore.heading()
	var running := bore.seconds < bore.TRIP if road else line.seconds < line.TRIP
	if running:
		var pos := (bore.position() if road else line.deck()) + Vector3.UP * (truck.radius + .43)
		var pose := Transform3D(Basis(Vector3.UP, heading), pos)
		truck.global_transform = pose
		for i in truck.axles.size():
			truck.axles[i].global_transform = pose * Transform3D(Basis(), truck.hook(i) - Vector3.UP * Truck.REST)
		_capture()
		return
	var landing := bore.landing() if road else line.pier(true)
	if road:
		bore.moving = false
		if not bore.free: bore.passed = true
		bore.free = false; bore.out = false
		held.clear()
		heading = 0.0 if bore.back else PI
	else:
		line.sailing = false
		line.crossed = true
	for body: RigidBody3D in [truck] + truck.axles: body.freeze = false
	reset(Vector3(landing.x,landing.y,landing.z), heading)
	truck.handbrake = true
	freight.last = Vector3.ZERO
	story.look()
	SaveGame.store(self)
	say(landing.name + " · El frenini indir", 4)

func _physics_process(dt: float) -> void:
	if frozen: return
	if (day.day-1)*1440 + floori(day.minutes) > freight.valley.minute:
		freight.valley.sync(day.day,day.minutes,freight)
	if freight.travelling():
		_sail(dt)
		return
	Lap.start(); _capture(); clock += dt; camp.feet = place(); camp.holding = held.has("hold") or walker != null and (Input.is_physical_key_pressed(KEY_E) or (camp.line != null or camp.work != null) and (Input.is_physical_key_pressed(KEY_SPACE) or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and not DisplayServer.is_touchscreen_available())); camp.step(dt, (day.day - 1) * 1440 + day.minutes, walker != null)
	for m in camp.messages: say(m, 3)
	for m in truck.kit.messages + camp.fuel.messages: say(m, 3)
	truck.kit.messages.clear(); camp.fuel.messages.clear(); camp.messages.clear()
	Lap.mark("kamp")
	if Engine.get_physics_frames() % 6 == 0:
		residents.update_stops(day.minutes, freight, place(), day.day)
		if walker and residents.talking < 0:
			var words := residents.town.overhear(clock,place(),residents.actors,day.day,freight.valley.hungry_towns(),day.weather.z > .3)
			if words: say(words,3)
		if Engine.get_physics_frames() % 12 == 0:
			if walker and not camp.work and not camp.line and camp.den.is_empty() and not boat.aboard: about = camp.nearby(eye_next, yaw, pitch)
			elif about: about.clear()
		_aim(); Lap.mark("çevredeki nesneleri tarama")
	residents.step(dt, place() if walker else Vector3.INF, day.speed, truck)
	freight.today = day.day; freight.minutes = day.minutes; freight.shift = day.shift
	var bore_open := freight.tunnel.opened
	var bore_trips := freight.tunnel.trips
	var via := freight.tunnel.passed
	var delivered_before := freight.deliveries
	var port_leg := freight.ferry.leg()
	var peak_passed := freight.peak.passed
	var peak_day := freight.peak.day
	var north_phase := freight.north.phase
	var delivered := freight.crossing.crates
	var bridge_built := freight.crossing.built
	freight.step(dt, truck.global_position, truck.linear_velocity, truck.global_basis.y.y, walker != null); plots.step(dt)
	for m in freight.said: say(m, 4)
	freight.said.clear(); var on_roof := Vector2i(camp.roof, freight.logs)
	if on_roof != riding: riding = on_roof; truck.carry(([[Camp.ROOF.kg * camp.roof, Vector3(1, .2, .4), Vector3(0, 1.42, .3)]] if camp.roof else []) + ([[Freight.spec(freight.active).kg * freight.logs, Vector3(1.2, .24 + freight.logs * .1, 2.5), Vector3(0, 1.5 + freight.logs * .05, -.45)]] if freight.logs else []))
	if Engine.get_physics_frames() % 20 == 0: hook = walker == null and not winch.attached() and truck.linear_velocity.length() < 1.5 and Winch.find(truck) != Vector3.INF
	if mark != Vector3.INF and Vector2(mark.x - place().x, mark.z - place().z).length() < 14: mark = Vector3.INF
	match phase:
		"STOPPING": if clock >= .32: phase = "OFF"
		"CRANKING":
			if clock >= 1.35 and camp.fuel.tank <= 0: phase = "OFF"; say("Yakıt yok · bidondan doldur ya da aracı kurtar")
			elif clock >= 1.35: phase = "CATCHING"; clock = 0; truck.lab.e = maxf(truck.lab.e, 1000 * TAU / 60)
		"CATCHING": if clock >= .55:
			phase = "RUNNING"; var t := day.day * 1440 + day.minutes
			if absf(t - radio) >= 180: radio = t; sound.shot("radio", .5, 1, "Tyres"); camp.messages.append(radio_says()) # a word about the sky, not more than every three hours
	var fuel := camp.fuel; fuel.step(dt, place() if walker else Vector3.INF, camp.beside(Fuel.FILLER.x, Fuel.FILLER.z), truck.linear_velocity.length())
	if camp.hand.get("id", "") == "nozzle" and fuel.nozzle.is_empty(): camp.hand = {}
	if phase == "RUNNING": fuel.burn(dt, truck.lab.et * truck.lab.e / 1000); phase = "RUNNING" if fuel.tank > 0 else "OFF"
	truck.running = phase == "RUNNING"
	if camp.rain == 0 and day.weather.y > 0 and day.hold == null: camp.messages.append("Kar yağıyor · hava soğudu" if day.snowy > .5 else "Yağmur başladı · yerler kayganlaşır")
	camp.rain = day.weather.y; camp.grime = fx.dirt; fx.rinse += camp.rinse; camp.rinse = 0; camp.snowy = day.snowy; camp.daylight = day.state.daylight; camp.dewy = day.dewy; truck.wetness = Weather.ground(day.weather)
	# What the sky does to whoever is out in it (climate.gd): rain wets through, a roof keeps dry, a fire dries; wet clothes and the snow line are colder.
	var out := place(); var housed: bool = walker == null or camp.den.get("id", "hammock") != "hammock"; var covered: bool = walker != null and camp.roofed(out.x, out.z); var warm: bool = walker != null and camp.burning(out, Camp.FIRE.warm); var was := needs.wet
	needs.wet = Climate.soak(was, dt, 0.0 if housed or covered else day.weather.y, day.snowy, warm, walker == null, housed or covered, day.state.daylight)
	if was < Climate.WET and needs.wet >= Climate.WET: needs.soaked = true; camp.messages.append("Islandın · ateşin başında ya da örtü altında kurursun")
	if needs.soaked and needs.wet < Climate.DAMP: needs.soaked = false; camp.messages.append("Kurudun")
	needs.heat(dt, day, housed, walker == null and truck.running, warm, 0.0 if covered else day.weather.y, Climate.chill(day.snowy, needs.wet))
	var gas := key(KEY_W, KEY_UP) + float(held.get("gas", 0)) - key(KEY_S, KEY_DOWN) - float(held.get("back", 0)); gas = clampf(gas, -1, 1)
	if cinema.on: gas = 0; stick = Vector2.ZERO; wheel = NAN; held.clear()
	if walker:
		walker.forward = gas if gas != 0 else -stick.y; walker.strafe = key(KEY_D, KEY_D) - key(KEY_A, KEY_A) + stick.x; walker.yaw = yaw
		walker.run = (sprint or Input.is_physical_key_pressed(KEY_SHIFT)) and not needs.weak(); needs.step(day, walker.run and walker.speed > 3.5); walker.jump = held.has("jump") or Input.is_physical_key_pressed(KEY_SPACE); needs.resting = walker.seat != Vector3.INF and (camp.lying and not camp.den.is_empty() or camp.burning(place(), 6) or camp.sheltered(place()))
		if walker.seat == Vector3.INF and camp.seated: camp.seated = {}
		walker.bound = walker.seat != Vector3.INF and camp.den.get("id", "") == "berth"; if walker.bound: var f := Vector3(sin(yaw), 0, cos(yaw)); camp.shift(f * walker.forward + Vector3(-f.z, 0, f.x) * walker.strafe, dt)
		if walker.seat == Vector3.INF and camp.den: camp.den = {}; _aim()
		if walker.seat != Vector3.INF and camp.den.has("car"): walker.seat = camp.enter(camp.den, camp.lying) # the bed rides with the vehicle
		if walker.seat != Vector3.INF and camp.lying and camp.den.get("id", "") == "hammock": var a: float = camp.den.yaw; walker.seat = camp.enter(camp.den, true) + Vector3(sin(a), 0, cos(a)) * sin(_swing * 1.2) * .03 * kick.amount; _swing += dt # it swings a little, as far as the shake setting lets it; by the game's own time, not the wall clock
		if walker.seat != Vector3.INF and camp.den.get("id", "") == "shelter": var to := camp.under(walker.seat); walker.seat.y = minf(walker.seat.y, to.y) if to.y < walker.seat.y else move_toward(walker.seat.y, minf(to.y, World.height(to.x, to.z) + (.42 if camp.lying else .88)), dt * .4)
		# Work with the axe is put away by walking off, once the stick has been let go of.
		if camp.work: var going := Vector2(walker.forward, walker.strafe).length() > .35; walker.jump = false; if not going: camp.work.still = true
		if camp.work and camp.work.still and not camp.work.stroke and Vector2(walker.forward, walker.strafe).length() > .35: camp.work = null
		var rod := camp.line
		if rod:
			var going := Vector2(walker.forward, walker.strafe).length() > .35; if not going: rod.still = true
			elif rod.still and rod.phase not in ["fight", "fly"]: camp.line = null; _aim()
			rod.aim(walker.global_position, yaw); walker.forward = 0; walker.strafe = 0; walker.jump = false
		var load_ := Things.kg(camp.hand) if camp.hand and Things.kind(camp.hand) == "stone" else 0.0; if load_: walker.run = false
		var row := Vector2(walker.forward, walker.strafe); if boat.aboard: walker.forward = 0; walker.strafe = 0; walker.jump = false
		# The saw is short: its owner steps up to the wood.
		if camp.work is Saw:
			var f := place(); var c: Vector3 = Chop.cut_at(camp.work.site, f)[0]; var over := Vector2(c.x - f.x, c.z - f.z).length() - float(Saw.REACH[camp.work.job]); walker.forward = 0; walker.strafe = 0; walker.run = false
			if over > .12: walker.yaw = atan2(c.x - f.x, c.z - f.z); walker.forward = minf(.8, .25 + over)
		walker.step(dt, clampf(load_ / 60, 0, .72) if load_ else .1 if camp.hands_full() else 0.0)
		if boat.hull: boat.tick(dt, row.x, row.y, walker.run)
		truck.throttle = 0; reverse = false; truck.steer_in = 0; truck.ebrake = false; ramp = 0
		# Nobody holds the brake now: without the handbrake it rolls down the slope, and is left alone once it has stopped.
		rested = rested + dt if truck.linear_velocity.length() < .04 else 0.0; chocked = chocked or rested > 1.5; truck.brake_in = 1.0 if chocked else 0.0
	else:
		needs.step(day)
		# The pedal on the screen is where the finger puts it; keys build up over time.
		if held.has("gas") or held.has("back"): ramp = move_toward(0.0 if signf(ramp) == -signf(gas) else ramp, gas, dt * 4.5 * quick)
		elif gas == 0: ramp = move_toward(ramp, 0, dt * 5)
		elif Input.is_physical_key_pressed(KEY_SHIFT): ramp = gas
		else:
			if signf(ramp) == -gas: ramp = 0
			ramp = clampf(ramp + gas * dt * 1.25 * quick, -1, 1)
		truck.throttle = ramp * fuel.gulp(clock) if truck.running else 0.0; truck.brake_in = 1.0 if Input.is_physical_key_pressed(KEY_SPACE) else float(held.get("brake", 0))
		truck.ebrake = held.has("ebrake") or (absf(truck.speed) > 2.2 and Input.is_physical_key_pressed(KEY_P))
		truck.steer_in = wheel if not is_nan(wheel) else key(KEY_A, KEY_LEFT) - key(KEY_D, KEY_RIGHT)
	if cinema.on:
		if walker: walker.forward = 0; walker.strafe = 0; walker.jump = false
		else: truck.throttle = 0; truck.steer_in = 0; truck.brake_in = maxf(truck.brake_in, cinema.brake)
	# The ground is only solid around the player: a truck left farther away stands still until they come back.
	var away := walker != null and Vector2(walker.global_position.x - truck.global_position.x, walker.global_position.z - truck.global_position.z).length() > (17.0 if chocked or truck.handbrake else 24.0) or walker != null and not ground.ready_at(truck.global_position)
	if away != truck.freeze: for b: RigidBody3D in [truck] + truck.axles: b.freeze = away
	Lap.mark("yürüyüş ve ihtiyaçlar"); ground.update(place()); Lap.mark("zeminin katı yüzeyi"); brush.step(truck, fx, sound, walker == null, place()); Lap.mark("çalı ve taş teması"); truck.tethered = winch.attached()
	if not away and afloat.step(truck, dt): phase = "OFF"; truck.running = false; say("Motor su aldı · vinç aküyle çekmeye devam eder" if winch.attached() else "Motor su aldı · araç sudan çıkınca yeniden çalıştır", 4)
	if not away: truck.drive(); winch.step(truck, 0 if walker else int(held.has("reel") or Input.is_physical_key_pressed(KEY_Z)) - int(held.has("pay") or Input.is_physical_key_pressed(KEY_X)), dt)
	director.step(self, dt)
	Lap.mark("araç fiziği")
	if not Prologue.on(self) and not story.done.has("donus"):
		freight.chapter_tick(dt, place())
	_palm(dt); _watch(); if not away: _wade(dt)
	var route_changed := bore_open != freight.tunnel.opened or bore_trips != freight.tunnel.trips or via != freight.tunnel.passed or port_leg != freight.ferry.leg() or north_phase != freight.north.phase or peak_day != freight.peak.day or peak_passed != freight.peak.passed
	if delivered_before != freight.deliveries: freight.valley.observe(freight)
	if route_changed: story.look()
	if route_changed or delivered != freight.crossing.crates or bridge_built != freight.crossing.built:
		SaveGame.store(self)
	if ((freight.boarding() or freight.at_pass()) and freight.progress >= 1) or freight.wait >= 1:
		_depart()
	fallen = fallen + dt if truck.global_basis.y.y < .45 and truck.linear_velocity.length() < 1.5 else 0.0
	var p := truck.global_position
	if not p.is_finite() or p.y < -18 or maxf(absf(p.x), absf(p.z)) > World.HALF - 3: reset(Vector3(NAN, 0, 0))
	Lap.mark("branda ve su")

## The hand, an arm's length ahead of the eye and below it, leads the canvas.
func _palm(dt: float) -> void:
	var s := camp.shelter
	if s.at.is_empty(): return
	var p := place(); var gust := Day.wind(p.x, p.z, Day.clock())
	if s.done() and Vector2(p.x - s.at.x, p.z - s.at.z).length() > 45: return
	if walker: var e := walker.eye(); camp.step_roof(dt, e + Vector3(sin(yaw) * .55, clampf(pitch, -.5, .45) * .5 - .38, cos(yaw) * .55), gust)
	elif Vector2(p.x - s.at.x, p.z - s.at.z).length() < 45: camp.step_roof(dt, Vector3.INF, gust)

func pose(dt: float) -> void:
	var k := clampf(Engine.get_physics_interpolation_fraction(), 0, 1); var t: Array[Transform3D] = []
	for i in next.size(): t.append(next[i] if last[i].origin.distance_squared_to(next[i].origin) > 4 else last[i].interpolate_with(next[i], k))
	# The pressed tyres carry each axle that much lower (soft_tyre.gd).
	for i in 4: low[i] = lerpf(squash_was[i], squash_now[i], k)
	for a in 2:
		var m: int = truck.on[a * 2]
		if truck.solid[a]: t[m + 1] = Transform3D(Basis(t[0].basis.z.normalized(), (low[a * 2] - low[a * 2 + 1]) / (truck.track[a] * 2)) * t[m + 1].basis, t[m + 1].origin - t[0].basis.y * (low[a * 2] + low[a * 2 + 1]) / 2)
		else: for j in 2: t[m + 1 + j].origin -= t[0].basis.y * low[a * 2 + j]
	drawn = t; view.global_transform = t[0]; door = maxf(0, door - dt); var inside := not walker and mode == 1 and not cinema.on
	var at := t[0].origin; var heading := atan2(t[0].basis.z.x, t[0].basis.z.z); var origin := at + Vector3(0, .85, 0)
	if cinema.on: cinema.frame(0.0 if frozen else dt, cam); focus = place()
	elif walker:
		var e := eye_last.lerp(eye_next, k)
		if not is_nan(camp.face): yaw += angle_difference(yaw, camp.face); camp.face = NAN; pitch = -.08
		# Sitting down and getting up take a moment.
		settle = e if snap or settle.distance_to(e) > 3 else settle.lerp(e, 1 - exp(-dt * 7)) if walker.seat != Vector3.INF or settle.distance_to(e) > .12 and walker.speed < .5 else e
		if boat.riding(): var o := boat.eye(k); settle = o if boat.since > .7 else settle.lerp(o, 1 - exp(-dt * 9)); yaw += boat.turn(k)
		# The eye goes to where the bit will land, then it is the player's again.
		if camp.work and camp.work.time < 1.1 and works.cuts.aim != Vector3.INF: var d := works.cuts.aim - e; var q := 1 - exp(-dt * 8); yaw += angle_difference(yaw, atan2(d.x, d.z)) * q; pitch += (maxf(-1.1, atan2(d.y, Vector2(d.x, d.z).length()) - .13) - pitch) * q
		# With the first sip the eye is turned, slowly, to the widest view from here: a touch on the look takes it back.
		if not is_nan(camp.gaze): var q := 1 - exp(-dt * 1.3); var off := angle_difference(yaw, camp.gaze); yaw += off * q; pitch += (-.05 - pitch) * q; if absf(off) < .02: camp.gaze = NAN
		# While a fish pulls, the eye follows it, gently: the hand can still turn it away.
		if works.rod.aim != Vector3.INF: var d := works.rod.aim - e; var q := 1 - exp(-dt * 2.2); yaw += angle_difference(yaw, atan2(d.x, d.z)) * q; pitch += (atan2(d.y, Vector2(d.x, d.z).length()) + .05 - pitch) * q
		e = settle; focus = place(); var way := Vector2(sin(yaw), cos(yaw)); var v := Vector2(walker.vx, walker.vz)
		if not frozen: gait.step(dt, v.dot(way), v.dot(Vector2(-way.y, way.x)), walker.grounded or walker.seat != Vector3.INF, walker.vy); if gait.foot: sound.foot(walker)
		cam.basis = Basis(Vector3.UP, yaw + PI) * Basis(Vector3.RIGHT, pitch + gait.pitch + works.kick) * Basis(Vector3.BACK, gait.roll); cam.position = e + Vector3(0, gait.y, 0) + cam.basis.x * gait.x
		if boat.riding(): cam.basis = boat.lean(k) * cam.basis
	elif inside:
		var want_look := clampf(truck.slip_angle * .55, -.48, .48) * truck.drift if idle > .5 and truck.speed > 2.5 else 0.0
		drift_look += (want_look - drift_look) * (1.0 - exp(-dt * 6.0))
		cam.position = t[0] * EYE; cam.basis = t[0].basis * Basis(Vector3.UP, yaw + drift_look + PI) * Basis(Vector3.RIGHT, pitch - .13); focus = at
		idle += dt
		if idle > 1.6 and absf(truck.speed) > 2: yaw *= exp(-dt * 2.5); pitch *= exp(-dt * 2.5)
	else:
		drift_look = 0.0
		var off := [Vector3(0, 2.0, -5.7), Vector3.ZERO, Vector3(0, 7.1, -13.5), Vector3(0, 2.35, -4.6)][mode] as Vector3; var turn: Basis
		if freight.tunnel.moving: off = Vector3(0,2.0,-5.7)
		off *= Vector3(1, zoom.y, zoom.z)
		# It swings behind the truck and floats over the bumps; while drifting it aligns with the trajectory, drops lower and opens laterally without blocking the road.
		if snap: chase.reset(heading); trail = heading; rise = at.y; pull = 0
		chase.head(dt, t[0].basis.z, t[0].basis.y.y, truck.linear_velocity, kick.fly, truck.angular_velocity.dot(t[0].basis.y), truck.handbrake or truck.ebrake)
		# In flight it follows where the truck is going, not where it is turning, and leans over the roof to see the landing.
		var head := chase.ahead(dt, kick.way, kick.fly); var lean := Basis(Vector3.RIGHT, kick.dive * kick.amount); turn = Basis(Vector3.UP, head)
		var dc := chase.drift; var dp := chase.pan
		var side_scale := 1.42 if mode == 0 else 1.15 if mode == 3 else 1.85
		var drop_scale := .46 if mode == 0 else .50 if mode == 3 else .55
		var downhill := clampf(-t[0].basis.z.y - .08, 0.0, .45) * 1.35
		trail += angle_difference(trail, head) * (1 - exp(-dt * (5.0 + 3.2 * dc))); rise += (at.y - rise) * (1 - exp(-dt * 11.0))
		var want_pull := minf(.75, absf(truck.speed) * .03) + (.72 if mode != 2 else 1.1) * dc
		pull += (want_pull - pull) * (1 - exp(-dt * (2.0 + 2.5 * dc)))
		var drift_off := Vector3(side_scale * dp, downhill - drop_scale * dc, -pull)
		cam.position = Vector3(at.x, rise, at.z) + Basis(Vector3.UP, trail) * lean * (off + drift_off); cam.position.y = maxf(cam.position.y, World.height(cam.position.x, cam.position.z) + .65)
		var q := PhysicsRayQueryParameters3D.create(origin, cam.position); q.collision_mask = 1; q.exclude = truck.rids(); var hit := get_world_3d().direct_space_state.intersect_ray(q)
		var d := cam.position - origin; var want := d.length(); var room := chase.reach(dt, want, maxf(.1, origin.distance_to(hit.position) - .35) if hit else want)
		var clear := clampf(room / maxf(.1, want), 0.0, 1.0)
		if room < want - .01: cam.position = origin + d / want * room + Vector3(0, Chase.lift(room), 0)
		var base_look_y := 0.42 if mode == 0 else .85; var base_look_z := 1.2 if mode == 3 else 4.0
		var look_off := Vector3(-.32 * dp * clear, base_look_y + .30 * dc, base_look_z + (1.8 if mode != 3 else 1.5) * dc)
		cam.look_at(Vector3(at.x, rise, at.z) + turn * lean * look_off)
		if absf(dp) > .005: cam.basis = cam.basis * Basis(Vector3.BACK, -dp * clear * deg_to_rad(4.2))
		focus = at
	# The can stands behind the tailgate: it opens for the hand that takes it, brings it back or fills it.
	var jug := camp.fuel; var stowed: bool = jug.at is String and jug.at == "truck"; lifted = 1.5 if stowed != _stowed else maxf(0, lifted - dt); _stowed = stowed
	var busy: bool = walker != null and Cars.at.shut and (lifted > 0 or stowed and jug.nozzle.get("to", "") == "can" or camp.hand.get("id", "") in ["nozzle", "jerrycan"] and aim.get("what", "") == "can")
	tail = move_toward(tail, 1.0 if camp.trunk_open or busy else 0.0, dt * 1.6)
	if Cars.at.roost != Vector3.ZERO:
		var to := 1.0 if camp.pitched else 0.0
		if tent == 1 - to: sound.ui("camper_up" if to else "camper_down", .8)
		tent = move_toward(tent, to, dt / 1.7); view.camp = tent
	hood = move_toward(hood, 1.0 if camp.hood_open else 0.0, dt * 1.3); view.hood = smoothstep(0, 1, hood) * .92; view.cargo = not trade.rack.visible and not works.stack.visible; view.uncapped = camp.fuel.pouring or camp.fuel.nozzle.get("to", "") == "tank"
	view.tell({speed = truck.speed, rpm = truck.rpm, fuel = camp.fuel.tank / Fuel.size, warm = fx.warmth, gear = truck.box.gear, low = 1.0 if truck.box.mode == "4L" else 0.0 if truck.box.mode == "4H" else -1.0, gas = absf(truck.throttle), brake = truck.brake_in, clutch = 1.0 if truck.box.shift_clock > 0 else 0.0,
		head = heading, wet = day.weather.y, running = phase == "RUNNING", key = phase != "OFF", night = day.state.night, open = door > 0 or camp.trunk_open}, 0.0 if frozen else dt)
	view.rim.visible = walker != null and near_truck() and not cinema.on
	# The truck's knocks reach the camera; the driver's own head feels less of them.
	if not walker and not frozen and not cinema.on: var m := .4 if inside else 1.0; kick.pose(dt, truck.speed); cam.basis = cam.basis * Basis(Vector3.UP, kick.yaw * m) * Basis(Vector3.RIGHT, kick.pitch * m) * Basis(Vector3.BACK, kick.roll * m); cam.position += cam.basis.x * kick.x * m - cam.basis.z * (0.0 if inside else kick.z) + Vector3(0, kick.y * (.25 if inside else 1.0), 0)
	snap = false; var first := inside or walker != null; cam.near = .04 if first else .15; cam.fov = (70.0 if first else 54.0 if mode == 0 else 63.0) * (1.0 if walker else zoom.x) + (0.0 if walker else (kick.fov + (2.2 * chase.drift if not first else 0.0)) * (.4 if inside else 1.0))
	if cinema.on: cam.near = .08; cam.fov = cinema.fov
	elif walker and raised > 0: cam.fov = lerpf(cam.fov, lens, raised * raised * (3 - 2 * raised))
	if cinema.talk and not cinema.on: cinema.gaze(0.0 if frozen else dt, cam) # somebody speaks: the eye goes over to them
	_leisure(dt)
	view.visible = true
	view.soften(low, truck.normal, truck.tyre.twist, dt); var hung := t.slice(1); var hubs := truck.hubs(t[0], hung); tools.change(t[0], hubs); view.pose(cam.position, hubs, inside or walker != null and camp.den.get("id", "") == "berth", sin(PI * door / .65) * .82 if door > 0 else 0.0, smoothstep(0, 1, tail) * 1.75, truck.handwheel, [t[0].affine_inverse() * truck.beam(0, hung), t[0].affine_inverse() * truck.beam(1, hung)])
	var rips := truck.kit.spare.torn; view.cut = view.cut + (Vector4(float(rips[0]), float(rips[1]), float(rips[2]), float(rips[3])) - view.cut).clampf(0, dt * 5) if rips.has(true) else Vector4.ZERO
	view.lights((.72 if cinema.on else maxf(day.state.night, .5)) if lamps == 1 else 0.0 if lamps == 0 else day.state.night, phase == "RUNNING" or cinema.on)
	if together.mates or friends.shown: friends.look(dt, cam.position)
	RenderingServer.global_shader_parameter_set("w_car", at); RenderingServer.global_shader_parameter_set("w_car_way", Vector3(sin(heading), 0, cos(heading)))
	Lap.mark("kamera ve araç"); fx.town(cam.position, day.state.night, dt, day.low); Lap.mark("kasaba ışıkları")
	var go := 0.0 if frozen else dt
	works.update(go); tools.update(go); Lap.mark("el işleri ve aletler"); boat.update(go, k); Lap.mark("kayık"); gates.update(); hall.update(); vents.update(go); mill.update(go); diesel.update(go); Lap.mark("kapı, baca, pompa")
	if not frozen: residents.town.budget(dt)
	residents.pose(dt, scenery, cam.global_position)
	roofs.update(); yard.update(); trade.update(dt); Lap.mark("kamp ve dükkân görünümü"); air.update(self, go, not first, inside); rain.update(go, 0.0 if day.aloft else day.weather.y, inside); Lap.mark("hava ve yağmur")
	if not frozen: herds.step(minf(dt, .1), self)
	herds.draw(); Lap.mark("hayvanlar")
	if not frozen: fx.drive(self, dt)
	Lap.mark("toz ve duman")

func axle(i: int) -> Transform3D: return truck.beam(i, drawn.slice(1))
