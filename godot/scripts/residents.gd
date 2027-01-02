extends Node3D
## Schedule distant walkers by game time. Only nearby walkers need a collision body.
const Population := preload("res://scripts/population.gd")
const PEOPLE := Population.PEOPLE
var STOPS := {
	north_site = ["Karadere şantiyesi", Vector2(-20,487.8), Vector2(-17,488.4)],
	north_camp = ["Karadere Kampı", Vector2(-7.5,506.5), Vector2(-7.5,509.0)],
	board = ["Çamlıgöl iş panosu", Vector2(4.2, -16.8), Vector2(10.5, -16.8)],
	camp = ["İlk kamp", Vector2(101.2, 43.4), Vector2(102.8, 43.4)],
	market = ["Nehirköy Marketi", Vector2(388.3, -415.7), Vector2(395.2, -415.7)],
	site = ["Köprünün kuzey ucu", Vector2(405.4, -447.2), Vector2(405.4, -452.8)],
	mill = ["Nehirköy Kereste", Vector2(389.0, -506.4), Vector2(395.2, -506.4)],
	west = ["Batı virajı", Vector2(214.0, -471.5), Vector2(214.0, -476.0)]
}
const Traffic := preload("res://scripts/resident_traffic.gd")
var town := preload("res://scripts/neighborhood.gd").new()
var traffic: Array[Traffic] = []
var actors: Array[Node3D] = []
var stations: Array[String] = []
var heard: Array[String] = []
const CAMP_NOTES := {
	repair = "Murat kamyonla köprüden geçti. Bu akşam sofrada eksik yok.",
	light = "İki seferde erzağı yetiştirdin. Murat ağır araçları batıya yönlendiriyor.",
	forest = "Köprü kapalı ama erzak ulaştı. Murat yarın da batı yolunu kullanacak."
}
var evening := ""
var hearth: Callable ## what the day was, for the talk by the camp fire (hearth.gd); set by the game
var talking := -1
var destinations: Array[Vector3] = []
var stride: Array[float] = []

func _init() -> void:
	STOPS.merge(Population.STOPS)
	for person in PEOPLE:
		traffic.append(Traffic.new())
		paths.append(Curve2D.new())
		stations.append("")
		heard.append("")
		stride.append(0.0)
		destinations.append(Vector3.INF)
		previous.append(Vector3.INF)
		walking.append(false)

func _ready() -> void:
	add_child(town)
	town.setup(self)
	for point in CAMP_PATH: paths[0].add_point(point)
	for i in PEOPLE.size():
		bodies.append(_body())
		var actor := Node3D.new()
		actor.name = PEOPLE[i].name
		actor.visible = false
		add_child(actor)
		actors.append(actor)

func station(id: int, minute: float, f: Freight) -> String:
	if id == 0:
		if f.wood_share and minute >= DEPART and minute < 1320: return "camp"
		if minute >= 420 and minute < 1080: return "board"
		return ""
	if id >= 2:
		var person: Dictionary = PEOPLE[id]
		return person.work if minute >= person.start * 60 and minute < person.end * 60 else ""
	if minute < 360 or minute >= 1200: return ""
	if f.north.phase: return "north_camp" if f.north.open() else "north_site"
	var c := f.crossing
	if c.complete():
		if c.plan == "forest": return "west"
		if c.plan == "light": return "site"
		return "mill"
	if c.plan == "forest": return "west"
	if c.needs_timber(): return "site"
	if c.built: return "mill"
	return "market"

## Everybody with a name, for the people page: the twelve, then the two who have a trouble of their own (Adım 3).
func roster(minute: float, f: Freight) -> Array:
	var out := []
	for i in PEOPLE.size():
		var r: Dictionary = PEOPLE[i]; var stop: String = stations[i]; var status := "Mesai dışında" if stop.is_empty() else "Yolda" if walking[i] else "İş başında"
		if i >= 2: status = town.shifts[i].activity
		out.append({key = r.key, name = r.name, role = r.role, home = r.home, status = status, plan = schedule(i, f), at = Vector3.INF if stop.is_empty() else actors[i].position if actors[i].visible else destinations[i]})
	for id: int in Population.LEADS:
		var r: Dictionary = Population.LEADS[id]; var s = town.citizens[id]; s.evaluate(minute); var w: Vector2 = s.pause.get_point_position(0)
		out.append({key = r.key, name = r.name, role = r.role, home = r.home, status = s.activity, plan = "%02d.%02d–%02d.%02d · %s" % [int(s.begin) / 60, int(s.begin) % 60, int(s.end) / 60, int(s.end) % 60, "Karadere Kampı" if r.key == "feride" else "Gölhisar kıyısı"],
			at = Vector3.INF if s.activity == "Evde" else Vector3(s.point.x, World.road_height(s.point.x, s.point.y), s.point.y), work = w})
	return out

func schedule(id: int, f: Freight) -> String:
	if id == 0:
		return "07.00 pano · 17.20 yola çıkar · 19.00–22.00 ilk kamp" if f.wood_share else "07.00–18.00 Çamlıgöl iş panosu"
	if id >= 2:
		var person: Dictionary = PEOPLE[id]
		return "%02d.00–%02d.00 · %s · Mola 12.00–12.20" % [person.start,person.end,STOPS[person.work][0]]
	return "06.00–20.00 " + STOPS[station(1, 600, f)][0]

# A footpath past the houses and around the racks at the first camp.
const CAMP_PATH := [Vector2(4.2,-16.8), Vector2(4,-5), Vector2(18,-5), Vector2(29,-7),
	Vector2(35,3), Vector2(43,9), Vector2(55,10), Vector2(79,10), Vector2(101,33), Vector2(101.2,43.4)]
const DEPART := 1040.0
const ARRIVE := 1140.0
var paths: Array[Curve2D] = []
var walking: Array[bool] = []
var bodies: Array[StaticBody3D] = []
var driver_trip := {}
var last_clock := -1.0
var previous: Array[Vector3] = []

func _body() -> StaticBody3D:
	var body := StaticBody3D.new()
	body.collision_layer = 0
	body.collision_mask = 0
	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = .32
	capsule.height = 1.8
	shape.shape = capsule
	shape.position.y = .9
	body.add_child(shape)
	add_child(body)
	return body

func _driver_path(at: Vector2, key: String, clock: float, f: Freight) -> void:
	var end: Vector2 = STOPS[key][1]
	var blocked := f.crossing.closed_node if not f.crossing.built else -1
	var road := Route.net().route(Vector3(at.x,0,at.y), Vector3(end.x,0,end.y), blocked, f.northern_block())
	paths[1].clear_points()
	driver_trip = {}
	if road.get("cut", false): return
	for p in road.points: paths[1].add_point(p)
	driver_trip = {x = at.x, z = at.y, start = clock, stop = key}

func restore_trip(data: Variant, clock: float, f: Freight) -> void:
	driver_trip = {}
	last_clock = -1
	for i in actors.size():
		stations[i] = ""
		_hide_actor(i)
	if not data is Dictionary or not [data.get("x"), data.get("z"), data.get("start")].all(Things.number): return
	if data.get("stop") not in ["market", "site", "mill", "west", "north_site", "north_camp"]: return
	if data.start > clock or clock - data.start > 840 or absf(data.x) > World.HALF or absf(data.z) > World.HALF: return
	_driver_path(Vector2(data.x, data.z), data.stop, data.start, f)

func _hide_actor(i: int) -> void:
	if not actors[i].visible: return
	traffic[i].clear()
	actors[i].visible = false
	bodies[i].collision_layer = 0
	previous[i] = Vector3.INF

func _local_walk(key: String, minute: float, i: int) -> Vector2:
	var start: Vector2 = STOPS[key][1]
	var end: Vector2 = STOPS[key][2]
	var t := fposmod(minute + i * 9, 40.0)
	var duration := start.distance_to(end) * .95
	return start.lerp(end, clampf((t - 10) / duration, 0, 1) - clampf((t - 30) / duration, 0, 1))

func update_stops(minute: float, f: Freight, eye: Vector3, day := 1) -> void:
	var clock := (day - 1) * 1440.0 + minute
	var jumped := last_clock >= 0 and (clock < last_clock or clock - last_clock > 5)
	last_clock = clock
	town.refresh(minute,eye,jumped)
	for i in actors.size():
		if i == talking: continue
		var actor := actors[i]
		var key := station(i, minute, f)
		var shift = town.shifts.get(i)
		if shift:
			shift.evaluate(minute)
			if shift.activity != "Evde": key = PEOPLE[i].work
		if jumped: _hide_actor(i)
		if i == 1 and key != stations[i] and not stations[i].is_empty() and key and not jumped:
			var from: Vector3 = actor.position if actor.visible else destinations[i]
			_driver_path(Vector2(from.x, from.z), key, clock, f)
		if key != stations[i]: traffic[i].clear()
		stations[i] = key
		var was_walking: bool = walking[i] and actor.visible
		walking[i] = false
		if key.is_empty():
			if i == 1: driver_trip = {}
			_hide_actor(i)
			destinations[i] = Vector3.INF
			continue
		var p := _local_walk(key, minute, i)
		if shift and shift.activity != "İş başında":
			p = shift.point
			walking[i] = shift.route != null
		var distance := -1.0
		if i == 0 and key == "camp" and (minute < ARRIVE or was_walking):
			distance = paths[i].get_baked_length() * inverse_lerp(DEPART, ARRIVE, minute)
		elif i == 1 and driver_trip:
			if driver_trip.stop == key and clock >= driver_trip.start:
				distance = (clock - float(driver_trip.start)) * 1.25
			else: driver_trip = {}
		if distance >= 0:
			var length: float = paths[i].get_baked_length()
			# After a conversation or a blocked step, follow the bends while catching up.
			if actor.visible:
				var here := Vector2(actor.position.x, actor.position.z)
				distance = minf(distance, paths[i].get_closest_offset(here) + 1.0)
			if distance < length:
				walking[i] = true
				p = paths[i].sample_baked(distance)
			elif i == 1: driver_trip = {}
		destinations[i] = Vector3(p.x, World.road_height(p.x, p.y), p.y)
		if eye.distance_squared_to(destinations[i]) > 90 * 90:
			_hide_actor(i)
		elif not actor.visible:
			actor.position = destinations[i]
			actor.visible = true
			bodies[i].position = actor.position
			bodies[i].collision_layer = Walker.PERSON_LAYER

func step(dt: float, feet: Vector3, clock_speed := 1.2, truck: Truck = null) -> void:
	town.step(dt,feet,clock_speed,truck,actors)
	for i in actors.size():
		var actor := actors[i]
		if not actor.visible: continue
		var pace := maxf(1.85, clock_speed * 1.55) if walking[i] else 1.85
		var target: Vector3 = destinations[i]
		var avoidance := traffic[i]
		if truck and absf(actor.position.y - truck.global_position.y) < 3.5 and actor.position.distance_squared_to(truck.global_position) < 80 * 80:
			var ahead := Vector2(target.x, target.z)
			if i < 2 and walking[i] and actor.position.distance_squared_to(truck.global_position) < 12 * 12:
				var offset: float = paths[i].get_closest_offset(ahead)
				ahead = paths[i].sample_baked(minf(paths[i].get_baked_length(), offset + 9))
			target = avoidance.target(dt, actor.position, target, ahead, truck)
			if avoidance.yielding and truck.linear_velocity.length_squared() > .36: pace = maxf(pace, 3.8)
		elif avoidance.yielding: avoidance.clear()
		var next := target if avoidance.contact else actor.position.move_toward(target, dt * pace)
		if talking == i and not avoidance.yielding: continue
		var gap := actor.position.distance_squared_to(feet)
		if gap < 3.3 * 3.3 and not walking[i] and not avoidance.yielding: continue
		if next.distance_squared_to(feet) < .8 * .8 and next.distance_squared_to(feet) < gap: continue
		if next == actor.position: continue
		actor.position = next
		bodies[i].position = next

func pose(dt: float, scenery: Scenery, eye: Vector3) -> void:
	if scenery.shapes.is_empty(): return
	for i in actors.size():
		var actor := actors[i]
		if not actor.visible: continue
		if not actor.get_child_count(): _greybox(actor, i, scenery.plain())
		var near := eye.distance_squared_to(actor.position) < 3.3 * 3.3 or talking == i
		var delta := Vector3.ZERO if previous[i] == Vector3.INF else actor.position - Vector3(previous[i])
		previous[i] = actor.position
		var facing := eye - actor.position if near and (not walking[i] or talking == i) else delta
		var social: bool = i >= 2 and town.shifts[i].activity == "Sohbette" and not near
		if social:
			var friend := town.partner(i,actors)
			if friend.distance_squared_to(actor.position)<8: facing = friend-actor.position
			else: social = false
		if facing.length_squared() > .000001:
			actor.rotation.y = lerp_angle(actor.rotation.y, atan2(facing.x, facing.z), minf(1, dt * 9))
		stride[i] += delta.length() * 5
		var swing := sin(stride[i]) * .38 if delta.length_squared() > .000001 else 0.0
		for j in 4:
			var limb := actor.get_child(j + 1) as Node3D
			var angle := swing if j in [0, 3] else -swing
			if (social or talking == i) and j == 2: angle = -.9
			limb.rotation.x = lerpf(limb.rotation.x, angle, minf(1, dt * 15))

func _part(actor: Node3D, material: Material, pivot: Vector3, boxes: Array) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for box in boxes: TradeView._box(st, box[0], box[1], box[2])
	var part := MeshInstance3D.new()
	part.mesh = st.commit()
	part.material_override = material
	part.position = pivot
	actor.add_child(part)

func _greybox(actor: Node3D, id: int, material: Material) -> void:
	var cloth := Color(PEOPLE[id].coat)
	var dark := Color("424958")
	var head := Color("d4cabe")
	var hat := Color(PEOPLE[id].cap)
	var torso := [
		[Vector3(.43,.65,.29), Vector3(0,1.12,0), cloth],
		[Vector3(.41,.10,.30), Vector3(0,.90,0), dark],
		[Vector3(.27,.31,.26), Vector3(0,1.61,0), head],
		[Vector3(.31,.13,.31), Vector3(0,1.77,0), hat],
		[Vector3(.36,.04,.37) if id == 0 else Vector3(.29,.04,.19), Vector3(0,1.71,.04 if id == 0 else .16), hat],
		[Vector3(.28,.10,.27) if id == 0 else Vector3(.16,.038,.04), Vector3(0,1.51,.015 if id == 0 else .13), dark],
		[Vector3(.18,.04,.03), Vector3(0,1.61,.13), dark]]
	match PEOPLE[id].key:
		"salih","yusuf","ibrahim":
			torso.append([Vector3(.32,.56,.025),Vector3(0,1.05,.156),Color("f2dfbc")])
			torso.append([Vector3(.21,.13,.03),Vector3(0,1,.175),hat])
		"bekir","vedat","orhan":
			for side in [-1,1]: torso.append([Vector3(.05,.55,.025),Vector3(side*.14,1.15,.16),Color("f1bf68")])
		"ali","osman","halil":
			torso.append([Vector3(.51,.035,.46),Vector3(0,1.72,0),hat])
		"kemal":
			torso.append([Vector3(.08,.06,.04),Vector3(0,1.78,.16),Color("ebbd62")])
	_part(actor, material, Vector3.ZERO, torso)
	for side in [-1, 1]:
		_part(actor, material, Vector3(side*.115,.84,0), [
			[Vector3(.18,.73,.21), Vector3(0,-.36,0), dark],
			[Vector3(.19,.14,.31), Vector3(0,-.77,.04), cloth]])
	for side in [-1, 1]:
		_part(actor, material, Vector3(side*.29,1.4,0), [
			[Vector3(.14,.52,.19), Vector3(0,-.22,0), cloth],
			[Vector3(.13,.15,.14), Vector3(0,-.55,0), head]])

var told := false ## their own news was given in the talk going on
## Asked what else there is: their own news once, then what the book has (chatter.gd).
func more(id: int, f: Freight, g: Game) -> String:
	if not told:
		told = true; var news := Population.news(PEOPLE[id].key, f)
		if news: return news
	return g.chatter.more(g, who(id))

## One of the twelve, as the book of lines knows them (chatter.gd).
func who(id: int) -> Dictionary:
	var person: Dictionary = PEOPLE[id]; var w := Folk.named(person.key); w.key = person.key; w.town = person.home; w.hal = "is"
	if person.has("work"): w.at = Population.STOPS[person.work][1]
	return w

## What one of the twelve says when walked up to. With the game at hand it is the book that speaks (chatter.gd): how
## they take a stranger the first time, after that whatever is most on their mind. Where their place has gone
## hungry that comes before anything else; their other news is what they answer when asked what else there is.
func dialogue(id: int, f: Freight, g: Game = null) -> String:
	if id >= 2:
		var person: Dictionary = PEOPLE[id]; var first: bool = heard[id].is_empty(); heard[id] = "met"; told = false
		if not g: return Population.news(person.key,f)
		var said := g.chatter.open(g, who(id))
		if not first and Population.HUNGRY.has(person.key) and f.valley.hungry(Population.HUNGRY[person.key][0]): told = true; return Population.news(person.key, f)
		return said
	var c := f.crossing
	if id == 0 and stations[0] == "camp" and not walking[0] and c.complete() and evening != c.plan and c.plan in CAMP_NOTES:
		evening = c.plan
		return CAMP_NOTES[evening]
	if id == 0 and stations[0] == "camp" and not walking[0] and hearth.is_valid(): # by the fire of an evening he tells what the day was (Adım 3)
		var told: String = hearth.call()
		if told: return told
	if id == 1 and f.active.has("tunnel"):
		if f.active.tunnel == "repair": return "Yayladan iki sandık parça getir. Tünelin havalandırmasını onaralım."
		if f.active.tunnel == "detour": return "Batı yol ayrımında dur. Sonra doğuya, göle in."
		return "Girişte üç saniye dur. Konvoyda hızını gaz ve frenle ayarlayabilirsin."
	if id == 1 and f.active.has("ferry"):
		if not f.ferry.built: return "Çamlıgöl’den dört tomruk getir. Gölbaşı iskelesini onarırsak pazar yine kurulur."
		if f.ferry.supplied: return "Üç kasa balığı Gölbaşı’na götür. Kasa başına %d lira söz verdiler." % f.ferry.price
		return "Gölbaşı’ndan dört kasa erzak al. İskelede araçla dur, seni karşıya geçirsinler."
	if id == 1 and f.peak.day:
		match f.peak.now:
			Freight.Peak.SNOW: return "Doğu sırtına kar yığılmış. Batı orman yolundan dolan, yola çıkmadan depoyu doldur."
			Freight.Peak.ROCK: return "Yaylanın altındaki viraja kaya düştü. Taşlık yan yoldan geçebilirsin."
		return "Bugün doğu sırtı açık. Dört kasayı Yukarıyayla Marketi’ne bırak."
	if id == 1 and f.north.phase:
		match f.north.phase:
			Freight.North.TIMBER: return "Çamlıgöl Kereste’de dört tomruk ayırttım. Köprünün bu yakasına indir."
			Freight.North.PARTS: return "Kirişleri koyduk. Kuzey Yayla Marketi’nden iki sandık bağlantı parçası bekliyoruz."
			Freight.North.SUPPLY:
				var left: int = f.valley.stock[2]
				if not left: return "Karadere’de erzak kalmadı. Kuzey Yayla’dan dört kasa getirir misin?"
				if left == 1: return "Depoda tek kasa var. Akşam iki kasa lazım. Kuzey Yayla’dan erzak bekliyoruz."
				return "Karadere’de %d kasa var. Her akşam iki kasa tüketiyoruz." % left
			Freight.North.EXPORT: return "Karnımız doydu. Dönüş için dört tomruğu ayırdım. Çamlıgöl’deki fabrikaya indir."
	var key := "share/" + f.wood_share if id == 0 else "route/" + c.plan
	if id == 1 and c.built: key += "_built"
	if id == 1 and c.crates: key += str(c.crates)
	var repeat: bool = heard[id] == key
	heard[id] = key
	if id == 0:
		match f.wood_share:
			"camp": return "Odunluğunda dört parça varsa yenisini bırakmam. Fazlasını kuru tutmak zor." if repeat else "Payını ilk kampa ayırdın. Üç saatte bir uğrayıp eksilen odununu tamamlarım."
			"village": return "Köy odunluklarını artık kırk beş dakikada bir tamamlıyoruz." if repeat else "Payını köylere bıraktın ya, sabah fırıncı ilk ekmeği bize ayırmış. Sıcak sıcak yedik."
			"pending": return "Sana ayırdığım odunu nereye göndereyim? İstersen şimdi karar verelim."
		return "Panoda kesim işi var. Tomrukları indirince uğra, çıkan odunu paylaşırız." if repeat else "Ben Cem. Şu vadide kereste bekleyen çok. İlk yükü getir, sana da bir pay ayırayım."
	if c.complete():
		match c.plan:
			"repair": return "Köprü açık. Ağır kamyonu da geçirebiliyorum." if repeat else "Bu sabah köprüden ilk ben geçtim. Dört kasa da sofraya yetişti. Eline sağlık."
			"forest": return "Batı virajında karşıdan geleni görmek zor. Yavaş gir." if repeat else "Kasaları batıdan getirdin. Köprü hâlâ kapalı, ben de artık konvoyu burada bekliyorum."
			"light": return "Yükle birlikte sınır 2.400 kilo. Ağır araçlar batıdan." if repeat else "İki sefer yaptın, kimse aç kalmadı. Şimdi ağır araçları buradan batıya çeviriyorum."
	if c.crates == 2: return "İlk iki kasayı indirdik. Kalan ikisi hâlâ markette."
	if c.built: return "İskele sağlam. Marketten iki kasa al, ağır gelirse batıdan dolaş." if c.plan == "light" else "Köprü açıldı. Dört kasa erzağı marketten buraya getirebilir misin?"
	if c.plan == "forest": return "Bu virajı geçince doğuya dön. Depo karşı kıyıda."
	if c.needs_timber(): return "Usta markete %d tomruk bıraktı. Buradaki şantiyeye getir, geçişi açalım." % c.count()
	return "Erzak markette bekliyor. Geçit için hangi yolu seçelim?" if repeat else "Ben Murat. Nehirköy'de kereste taşıyorum. Selden beri ekibe erzak götüremedik. Ustaya uğradın mı?"

func conversations() -> Dictionary:
	var data := {neighbors=town.met.duplicate()} if town.met else {}
	for i in PEOPLE.size():
		if heard[i]: data[PEOPLE[i].key] = heard[i]
	return data

func restore(data: Variant, note: Variant) -> void:
	evening = note if note is String and note in CAMP_NOTES else ""
	heard.fill("")
	town.met.clear()
	if data is Dictionary and data.get("neighbors") is Dictionary:
		for key in data.neighbors:
			if key is String and key.is_valid_int() and int(key)>=12 and town.citizens.has(int(key)) and data.neighbors[key] == true: town.met[key] = true
	# The original save stored only Cem and Murat in that order.
	if data is Array and data.size() == 2:
		for i in 2:
			if data[i] is String: heard[i] = data[i]
	elif data is Dictionary:
		for i in PEOPLE.size():
			var value: Variant = data.get(PEOPLE[i].key)
			if value is String: heard[i] = value.left(64)
