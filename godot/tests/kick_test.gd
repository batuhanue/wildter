extends Node
## How much the camera feels on real ground: godot --headless --path godot --fixed-fps 60 res://tests/kick_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func run(what: String, frames: int) -> Array:
	var most := 0.0; var sum := 0.0; var rough := 0.0; var air := 0.0; var land := 0.0; var dip := 0.0
	for i in frames:
		await get_tree().physics_frame; var k := g.kick; var a := k.trauma * k.trauma; most = maxf(most, a); sum += rad_to_deg(absf(k.roll) + absf(k.pitch)); rough = maxf(rough, k.rough); air = maxf(air, k.air); land = maxf(land, k.landed); dip = minf(dip, k.s[1])
	print("%s: %.1f m/s, darbe en çok %.2f, ortalama açı %.2f°, pürüz %.1f, hava %.2f s, iniş %.1f, çökme %.2f m" % [what, g.truck.speed, most, sum / frames, rough, air, land, dip]); return [most, sum / frames, air, dip]
func fly(c: Array) -> void:
	g.reset(c[1], c[2]); g.phase = "RUNNING"; for i in 90: await get_tree().physics_frame
	var way: Vector3 = Vector3(sin(c[2]), 0, cos(c[2])) * c[4] + Vector3(0, c[3], 0); for b in [g.truck] + g.truck.axles: b.linear_velocity = way
	for i in 4: g.truck.lab.w[i] = c[4] / .43
	var most := 0.0; var lean := 0.0; var after := 0.0; g.held.gas = .2
	for i in 130:
		await get_tree().physics_frame; most = maxf(most, rad_to_deg(g.truck.global_basis.y.angle_to(Vector3.UP))); lean = maxf(lean, g.kick.dive)
		if g.truck.impact.air == 0 and i > 40 and g.truck.impact.hits: after = g.kick.dive
	# A meadow has hummocks: one side may come up over them (47 degrees with the physics of 3.0.1 too), but it must come down on its wheels.
	var end := most
	if c[0] == "çayır":
		for i in 110: await get_tree().physics_frame; most = maxf(most, rad_to_deg(g.truck.global_basis.y.angle_to(Vector3.UP)))
		end = rad_to_deg(g.truck.global_basis.y.angle_to(Vector3.UP))
	g.held.clear(); var i := g.truck.impact; print("%s: %d m uçuş, iniş %.1f m/s, eğim en çok %.0f°, kamera %.0f° → %.0f°" % [c[0], i.metres, i.force, most, rad_to_deg(lean), rad_to_deg(after)])
	check("%s inişinde devrilmez %.0f, sonunda %.0f" % [c[0], most, end], end < 20 and most < 70 if c[0] == "çayır" else most < 40); check("%s kamera uçuşa yatar %.2f" % [c[0], lean], lean > .15 and absf(after) < .06)
func _ready() -> void:
	Prefs.file = ConfigFile.new(); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game
	for i in 5: await get_tree().physics_frame
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g.reset(Vector3(NAN, 0, 0)); g.phase = "RUNNING"; g.truck.handbrake = true; await run("oturma", 90); var a: Array = await run("dururken", 120); check("dururken kıpırdamaz %s" % [a], a[0] < .01 and a[1] < .02)
	g.truck.handbrake = false; g.reset(Vector3(-17.3, 0, -93)); g.phase = "RUNNING"; await run("oturma", 60); g.held.gas = 1.0; a = await run("asfalt", 420); check("asfaltta sakin %s" % [a], a[1] < .35); g.held.clear()
	g.reset(Vector3(60, 0, -40), 1.2); g.phase = "RUNNING"; await run("oturma", 60); g.held.gas = 1.0; a = await run("arazi", 300); g.held.clear()
	for h in [.6, 1.5, 3.0]:
		g.reset(Vector3(-17.3, 0, -93)); g.phase = "RUNNING"; for i in 60: await get_tree().physics_frame
		for b in [g.truck] + g.truck.axles: b.global_position.y += h; b.linear_velocity = Vector3(0, 0, 9)
		g.kick.reset()
		a = await run("%.1f m düşüş" % h, 120); check("iniş hissedilir %s" % [a], a[2] > .15 and a[3] < -.02)
	# The same flights as tests/landing.test.mjs: a level road must not roll the truck, and the camera leans and comes back.
	for c in [["yol", Vector3(-17.3, 0, -93), 0.0, 7.0, 20.0], ["yol geri", Vector3(-17.3, 0, -60), PI, 7.0, 20.0], ["çayır", Vector3(-70, 0, -290), 1.2, 6.0, 18.0]]:
		await fly(c)
	var solid := StaticBody3D.new(); var form := CollisionShape3D.new(); form.shape = BoxShape3D.new(); form.shape.size = Vector3(8, 3, .6); solid.add_child(form); add_child(solid); solid.collision_layer = 1
	g.reset(Vector3(-17.3, 0, -93)); g.phase = "RUNNING"; for i in 90: await get_tree().physics_frame
	solid.global_position = g.truck.global_position + Vector3(0, .8, 12); for b in [g.truck] + g.truck.axles: b.linear_velocity = Vector3(0, 0, 16)
	var before := g.truck.impact.hits; var ahead := 0.0
	for i in 90: await get_tree().physics_frame; ahead = maxf(ahead, g.kick.s[2])
	var cr := g.truck.impact.crash; print("duvar: ", cr, " kamera ileri %.2f m" % ahead); check("duvar darbesi ölçülür %s" % [cr], g.truck.impact.hits > before and cr.dv > 8 and cr.from.z > .8 and ahead > .25 and ahead < .9)
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
