extends Node
## Adım 2 · The director looks at how the player is doing, and three meetings that are not people asking for something:
## a tree fallen across the road, a neighbour's car in the mud, a flock crossing. The same save meets the same things.
## godot --headless --path godot --fixed-fps 60 res://tests/trouble_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func clock() -> float: return (g.day.day - 1) * 1440.0 + g.day.minutes
func on(minutes: float) -> void:
	g.day.minutes += minutes
	while g.day.minutes >= 1440: g.day.minutes -= 1440; g.day.day += 1
## Runs the director's clock on, half an hour at a time, until something waits.
func meet(d: Director, limit := 600) -> bool:
	for k in limit:
		if d.now: return true
		on(30); d.tick(g)
	return not d.now.is_empty()
## A stretch of road near the player that a tree or a flock may take: [crown, along, side].
func road(d: Director) -> Array:
	for slot in range(1, 400):
		var l := Director.lane(g.place(), slot); if l.is_empty(): continue
		var a: Vector2 = l[0]; var f: Vector2 = l[1]; var off := Vector2(-f.y, f.x)
		if World.kind(a.x, a.y) in [0, 1, 2] and [-8.0, 8.0].all(func(s: float) -> bool: var w := a + off * s; return World.kind(w.x, w.y) != 6 and absf(World.height(w.x, w.y) - World.height(a.x, a.y)) < 1.5): return l
	return []
func put(d: Director, id: String, l: Array, off := 0.0) -> void:
	var a: Vector2 = l[0]; var f: Vector2 = l[1]; var q := a + Vector2(-f.y, f.x) * float(l[2]) * off
	d.restore({now = {id = id, x = q.x, y = World.height(q.x, q.y), z = q.y, until = 9000000, seen = true, dir = atan2(f.x, f.y), side = l[2]}, quiet = 0})
func stand_at(p: Vector2, yaw := 0.0) -> void: g.reset(Vector3(p.x, 0, p.y), yaw); g.truck.linear_velocity = Vector3.ZERO; g.truck.angular_velocity = Vector3.ZERO

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await wait(40); var d := g.director; var s := g.story; s.roam = true; s.release(); d.restore(null)
	if g.camp.hangar.owned.is_empty(): g.camp.hangar.owned.append("wildter")
	var said := [""]; g.said.connect(func(t: String, _s: float) -> void: said[0] = t); var all: Array = Director.cases
	check("üç yeni tür okunur", ["tree", "car", "herd"].all(func(k: String) -> bool: return all.any(func(c: Dictionary) -> bool: return c.get("kind", "person") == k)))
	check("eski kayıt türsüz de okunur", all.filter(func(c: Dictionary) -> bool: return not c.has("kind")).size() >= 8)

	# 1 · The player's own bad luck buys half an hour of play without a new trouble.
	var rest := Director.BREATH * (g.day.speed if g.day.speed > 0 else 1.2)
	g.day.day = 3; g.day.minutes = 480; g.camp.fuel.tank = 20; d.tick(g); d.quiet_until = 0
	check("depo doluyken dert yok", d.hard_until < 0)
	g.camp.fuel.tank = 0; d.tick(g)
	check("depo boşalınca yönetmen durur", absf(d.hard_until - (clock() + rest)) < 1 and d.now.is_empty())
	var till := d.hard_until; on(60); d.tick(g); check("boş depo bir kez sayılır", d.hard_until == till)
	var met := false
	while clock() < till - 31: on(30); d.tick(g); met = met or not d.now.is_empty()
	check("yarım saat boyunca kimse çıkmaz", not met)
	g.camp.fuel.tank = 20; check("sonra yine biri çıkar", meet(d) and clock() >= till)
	var waiting: String = d.now.id; g.camp.fuel.tank = 0; d.tick(g); check("bekleyen gitmez, yalnız yenisi gelmez", d.now.get("id", "") == waiting and d.hard_until > till)
	g.camp.fuel.tank = 20; on(Director.STAY + 130); d.tick(g); check("bekleyen zamanı dolunca gider", d.now.is_empty())
	var kept: Dictionary = JSON.parse_string(JSON.stringify(d.snapshot())); var e := Director.new(); e.restore(kept); check("kayıt sessizliği saklar", absf(e.hard_until - d.hard_until) < .01); e.free()
	d.restore(null); d.quiet_until = 0; d.tick(g); var before := clock(); g.rescue(); await wait(2)
	check("araç kurtarılınca da durur", absf(d.hard_until - (before + rest)) < 5)

	# 2 · The same save meets the same things at the same places.
	var runs := []
	for run in 2:
		d.restore({quiet = 0, history = ["su"], helped = 2}); g.day.day = 5; g.day.minutes = 400; g.camp.fuel.tank = 20; var list := []
		for k in 5:
			if not meet(d): break
			list.append([d.now.id, snappedf(d.now.x, .01), snappedf(d.now.z, .01), clock()]); on(Director.STAY + 130); d.tick(g)
		runs.append(list)
	check("aynı kayıt aynı olayları verir %s" % str(runs[0].map(func(r: Array) -> String: return r[0])), runs[0].size() == 5 and runs[0] == runs[1])
	check("giden ağaç yolda bir şey bırakmaz", g.camp.things.placed.filter(func(t: Dictionary) -> bool: return Things.kind(t) in ["trunk", "timber", "bough"] and Vector2(t.x, t.z).distance_to(Troubles.PINE) > 12).is_empty())

	# 3 · A tree across the road: it is there whether anybody comes or not, and the axe's work clears it.
	var l := road(d); check("yakında uygun yol var", not l.is_empty()); var crown: Vector2 = l[0]
	Director.cases = all.filter(func(c: Dictionary) -> bool: return c.id == "agac"); d.restore({quiet = 0}); g.day.day = 7; g.day.minutes = 400
	check("ağaç da rastlantıdır", meet(d) and d.kind() == "tree"); Director.cases = all
	var tree := Vector2(d.now.x, d.now.z); var lying: Array = d._timber(g, 5.0); var boughs: Array = d._timber(g, 7.0, true).filter(func(t: Dictionary) -> bool: return Things.kind(t) == "bough")
	check("gövde yolun üstünde yatar %d gövde %d dal" % [lying.size(), boughs.size()], lying.size() == 1 and Things.kind(lying[0]) == "trunk" and boughs.size() >= 4 and World.kind(tree.x, tree.y) in [0, 1, 2, 3])
	var across: float = absf(Vector2(cos(lying[0].yaw), -sin(lying[0].yaw)).dot(d.along())); check("yola dik yatar %.2f" % across, across < .2 and Vector2(lying[0].x - tree.x, lying[0].z - tree.y).length() < 2.5)
	check("konuşacak kimse yok, haritada adı var", g.camp.strangers.is_empty() and d.offer(g) == "" and d.title() == "Devrilen çam · Yolu kapattı")
	d.tick(g); check("kesilmeden yol açılmaz", not d.now.done)
	for b in boughs: g.camp.things.take(b)
	d.tick(g); check("dallar gitse de gövde yolda", not d.now.done)
	var logs := Things.logs(lying[0]); g.camp.things.take(lying[0]); for t in logs: g.camp.things.put(t)
	d.tick(g); check("tomruklar da yolu kapatır %d" % logs.size(), not d.now.done and logs.size() >= 2)
	var helped := d.helped; for t in logs: g.camp.things.take(t)
	d.tick(g); check("doğranınca yol açılır: " + said[0], d.now.done and d.helped == helped + 1 and said[0].begins_with("Yol açıldı"))
	check("vadi günlüğüne yazılır", g.freight.valley.minute < 0 or g.freight.valley.recent.any(func(r: Dictionary) -> bool: return r.text.begins_with("Yola devrilen")))
	on(40); d.tick(g); check("biten iş kapanır", d.now.is_empty())
	# Left alone it is the village that clears it: nothing stays on the road for ever.
	put(d, "agac", l); d._fell(g); check("yeniden devrilir", d._timber(g, 5.0).size() == 1); d.now.until = clock() + 10; on(30); d.tick(g)
	check("kimse gelmezse köylü kaldırır", d.now.is_empty() and g.camp.things.placed.filter(func(t: Dictionary) -> bool: return Things.kind(t) in ["trunk", "timber", "bough"] and Vector2(t.x, t.z).distance_to(Troubles.PINE) > 12).is_empty())

	# 4 · A neighbour's car in the mud: the winch line pulled taut brings it out.
	var f: Vector2 = l[1]; var out := Vector2(-f.y, f.x) * float(l[2]); var pit := crown + out * 6.5; stand_at(pit - out * 9.0, atan2(out.x, out.y)); await wait(30)
	put(d, "camur", l, 6.5); d.tick(g); await wait(3)
	check("araç ve sahibi oradadır", d.wreck != null and d.body != null and d.actor.visible and d.body.global_position.distance_to(Vector3(pit.x, World.height(pit.x, pit.y), pit.y)) < .6)
	check("sahibi yol tarafında durur", Vector2(d.stand().x, d.stand().z).distance_to(crown) < Vector2(d.at().x, d.at().z).distance_to(crown))
	d._sync(g); check("konuş", g.camp.strangers.size() == 1 and g.camp.strangers[0].e == "Konuş"); var money := g.freight.money
	d.talk(g); check("derdini anlatır: " + said[0], said[0].begins_with("Tekerler") and g.camp.strangers[0].e == "Dinle")
	d.talk(g); check("konuşmak aracı çıkarmaz", not d.now.done and g.freight.money == money)
	var hook := Winch.find(g.truck); check("vinç kancası aracı bulur", hook != Vector3.INF and hook.distance_to(d.body.global_position + Vector3.UP * .6) < 3.2)
	var start := d.at(); var w := g.winch; w.anchor = hook if hook != Vector3.INF else d.body.global_position + Vector3.UP * .6; w.length = 6; w.tension = Director.MIRE * .8
	for k in 120: d.step(g, 1.0 / 60)
	check("gevşek halat aracı oynatmaz", d.at() == start and not d.now.done)
	w.tension = 14000; var line := w.anchor
	for k in 60: d.step(g, 1.0 / 60)
	var came := Vector2(d.at().x - start.x, d.at().z - start.z); check("gergin halatla araç gelir %.2f m" % came.length(), came.length() > .3 and came.length() < Director.OUT and came.normalized().dot(-out) > .9 and not d.now.done)
	check("kanca araçla gelir", absf(Vector2(w.anchor.x - line.x, w.anchor.z - line.z).length() - came.length()) < .01 and d.body.global_position.distance_to(d.at()) < .4)
	kept = JSON.parse_string(JSON.stringify(d.snapshot())); check("kayıt çekileni saklar", absf(float(kept.now.pull) - d.now.pull) < .001 and kept.now.has("dir"))
	w.anchor = Vector3(start.x + 40, start.y, start.z); for k in 60: d.step(g, 1.0 / 60)
	check("başka yere takılı halat aracı çekmez", absf(Vector2(d.at().x - start.x, d.at().z - start.z).length() - came.length()) < .001)
	w.anchor = d.body.global_position + Vector3.UP * .6; helped = d.helped
	for k in 900:
		if d.now.get("done", false): break
		d.step(g, 1.0 / 60)
	check("çekilince çamurdan çıkar: " + said[0], d.now.done and d.helped == helped + 1 and g.freight.money == money + 260 and said[0].begins_with("Çıktı"))
	on(40); d.tick(g); check("araç oyuncunun gözü önünde kaybolmaz", not d.now.is_empty() and d.wreck != null)
	stand_at(pit - out * 120.0); await wait(3); d.tick(g); check("uzaklaşınca gider, halat bırakılır", d.now.is_empty() and d.wreck == null and not w.attached())

	# With the real winch and the real truck: hooked, brakes on, reeling in. The line goes taut and the car comes out.
	stand_at(pit - out * 9.0, atan2(out.x, out.y)); await wait(30); put(d, "camur", l, 6.5); d.tick(g); await wait(3); money = g.freight.money
	check("vinç araca takılır", w.attach(g.truck) and w.anchor.distance_to(d.body.global_position + Vector3.UP * .6) < 3.2); g.truck.handbrake = true; g.held = {reel = true, brake = 1.0}; var peak := 0.0; var frames := 0
	for k in 2400:
		if d.now.get("done", false): break
		await get_tree().physics_frame; peak = maxf(peak, w.tension); frames += 1
	var slid := Vector2(g.truck.global_position.x, g.truck.global_position.z).distance_to(pit - out * 9.0)
	print("vinç: %.1f sn · en çok %.1f kN · araç %.2f m geldi · kamyon %.2f m kaydı" % [frames / 60.0, peak / 1000, float(d.now.get("pull", 0.0)), slid])
	check("gerçek vinçle araç çamurdan çıkar", d.now.get("done", false) and g.freight.money == money + 260 and frames > 240 and frames < 1500 and slid < 2.5 and peak < 8000)
	g.held = {}; w.release(); g.truck.handbrake = false; stand_at(pit - out * 120.0); await wait(3); on(40); d.tick(g)

	# 5 · A flock crossing: whoever waits is thanked, whoever drives through is not.
	var sheep := g.herds.all.size(); stand_at(crown + f * 60.0, atan2(-f.x, -f.y)); await wait(3)
	put(d, "suru", l); d.tick(g)
	check("yedi koyun çobanın yanında otlar", d.flock.size() == Director.FLOCK and g.herds.all.size() == sheep + Director.FLOCK and d.flock.all(func(b: Herds.Beast) -> bool: return (b.at - crown).dot(out) > Director.LANE - .1 and b.to == -1))
	check("koyunlara yer ayrılmış", g.herds.sets.sheep.multimesh.instance_count >= sheep + Director.FLOCK or g.herds.sets.sheep.multimesh.instance_count >= Director.FLOCK + 1)
	check("çoban kendi yakasında", (Vector2(d.stand().x, d.stand().z) - crown).dot(out) > 4)
	d.tick(g); check("oyuncu yaklaşınca yürümeye başlarlar", d.now.has("go"))
	var took := 0
	for k in 400:
		if d.now.get("done", false): break
		d.tick(g); took += 1
		for b in d.flock: for i in 10: g.herds.one(b, .1, [])
	check("sürü geçer, bekleyene teşekkür edilir (%d sn): %s" % [took, said[0]], d.now.done and not d.now.get("scared", false) and said[0].begins_with("Sağ ol") and took > 15 and took < 120)
	check("hepsi karşıda, geri dönmez", d.flock.all(func(b: Herds.Beast) -> bool: return (b.at - crown).dot(out) < 0 and b.spots.all(func(p: Vector2) -> bool: return (p - crown).dot(out) < -4)))
	check("söylenti haritaya işaret koyar ya da para verir", g.mark != Vector3.INF or g.freight.money > money + 260)
	stand_at(crown + f * 200.0); await wait(3); on(40); d.tick(g); check("sürü de gider", d.now.is_empty() and g.herds.all.size() == sheep and d.flock.is_empty())
	# Driving through them: no thanks, a line in the diary.
	stand_at(crown + f * 15.0, atan2(-f.x, -f.y)); await wait(3); put(d, "suru", l); d.tick(g); d.tick(g); helped = d.helped; said[0] = ""
	g.truck.linear_velocity = Vector3(-f.x, 0, -f.y) * 9.0; d.tick(g); check("hızla girilince ürkerler: " + said[0], d.now.get("scared", false) and said[0].contains("ürktü"))
	stand_at(crown + f * 15.0, atan2(-f.x, -f.y))
	for k in 400:
		if d.now.get("done", false): break
		d.tick(g)
		for b in d.flock: for i in 10: g.herds.one(b, .1, [])
	check("ürken sürü için teşekkür yok", d.now.done and d.helped == helped and (g.freight.valley.minute < 0 or g.freight.valley.recent.any(func(r: Dictionary) -> bool: return r.text.contains("zor topladı"))))
	check("sürü hâlâ orada", g.herds.all.size() == sheep + Director.FLOCK)
	d.restore(null); check("sıfırlanınca hiçbir şey kalmaz", d.wreck == null and d.flock.is_empty() and g.herds.all.size() == sheep)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
