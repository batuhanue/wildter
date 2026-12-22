extends Node
## How much the camera feels on real ground: godot --headless --path godot --fixed-fps 60 res://tests/kick_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func run(what: String, frames: int) -> Array:
	var most := 0.0; var sum := 0.0; var rough := 0.0; var air := 0.0; var land := 0.0; var dip := 0.0
	for i in frames:
		await get_tree().physics_frame; var k := g.kick; var a := k.trauma * k.trauma; most = maxf(most, a); sum += rad_to_deg(absf(k.roll) + absf(k.pitch)); rough = maxf(rough, k.rough); air = maxf(air, k.air); land = maxf(land, k.landed); dip = minf(dip, k.dip)
	print("%s: %.1f m/s, darbe en çok %.2f, ortalama açı %.2f°, pürüz %.1f, hava %.2f s, iniş %.1f, çökme %.2f m" % [what, g.truck.speed, most, sum / frames, rough, air, land, dip]); return [most, sum / frames, air, dip]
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
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
