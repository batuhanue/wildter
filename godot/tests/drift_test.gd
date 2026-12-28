extends Node3D
## Verifies semi-realistic 4x4 drift physics (handbrake, trail-braking, off-road high-speed flick),
## dynamic lowering/laterally-opening drift chase camera with unobstructed road view, touch momentary
## handbrake, and lateral slide audio:
## godot --headless --path godot --fixed-fps 60 res://tests/drift_test.tscn

var bad := 0; var n := 0
var main: Node3D; var g: Game; var hud: Hud

func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)

func wait(frames: int) -> void:
	for i in frames: await get_tree().physics_frame

func finger(at: Vector2, down: bool, idx := 0) -> void:
	var e := InputEventScreenTouch.new(); e.index = idx; e.position = at; e.pressed = down
	Input.parse_input_event(e.xformed_by(get_viewport().get_final_transform())); Input.flush_buffered_events()

func mid(p: String) -> Vector2:
	return hud.pads[p].position + hud.pads[p].size * .5

## Places the truck on flat ground of a chosen surface kind (by temporarily setting a patch in World.surface)
## so pure asphalt vs off-road vehicle & camera dynamics can be measured repeatably without trees in the way.
var _saved_patch := PackedByteArray()
var _patch_box := Rect2i()

func paint_flat(center: Vector3, half_m: int, kind_id: int) -> void:
	restore_patch()
	var side := int(World.GRID * World.CELL)
	var x0 := clampi(floori(center.x + side * .5) - half_m, 0, side - 1)
	var x1 := clampi(floori(center.x + side * .5) + half_m, 0, side - 1)
	var z0 := clampi(floori(center.z + side * .5) - half_m, 0, side - 1)
	var z1 := clampi(floori(center.z + side * .5) + half_m, 0, side - 1)
	_patch_box = Rect2i(x0, z0, x1 - x0 + 1, z1 - z0 + 1)
	_saved_patch.resize(_patch_box.size.x * _patch_box.size.y)
	var idx := 0
	for j in range(z0, z1 + 1):
		for i in range(x0, x1 + 1):
			var o := j * side + i
			_saved_patch[idx] = World.surface[o]; idx += 1
			World.surface[o] = kind_id

func restore_patch() -> void:
	if _saved_patch.is_empty(): return
	var side := int(World.GRID * World.CELL); var idx := 0
	for j in range(_patch_box.position.y, _patch_box.end.y):
		for i in range(_patch_box.position.x, _patch_box.end.x):
			World.surface[j * side + i] = _saved_patch[idx]; idx += 1
	_saved_patch.clear()

func launch_at(at: Vector3, heading: float, speed_ms: float) -> void:
	g.leave_walk(); g.mode = 0; g.phase = "RUNNING"
	g.reset(at, heading); g.truck.handbrake = false; g.truck.ebrake = false; g.held.clear(); g.wheel = NAN
	await wait(45)
	var fwd := Vector3(sin(heading), 0, cos(heading))
	for b: RigidBody3D in [g.truck] + g.truck.axles:
		b.linear_velocity = fwd * speed_ms; b.angular_velocity = Vector3.ZERO
	for i in 4: g.truck.lab.w[i] = speed_ms / g.truck.radius
	g.truck.box.gear = 3; g.truck.box.target = 3; g.truck.lab.e = 3200.0 * TAU / 60.0
	await wait(6)

func _ready() -> void:
	DirAccess.remove_absolute(SaveGame.FILE); Prefs.file = ConfigFile.new()
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; hud = main.hud
	await wait(5)
	for o in main.find_children("*", "", true, false):
		if o is Menu: o.close()
	await wait(10)

	var arena := Vector3(-70, 0, -290) # open level meadow

	# 1. Planted 4x4 weight check on dry asphalt: moderate turn without brake/handbrake stays composed.
	paint_flat(arena, 90, 0) # 0 = asphalt
	await launch_at(arena, 1.2, 11.5)
	g.held.gas = .45; g.wheel = -.38
	var max_gentle_slip := 0.0; var min_up := 1.0
	for i in 75:
		await get_tree().physics_frame
		max_gentle_slip = maxf(max_gentle_slip, rad_to_deg(absf(g.truck.slip_angle)))
		min_up = minf(min_up, g.truck.global_basis.y.y)
	print("1) Asfalt normal viraj: en çok kayma %.1f°, diklik %.2f" % [max_gentle_slip, min_up])
	check("asfaltta normal virajda ağırbaşlı kalır %.1f°" % max_gentle_slip, max_gentle_slip < 12.0 and min_up > .88)

	# 2. Dry asphalt handbrake drift: active centre-diff disconnect + sustained slide + dynamic camera + no rollover.
	await launch_at(arena, 1.2, 16.5)
	g.wheel = -1.0; g.held.ebrake = 1.0; g.held.gas = .75
	var max_hb_slip := 0.0; var min_hb_up := 1.0; var front_keep := 0.0; var rear_lock := 99.0
	var max_cam_drift := 0.0; var max_cam_pan := 0.0; var min_cam_h := 9.0; var max_traj_err := 0.0
	var road_clear := true; var asphalt_skid_sound := 0.0; var released := false
	for i in 115:
		if not released and (i >= 44 or rad_to_deg(absf(g.truck.slip_angle)) > 23.0):
			released = true; g.held.erase("ebrake"); g.held.gas = 1.0; g.wheel = .35 # power & countersteer
		await get_tree().physics_frame
		if not released and i > 5:
			front_keep = maxf(front_keep, (absf(g.truck.lab.w[0]) + absf(g.truck.lab.w[1])) * .5 * g.truck.radius)
			rear_lock = minf(rear_lock, (absf(g.truck.lab.w[2]) + absf(g.truck.lab.w[3])) * .5 * g.truck.radius)
		var beta_deg := rad_to_deg(absf(g.truck.slip_angle))
		max_hb_slip = maxf(max_hb_slip, beta_deg)
		min_hb_up = minf(min_hb_up, g.truck.global_basis.y.y)
		max_cam_drift = maxf(max_cam_drift, g.chase.drift)
		max_cam_pan = maxf(max_cam_pan, absf(g.chase.pan))
		asphalt_skid_sound = maxf(asphalt_skid_sound, g.sound.skid_hard)
		var rel_y := g.cam.global_position.y - g.rise
		if g.chase.drift > .35:
			min_cam_h = minf(min_cam_h, rel_y)
			var v := g.truck.linear_velocity
			if Vector2(v.x, v.z).length() > 5.0:
				var vel_yaw := atan2(v.x, v.z)
				var cam_fwd := -g.cam.global_basis.z
				var cam_yaw := atan2(cam_fwd.x, cam_fwd.z)
				max_traj_err = maxf(max_traj_err, rad_to_deg(absf(angle_difference(vel_yaw, cam_yaw))))
				# Verify a point 18 m ahead on the travel trajectory is visible in the open frame and not behind camera.
				var ahead_pt := g.truck.global_position + Vector3(v.x, 0, v.z).normalized() * 18.0 + Vector3(0, 1.1, 0)
				var sz := get_viewport().get_visible_rect().size
				var scr := g.cam.unproject_position(ahead_pt)
				if g.cam.is_position_behind(ahead_pt) or scr.x < sz.x * .10 or scr.x > sz.x * .90 or scr.y < 0 or scr.y > sz.y * .88:
					road_clear = false
	print("2) Asfalt el freni drift: kayma %.1f°, ön hız %.1f m/s, arka kilit %.1f m/s, diklik %.2f, cam_drift %.2f, cam_pan %.2f, cam_y %.2f m, yol_hata %.1f°, ses %.2f" % [
		max_hb_slip, front_keep, rear_lock, min_hb_up, max_cam_drift, max_cam_pan, min_cam_h, max_traj_err, asphalt_skid_sound])
	check("el freninde orta diferansiyel ayrılır (ön döner %.1f, arka kilitlenir %.1f)" % [front_keep, rear_lock], front_keep > 6.0 and rear_lock < 2.5)
	check("asfaltta el freniyle güçlü yanal kayma %.1f°" % max_hb_slip, max_hb_slip > 18.0 and max_hb_slip < 125.0)
	check("asfaltta driftte takla atmaz %.2f" % min_hb_up, min_hb_up > .74)
	check("drift takip kamerası alçalır ve yana açılır (d=%.2f, p=%.2f, y=%.2f)" % [max_cam_drift, max_cam_pan, min_cam_h], max_cam_drift > .35 and max_cam_pan > .25 and min_cam_h < 1.88)
	check("drift kamerası yolu ve viraj çıkışını açık tutar (hata %.1f°)" % max_traj_err, road_clear and max_traj_err < 26.0)
	check("asfalt lastik kayma sesi üretilir %.2f" % asphalt_skid_sound, asphalt_skid_sound > .15)

	# 3. Dry asphalt hard trail-braking drift (weight transfer + dynamic rear brake bias).
	await launch_at(arena, 1.2, 18.5)
	g.wheel = -1.0; g.held.brake = 1.0
	var max_tb_slip := 0.0; var min_tb_up := 1.0; var tb_rel := false
	for i in 95:
		if not tb_rel and (i >= 42 or rad_to_deg(absf(g.truck.slip_angle)) > 17.0):
			tb_rel = true; g.held.erase("brake"); g.held.gas = .95; g.wheel = .25
		await get_tree().physics_frame
		max_tb_slip = maxf(max_tb_slip, rad_to_deg(absf(g.truck.slip_angle)))
		min_tb_up = minf(min_tb_up, g.truck.global_basis.y.y)
	print("3) Asfalt sert fren (trail-braking) drift: kayma %.1f°, diklik %.2f" % [max_tb_slip, min_tb_up])
	check("asfaltta sert fren transferiyle yanlar %.1f°" % max_tb_slip, max_tb_slip > 13.5 and min_tb_up > .75)

	# 4. Off-road (gravel/dirt) high-speed sudden turn / Scandi flick drift without handbrake!
	paint_flat(arena, 90, 1) # 1 = gravel
	await launch_at(arena, 1.2, 16.0)
	var max_off_slip := 0.0; var min_off_up := 1.0; var gravel_skid_sound := 0.0
	for i in 115:
		if i < 14: g.wheel = .65; g.held.gas = .8 # brief feint left to load right springs
		elif i < 52 and rad_to_deg(absf(g.truck.slip_angle)) < 24.0: g.wheel = -1.0; g.held.erase("gas") # sharp flick right + lift-off oversteer
		else: g.wheel = .35; g.held.gas = .9 # countersteer & power through drift on gravel plateau
		await get_tree().physics_frame
		max_off_slip = maxf(max_off_slip, rad_to_deg(absf(g.truck.slip_angle)))
		min_off_up = minf(min_off_up, g.truck.global_basis.y.y)
		gravel_skid_sound = maxf(gravel_skid_sound, g.sound.skid_loose)
	print("4) Off-road ani dönüş / Scandi flick drift: kayma %.1f°, diklik %.2f, çakıl sesi %.2f" % [max_off_slip, min_off_up, gravel_skid_sound])
	check("off-road ani dönüşte doğal yanlar %.1f°" % max_off_slip, max_off_slip > 17.0 and max_off_slip < 120.0 and min_off_up > .75)
	check("off-road çakıl/toprak yığma sesi üretilir %.2f" % gravel_skid_sound, gravel_skid_sound > .15)
	restore_patch()

	# 5. Touch HUD momentary handbrake at speed vs stationary parking toggle.
	await launch_at(Vector3(-17.3, 0, -93), 0.0, 9.0)
	check("başta el freni inik", not g.truck.handbrake and not g.truck.ebrake)
	finger(mid("park"), true); await wait(4)
	check("hızdayken dokununca anlık el freni tutar", g.truck.ebrake and not g.truck.handbrake)
	finger(mid("park"), false); await wait(4)
	check("bırakınca anlık el freni kalkar, park kilitli kalmaz", not g.truck.ebrake and not g.truck.handbrake)

	g.reset(Vector3(-17.3, 0, -93), 0.0); g.truck.handbrake = false; await wait(30)
	finger(mid("park"), true); await wait(2); finger(mid("park"), false); await wait(3)
	check("dururken dokununca park freni kilitlenir", g.truck.handbrake)

	DirAccess.remove_absolute(SaveGame.FILE); DirAccess.remove_absolute(Prefs.FILE)
	print("drift_test: %d kontrol, %d hata" % [n, bad])
	get_tree().quit(1 if bad else 0)
