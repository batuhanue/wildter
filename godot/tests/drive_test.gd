extends Node3D
## Drives the same pedal script as tools/godot/drive.mjs and prints the same table.
var g := Ground.new(); var t := Truck.new(); var n := 0; var plan: Dictionary; var out := []; var total := 0; var worst := 0; var lean := Vector2.ZERO
func _ready() -> void:
	plan = JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0])); add_child(g); var q: Array = plan.start
	t.transform = Transform3D(Basis(Quaternion(q[3], q[4], q[5], q[6])), Vector3(q[0], q[1], q[2])); t.ruts = g.ruts; add_child(t); t.place(t.transform); g.update(t.position, true)
func _physics_process(_dt: float) -> void:
	for p in plan.script: if n >= p[0]: t.throttle = p[1]; t.steer_in = p[2]; t.brake_in = p[3]
	if n % 30 == 0: var e := t.global_basis.get_euler(); out.append([t.position.x, t.position.y, t.position.z, t.speed, t.box.gear, t.rpm, e.y, t.length[0], t.length[3], lean.x, lean.y]); lean = Vector2.ZERO
	var r := t.global_basis.get_euler(); lean = lean.max(Vector2(absf(rad_to_deg(r.x)), absf(rad_to_deg(r.z))))
	var us := Time.get_ticks_usec(); g.update(t.position); t.drive(); us = Time.get_ticks_usec() - us; total += us; worst = maxi(worst, us); n += 1
	if n > plan.ticks:
		for i in out.size(): var a = out[i]; var w = plan.trace[i]; print("      pitch %.1f / %.1f   roll %.1f / %.1f" % [w[9], a[9], w[10], a[10]]); print("%4.1fs  web x%7.1f y%6.2f z%7.1f v%5.1f g%d rpm%5d yaw%5.2f L%.2f %.2f | godot x%7.1f y%6.2f z%7.1f v%5.1f g%d rpm%5d yaw%5.2f L%.2f %.2f" % ([i * .5] + w.slice(0, 9) + a.slice(0, 9)))
		print('us/tick ', total / n, ' worst ', worst, ' ruts ', g.ruts.squares.size()); get_tree().quit()
