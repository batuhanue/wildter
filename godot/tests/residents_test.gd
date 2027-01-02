extends Node3D
## Run in an isolated profile. Exercise the real aim, action button, conversation and save path.
var checks := 0
var failures := 0
var g: Game
var sheet: Sheet

func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		push_error(label)
		failures += 1

func wait_ticks(count: int) -> void:
	for i in count: await get_tree().physics_frame

func speak(id: int, p: Vector3, direction: float) -> void:
	g.leave_walk()
	g.stand(Vector3(p.x, World.height(p.x, p.z) + .08, p.z), direction)
	await wait_ticks(14)
	var actor := g.residents.actors[id]
	var to := actor.position + Vector3.UP * 1.35 - g.walker.eye()
	g.yaw = atan2(to.x, to.z)
	g.pitch = atan2(to.y, Vector2(to.x, to.z).length())
	g.eye_next = g.walker.eye()
	g._aim()
	check(actor.visible and actor.get_child_count() == 5, "body and limbs")
	check(g.aim.get("resident", -1) == id, "speaker %d, got %s" % [id, g.aim.get("kind", "")])
	g.press("act")
	check(sheet.visible and sheet.page == "resident" and g.residents.talking == id, "conversation")
	await get_tree().process_frame
	var readable := false
	for node in sheet.body.get_children():
		if node is Label and node.text == sheet.speech and not sheet.speech.is_empty():
			readable = node.get_visible_line_count() == node.get_line_count() and node.size.y <= 144 and node.get_line_count() > 0
	check(readable, "readable dialogue")
	sheet.close()

func journeys() -> void:
	var people := g.residents
	var f := g.freight
	var c := f.crossing
	var market := Vector3(388.3,0,-415.7)
	people.update_stops(600, f, market)
	var start: Vector3 = people.destinations[1]
	c.plan = "repair"
	people.update_stops(600, f, market)
	check(people.walking[1] and people.destinations[1].distance_to(start) < .05, "driver leaves from market")
	people.update_stops(601, f, market)
	people.step(.1, market + Vector3.UP * 4)
	var moved := people.actors[1].position.distance_to(start)
	check(moved > .05 and moved < .2, "bounded physical movement")
	check(people.bodies[1].position == people.actors[1].position, "body follows driver")
	people.talking = 1
	people.step(.1, market)
	check(people.actors[1].position.distance_to(start) == moved, "pause while talking")
	people.talking = -1
	people.update_stops(605, f, market)
	check(people.actors[1].position.distance_to(people.destinations[1]) < 1.2, "no shortcuts after conversation")
	g.day.minutes = 620
	people.update_stops(620, f, market)
	var halfway: Vector3 = people.destinations[1]
	SaveGame.store(g)
	people.driver_trip = {}
	check(SaveGame.load_into(g), "load mid-trip")
	people.update_stops(620, f, market)
	check(people.walking[1] and people.destinations[1].distance_to(halfway) < .05, "restore mid-trip")
	people.update_stops(660, f, market)
	check(not people.walking[1] and people.stations[1] == "site", "arrive at site")
	c.built = true
	people.update_stops(660, f, market)
	people.update_stops(679, f, market)
	var bridge: Vector3 = people.destinations[1]
	check(absf(bridge.x - c.bridge.x) < 3 and absf(bridge.z - c.bridge.z) < 10 and bridge.y >= c.bridge.y - .01, "bridge deck")
	people.update_stops(790, f, market)
	check(not people.walking[1] and people.stations[1] == "mill", "arrive at mill")
	c.restore({})
	people.update_stops(800, f, market)
	c.plan = "forest"
	people.update_stops(800, f, market)
	people.update_stops(880, f, market)
	check(people.walking[1] and people.destinations[1].x < 340, "west route")
	people.update_stops(990, f, market)
	check(not people.walking[1] and people.stations[1] == "west", "west arrival")
	people.update_stops(1090, f, Vector3.ZERO)
	check(people.walking[0] and people.destinations[0].x > 40 and people.destinations[0].x < 80, "camp footpath")
	people.update_stops(1140, f, Vector3(101,0,43))
	check(not people.walking[0] and people.actors[0].position.x > 100, "camp arrival")
	c.restore({})
	for rate: float in [1.2, 4.8]:
		var origin := Vector3(4.2,0,-16.8)
		people.update_stops(1040, f, origin)
		var valid := true
		for tick in range(ceili(101 * 60 / rate)):
			var before := people.actors[0].position
			var observer := before + Vector3(0,0,6)
			if tick % 6 == 0: people.update_stops(1040 + tick * rate / 60, f, observer)
			people.step(1.0 / 60, observer, rate)
			var after := people.actors[0].position
			if not people.actors[0].visible or before.distance_to(after) > .14 or after.y < World.water_level(after.x, after.z) - .1:
				valid = false
				break
		check(valid and people.actors[0].position.x > 100, "continuous walk at speed " + str(rate))

func traffic_cases() -> void:
	var people := g.residents
	var actor := people.actors[0]
	var avoid := people.traffic[0]
	var truck := g.truck
	var center := Vector2(18, -5)
	g.reset(Vector3(18,0,-5), PI/2)
	await wait_ticks(8)
	truck.place(Transform3D(Basis(Vector3.UP,PI/2), truck.global_position))
	center = Vector2(truck.global_position.x, truck.global_position.z)
	var at := avoid.ground(center + Vector2(9,0))
	truck.linear_velocity = Vector3(9,0,0)
	var dodge := avoid.target(.016, at, at, center, truck)
	check(avoid.yielding and absf(dodge.z - at.z) > 1, "approaching truck")
	truck.linear_velocity = Vector3(-9,0,0)
	check(avoid.target(.016, at, at, center, truck) == at and not avoid.yielding, "departing truck")
	at = avoid.ground(center - Vector2(9,0))
	check(avoid.target(.016, at, at, center, truck) != at and avoid.yielding, "reverse")
	truck.linear_velocity = Vector3.ZERO
	avoid.clear()
	actor.visible = true
	actor.position = at
	people.walking[0] = false
	people.destinations[0] = avoid.ground(center + Vector2(8,0))
	var went_around := false
	var clipped := false
	for tick in 900:
		people.step(1.0/60, Vector3.INF, 1.2, truck)
		var offset := Vector2(actor.position.x, actor.position.z) - center
		if absf(offset.x) < truck.pedestrian_extent.y + .32:
			if absf(offset.y) < truck.pedestrian_extent.x + .32: clipped = true
			else: went_around = true
	check(went_around and not clipped, "parked vehicle clearance")
	check(actor.position.distance_to(people.destinations[0]) < .1, "rejoin after parked truck")
	avoid.clear()
	var close := avoid.ground(center - Vector2(truck.pedestrian_extent.y + .7, 0))
	check(avoid.target(.016, close, avoid.ground(center), center, truck) == close, "occupied destination")
	avoid.clear()
	actor.position = avoid.ground(center)
	people.step(1.0 / 60, Vector3.INF, 1.2, truck)
	check(avoid.contact and absf(actor.position.z - center.y) > truck.pedestrian_extent.x + .32, "resolve vehicle overlap")
	check(people.bodies[0].position == actor.position and avoid.probe.exclude.is_empty(), "contact body and filter restored")
	avoid.clear()
	# Use the scheduled footpath instead of an artificial far destination.
	people.update_stops(1052, g.freight, truck.global_position)
	var saw_detour := false
	var clear_of_car := true
	for tick in 720:
		if tick % 6 == 0: people.update_stops(1052 + tick * .02, g.freight, truck.global_position)
		people.step(1.0 / 60, Vector3.INF, 1.2, truck)
		if avoid.yielding: saw_detour = true
		var offset := Vector2(actor.position.x, actor.position.z) - center
		if absf(offset.x) < truck.pedestrian_extent.y + .32 and absf(offset.y) < truck.pedestrian_extent.x + .32: clear_of_car = false
	check(saw_detour and clear_of_car and actor.position.x > 22, "scheduled walk past parked truck")
	people.update_stops(1350, g.freight, truck.global_position)
	# The live game ticks while walls enter the physics space. Keep the test plan independent.
	avoid = people.Traffic.new()
	var goal := center + Vector2(7, 0)
	var planned := avoid.target(.016, close, avoid.ground(goal), goal, truck)
	check(planned != close and not avoid.corners.is_empty(), "initially clear detour")
	# Block each side of the road, then reopen one side.
	var walls: Array[StaticBody3D] = []
	for side in [-1, 1]:
		var wall := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(1, 4, 1.4)
		shape.shape = box
		wall.add_child(shape)
		add_child(wall)
		wall.position = truck.global_position + Vector3(0,0,side * (truck.pedestrian_extent.x + .85))
		walls.append(wall)
	await wait_ticks(2)
	truck.linear_velocity = Vector3.ZERO
	check(avoid.target(.3, close, avoid.ground(goal), goal, truck) == close and avoid.corners.is_empty(), "blocked on both sides")
	walls[1].queue_free()
	await wait_ticks(2)
	truck.linear_velocity = Vector3.ZERO
	var reopened := avoid.target(.7, close, avoid.ground(goal), goal, truck)
	check(reopened.z > center.y + 1, "retry after path opens")
	walls[0].queue_free()
	avoid.clear()

func _ready() -> void:
	Prefs.file = ConfigFile.new()
	if FileAccess.file_exists(SaveGame.FILE):
		push_error("Test için boş bir kayıt dizini gerekli")
		get_tree().quit(2)
		return
	var main = load("res://main.tscn").instantiate()
	add_child(main)
	g = main.game
	for o in main.find_children("*", "", true, false):
		if o is Menu: o.close()
		if o is Sheet: sheet = o
	g.fresh = false
	g.day.speed = 0
	g.day.minutes = 600
	await wait_ticks(15)
	var locals := g.residents
	var f := g.freight
	check(locals.station(0, 360, f) == "" and locals.station(1, 360, f) == "market", "shift starts")
	await speak(0, Vector3(4.2, 0, -14.2), PI)
	var hit := KinematicCollision3D.new()
	var probe := Transform3D(Basis.IDENTITY, locals.actors[0].position + Vector3(0,.18,1.0))
	check(g.walker.test_move(probe, Vector3.FORWARD, hit) and hit.get_collider() == locals.bodies[0], "player blocked by Cem")
	var first := sheet.speech
	check(first.contains("kereste") and not first.begins_with("Ben "), "first words")
	check(locals.dialogue(0, f) != first, "no repeated intro")
	f.deliveries = 1
	f.wood_share = "pending"
	check(locals.dialogue(0, f).contains("ayırdığım"), "offer")
	g.camp.assign_wood_share("village")
	check(locals.dialogue(0, f).contains("köylere"), "share")
	check(locals.station(0, 1190, f) == "camp", "evening")
	g.reset(Vector3(387, 0, -425))
	await speak(1, Vector3(388.3, 0, -418.3), 0.0)
	check(sheet.speech.contains("Nehirköy"), "driver")
	check(sheet.speech.contains("Selden beri") and locals.dialogue(1, f) != sheet.speech, "driver intro")
	sheet.open("jobs", {})
	sheet.tab = 3
	sheet.draw_()
	sheet._pin_person(1)
	check(not sheet.visible and g.mark == locals.destinations[1], "driver pin")
	locals.heard.fill("")
	check(SaveGame.load_into(g) and locals.dialogue(0, f).contains("beş"), "saved memory")
	journeys()
	for plan in Freight.Crossing.PLANS:
		f.crossing.plan = plan
		f.crossing.crates = 4
		f.crossing.built = plan != "forest"
		check(locals.station(1, 600, f) == {"repair":"mill", "light":"site", "forest":"west"}[plan], "route "+plan)
		var reply := locals.dialogue(1, f)
		check(locals.dialogue(1, f) != reply, "reaction "+plan)
		locals.update_stops(1190, f, g.place())
		var note := locals.dialogue(0, f)
		check(note == locals.CAMP_NOTES[plan] and locals.dialogue(0, f) != note, "one evening reaction " + plan)
	SaveGame.store(g)
	locals.evening = ""
	check(SaveGame.load_into(g) and locals.evening == "forest", "saved journal")
	g.day.minutes = 1350
	await wait_ticks(12)
	check(not locals.actors[0].visible and not locals.actors[1].visible, "night")
	check(locals.bodies[0].collision_layer == 0 and locals.bodies[1].collision_layer == 0, "no invisible bodies")
	await traffic_cases()
	main.queue_free()
	await get_tree().process_frame
	await get_tree().process_frame
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
