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
		check(k + "ayakta %.2f %.2f %s" % [up.y, g.truck.linear_velocity.length(), g.truck.position], up.y > .97 and g.truck.linear_velocity.length() < .15 and g.view.car == id); check(k + "sesi", g.sound.live.keys().any(func(x: String) -> bool: return x.begins_with("off_") or x.begins_with("on_")) and (g.sound.engine.size() >= 16) == (Cars.of(id).voice[0] != "")); heard[Cars.of(id).voice[0]] = true
		g.toggle_seat(); await wait(3); check(k + "inilir", g.walker != null); if not g.walker: continue
		check(k + "geri binilir", g.near_truck()); var front: float = s.ends[0]; var back: float = s.ends[1]; var side: float = Cars.at.side.x
		var a: Dictionary = await offered(Vector3(.2, 0, front + .75), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.hood)); check(k + "kaput %s" % a.get("kind", "-"), a.get("kind", "") == "hood")
		a = await offered(Vector3(0, 0, back - .8), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.trunk)); check(k + "bagaj %s" % a.get("kind", "-"), a.get("kind", "") == "trunk")
		var b := Cars.at.board as Vector3; a = await offered(Vector3(b.x * .6, 0, back - .9) if absf(b.x) < side else Vector3(b.x - 1.0, 0, b.z), g.truck.global_transform.affine_inverse() * c.spot(b)); check(k + "levha %s" % a.get("kind", "-"), a.get("kind", "") == "boards")
		if Cars.at.roost == Vector3.ZERO: check(k + "kamp yok", not "camp" in Cars.of(id)); continue
		for e in [-1, 1]:
			a = await offered(Vector3(e * (side + 1.0), 0, Cars.at.roost.z), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.roost * Vector3(e, 1, 1))); check(k + "çatı %d %s" % [e, a.get("kind", "-")], a.get("kind", "") == "roost" and a.e == "Aç")
		check(k + "yolda kapalı", g.tent == 0 and g.view.camp == 0); g.aim = a; g.act(); await wait(150); check(k + "açıldı", c.pitched and g.tent == 1 and g.view.camp == 1); var was := g.day.day * 1440 + g.day.minutes
		g.aim = c.target(g.walker.eye(), g.yaw, g.pitch); a = await offered(Vector3(side + 1.0, 0, Cars.at.roost.z), g.truck.global_transform.affine_inverse() * c.spot(Cars.at.roost)); check(k + "uyu " + str(a.get("e", "")), a.get("e", "") == "Uyu" and a.x == "Topla")
		c.needs.energy = 20; c.sleep(g.day, {id = "camper", x = g.truck.position.x, y = 0, z = g.truck.position.z, yaw = 0.0}, 7); check(k + "dinlendi", c.needs.energy > 25 and g.day.day * 1440 + g.day.minutes > was)
		g.leave_walk(); await wait(150); check(k + "binince toplanır", not c.pitched and g.tent == 0 and g.view.camp == 0)
	if ids.size() == Cars.table().size(): check("on altı ses %d" % heard.size(), heard.size() == 16)
	print("araçlar: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
