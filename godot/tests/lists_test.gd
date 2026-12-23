extends Node3D
## The lists of plants and trees arrive in time and are no wider than they need to be once the eye has come to rest.
var bad := 0; var n := 0; var main: Node; var cam := Camera3D.new()
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func many() -> int:
	var k := 0
	for b in main.scenery.batches: k += maxi(b.mm.visible_instance_count, 0) * int(b.node.visible)
	return k
func frames(k: int, turn := 0.0) -> void:
	for i in k: cam.rotate_y(turn); main.scenery.update(cam, cam.position); OS.delay_msec(8); await get_tree().process_frame
func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main)
	for i in 5: await get_tree().process_frame
	main.set_process(false); add_child(cam); cam.fov = 63; cam.far = main.cam.far; cam.make_current(); var s: Scenery = main.scenery
	for at in [Vector3(103, 4, 42), Vector3(-300, 40, -700), Vector3(238, 30, -522)]:
		cam.position = at; cam.position.y = World.height(at.x, at.z) + 2; await frames(90)
		# A quick look round, half a turn in a third of a second, then the eye stays where it is.
		await frames(20, PI / 20); var wide := s.wide; await frames(90)
		check("dönüşte pay açılır %s: %.2f" % [at, wide], wide > .5)
		check("durunca pay daralır %s: %.2f" % [at, s.wide], s.wide < .48); check("durunca iş kalmaz %s" % at, s.task < 0)
		var had := many(); s.update(cam, cam.position, true); check("durunca fazladan bitki yok %s: %d, en azı %d" % [at, had, many()], absi(had - many()) <= many() / 100)
	# The cores that do low work are all taken, as when shaders are being compiled: the lists still arrive.
	var jam := []
	for i in OS.get_processor_count(): jam.append(WorkerThreadPool.add_task(func() -> void: OS.delay_msec(1500)))
	await frames(2); cam.position.x += 30; var t := Time.get_ticks_msec(); s.update(cam, cam.position)
	while s.task >= 0 and Time.get_ticks_msec() - t < 4000: OS.delay_msec(4); s.update(cam, cam.position)
	t = Time.get_ticks_msec() - t; print("dolu çekirdekte liste %d ms" % t); check("dolu çekirdekte liste beklemez: %d ms" % t, t < 700)
	for j in jam: WorkerThreadPool.wait_for_task_completion(j)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
