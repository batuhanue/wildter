extends Node3D

var failures := 0
var checks := 0

func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		push_error(label)
		failures += 1

func _ready() -> void:
	var r := preload("res://scripts/residents.gd").new()
	add_child(r)
	var t := r.town
	var f := Freight.new()
	var names := {}
	check(t.zones.size()==18 and t.stats().population==512,"population")
	for who in t.citizens.values():
		names[who.title] = true
		check(t.citizens[who.mate].mate==who.id,"pair")
		who.evaluate(who.begin-.1)
		check(who.activity=="İşe gidiyor","morning")
		who.evaluate(who.end+.1)
		check(who.activity=="Eve dönüyor","evening")
		who.evaluate(who.lunch)
		var mate = t.citizens[who.mate]
		mate.evaluate(who.lunch)
		check(who.activity=="Sohbette" and who.point.distance_to(mate.point)<2.8,"meeting")
	check(names.size()==510,"names")
	var eye := Vector3(20,World.road_height(20,-20),-20)
	r.update_stops(730,f,eye)
	var id: int = t.shifts[2].mate
	check(t.live.has(id) and r.actors[2].visible,"Salih and partner")
	check(t.overhear(100,eye,r.actors,1)!="" and t.overhear(104,eye,r.actors,1)!="" and t.exchanges==1,"exchange")
	# Where the depot stood empty two evenings running the neighbours talk of that and of nothing else (Adım 2).
	var town: String = t.citizens[t.exchange].town; var scarce := []; for pair in t.SCARCE: scarce.append_array(pair)
	var one := t.overhear(200,eye,r.actors,1,[town]); var two := t.overhear(204,eye,r.actors,1,[town]); var other := t.overhear(300,eye,r.actors,1,["Başka yer"])
	check(one.get_slice(" · ",1) in scarce and two.get_slice(" · ",1) in scarce and not other.get_slice(" · ",1) in scarce and other != "","neighbours talk of the empty depot")
	# Who somebody is comes from what they do and where (folk.gd); their name is learnt by speaking to them.
	var w: Dictionary = t.who(id); check(w.kind in Folk.KINDS and w.temper in Folk.TEMPERS and t.shown(id) == t.citizens[id].job,"a stranger is known by their trade")
	t.met[str(id)] = true
	var save := r.conversations()
	r.restore({},null)
	r.restore(save,null)
	check(t.met.has(str(id)) and t.shown(id) == t.citizens[id].title,"memory")
	Quality.fps = 60
	for level in Quality.ORDER:
		Quality.name_ = level
		t.budget(.016)
		t.refresh(600,eye,true)
		var start := Time.get_ticks_usec()
		for i in 300:
			t.refresh(600+i*.12,eye,false)
			for tick in 6: t.step(1.0/60,Vector3.INF,1.2,null,r.actors)
		print(level," live=",t.live.size()," candidates=",t.sampled," us/frame=",(Time.get_ticks_usec()-start)/1800.0)
		check(t.live.size()<=t.limit and t.multimesh.visible_instance_count==t.live.size(),"budget")
		var initial := t.limit
		for i in 60: t.budget(.05)
		check(t.limit<initial,"slow")
		for i in 600: t.budget(.015)
		check(t.limit==initial,"stable")
	t.refresh(0,eye,true)
	check(t.live.is_empty(),"night")
	var far := Vector3(-1300,15,1300)
	var start := Time.get_ticks_usec()
	for i in 300:
		t.refresh(600,far,false)
		for tick in 6: t.step(1.0/60,Vector3.INF,1.2,null,r.actors)
	print("far live=",t.live.size()," candidates=",t.sampled," us/frame=",(Time.get_ticks_usec()-start)/1800.0)
	check(t.live.is_empty() and t.sampled==0,"far")
	for slot in t.pool: check(not slot.actor.visible and slot.actor.collision_layer==0,"release")
	print(checks," kontrol, ",failures," hata")
	get_tree().quit(int(failures>0))
