extends Node
## Every other vehicle inside the game itself: it is put on, stands, is left and entered by its own door, its bonnet, boot,
## tank and jack points are within reach, its own voice runs, and a camper's roof goes up, sleeps one and folds before it
## drives. CARS="07 25" for some of them. godot --headless --path godot res://tests/car_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
## On foot at a point of the vehicle's own frame, looking at another: what is offered there.
func offered(from: Vector3, to: Vector3) -> Dictionary:
	var t := g.truck.global_transform; var p := t * from; var q := t * to; g.walker.free(); g.walker = null; g.stand(Vector3(p.x, World.height(p.x, p.z) + .05, p.z), 0); await wait(2); var e := g.walker.eye(); var d := q - e
	return c.target(e, atan2(d.x, d.z), atan2(d.y, Vector2(d.x, d.z).length()))

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var ids: Array = Array(OS.get_environment("CARS").split(" ", false)); if ids.is_empty(): ids = Cars.table().keys()
	var spot := Vector3(31, World.height(31, 9), 9); var heard := {}
	for id: String in ids:
		var k := "%s %s: " % [id, Cars.title(id)]; if g.walker: g.leave_walk()
		g.drive(id); g.reset(spot, -.33); g.phase = "RUNNING"; g.truck.handbrake = true; await wait(50); var s: Dictionary = Cars.of(id).spots; var up := g.truck.global_basis.y
		check(k + "ayakta %.2f %.2f %s" % [up.y, g.truck.linear_velocity.length(), g.truck.position], up.y > .97 and g.truck.linear_velocity.length() < .15 and g.view.car == id); check(k + "sesi", not g.sound.motor.players.is_empty() and g.sound.voice == id); heard[(g.sound.motor.clips["on_%04d" % int(g.sound.motor.rows[2])] as AudioStreamWAV).data.hex_encode().md5_text()] = true
		g.toggle_seat(); await wait(3); check(k + "inilir", g.walker != null); if not g.walker: continue
		check(k + "geri binilir", g.near_truck()); var front: float = s.ends[0]; var back: float = s.ends[1]; var side: float = Cars.at.side.x
		var a: Dictionary = await offered(Vector3(.2, 0, front + .75), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.hood)); check(k + "kaput %s" % a.get("kind", "-"), a.get("kind", "") == "hood")
		a = await offered(Vector3(0, 0, back - .8), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.trunk)); check(k + "bagaj %s" % a.get("kind", "-"), a.get("kind", "") == "trunk")
		var b := Cars.at.board as Vector3; a = await offered(Vector3(b.x * .6, 0, back - .9) if absf(b.x) < side else Vector3(b.x - 1.0, 0, b.z), g.truck.global_transform.affine_inverse() * c.spot(b)); check(k + "levha %s" % a.get("kind", "-"), a.get("kind", "") == "boards")
		# A van or a camper is slept in: asked at either flank, the eye goes inside, between the walls and under the roof.
		if Cars.at.berth != Vector3.ZERO:
			for e in [-1, 1]:
				var bp := Vector3(e * (side + .05), Cars.at.berth.y + .75, Cars.at.berth.z); a = await offered(Vector3(e * (side + 1.1), 0, Cars.at.berth.z), bp); check(k + "yatak %d %s" % [e, a.get("kind", "-")], a.get("kind", "") == "berth" and a.e == "İçeri gir")
			g.aim = a; g.act(); await wait(3); var inv := g.truck.global_transform.affine_inverse(); var le := inv * g.walker.eye(); var roof: float = s.high
			check(k + "içeride oturur %s tavan %.2f" % [le, roof], c.den.get("id", "") == "berth" and absf(le.x) < s.wide - .25 and le.y < roof - .12 and le.y > Cars.at.berth.y + .5 and le.z < front - 1.0 and le.z > back + .3)
			var head := atan2(g.truck.global_basis.z.x, g.truck.global_basis.z.z); var ai: Vector3 = Cars.at.aisle; g.yaw = head + PI / 2; g.pitch = 0
			g._aim(); check(k + "yatağın düğmeleri", g.aim.get("kind", "") == "den" and g.aim.e == "Uyu" and g.aim.name == Cars.at.cabin)
			# Inside, the stick moves one along the aisle and no further, and does not put one out.
			g.walker.forward = 1.0; g.walker.step(.016); g.walker.forward = 0.0; check(k + "kol dışarı atmaz", g.walker.seat != Vector3.INF and g.walker.bound)
			c.shift(g.truck.global_basis.z, 9.0); le = inv * c.enter(c.den, false); check(k + "koridorun önü %.2f" % le.z, absf(le.z - ai.z) < .02 and le.z < s.eye[2] - .1)
			c.shift(-g.truck.global_basis.z, 9.0); le = inv * c.enter(c.den, false); check(k + "koridorun arkası %.2f" % le.z, absf(le.z - ai.y) < .02 and le.z > back + .15 and ai.z - ai.y > .5)
			c.shift(g.truck.global_basis.x, 9.0); le = inv * c.enter(c.den, false); check(k + "koridorun yanı %.2f" % le.x, absf(le.x) <= ai.x + .01 and ai.x < side - .4)
			check(k + "lamba tavanın altında %.2f" % Cars.at.lamp.y, Cars.at.lamp.y < roof - .05 and Cars.at.lamp.y > Cars.at.berth.y + .76)
			# What is looked at is what the button does: the bulb overhead, the tailgate behind, the radio in front.
			g.pitch = .9; g._aim(); check(k + "tavana bakınca lamba", g.aim.get("does", "") == "lamp" and g.aim.e == "Yak"); g.act(); g._aim(); check(k + "lamba yanar", c.cabin_lit and g.aim.e == "Söndür"); g.act(); check(k + "lamba söner", not c.cabin_lit)
			g.pitch = 0; g.yaw = head + PI; g._aim()
			if Cars.at.shut: check(k + "arkaya bakınca kapak", g.aim.get("does", "") == "tail" and g.aim.e == "Aç"); g.act(); check(k + "kapak açılır", c.trunk_open and c.den.get("id", "") == "berth"); g._aim(); g.act(); check(k + "kapak kapanır", not c.trunk_open)
			g.yaw = head; g._aim(); check(k + "öne bakınca radyo", g.aim.get("does", "") == "radio"); g.yaw = head + PI / 2; g._aim(); check(k + "yana bakınca uyku", g.aim.e == "Uyu" and not g.aim.has("does"))
			g.walker.seat = c.enter(c.den, true); await wait(2); le = inv * g.walker.eye(); check(k + "içeride uzanır %s" % le, c.lying and le.y > Cars.at.berth.y + .15 and le.y < roof - .3)
			var t0 := g.day.day * 1440 + g.day.minutes; c.needs.energy = 20; c.sleep(g.day, c.den, 7); check(k + "içeride uyur", c.needs.energy > 25 and g.day.day * 1440 + g.day.minutes > t0)
			g.walker.seat = Vector3.INF; await wait(3); check(k + "dışarı çıkar", c.den.is_empty())
		else: check(k + "yatak yok", not "berth" in Cars.of(id))
		if Cars.at.roost == Vector3.ZERO: check(k + "kamp yok", not "camp" in Cars.of(id)); continue
		for e in [-1, 1]:
			a = await offered(Vector3(e * (side + 1.0), 0, Cars.at.roost.z), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.roost * Vector3(e, 1, 1))); check(k + "çatı %d %s" % [e, a.get("kind", "-")], a.get("kind", "") == "roost" and a.e == "Aç")
		check(k + "yolda kapalı", g.tent == 0 and g.view.camp == 0); g.aim = a; g.act(); await wait(150); check(k + "açıldı", c.pitched and g.tent == 1 and g.view.camp == 1); var was := g.day.day * 1440 + g.day.minutes
		g.aim = c.target(g.walker.eye(), g.yaw, g.pitch); a = await offered(Vector3(side + 1.0, 0, Cars.at.roost.z), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.roost)); check(k + "çık " + str(a.get("e", "")), a.get("e", "") == "Çık" and a.x == "Topla")
		# Up the ladder: the eye sits in the doorway over the flank, lies inside over the roof, and sleeps from there.
		g.aim = a; g.act(); await wait(3); var inv := g.truck.global_transform.affine_inverse(); var le := inv * g.walker.eye(); var base: float = Cars.at.roost.y
		check(k + "çadırda oturur %s" % le, c.den.get("id", "") == "roost" and g.walker.seat != Vector3.INF and le.y > base + .2 and le.y < base + .9 and absf(le.x) > side + .1 and absf(le.x) < side + .45)
		g._aim(); check(k + "çadırın düğmeleri", g.aim.get("kind", "") == "den" and g.aim.e == "Uyu" and g.aim.x == "Uzan" and g.aim.name == Cars.at.bed)
		g.walker.seat = c.enter(c.den, true); await wait(2); le = inv * g.walker.eye(); check(k + "çadırda uzanır %s" % le, c.lying and absf(le.x) < .2 and le.y > base - .05 and le.y < base + .45)
		c.needs.energy = 20; c.sleep(g.day, c.den, 7); check(k + "dinlendi", c.needs.energy > 25 and g.day.day * 1440 + g.day.minutes > was)
		g.walker.seat = Vector3.INF; await wait(3); check(k + "iner", c.den.is_empty())
		g.leave_walk(); await wait(150); check(k + "binince toplanır", not c.pitched and g.tent == 0 and g.view.camp == 0)
	if ids.size() == Cars.table().size(): check("elli ayrı ses %d" % heard.size(), heard.size() == 50)
	print("araçlar: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
