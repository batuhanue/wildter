class_name Game extends Node3D
## The truck, the player and the camera (game.ts, view.ts). Physics runs at 60 Hz; frames blend
## the last two poses so nothing steps on a 120 Hz screen.
signal said(text: String, seconds: float)
const DOORS := [[1.55, .05], [-1.55, .05], [1.6, -1.2], [-1.6, -1.2], [0.0, -3.1], [0.0, 3.1]]
const RANGES := ["2H", "4H", "4L"]
var ground := Ground.new()
var truck := Truck.new()
var view := TruckView.new()
var fx := Effects.new()
var drawn: Array[Transform3D] = [] ## truck and axles as drawn this frame
var walker: Walker
var arms := MeshInstance3D.new()
var cam: Camera3D
var day: Day
var phase := "RUNNING"; var clock := 0.0 ## ignition
var mode := 0 ## camera: 0 chase, 1 cabin, 2 far, 3 close
var yaw := 0.0; var pitch := 0.0; var idle := 0.0
var stride := 0.0; var door := 0.0
var last: Array[Transform3D] = []; var next: Array[Transform3D] = []; var eye_last := Vector3.ZERO; var eye_next := Vector3.ZERO
var snap := true; var frozen := false
var focus := Vector3.ZERO
var held := {} ## inputs held on the screen: gas, brake, back, jump
var wheel := NAN ## touch steering, -1..1, left positive
var stick := Vector2.ZERO; var ramp := 0.0
var reverse := false; var sprint := false; var lamps := -1 ## -1: on after dark
var needs := Needs.new(); var quick := 1.0

func _ready() -> void:
	add_child(ground); truck.ruts = ground.ruts; add_child(truck); add_child(view); add_child(fx)
	var skin := StandardMaterial3D.new(); skin.vertex_color_use_as_albedo = true; skin.roughness = 1; skin.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	arms.mesh = (load("res://world/scene.res") as Pack).data.hands; arms.material_override = skin; arms.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; arms.visible = false; cam.add_child(arms)
	reset(Vector3(NAN, 0, 0)); recall()

func recall() -> void: quick = Prefs.read("pedal"); day.speed = Prefs.read("day_speed")
func lamps_on() -> bool: return lamps == 1 or lamps < 0 and day.state.get("night", 0.0) > .28
func near_truck() -> bool: var d := walker.global_position - truck.global_position; return Vector2(d.x, d.z).length() < 3.2 and absf(d.y) < 2.5

## Puts the truck on its wheels at a place, or at the start by Çamlıgöl.
func reset(at: Vector3, heading := 0.0) -> void:
	if is_nan(at.x): at = Vector3(-17.3, 0, -93); var r: float = World.t.get("start_x", at.x); at.x = r
	var b := Basis(Vector3.UP, heading); var y := -INF
	for i in 4: var w := b * Vector3(-.81 if i % 2 == 0 else .81, 0, 1.25 if i < 2 else -1.25) + at; y = maxf(y, World.height(w.x, w.z))
	at.y = y + .13 + .3 + .43 + .035; ground.update(at, true); truck.place(Transform3D(b, at)); leave_walk(); snap = true; _capture(); _capture()

func place() -> Vector3: return walker.global_position if walker else truck.global_position
func say(text: String, seconds := 2.2) -> void: said.emit(text, seconds)

func press(what: String) -> void:
	match what:
		"seat": toggle_seat()
		"cam":
			if not walker: mode = 1 if mode == 3 else (mode + 1) % 3; yaw = 0; pitch = 0; snap = true
		"close": mode = 0 if mode == 3 else 3; snap = true
		"range":
			truck.box.mode = RANGES[(RANGES.find(truck.box.mode) + 1) % 3]
		"ignition":
			if phase == "RUNNING": phase = "STOPPING"; clock = 0
			elif phase == "OFF": phase = "CRANKING"; clock = 0
		"2H", "4H", "4L": truck.box.mode = what
		"reverse": reverse = not reverse
		"run": sprint = not sprint
		"lights": lamps = 0 if lamps_on() else 1
		"park": truck.handbrake = not truck.handbrake
		"rescue": var p := truck.global_position; reset(p, truck.global_basis.get_euler().y); say("Araç kurtarıldı")

func toggle_seat() -> void:
	if walker:
		if near_truck(): leave_walk()
		return
	if truck.linear_velocity.length() > 1.6: say("Önce dur"); return
	var h := truck.global_basis.get_euler().y; var b := Basis(Vector3.UP, h)
	for o in DOORS:
		var p: Vector3 = truck.global_position + b * Vector3(o[0], 0, o[1]); p.y = maxf(World.height(p.x, p.z), truck.global_position.y - .6)
		if not Walker.clear(get_world_3d().direct_space_state, p): continue
		walker = Walker.new(); add_child(walker); walker.global_position = p; yaw = h; pitch = 0; door = .65; stick = Vector2.ZERO; held.clear(); wheel = NAN; eye_last = walker.eye(); eye_next = eye_last; return

func leave_walk() -> void:
	if not walker: return
	walker.queue_free(); walker = null; yaw = 0; pitch = 0; door = .65; snap = true; held.clear(); stick = Vector2.ZERO

func look(d: Vector2, k: float) -> void:
	if not walker and mode != 1: return
	yaw -= d.x * k; pitch -= d.y * k; idle = 0
	if walker: pitch = clampf(pitch, -1.45, 1.45)
	else: yaw = clampf(yaw, -2.1, 2.1); pitch = clampf(pitch, -.9, .7)

func _capture() -> void:
	last = next; next = [truck.global_transform, truck.axles[0].global_transform, truck.axles[1].global_transform]
	if last.is_empty(): last = next
	if walker: eye_last = eye_next; eye_next = walker.eye()

func key(a: Key, b: Key) -> float: return float(Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b))

func _physics_process(dt: float) -> void:
	if frozen: return
	_capture(); clock += dt
	match phase:
		"STOPPING": if clock >= .32: phase = "OFF"
		"CRANKING": if clock >= 1.35: phase = "CATCHING"; clock = 0; truck.lab.e = maxf(truck.lab.e, 1000 * TAU / 60)
		"CATCHING": if clock >= .55: phase = "RUNNING"
	truck.running = phase == "RUNNING"
	needs.heat(dt, day, walker == null, truck.running)
	var gas := key(KEY_W, KEY_UP) + float(held.has("gas")) - key(KEY_S, KEY_DOWN) - float(held.has("back")); gas = clampf(gas, -1, 1)
	if walker:
		walker.forward = gas if gas != 0 else -stick.y; walker.strafe = key(KEY_D, KEY_D) - key(KEY_A, KEY_A) + stick.x; walker.yaw = yaw
		walker.run = (sprint or Input.is_physical_key_pressed(KEY_SHIFT)) and not needs.weak(); needs.step(day, walker.run and walker.speed > 3.5); walker.jump = held.has("jump") or Input.is_physical_key_pressed(KEY_SPACE); walker.step(dt)
		truck.throttle = 0; reverse = false; truck.steer_in = 0; truck.brake_in = 1; ramp = 0
	else:
		needs.step(day)
		if gas == 0: ramp = move_toward(ramp, 0, dt * 5)
		elif Input.is_physical_key_pressed(KEY_SHIFT): ramp = gas
		else:
			if signf(ramp) == -gas: ramp = 0
			ramp = clampf(ramp + gas * dt * 1.25 * quick, -1, 1)
		truck.throttle = ramp if truck.running else 0.0; truck.brake_in = 1.0 if held.has("brake") or Input.is_physical_key_pressed(KEY_SPACE) else 0.0
		truck.steer_in = wheel if not is_nan(wheel) else key(KEY_A, KEY_LEFT) - key(KEY_D, KEY_RIGHT)
	ground.update(place()); truck.drive()
	var p := truck.global_position
	if not p.is_finite() or p.y < -18 or maxf(absf(p.x), absf(p.z)) > World.HALF - 3: reset(Vector3(NAN, 0, 0))

func pose(dt: float) -> void:
	var k := clampf(Engine.get_physics_interpolation_fraction(), 0, 1); var t: Array[Transform3D] = []
	for i in 3: t.append(next[i] if last[i].origin.distance_squared_to(next[i].origin) > 4 else last[i].interpolate_with(next[i], k))
	drawn = t; view.global_transform = t[0]; door = maxf(0, door - dt); var inside := not walker and mode == 1
	var at := t[0].origin; var heading := atan2(t[0].basis.z.x, t[0].basis.z.z); var origin := at + Vector3(0, .85, 0)
	if walker:
		var e := eye_last.lerp(eye_next, k)
		if walker.grounded and walker.speed > .2: stride += dt * walker.speed * 2.6
		e.y += sin(stride) * minf(1, walker.speed / 3) * .024 if walker.grounded else 0.0
		cam.position = e; cam.basis = Basis(Vector3.UP, yaw + PI) * Basis(Vector3.RIGHT, pitch); focus = e - Vector3(0, 1.62, 0)
	elif inside:
		cam.position = t[0] * Vector3(.34, .85, .05); cam.basis = t[0].basis * Basis(Vector3.UP, yaw + PI) * Basis(Vector3.RIGHT, pitch); focus = at
		idle += dt
		if idle > 1.6 and absf(truck.speed) > 2: yaw *= exp(-dt * 2.5); pitch *= exp(-dt * 2.5)
	else:
		var off := [Vector3(0, 1.75, -6.7), Vector3.ZERO, Vector3(0, 7.1, -13.5), Vector3(0, 2.35, -5.4)][mode] as Vector3; var turn := Basis(Vector3.UP, heading)
		cam.position = cam.position.lerp(at + turn * off, 1.0 if snap else 1 - exp(-dt * 5.5)); cam.position.y = maxf(cam.position.y, World.height(cam.position.x, cam.position.z) + .65)
		var q := PhysicsRayQueryParameters3D.create(origin, cam.position); q.exclude = [truck.get_rid(), truck.axles[0].get_rid(), truck.axles[1].get_rid()]; var hit := get_world_3d().direct_space_state.intersect_ray(q)
		if hit: var d := cam.position - origin; cam.position = origin + d.normalized() * maxf(.1, origin.distance_to(hit.position) - .35)
		cam.look_at(at + turn * Vector3(0, 0.6 if mode == 0 else .85, 1.2 if mode == 3 else 4.0)); focus = at
	arms.visible = walker != null
	if walker: # the arms hang a little behind the view and swing with the step
		var swing := sin(stride * .5) * minf(1, walker.speed / 3); arms.position = Vector3(swing * .012, -absf(swing) * .012 - maxf(0, pitch) * .05, 0); arms.rotation.z = swing * .02
	view.rim.visible = walker != null and near_truck()
	snap = false; var first := inside or walker != null; cam.near = .04 if first else .15; cam.fov = 70 if first else 54 if mode == 0 else 63
	view.visible = first or cam.position.distance_to(origin) > 2
	view.pose(cam.position, truck.hubs(t[0], [t[1], t[2]]), inside, sin(PI * door / .65) * .82 if door > 0 else 0.0, 0.0, truck.handwheel)
	view.lights(maxf(day.state.night, .5) if lamps == 1 else 0.0 if lamps == 0 else day.state.night, phase == "RUNNING")
	RenderingServer.global_shader_parameter_set("w_car", at)
	fx.town(cam.position, day.state.night, dt)
	if not frozen: fx.drive(self, dt)

func axle(i: int) -> Transform3D: return drawn[i + 1]
