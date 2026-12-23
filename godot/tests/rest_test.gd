extends Node3D
## A parked truck comes to rest, costs next to nothing, and wakes for whatever touches or changes it.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func wait(k: int) -> void: for i in k: await get_tree().physics_frame
func each(f: Callable) -> float:
	var a := Time.get_ticks_usec(); for i in 60: f.call()
	return (Time.get_ticks_usec() - a) / 60000.0
## Processor seconds this program has used so far (Linux).
func used() -> float:
	var f := FileAccess.open("/proc/self/stat", FileAccess.READ)
	if not f: return 0.0
	var s := f.get_line().get_slice(")", 1).split(" ", false); return (int(s[11]) + int(s[12])) / 100.0
func calm(t: Truck, most := 900) -> int:
	for i in most: await get_tree().physics_frame; if t.asleep: return i
	return -1
## How far it goes and how fast it gets in the next ticks.
func stir(t: Truck, k: int) -> Array:
	var p := t.global_position; var far := 0.0; var fast := 0.0
	for i in k: await get_tree().physics_frame; far = maxf(far, t.global_position.distance_to(p)); fast = maxf(fast, t.linear_velocity.length())
	return [far, fast]

func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); var main: Node = load("res://main.tscn").instantiate(); add_child(main); await wait(5); var g: Game = main.game
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var t := g.truck; var went: int = await calm(t); check("yeni oyunda dinlenir", went >= 0); print("dinlenmesi %.1f s" % (went / 60.0))
	var hits := t.impact.hits; var a: Array = await stir(t, 240); check("uykuda kıpırdamaz %.6f" % a[0], a[0] == 0 and t.asleep)
	# What it costs, asleep and awake.
	var low := each(t.drive); var u := used(); await wait(600); var calm_ := (used() - u) * 100
	t.wake(); await wait(3); var high := each(t.drive); u = used()
	for i in 10: await wait(60); t.still = 0
	var busy := (used() - u) * 100
	print("drive() uyanık %.3f ms, uykuda %.3f ms; bütün program oyun saniyesi başına uyanık %.0f ms, uykuda %.0f ms işlemci" % [high, low, busy, calm_]); check("uykuda ucuz", low < high / 5)
	# Woken with nothing the matter it stays where it is.
	check("yeniden dinlenir", await calm(t) >= 0); t.wake(); a = await stir(t, 100); check("uyanınca zıplamaz %.4f m, %.3f m/s" % a, a[0] < .004 and a[1] < .06)
	# Something heavy runs into it.
	check("üçüncü kez", await calm(t) >= 0); var b := RigidBody3D.new(); var c := CollisionShape3D.new(); c.shape = BoxShape3D.new(); b.add_child(c); b.mass = 400; b.collision_layer = 1; b.collision_mask = 3; add_child(b)
	b.global_position = t.global_transform * Vector3(2.6, .4, 0); b.linear_velocity = -t.global_basis.x * 9; a = await stir(t, 60); check("çarpınca uyanır %.3f m, %.2f m/s" % a, a[0] > .005 and a[1] > .1); b.queue_free()
	check("çarpmadan sonra", await calm(t) >= 0)
	# A tyre loses its air: that corner sinks.
	var y := t.global_position.y; t.kit.cold[0] = 3.0; t.kit.cold[2] = 3.0; await wait(90); check("inen lastikle alçalır %.4f" % (y - t.global_position.y), y - t.global_position.y > .004)
	t.kit.renew(); check("lastikten sonra", await calm(t) >= 0)
	# On the jack it stays awake, or the jack could not lift it.
	t.kit.spare.job = {wheel = 0, stage = 0, t = 0.0, wait = true}; await wait(300); check("krikoda uyumaz", not t.asleep); t.kit.spare.job = {}; check("krikodan sonra", await calm(t) >= 0)
	# The owner lets the handbrake go, or changes the springs.
	t.setup.springs = "lab"; await wait(2); check("yay değişince uyanır", not t.asleep); t.setup.springs = "valley"; check("yaydan sonra", await calm(t) >= 0)
	# Put somewhere else it falls into its springs like ever.
	g.reset(Vector3(-17.3, 0, -93)); await wait(2); check("taşınınca uyanır", not t.asleep)
	g.leave_walk(); g.phase = "OFF"; t.handbrake = true; check("içinde otururken de dinlenir", await calm(t) >= 0)
	# And it drives off at once.
	g.phase = "CRANKING"; g.clock = 0; await wait(130); check("motorla uyanır", not t.asleep and g.phase == "RUNNING"); t.handbrake = false; g.held.gas = 1.0; a = await stir(t, 240); check("yola çıkar %.1f m, %.1f m/s" % a, a[0] > 5 and a[1] > 3); g.held.clear()
	check("sahte darbe yok", t.impact.hits - hits <= 2)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
