extends Node
## The Wildter: its pieces, every part where the physics says, the bonnet, the tailgate, the dials and the load on the roof.
## godot --headless --path godot --fixed-fps 60 res://tests/truck_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var v: TruckView
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().process_frame
## Where the shader puts a point that belongs to a part.
func put(id: String, p: Vector3) -> Vector3: var i: int = v.bone[id] * 3; var q := Vector4(p.x, p.y, p.z, 1); return Vector3(v.rows[i].dot(q), v.rows[i + 1].dot(q), v.rows[i + 2].dot(q))
func face(p: Vector3) -> void: var d := p - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length())
func stand(p: Vector3) -> void: p.y = World.height(p.x, p.z) + .05; g.stand(p, 0)

func _ready() -> void:
	var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; v = g.view; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	# The pieces: few of them, and each point names a part that exists.
	check("dört yakın, iki uzak parça", v.fine.size() == 4 and v.far.size() == 2 and v.mats.size() == 3)
	var tris := 0; var bones := {}
	for id in v.data.meshes:
		var a: Array = v.data.meshes[id].surface_get_arrays(0); if not id.begins_with("far"): tris += a[Mesh.ARRAY_INDEX].size() / 3
		var d: PackedByteArray = a[Mesh.ARRAY_CUSTOM0]; var top := 0; for i in d.size() / 4: top = maxi(top, d[i * 4 + 3]); bones[d[i * 4 + 3]] = true
		check("%s parçaları" % id, top < v.data.bones.size() and a[Mesh.ARRAY_TEX_UV].find(Vector2(NAN, 0)) < 0)
		var sound := true; for u: Vector2 in a[Mesh.ARRAY_TEX_UV]: sound = sound and is_finite(u.x) and is_finite(u.y)
		check("%s ağırlıkları" % id, sound)
	check("üçgen %d" % tris, tris < 270000); check("her parça kullanılıyor %d" % bones.size(), bones.size() == Array(v.data.bones).filter(func(b: String) -> bool: return not (b.begins_with("link") and b.length() == 5 and b[4] in "0123") and b not in ["knuckle2", "knuckle3", "tent", "poptop", "awning", "poles"]).size()); check("satır yeri", v.rows.size() >= v.data.bones.size() * 3)
	# The places other scripts reach for are the model's own.
	check("stepne yeri", Spare.HOME.is_equal_approx(v.data.spare) or Spare.HOME.distance_to(v.data.spare) < .02); check("depo ağzı", Fuel.FILLER.distance_to(v.data.filler) < .01); check("bidon rafı", Fuel.SHELF.distance_to(v.data.can) < .01)
	# Wheels, axles and springs stand where the physics has them (as drawn between two of its steps, tyres pressed).
	await wait(60); var t: Transform3D = g.drawn[0]; var hubs: Array = g.truck.hubs(t, [g.drawn[1], g.drawn[2]]); check("çizilen fizikle aynı", t.origin.distance_to(g.truck.global_position) < .01 and g.drawn[1].origin.distance_to(g.truck.axles[0].global_position) < .05)
	for i in 4: var at := put("hub%d" % i, v.data.rig["hub%d" % i].at); check("teker %d %s" % [i, at - hubs[i].origin], at.distance_to(hubs[i].origin) < .03)
	for j in 2: var id := "axleF" if j == 0 else "axleR"; var at := put(id, v.data.rig[id].at); var real: Vector3 = t.affine_inverse() * g.drawn[j + 1].origin; check("aks %d %s" % [j, at - real], at.distance_to(real) < .03)
	# At the wheel: it turns with the hands, the needles follow.
	var rim: Vector3 = v.data.rig.steering.at + Vector3(0, .2, 0); g.truck.handwheel = 1.0; v.pose(g.cam.position, hubs, true, 0, 0, 1.0); check("direksiyon döner", put("steering", rim).distance_to(rim) > .1)
	var d := {speed = 20.0, rpm = 2500.0, fuel = .5, warm = 1.0, gear = 2, low = 1.0, gas = 1.0, brake = 0.0, clutch = 0.0, head = 0.0, wet = 0.0, running = true, key = true, night = 0.0, open = false}
	for i in 200: v.tell(d, 1.0 / 60)
	check("hız ibresi", absf(v.now.speed - 72.0 / 160) < .01); check("devir ibresi", absf(v.now.rpm - .5) < .01); check("yakıt ibresi", absf(v.now.fuel - .5) < .02); check("silecek kuruda durur", v.now.wipe == 0.0)
	d.wet = .8; for i in 20: v.tell(d, 1.0 / 60)
	check("silecek yağmurda", v.now.wipe > 0); d.wet = 0.0; for i in 120: v.tell(d, 1.0 / 60)
	check("silecek yerine döner", v.now.wipe == 0.0)
	# On foot: the bonnet opens and shuts, and shuts by itself when the driver gets in.
	g.leave_walk(); stand(c.beside(0, 2.75)); await wait(20); face(c.beside(0, 1.72) + Vector3(0, .34, 0)); await wait(8); check("kaput hedefi %s" % [g.aim], g.aim.get("kind") == "hood" and g.aim.e == "Aç")
	g.act(); check("kaput açılıyor", c.hood_open); await wait(90); check("kaput açık %.2f" % v.hood, v.hood > .8); var tip: Vector3 = put("hood", Vector3(0, .45, 1.7)); check("burnu yukarıda %s" % tip, tip.y > 1.0)
	face(c.beside(0, 1.72) + Vector3(0, .34, 0)); await wait(8); check("kapat", g.aim.get("e") == "Kapat"); g.leave_walk(); check("binince kapanır", not c.hood_open); await wait(90); check("kaput kapalı", v.hood == 0.0)
	# The tailgate takes the spare along; the glass goes up after it.
	v.pose(g.cam.position, hubs, false, 0, 1.75); var home := Spare.HOME; check("stepne kapakla gider", put("spare", home).distance_to(put("gate", home)) < .001 and put("spare", home).distance_to(home) > .5); check("cam yukarı", put("hatch", Vector3(0, .6, -1.97)).y > .85)
	# The load on the rack makes room for freight.
	v.cargo = false; v.pose(g.cam.position, hubs); check("yük kalkar", put("cargo", Vector3(1, 1, 1)) == Vector3.ZERO); v.cargo = true; v.uncapped = true; v.pose(g.cam.position, hubs); check("kapak çıkar", put("cap", Vector3.ONE) == Vector3.ZERO)
	# Far off only the light one is drawn; near by it still throws the shadow.
	v.level(false); check("uzak", not v.fine.body.visible and v.shade.visible and v.shade.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_ON); v.level(true); check("yakın", v.fine.body.visible and v.shade.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
