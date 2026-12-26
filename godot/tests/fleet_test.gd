extends Node3D
## Every one of the fifty other vehicles on the same flat ground, side by side: how it stands, pulls away, runs, stops, turns and
## leans, against what its papers say. FLEET="07 21" for some of them, SAY=1 for the table:
## godot --headless --path godot --fixed-fps 60 res://tests/fleet_test.tscn
var bad := 0; var n := 0; var run: Array[Dictionary] = []; var k := 0; var said := OS.get_environment("SAY") != ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)

func _ready() -> void:
	World.surface.fill(0); var b := StaticBody3D.new(); var c := CollisionShape3D.new(); var s := BoxShape3D.new(); s.size = Vector3(9000, 2, 9000); c.shape = s; b.add_child(c); b.position.y = -1; add_child(b)
	var ids: Array = Array(OS.get_environment("FLEET").split(" ", false)); if ids.is_empty(): ids = Cars.table().keys()
	for i in ids.size():
		var t := Truck.new(); add_child(t); t.fit(ids[i]); t.place(Transform3D(Basis(), Vector3((i - ids.size() * .5) * 70, t.radius + .45, 0)))
		run.append({id = ids[i], t = t, c = Cars.of(ids[i]), k = "%s %s" % [ids[i], Cars.title(ids[i])], part = "stand", from = 0, lean = 0.0, gears = {}, best = 0.0, t100 = 0.0, wob = 0.0, far = 0.0})

func _physics_process(_d: float) -> void:
	k += 1; var busy := false
	for r in run: if r.part != "done": busy = true; _one(r); r.t.feel(); r.t.drive()
	if busy and k < 60 * 110: return
	for r in run:
		if r.part != "done": check("%s bitmedi (%s)" % [r.k, r.part], false)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0); set_physics_process(false)

func _next(r: Dictionary, what: String) -> void: r.part = what; r.from = k
func _one(r: Dictionary) -> void:
	var t: Truck = r.t; var c: Dictionary = r.c; var s: float = (k - r.from) / 60.0; var v := absf(t.speed) * 3.6; t.throttle = 0; t.brake_in = 0; t.steer_in = 0; var up := t.global_basis.y
	match r.part:
		"stand":
			if s > 2.0: r.wob = maxf(r.wob, t.linear_velocity.length() + t.angular_velocity.length())
			if s > 3:
				var y := 0.0; for h in t.hubs(t.global_transform, t.axles.map(func(a: Node3D) -> Transform3D: return a.global_transform)): y = maxf(y, absf(h.origin.y + .43 - .034 * c.R / .43));
				r.sit = y; check("%s tekerleri modelde (%.3f)" % [r.k, y], y < .035); check("%s durunca kıpırdamaz (%.3f)" % [r.k, r.wob], r.wob < .03); check("%s ağırlığı tekerlerde" % r.k, absf((t.load_[0] + t.load_[1] + t.load_[2] + t.load_[3]) / 9.81 - c.kg) < c.kg * .06); r.z = t.position.z; _next(r, "pull")
		"pull":
			t.throttle = 1; t.steer_in = clampf(-t.global_basis.z.x * 2, -.3, .3); r.best = maxf(r.best, v); r.gears[t.box.gear] = true
			if v > 60 and not r.has("t60"): r.t60 = s
			if v > 100 and not r.has("t100_"): r.t100_ = s; r.t100 = s
			if s > 4 and int(s * 60) % 240 == 0: # it has stopped gaining
				if v - r.get("was", 0.0) < 1.6 or s > 47: r.top = v; r.zs = s; _next(r, "ease")
				r.was = v
		"ease":
			t.brake_in = .25; t.steer_in = clampf(-t.global_basis.z.x * 2, -.3, .3)
			if v < 80: r.p0 = t.position; r.v0 = t.speed; _next(r, "stop")
		"stop":
			t.brake_in = 1; t.steer_in = 0.0
			if v < 1.5: r.stop = t.position.distance_to(r.p0) * pow(22.222 / r.v0, 2); r.askew = rad_to_deg(absf(atan2(t.global_basis.z.x, t.global_basis.z.z))); _next(r, "round"); r.x = [INF, -INF, INF, -INF]
		"round":
			t.steer_in = 1; t.throttle = clampf((2.2 - t.speed) * .4, 0, .6); t.brake_in = clampf((t.speed - 2.6) * .5, 0, .4)
			if s > 6: var p := t.global_transform * Vector3(-c.track[0], 0, c.half); r.x = [minf(r.x[0], p.x), maxf(r.x[1], p.x), minf(r.x[2], p.z), maxf(r.x[3], p.z)]
			if s > 23: r.circle = (r.x[1] - r.x[0] + r.x[3] - r.x[2]) / 2; _next(r, "weave")
		"weave": # sharp left and right at sixty: it may lean and slide, but it stays on its wheels
			if s < 7: t.throttle = clampf((17 - t.speed) * .4, 0, 1)
			else: t.throttle = .2; t.steer_in = signf(sin((s - 7) * 3.2))
			if s > 7: r.lean = maxf(r.lean, rad_to_deg(acos(clampf(up.y, -1, 1))))
			if up.y < .5: check("%s devrildi" % r.k, false); _done(r)
			if s > 14: _done(r)

func _done(r: Dictionary) -> void:
	var c: Dictionary = r.c; r.part = "done"; r.t.running = false; var kw: float = c.hp / (c.kg / 1000.0)
	if said: print("%s | sit %.3f | 0-60 %5.1f 0-100 %5.1f top %5.1f (%d) g%s | 80-0 %5.1f m yaw %4.1f | circle %5.1f | lean %4.1f | %d hp/t %s %s" % [r.k.rpad(28), r.sit, r.get("t60", -1.0), r.t100, r.top, r.zs, r.gears.keys(), r.stop, r.askew, r.circle, r.lean, kw, c.shift, c.drive])
	check("%s hızlanır" % r.k, r.has("t60") and r.t60 < 24); check("%s tüm vitesleri dener %s" % [r.k, r.gears.keys()], c.shift == "CVT" or r.gears.size() >= mini(c.box.size(), 6) - 1)
	check("%s durur %.1f m" % [r.k, r.stop], r.stop > 22 and r.stop < 48); check("%s frende savrulmaz %.1f" % [r.k, r.askew], r.askew < 14); check("%s dönüş çemberi %.1f" % [r.k, r.circle], absf(r.circle - c.circle) < 1.3)
