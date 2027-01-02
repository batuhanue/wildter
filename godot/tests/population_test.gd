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
	check(locals.actors.size() == 12 and g.camp.locals.size() == 12+locals.town.LIMITS.back(),"12 actors and shared pool")
	var keys := {}
	var roles := {}
	var sites := {}
	for i in locals.PEOPLE.size():
		var person: Dictionary = locals.PEOPLE[i]
		check(not keys.has(person.key) and not person.home.is_empty(),"unique identity and home")
		keys[person.key] = true
		roles[person.role] = true
		if i < 2: continue
		var key: String = person.work
		var desk: Array = locals.STOPS[key]
		check(not sites.has(key),"unique workplace")
		sites[key] = true
		check(locals.station(i,person.start*60-1,f) == "" and locals.station(i,person.start*60,f) == key,"on duty")
		check(locals.station(i,person.end*60-1,f) == key and locals.station(i,person.end*60,f) == "","off duty")
		check(locals.schedule(i,f).contains(desk[0]),"directory schedule")
		var spot: Vector2 = locals._local_walk(key,600,i)
		var dz := -2.4 if i in [4,8,10] else 2.4
		var pos := Vector3(spot.x,0,spot.y+dz)
		g.reset(pos+Vector3(0,0,15))
		await speak(i,pos,0 if dz < 0 else PI)
		var first: String = sheet.speech # nobody says who they are and when they open: they say what is on their mind (chatter.gd)
		check(first.length() > 12 and not first.begins_with("Ben ") and not person.name.get_slice(" ", 0) in first,"first words "+person.name)
		check(locals.dialogue(i,f,g) != first and locals.dialogue(i,f).length() > 12,"repeat "+person.name)
		check(locals.bodies[i].collision_layer == Walker.PERSON_LAYER,"collider "+person.name)
		var query := PhysicsShapeQueryParameters3D.new()
		query.shape = locals.bodies[i].get_child(0).shape
		query.collision_mask = 3
		var clear := true
		for part in 11:
			var q: Vector2 = desk[1].lerp(desk[2],part/10.0)
			query.transform = Transform3D(Basis.IDENTITY,Vector3(q.x,World.road_height(q.x,q.y)+1.1,q.y))
			if World.kind(q.x,q.y) == 6 or not g.get_world_3d().direct_space_state.intersect_shape(query,1).is_empty():
				clear = false
				print("blocked ",person.name," ",q)
				break
		check(clear,"dry work path "+person.name)
		sheet.open("resident",{resident=i})
		sheet._talk_jobs(i)
		check(sheet.page=="jobs" and sheet.tab==3 and sheet.people_page == i/3,"conversation opens correct page")
		sheet._pin_person(i)
		check(g.mark.distance_to(locals.actors[i].position)<.1,"route "+person.name)
	check(roles.size()==12,"distinct roles")
	g.day.minutes = 730
	g.leave_walk()
	g.stand(Vector3(22,World.height(22,-20)+.08,-20),-PI/4)
	await wait_ticks(14)
	var neighbor: int = locals.town.shifts[2].mate
	check(g.aim.get("citizen",-1)==neighbor,"aim at Salih's colleague")
	g.press("act")
	check(sheet.visible and sheet.page=="neighbor" and locals.town.speaking==neighbor,"talk to neighbor")
	await get_tree().process_frame
	check(not sheet.speech.is_empty() and sheet.body.get_children().any(func(c): return c is Label and c.text==sheet.speech and c.get_visible_line_count()>0),"neighbor introduction text")
	sheet.close()
	check(locals.town.speaking==-1,"end conversation")
	SaveGame.store(g)
	locals.heard.fill("")
	locals.town.met.clear()
	check(SaveGame.load_into(g),"reload")
	check(locals.town.met.has(str(neighbor)),"remember neighbor")
	for i in range(2,12):
		check(locals.heard[i]=="met","saved introduction")
	locals.restore(["share/camp","route/repair"],"repair")
	check(locals.heard[0]=="share/camp" and locals.heard[1]=="route/repair" and locals.heard[2]=="","legacy")
	locals.restore({"ali":"met","removed":"hello","salih":3},"")
	check(locals.heard[10]=="met" and locals.heard[2]=="" and locals.conversations().size()==1,"ignore unknown keys")
	locals.update_stops(600,f,Vector3(-1100,0,-1100))
	check(locals.actors.all(func(a):return not a.visible) and locals.bodies.all(func(b):return b.collision_layer==0),"distant inactive")
	locals.update_stops(1380,f,g.place())
	check(locals.stations.all(func(k):return k==""),"night")
	f.valley.stock[2]=0
	f.north.phase=Freight.North.SUPPLY
	locals.dialogue(6,f)
	var warning := locals.dialogue(6,f)
	f.valley.stock[2]=7
	check(warning != locals.dialogue(6,f) and "7 kasa" in locals.dialogue(6,f),"cook knows inventory")
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
