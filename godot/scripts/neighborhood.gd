extends MultiMeshInstance3D
## Residents without a story slot use a timetable, not a scene per person.
## Footpaths contain alternating x,z coordinates. Each pair has two walks
## from home to work and two short walks from work to a shared break.
const Traffic := preload("res://scripts/resident_traffic.gd")
const Profiles := preload("res://scripts/population.gd")
const LIMITS := [6,10,14,20]
const RANGE := [32,40,48,56]
## Every second one a woman: the valley is not a village of men.
const FIRST := ["Ahmet","Ayşe","Ömer","Fatma","Mehmet","Zeynep","Selim","Hatice","Can","Elif","Recep","Emine","Cihan","Meryem","Eren","Sevgi","Fikret","Gülsüm","Tarık","Hacer","Enes","Nermin","Emre","Sultan","Veli","Şükran","Rıza","Dilek","Nihat","Songül","Burak","Yasemin"]
const LAST := ["Yılmaz","Çetin","Bulut","Kaya","Arslan","Sönmez","Aydın","Şen","Özdemir","Koç","Güler","Demir","Uçar","Taş","Kaplan","Çelik"]
## What two neighbours say to each other over their break, overheard in passing: a line and its answer.
const SOCIAL := [
	["Çay demledim, soğutma.", "Şunu bitireyim, geliyorum."],
	["Seninki yine çalışmadı mı sabah?", "Marşa üçüncüde bastı. Aküsü gitti gidecek."],
	["Pazara inecek misin?", "İnerim. Sana ne lazım?"],
	["Bizim oğlan aradı dün.", "Ne diyor, gelecek mi yaza?"],
	["Ekmek çıkmış mı fırından?", "Çıktı, sıcak sıcak. İki tane ayırttım."],
	["Dün gece köpekler niye havladı öyle?", "Tilki inmiş yine. Kümesin telini yokladım sabah."],
	["Şu çatıyı kışa bırakma.", "Kiremit bekliyorum. Gelsin, bir günde biter."],
	["Elin ne oldu?", "Çekiç kaçtı. Geçer."],
	["Öğlen ne yedin?", "Kuru fasulye. Sana da ayırdılar, soğumadan git."],
	["Traktörü ne zaman vereceksin?", "Yarın öğlene senin. Mazotunu koy yeter."],
	["Bu sene erik olmadı.", "Don vurdu çiçekte. Elma iyi ama."],
	["Duydun mu, yukarı yola çakıl dökmüşler.", "Bir yağmurda gider o. Görürsün."],
	["Maç kaç kaç bitti?", "Sorma. Radyoyu kapattım ikinci yarıda."],
	["Hasta mıydın, dün yoktun?", "Belim tutuldu. Bugün iyiyim."]
]
## The same, on a day the ground is wet.
const WET := [
	["Çamaşırı içeri aldın mı?", "Aldım da yarısı ıslandı."],
	["Bu yağmur tarlaya iyi geldi.", "Tarlaya iyi, yola kötü. Dere yolu çamur olmuş."],
	["Şemsiyen yok mu senin?", "Var, evde duruyor."],
	["Oluk yine taşmış sizin orada.", "Yaprak tıkamış. Dinsin, çıkıp bakacağım."]
]
## What neighbours say to each other where the depot has been empty two evenings running (valley.gd).
const SCARCE := [
	["Depoya yine kasa inmedi.", "İki akşam oldu. Kilerde ne varsa onu yiyoruz."],
	["Çamlıgöl’den kamyon gelecek miydi?", "Gelecekti. Yol açılsa bugün buradaydı."],
	["Un kaldı mı sizde?", "İki tas. Yarına çıkmaz."],
	["Bakkal veresiyeyi kesmiş.", "Ne yapsın, rafı boş adamın."]
]
var zones := []
var citizens := {}
var shifts := {}
var live := {}
var pool := []
var speaking := -1
var met := {}
var tier := 0
var limit := 0
var sampled := 0
var max_active := 0
var updates := 0
var micros := 0
var slow := 0.0
var stable := 0.0
var nearby := []
var last_eye := Vector2.INF
var next_line := 0.0
var exchange := -1
var reply := false
var exchanges := 0

class Shift:
	var id: int
	var mate: int
	var home: Curve2D
	var pause: Curve2D
	var begin: float
	var end: float
	var lunch: float
	var activity := ""
	var title: String
	var job: String
	var town: String
	var folk := {} ## kind, trade, temper, what they call a stranger, two things of their own (folk.gd)
	var point := Vector2.ZERO
	var dist := 0.0
	var route: Curve2D
	var backwards := false

	func _path(flat: Array) -> Curve2D:
		var line := Curve2D.new()
		for j in range(0,flat.size(),2):
			line.add_point(Vector2(flat[j],flat[j+1]))
		return line

	func _init(number: int, partner: int, info: Array, start: int, finish: int, rest: int) -> void:
		id = number
		mate = partner
		home = _path(info[0])
		pause = _path(info[1])
		begin = start
		end = finish
		lunch = rest

	func evaluate(minute: float) -> void:
		route = null
		var commute := minf(48,home.get_baked_length()/1.35)
		var walk := pause.get_baked_length()/1.35
		if minute < begin-commute or minute >= end+commute:
			activity = "Evde"
			point = home.get_point_position(0)
			return
		if minute < begin or minute >= end:
			backwards = minute >= end
			activity = "Eve dönüyor" if backwards else "İşe gidiyor"
			route = home
			dist = home.get_baked_length() * ((end+commute-minute)/commute if backwards else (minute-begin+commute)/commute)
		elif minute >= lunch and minute < lunch+20:
			activity = "Sohbette"
			point = pause.get_point_position(pause.point_count-1)
			return
		elif minute >= lunch-walk and minute < lunch+20+walk:
			backwards = minute >= lunch+20
			activity = "İşe dönüyor" if backwards else "Molaya gidiyor"
			route = pause
			dist = (lunch+20+walk-minute if backwards else minute-lunch+walk)*1.35
		else:
			activity = "İş başında"
			# Stagger short errands on an already checked path, ending at work.
			var t := fposmod(minute+id*7,24)
			if id >= 12 and t < 6 and minute >= begin+t and minute+6-t <= end and (minute+6-t <= lunch-walk or minute-t >= lunch+20+walk):
				point = pause.sample_baked(minf(3,pause.get_baked_length()*.45)*(1-absf(t-3)/3))
			else:
				point = pause.get_point_position(0)
			return
		point = route.sample_baked(dist)

func _init() -> void:
	var data: Array = JSON.parse_string(FileAccess.get_file_as_string("res://data/footpaths.json"))
	var number := 12; var ranks := {} ## how many of each kind of workplace have been given somebody so far (folk.gd)
	for zone: Array in data:
		var r: Array = zone[1]
		var people := []
		for pair: Array in zone[2]:
			var core := int(pair[0])
			var first := core if core >= 0 else number
			var second := number if core >= 0 else number+1
			var begin := int(Profiles.PEOPLE[core].start)*60 if core >= 0 else 360+((first*23)%180)
			var end := int(Profiles.PEOPLE[core].end)*60 if core >= 0 else begin+540+(first%4)*30
			var lunch := 720 if core >= 0 else 655+((first*13)%131)
			for k in 2:
				var id := first if not k else second
				var shift := Shift.new(id,second if not k else first,pair[2+k],begin,end,lunch)
				shift.town = zone[0]
				if id < 12:
					shift.title = Profiles.PEOPLE[id].name
					shift.job = Profiles.PEOPLE[id].role
					shift.folk = Folk.named(Profiles.PEOPLE[id].key)
					shifts[id] = shift
				else:
					var seed_ := (id-12)*137%512
					shift.title = FIRST[seed_%32]+" "+LAST[seed_/32]
					if Profiles.LEADS.has(id): var lead: Dictionary = Profiles.LEADS[id]; shift.title = lead.name; shift.job = lead.role; shift.begin = lead.start; shift.end = lead.end; shift.folk = Folk.named(lead.key)
					else: shift.folk = Folk.of(id, first, pair[1], k, int(ranks.get(pair[1], 0))); shift.job = shift.folk.label; ranks[pair[1]] = int(ranks.get(pair[1], 0)) + 1
					people.append(shift)
					number += 1
				citizens[id] = shift
		zones.append([Rect2(r[0],r[1],r[2]-r[0],r[3]-r[1]).grow(65),people])

func setup(parent: Node) -> void:
	tier = Quality.ORDER.find(Quality.name_)
	limit = LIMITS[tier]
	for i in LIMITS.back():
		var body: StaticBody3D = parent._body()
		body.visible = false
		pool.append({actor=body,id=-1,avoid=Traffic.new(),goal=Vector3.ZERO,phase=0.0,yaw=0.0,turn=0.0})
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# UV encodes the body part independently of instance tint.
	for side in [-1,1]:
		st.set_uv(Vector2(.2,0))
		TradeView._box(st,Vector3(.18,.81,.24),Vector3(side*.115,.41,0),Color.WHITE)
		st.set_uv(Vector2(.4,1))
		TradeView._box(st,Vector3(.14,.59,.18),Vector3(side*.29,1.15,0),Color.WHITE)
	st.set_uv(Vector2(.4,0))
	TradeView._box(st,Vector3(.43,.64,.3),Vector3(0,1.12,0),Color.WHITE)
	st.set_uv(Vector2(.6,0))
	TradeView._box(st,Vector3(.28,.31,.26),Vector3(0,1.605,0),Color.WHITE)
	st.set_uv(Vector2(.8,0))
	TradeView._box(st,Vector3(.3,.13,.34),Vector3(0,1.76,.025),Color.WHITE)
	st.set_uv(Vector2(.2,0))
	TradeView._box(st,Vector3(.19,.035,.03),Vector3(0,1.62,.13),Color.WHITE)
	st.set_uv(Vector2(.2,0))
	TradeView._box(st,Vector3(.22,.08,.05),Vector3(0,1.49,.12),Color.WHITE)
	var batch := MultiMesh.new()
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.use_custom_data = true
	batch.mesh = st.commit()
	batch.instance_count = pool.size()
	batch.visible_instance_count = 0
	multimesh = batch
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/neighbors.gdshader")
	material_override = mat
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func budget(dt: float) -> void:
	var level := Quality.ORDER.find(Quality.name_)
	if level != tier:
		tier = level
		limit = LIMITS[tier]
		stable = 0
		slow = 0
	if live.is_empty(): return
	var target := 1.0/maxi(30,Quality.fps)
	slow = maxf(0,slow+minf(dt,.1)*(1 if dt > target*1.22 else -1))
	stable = stable+dt if dt <= target*1.09 else 0.0
	if slow >= 2:
		limit = maxi(2,limit-2)
		slow = 0
	elif stable >= 8:
		limit = mini(LIMITS[tier],limit+2)
		stable = 0

func _hide(slot: Dictionary) -> void:
	slot.actor.collision_layer = 0
	slot.actor.visible = false
	slot.avoid.clear()
	slot.id = -1

func refresh(minute: float, eye: Vector3, jump: bool) -> void:
	var start := Time.get_ticks_usec()
	var p := Vector2(eye.x,eye.z)
	if jump or last_eye.distance_squared_to(p)>25:
		last_eye = p
		nearby.clear()
		for zone in zones:
			if zone[0].has_point(p): nearby.append_array(zone[1])
	var options := []
	sampled = nearby.size()
	var reach := float(RANGE[tier])
	for person: Shift in nearby:
		person.evaluate(minute)
		if person.activity == "Evde": continue
		var d := person.point.distance_to(p)
		if d > reach: continue
		options.append([d-(3 if live.has(person.id) else 0)-(1000 if Profiles.LEADS.has(person.id) else 0),person.id]) # whoever has a name is never the one left out
	options.sort_custom(func(a,b):return a[0]<b[0])
	var keep := {}
	if speaking >= 0 and live.has(speaking): keep[speaking] = true
	for pair in options:
		if keep.size() >= limit: break
		var who: Shift = citizens[pair[1]]
		keep[who.id] = true
		if who.activity == "Sohbette" and who.mate >= 12 and keep.size()<limit:
			keep[who.mate] = true
	for id in live.keys():
		if not keep.has(id):
			_hide(live[id])
			live.erase(id)
	for id in keep:
		var person: Shift = citizens[id]
		var at := person.point
		var goal: Vector3 = live[id].goal if live.has(id) else Vector3.INF
		if goal.x != at.x or goal.z != at.y:
			goal = Vector3(at.x,World.road_height(at.x,at.y),at.y)
		if absf(goal.y-eye.y)>65:
			if live.has(id):
				_hide(live[id])
				live.erase(id)
			continue
		if not live.has(id):
			for slot in pool:
				if slot.id < 0:
					slot.id = id
					slot.actor.position = goal
					slot.actor.visible = true
					slot.actor.set_meta("citizen",id)
					slot.actor.set_meta("title",person.title)
					slot.phase = 0.0
					slot.yaw = float(id)
					live[id] = slot
					break
		var slot: Dictionary = live[id]
		if jump: slot.actor.position = goal
		slot.goal = goal
		slot.actor.collision_layer = Walker.PERSON_LAYER if goal.distance_squared_to(eye)<144 else 0
	max_active = maxi(max_active,live.size())
	updates += 1
	micros += Time.get_ticks_usec()-start

func partner(id: int, actors: Array) -> Vector3:
	var other: int = citizens[id].mate
	if other < 12:
		return actors[other].position if actors[other].visible else Vector3.INF
	return live[other].actor.position if live.has(other) else Vector3.INF

func step(dt: float, feet: Vector3, speed: float, truck: Truck, actors: Array) -> void:
	var index := 0
	for id in live:
		var slot: Dictionary = live[id]
		var person: Shift = citizens[id]
		var actor: Node3D = slot.actor
		var goal: Vector3 = slot.goal
		var pos := actor.position
		var avoid: Traffic = slot.avoid
		if truck and pos.distance_squared_to(truck.global_position)<144:
			goal = avoid.target(dt,pos,goal,Vector2(goal.x,goal.z),truck)
		elif avoid.yielding: avoid.clear()
		var next := pos.move_toward(goal,dt*maxf(1.85,speed*1.55))
		if avoid.contact: next = goal
		elif id == speaking or (next.distance_squared_to(feet)<.81 and next.distance_squared_to(feet)<pos.distance_squared_to(feet)): next = pos
		var walking := pos.distance_squared_to(next)>.000001
		var look := next-pos
		var chatting := false
		if person.activity == "Sohbette" and not walking:
			var other := partner(id,actors)
			if other.distance_squared_to(pos)<8:
				look = other-pos
				chatting = true
		if pos.distance_squared_to(feet)<8: look = feet-pos
		if look.length_squared()>.000001: slot.yaw = lerp_angle(slot.yaw,atan2(look.x,look.z),minf(1,dt*8))
		if walking:
			actor.position = next
			slot.phase += pos.distance_to(next)*5
		multimesh.set_instance_transform(index,Transform3D(Basis(Vector3.UP,slot.yaw),next))
		multimesh.set_instance_custom_data(index,Color(slot.phase,float(walking),float(chatting),id%8))
		index += 1
	if multimesh.visible_instance_count != index: multimesh.visible_instance_count = index

func stats() -> Dictionary:
	return {population=citizens.size()+2,active=live.size(),peak=max_active,limit=limit,candidates=sampled,refresh_us=micros/maxi(1,updates),exchanges=exchanges}

## Who this neighbour is, as the book of lines wants to know it (chatter.gd): the person, where they are from, what
## they are at, where they work and what the other of their pair is called.
func who(id: int) -> Dictionary:
	var person: Shift = citizens[id]; var w: Dictionary = person.folk.duplicate()
	w.key = w.sub if w.kind == "kisi" else str(id); w.town = person.town; w.hal = Folk.AT.get(person.activity, "is"); w.at = person.pause.get_point_position(0)
	w.mate = str(citizens[person.mate].title).get_slice(" ", 0) if citizens.has(person.mate) else ""
	return w

## What the sheet calls them: their trade until they have been spoken to once, their name from then on.
func shown(id: int) -> String: return citizens[id].title if met.has(str(id)) or id < 12 or Profiles.LEADS.has(id) else citizens[id].job

func overhear(clock: float, feet: Vector3, actors: Array, day: int, hungry := [], wet := false) -> String:
	if clock < next_line or speaking >= 0 or not feet.is_finite(): return ""
	var id := exchange if reply else -1
	if not reply:
		for key in live:
			var pos: Vector3 = live[key].actor.position
			if citizens[key].activity == "Sohbette" and feet.distance_squared_to(pos)<49 and partner(key,actors).distance_squared_to(pos)<8:
				id = key
				break
	if id < 0 or not live.has(id) or citizens[id].activity != "Sohbette" or feet.distance_squared_to(live[id].actor.position)>64 or partner(id,actors).distance_squared_to(live[id].actor.position)>8:
		reply = false
		next_line = clock+1
		return ""
	var mate: int = citizens[id].mate
	var lines: Array = SCARCE if citizens[id].town in hungry else WET if wet and (mini(id,mate)+day)%3 == 0 else SOCIAL
	var phrase: String = lines[(mini(id,mate)*7+day)%lines.size()][int(reply)]
	var speaker: String = shown(mate if reply else id)
	exchange = id
	if reply: exchanges += 1
	next_line = clock + (40 if reply else 3.5)
	reply = not reply
	return speaker + " · " + phrase
