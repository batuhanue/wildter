extends Node3D
## A truck thrown on its side: the camera keeps its place, the button to right it appears, and it is righted where it lies.
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func wait(k: int) -> void: for i in k: await get_tree().physics_frame
func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); var main: Node = load("res://main.tscn").instantiate(); add_child(main); await wait(5); var g: Game = main.game
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var hud: Hud = main.find_children("*", "Hud", true, false)[0]
	g.leave_walk(); g.phase = "RUNNING"; g.reset(Vector3(221, 0, 163), 2); await wait(40); var t := g.truck
	check("düğme yok", not hud.pads.rescue.visible)
	# Turned by a hard spin about its long axis while it slides on.
	var fwd := t.global_basis.z; var body: Array = [t] + t.axles; var o := t.global_transform
	for b: RigidBody3D in body: b.linear_velocity = fwd * 9 + Vector3(0, 3.4, 0) + (fwd * 3.6).cross(b.global_position - o.origin); b.angular_velocity = fwd * 3.6
	var last := Vector3.INF; var place := t.global_position; var look := Vector3.ZERO; var jump := 0.0; var turn := 0.0; var near := 99.0; var low := 1.0
	for i in 420:
		await get_tree().process_frame; var c := g.cam.global_position; var p := t.global_position; low = minf(low, t.global_basis.y.y)
		if last != Vector3.INF: jump = maxf(jump, ((c - last) - (p - place)).length()); turn = maxf(turn, look.angle_to(-g.cam.global_basis.z))
		near = minf(near, c.distance_to(p)); last = c; place = p; look = -g.cam.global_basis.z
	print("en yatık %.2f, sonda %.2f, kamera sıçraması %.2f m, dönüşü %.1f°, en yakın %.2f m, yatma süresi %.1f s" % [low, t.global_basis.y.y, jump, rad_to_deg(turn), near, g.fallen])
	check("devrildi", low < .3); check("kamera sıçramaz", jump < .9); check("kamera dönmez", rad_to_deg(turn) < 9); check("aracın içine girmez", near > 2); check("araç hep görünür", g.view.visible)
	if g.fallen <= .6: # it came back on its wheels by itself: lay it on its roof
		t.place(Transform3D(Basis(fwd, PI) * o.basis, t.global_position + Vector3(0, 1, 0))); await wait(300)
	print("yatık %.2f, süre %.1f" % [t.global_basis.y.y, g.fallen]); check("yan yattı", g.fallen > .6); await wait(2); check("doğrult düğmesi", hud.pads.rescue.visible)
	var lies := t.global_position; g.press("rescue"); await wait(90); check("yerinde doğrulur %.1f m" % lies.distance_to(t.global_position), t.global_basis.y.y > .8 and lies.distance_to(t.global_position) < 6); check("düğme gider", not hud.pads.rescue.visible)
	# Feet stay where they are planted, on a slope too.
	for at: Vector2 in [Vector2(221, 163), Vector2(-210, 463), Vector2(60, 40)]:
		var top := at; var steep := 0.0
		for i in 200: var q := at + Vector2(randf_range(-60, 60), randf_range(-60, 60)); var y := World.normal(q.x, q.y).y; if y > .8 and y < .95 and 1 - y > steep and World.kind(q.x, q.y) != 6: steep = 1 - y; top = q
		g.stand(Vector3(top.x, World.height(top.x, top.y) + .1, top.y), 0); await wait(20); g.walker.forward = 1; g.stick = Vector2(0, -1); await wait(40); g.stick = Vector2.ZERO; await wait(40)
		var a := g.walker.global_position; await wait(90); var d := a.distance_to(g.walker.global_position); check("ayak kaymaz %.3f m, eğim %.0f°" % [d, rad_to_deg(acos(1 - steep))], d < .01)
	DirAccess.remove_absolute(SaveGame.FILE); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
