class_name Truck extends RigidBody3D
## Chassis on two live axles. Jolt moves the bodies; springs, stops, bars and tyre forces are the
## web game's (drive.ts, liveAxle.ts, suspension.ts). +Z is forward, +X the driver's (left) side.
var radius := .43
const REST := .30
const DROOP := .46
const LIMIT := 11500.0
const DT := 1.0 / 60.0
const Z := [1.25, -1.25]
const GRIP_KIND := ["asphalt", "gravel", "gravel", "mud", "rock", "gravel", "mud", "sand", "ice"]
const LAX := [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, .6, .3867] ## predicted / dry grip on the dry map
const SOAKED := [.75, .7778, .6286, .6176, 1.0, .6133, 1.0, 1.0, 1.0] ## what rain leaves of it; wet rock has a curve of its own
var wetness := 0.0 ## 0 dry, .5 damp, 1 wet (Weather.ground)
## What the owner can change (vehicleSetup.ts). Range and locks are the gearbox's.
const STOCK := {drive = "4lock", lsd_front = false, lsd_rear = false, clutch = "auto", engage = 100.0, psi = 14.0, bias = 3.0, abs = true, tcs = true, springs = "valley", spring = 30.0, comp = 2600.0, reb = 4200.0, sway = 15.0}
var setup := STOCK.duplicate()
## Which vehicle this is (cars.gd). What follows are the Wildter's own numbers until `fit` puts another one's in their place.
var id := Cars.FIRST; var car := {}; var stock := true
var half := 1.25; var track := [.81, .81]; var solid := [true, true]; var on := [0, 0, 1, 1] ## wheel places; live axles or wheels that move by themselves; the body each wheel hangs on
var sprung := Impact.SPRUNG; var under_kg := Impact.AXLES; var yaw_k := 1.0; var ack_ := 1.62 / 5.0
var bears := [1.0, 1.0]; var firmness := [1.0, 1.0]; var play := 1.0; var bow := [1.0, 1.0]; var oils := 1.0; var ride := REST; var light := [55.0, 55.0] ## load of a corner, its spring, travel, bars, dampers, length at rest, weight of what is not sprung
var wide_ := [.54, .11, .785] ## how far its front wheels turn: at speed, more when slow, against a slide
var holds: Array = [] ## its tread on each kind of ground (World.KINDS)
var axles: Array[RigidBody3D] = [] ## what the wheels hang on: a body for a live axle, else one for each wheel
var pedestrian_extent := Vector2(.99, 2.02)
var _parts: Array[Node] = []
var push := PackedFloat64Array([0, 0, 0, 0]); var was_v := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]; var was_w := was_v.duplicate() ## last tick, for the true wheel load
var jolt := 0.0; var stone := 0.0; var on_stone := [false, false, false, false] ## for the ear: hardest spring hit, speed over a stone
var impact := Impact.new(); var known := Vector3.ZERO; var aloft := false; var skin := -1 ## what crashes and landings did; the speed change its own forces explain
var ruts: Ruts ## shared with the ground
var lab := Dynamics.new()
var kit := Gear.new(); var tyre := SoftTyre.new(); var raw := PackedFloat64Array([0, 0, 0, 0]); var pace := PackedFloat64Array([0, 0, 0, 0]); var rub := PackedFloat64Array([0, 0, 0, 0]) ## the tyres; what presses, moves and slides them
var box := Gearbox.new()
var running := true; var handbrake := false; var ebrake := false; var tethered := false
var throttle := 0.0; var steer_in := 0.0; var brake_in := 0.0
var speed := 0.0; var steer := 0.0; var handwheel := 0.0; var hill_hold := 0.0; var rpm := 850.0; var pedal := 0.0
var slip_angle := 0.0; var drift := 0.0; var _grounded_t := 1.0; var _prev_steer := 0.0; var _prev_gas := 0.0; var _flick := 0.0; var _feint := 0.0; var _feint_dir := 0.0
# Per wheel, in car.axles order: right front (-x), left front (+x), right rear, left rear.
var length := PackedFloat64Array([.3, .3, .3, .3]); var load_ := PackedFloat64Array([0, 0, 0, 0]); var oil := PackedFloat64Array([20, 20, 20, 20]); var angle := PackedFloat64Array([0, 0, 0, 0])
var touch: Array[bool] = [false, false, false, false]; var point := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]; var normal := [Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP]; var under := PackedInt32Array([-1, -1, -1, -1]); var on_board: Array[bool] = [false, false, false, false]

func _shape(b: RigidBody3D, s: Shape3D, at: Vector3) -> void:
	var c := CollisionShape3D.new(); c.shape = s; c.position = at; b.add_child(c); if b == self: _parts.append(c)
func _box(v: Vector3) -> BoxShape3D: var b := BoxShape3D.new(); b.size = v; return b
func _inertia(parts: Array, com: Vector3) -> Vector3:
	var o := Vector3.ZERO
	for p in parts: var s: Vector3 = p[1]; var d: Vector3 = p[2] - com; o += p[0] * (Vector3(s.y * s.y + s.z * s.z, s.x * s.x + s.z * s.z, s.x * s.x + s.y * s.y) / 12.0 + Vector3(d.y * d.y + d.z * d.z, d.x * d.x + d.z * d.z, d.x * d.x + d.y * d.y))
	return o

## Turns it into another vehicle, standing where it stood.
func fit(id_: String) -> void:
	id = id_ if Cars.has(id_) else Cars.FIRST; car = Cars.of(id); stock = car.is_empty(); lab = Dynamics.new(); box = Gearbox.new(); tyre = SoftTyre.new(); impact = Impact.new(); setup = own()
	if stock:
		radius = .43; half = 1.25; track = [.81, .81]; solid = [true, true]; sprung = Impact.SPRUNG; under_kg = Impact.AXLES; yaw_k = 1.0; ack_ = 1.62 / 5.0; bears = [1.0, 1.0]; ride = REST; holds = []; wide_ = [.54, .11, .785]
	else:
		var c := car; radius = c.R; half = c.half; track = c.track; solid = c.solid; yaw_k = c.iz / 2950.0; ack_ = c.track[0] * 2 / (c.half * 4); bears = c.corner; play = c.travel; bow = c.bars; oils = c.damp * sqrt(c.rate / c.travel); firmness = [c.rate, c.rate]; holds = c.tread; wide_ = [c.lock * .97, c.lock * .13, minf(.785, c.lock + .15)]
		var part: Array = c.at; var turn: Array = c.turn; sprung = {kg = c.sprung, at = Vector3(part[0], part[1], part[2]), turn = Vector3(turn[0], turn[1], turn[2])}; under_kg = c.axle[0] + c.axle[1] + 4 * c.wheel; ride = .30
		for k in 2: light[k] = minf(55, .87 * (c.axle[k] / 2 + c.wheel) / bears[k])
		lab.fit(c); box.fit(c); impact.stock = c.kg; tyre.size = c.R / .43; tyre.per = 14.0 / c.psi; tyre.bends = .5 if c.solid[0] == false else 1.0; tyre.share = PackedFloat64Array([bears[0], bears[0], bears[1], bears[1]]); tyre.reset()
	pedestrian_extent = Vector2(maxf(track[0], track[1]) + .18, half + radius)
	if stock: pedestrian_extent.y = 2.02
	else:
		for b: Array in car.boxes:
			pedestrian_extent.x = maxf(pedestrian_extent.x, absf(b[3]) + b[0] * .5)
			pedestrian_extent.y = maxf(pedestrian_extent.y, absf(b[5]) + b[2] * .5)
	linear_damp = .04 if stock else .002; kit.fit(car); on = [0, 0, 1, 1] if solid[0] and solid[1] else [0, 1, 2, 2] if solid[1] else [0, 0, 1, 2] if solid[0] else [0, 1, 2, 3]
	if is_inside_tree(): var at := global_transform; _strip(); _build(); place(at)
## Whether the engine turns this axle as the lever stands now.
func driven(e: int) -> bool: return setup.drive != "fwd" or box.mode == "2H" if e else box.mode != "2H"
## How this vehicle comes from its works.
func own() -> Dictionary:
	var s := STOCK.duplicate()
	if not stock: s.drive = car.drive; s.psi = float(car.psi); s.lsd_rear = car.lsd == 1; s.abs = car.abs == 1; s.tcs = car.tcs == 1
	return s
func _strip() -> void:
	for n in _parts: n.free()
	_parts.clear(); axles.clear()

func _ready() -> void:
	linear_damp_mode = DAMP_MODE_REPLACE; angular_damp_mode = DAMP_MODE_REPLACE; linear_damp = .04; angular_damp = .45; can_sleep = false; continuous_cd = true
	physics_material_override = PhysicsMaterial.new(); physics_material_override.friction = .5
	collision_mask = 3; contact_monitor = true; max_contacts_reported = 4; _build()

func _build() -> void:
	if not stock: _hang(); return
	for p in [[Vector3(1.8, .64, 3.66), Vector3.ZERO], [Vector3(1.66, .9, 2), Vector3(0, .77, -.45)], [Vector3(1.82, .28, .22), Vector3(0, 0, 1.91)], [Vector3(1.82, .28, .22), Vector3(0, 0, -1.91)]]: _shape(self, _box(p[0]), p[1])
	carry([])
	for k in 2:
		var a := RigidBody3D.new(); var ball := SphereShape3D.new(); ball.radius = .43; var bm := 66.0 if k else 54.0
		_shape(a, _box(Vector3(1.44, .13, .13)), Vector3.ZERO); _shape(a, ball, Vector3(-.81, 0, 0)); _shape(a, ball, Vector3(.81, 0, 0))
		a.mass = bm + 72.0; var s := .4 * 36 * .43 * .43 * 2
		a.center_of_mass_mode = CENTER_OF_MASS_MODE_CUSTOM; a.center_of_mass = Vector3.ZERO
		a.inertia = _inertia([[bm, Vector3(1.44, .13, .13), Vector3.ZERO]], Vector3.ZERO) + Vector3(s, s + 72 * .81 * .81, s + 72 * .81 * .81)
		a.linear_damp_mode = DAMP_MODE_REPLACE; a.angular_damp_mode = DAMP_MODE_REPLACE; a.linear_damp = 0; a.angular_damp = 0; a.collision_mask = 3; a.can_sleep = false; a.continuous_cd = true
		a.contact_monitor = true; a.max_contacts_reported = 12; a.physics_material_override = PhysicsMaterial.new(); a.physics_material_override.friction = 0
		a.top_level = true; add_child(a); _parts.append(a); a.global_transform = global_transform * Transform3D(Basis(), Vector3(0, -.13, Z[k])); axles.append(a)
		var j := Generic6DOFJoint3D.new(); j.position = Vector3(0, -.13, Z[k]); add_child(j); _parts.append(j)
		j.set("linear_limit_y/lower_distance", -DROOP); j.set("linear_limit_y/upper_distance", .08); j.set("angular_limit_z/lower_angle", -.26); j.set("angular_limit_z/upper_angle", .26)
		j.node_a = j.get_path_to(self); j.node_b = j.get_path_to(a)

## Any other vehicle: its own boxes, and a live axle or two wheels by themselves at each end.
func _hang() -> void:
	for b: Array in car.boxes: _shape(self, _box(Vector3(b[0], b[1], b[2])), Vector3(b[3], b[4], b[5]))
	carry([])
	for m in on[3] + 1:
		var i: int = on.find(m); var k := i / 2; var live: bool = solid[k]; var x: float = 0.0 if live else track[k] * (1 if i % 2 else -1); var at := Vector3(x, -.13, half if k == 0 else -half)
		var a := RigidBody3D.new(); var ball := SphereShape3D.new(); ball.radius = radius; var w: float = car.wheel; var s := .4 * w * radius * radius; var t: float = track[k]
		if live:
			var beam := Vector3(t * 2 - .18, .13, .13); _shape(a, _box(beam), Vector3.ZERO); _shape(a, ball, Vector3(-t, 0, 0)); _shape(a, ball, Vector3(t, 0, 0)); a.mass = car.axle[k] + w * 2
			a.inertia = _inertia([[car.axle[k], beam, Vector3.ZERO]], Vector3.ZERO) + Vector3(s, s + w * t * t, s + w * t * t) * 2
		else: _shape(a, ball, Vector3.ZERO); a.mass = car.axle[k] / 2 + w; a.inertia = Vector3.ONE * (s + car.axle[k] * .01)
		a.center_of_mass_mode = CENTER_OF_MASS_MODE_CUSTOM; a.center_of_mass = Vector3.ZERO
		a.linear_damp_mode = DAMP_MODE_REPLACE; a.angular_damp_mode = DAMP_MODE_REPLACE; a.linear_damp = 0; a.angular_damp = 0; a.collision_mask = 3; a.can_sleep = false; a.continuous_cd = true
		a.contact_monitor = true; a.max_contacts_reported = 12; a.physics_material_override = PhysicsMaterial.new(); a.physics_material_override.friction = 0
		a.top_level = true; add_child(a); _parts.append(a); a.global_transform = global_transform * Transform3D(Basis(), at); axles.append(a)
		var j := Generic6DOFJoint3D.new(); j.position = at; add_child(j); _parts.append(j)
		j.set("linear_limit_y/lower_distance", -(ride + (DROOP - EVEN) * play)); j.set("linear_limit_y/upper_distance", -(ride - .28 * play))
		if live: j.set("angular_limit_z/lower_angle", -.26); j.set("angular_limit_z/upper_angle", .26)
		j.node_a = j.get_path_to(self); j.node_b = j.get_path_to(a)
func rids() -> Array[RID]:
	var o: Array[RID] = [get_rid()]; for a in axles: o.append(a.get_rid())
	return o
## Where body m hangs from the chassis.
func hook(m: int) -> Vector3:
	var i: int = on.find(m); var k := i / 2; return Vector3(0.0 if solid[k] else track[k] * (1 if i % 2 else -1), -.13, half if k == 0 else -half)

## What rides on the roof raises the centre of mass and adds its weight: [kg, size, place] each.
func carry(more: Array) -> void:
	var o := sprung; var com: Vector3 = o.at * o.kg; var sum: float = o.kg
	for p in more: com += p[0] * p[2]; sum += p[0]
	mass = sum; com /= sum; center_of_mass_mode = CENTER_OF_MASS_MODE_CUSTOM; center_of_mass = com; var d: Vector3 = o.at - com
	inertia = o.turn + o.kg * Vector3(d.y * d.y + d.z * d.z, d.x * d.x + d.z * d.z, d.x * d.x + d.y * d.y) + _inertia(more, com)

func place(t: Transform3D) -> void:
	for b in [self] + axles: b.linear_velocity = Vector3.ZERO; b.angular_velocity = Vector3.ZERO
	wake(); global_transform = t; known = Vector3.ZERO; impact.reset(); tyre.reset(); push.fill(0); was_v.fill(Vector3.ZERO); was_w.fill(Vector3.ZERO)
	for m in axles.size(): axles[m].global_transform = t * Transform3D(Basis(), hook(m) - Vector3(0, REST, 0))
	lab.w.fill(0); lab.e = lab.idle * TAU / 60.0; steer = 0; handwheel = 0; box.gear = 0; box.target = 0
	ebrake = false; slip_angle = 0; drift = 0; _grounded_t = 1.0; _prev_steer = 0; _prev_gas = 0; _flick = 0; _feint = 0; _feint_dir = 0; lab._fy.fill(0)

static func stop_force(l: float, v: float) -> float:
	var bump := maxf(0, .06 - l); var ext := maxf(0, l - (DROOP - .03)); var closing := maxf(0, v) if bump > 0 else minf(0, v) if ext > 0 else 0.0
	return 185000 * bump + 1300000 * bump * bump + 900000 * maxf(0, .02 - l) - 9000 * ext - 300000 * ext * ext + 4200 * closing / (1 + absf(closing) / 2.4)

## The lab's own springs and dampers (liveAxle.ts, labSuspension): spring, stops, damper, bar.
func _lab(l: float, v: float, hot: float, other: float) -> Array:
	var x := .215 - l; var u := clampf(v, -8, 8); var bump := maxf(0, x - .145); var drop := maxf(0, -x - .195)
	var zone := 1 + 2.6 * smoothstep(0, 1, (x - .09) / .09) + 1.2 * smoothstep(0, 1, (-x - .10) / .09)
	return [maxf(0, 1286 * 9.81 / 4 + setup.spring * 1000 * (x + .9 * maxf(0, x - .09))), 185000 * bump + 1300000 * bump * bump - 265000 * drop - 1600000 * drop * drop + 4200 * (maxf(0, u) if bump > 0 else minf(0, u) if drop > 0 else 0.0),
		(setup.comp if u >= 0 else setup.reb) * u / (1 + absf(u) / 2.4) * zone * clampf(1 - (hot - 65) * .003, .55, 1), (other - l) * setup.sway * 240]

## Main spring and end stops at a strut length. Another vehicle's spring is the same one told over: so much of its length,
## carrying so much more or less, so much stiffer (k: front or rear).
const EVEN := .20; const EVEN_N := 3720.0
func _strut(l: float, s: float, hot: float, k := 0) -> float:
	if not stock:
		var p := EVEN + (l - ride) / play; var f: float = firmness[k]; return bears[k] * ((1 - f) * EVEN_N * clampf((.42 - p) / .12, 0, 1) + f * _coil(p) + stop_force(p, s))
	if setup.springs == "lab": var q := _lab(l, s, hot, l); return q[0] + q[1]
	var x := REST - l; var xc := clampf(x, 0, .26); var end := maxf(0, (xc - .205) / .055); var motion := .904 + .06 * maxf(0, xc - .12) / .14
	return (37200 * xc * (motion / .904) * (motion / .904) + 16000 * maxf(0, xc - .145) + 4200 * end * end) * (maxf(1, x / xc) if xc > 0 else 1.0) + stop_force(l, s)

func _coil(l: float) -> float:
	var x := REST - l; var xc := clampf(x, 0, .26); var end := maxf(0, (xc - .205) / .055); var motion := .904 + .06 * maxf(0, xc - .12) / .14
	return (37200 * xc * (motion / .904) * (motion / .904) + 16000 * maxf(0, xc - .145) + 4200 * end * end) * (maxf(1, x / xc) if xc > 0 else 1.0)

func _suspend(up: Vector3, st: PhysicsDirectBodyState3D, hold: float) -> void:
	for k in 2:
		if not solid[k]: _free(k, up, st, hold); continue
		var a := axles[on[k * 2]]; var as_ := PhysicsServer3D.body_get_direct_state(a.get_rid()); a.physics_material_override.friction = hold; var wide: float = track[k]
		# Jolt only estimates contact impulses. The axle's own motion gives the exact wheel load:
		# ground = mass * (acceleration + g) + what the springs pushed down last tick.
		var lift: float = a.mass * ((as_.linear_velocity - was_v[k]) / DT + Vector3(0, 9.81, 0)).dot(up); var twist: float = a.inertia.z * (as_.angular_velocity - was_w[k]).dot(global_basis.z) / DT / wide
		was_v[k] = as_.linear_velocity; was_w[k] = as_.angular_velocity
		var real := [push[k * 2] + (lift - twist) * .5, push[k * 2 + 1] + (lift + twist) * .5]
		var best := [-1.0, -1.0]; var hub := []; var anchor := []; var v := [0.0, 0.0]
		for j in 2:
			var i := k * 2 + j; var x := wide if j else -wide; touch[i] = false
			hub.append(a.global_transform * Vector3(x, 0, 0)); anchor.append(global_transform * Vector3(x, -.13, half if k == 0 else -half)); length[i] = (anchor[j] - hub[j]).dot(up)
			v[j] = (as_.get_velocity_at_local_position(hub[j] - a.global_position) - st.get_velocity_at_local_position(hub[j] - global_position)).dot(up)
		for c in as_.get_contact_count():
			var j := as_.get_contact_local_shape(c) - 1
			if j < 0: continue
			var n := as_.get_contact_local_normal(c); var f := absf(as_.get_contact_impulse(c).dot(n)) / DT
			if n.dot(up) < .18 or f <= best[j] or real[j] <= 0: continue
			var i := k * 2 + j; best[j] = f; touch[i] = true; normal[i] = n; point[i] = as_.get_contact_collider_position(c); raw[i] = minf(24000 * bears[k], real[j] / n.dot(up)); load_[i] = minf(LIMIT * bears[k], raw[i])
			_ground(i, as_.get_contact_collider_object(c))
		# The ball under the wheel stays round. The tyre's squash is a second spring in line with the suspension's: the hub
		# really sits that much lower, so the strut is that much longer (liveAxle.ts).
		for j in 2: length[k * 2 + j] += tyre.squash[k * 2 + j]
		var struts := [length[k * 2], length[k * 2 + 1]]
		if not stock:
			for j in 2: _press(k, j, struts, up, v[j], hub[j], anchor[j], a, a.mass * 4.905)
			continue
		for j in 2:
			var i := k * 2 + j; var flex := tyre.flex(i); var l: float = struts[j] + flex; var s: float = v[j]; var x := REST - l; var free: float = l - tyre.squash[i]
			var xc := clampf(x, 0, .26); var end := maxf(0, (xc - .205) / .055); var motion := .904 + .06 * maxf(0, xc - .12) / .14; var ratio := (motion / .904) * (motion / .904)
			var spring := 37200 * xc * ratio + 16000 * maxf(0, xc - .145) + 4200 * end * end; var q := maxf(0, absf(s) * motion - .24) / .65
			var c := ratio * (.42 + .58 / (1 + q * q)) * (1 - clampf((oil[i] - 85) / 150, 0, .3)); var rate := spring / xc if xc > 0 else 37200 * ratio
			var damp := 6820 * c * (1 + .65 * end * end) if s > 0 else 7750 * c * (1 + .32 * maxf(0, 1 - xc / .055))
			var damper := s * (minf(damp, 670) if x < 0 else damp / (1 + damp * DT / 55))
			var rally_arb := smoothstep(.25, .55, _grounded_t)
			var bar_stiff := lerpf(2200.0 if k else 3600.0, 3450.0 if k else 2350.0, rally_arb)
			var bar: float = (struts[1 - j] - struts[j]) * bar_stiff
			var push_ := rate * maxf(0, x) + stop_force(l, s) + damper + bar
			if setup.springs == "lab": var q_ := _lab(l, s, oil[i], l + struts[1 - j] - struts[j]); bar = q_[3]; damper = q_[2]; push_ = q_[0] + q_[1] + q_[2] + q_[3]
			# A tyre pressed to the ground is held by it: there the shock works against the body, not the light axle, and
			# gives the lab's full 3000 / 4300 N·s/m. It never pulls the tyre off. Off the bump stop it swallows more.
			elif touch[i]:
				var k_ := (3000.0 if s > 0 else 4300 * (1 + 1.4 * smoothstep(0, 1, (.15 - l) / .09))) * clampf(1 - (oil[i] - 85) / 150 * .3, .7, 1); var held := s * maxf(damp / (1 + damp * DT / 55), k_ / (1 + k_ * DT / 380)); var rest := push_ - damper
				damper = held if s > 0 else maxf(held, minf(damper, -rest)); push_ = rest + damper
			# Settled together with the springs, so neither can pump the other. The axle's own weight and the blow it takes
			# when it meets the ground press the tyre too.
			var more := damper + bar + a.mass * 4.905 + (maxf(0, raw[i] - push[i] - 1300) if touch[i] else 0.0); var hot := oil[i]
			var d_ := tyre.squeeze(i, DT, touch[i], func(d: float) -> float: return _strut(free + d, s, hot) + more); push_ = _strut(free + d_, s, hot) + damper + bar; length[i] = free + d_
			var was := push[i]; push[i] = clampf(push_, -6500, LIMIT * 2.8); var f := up * push[i]; jolt = maxf(jolt, absf(push[i] - was))
			apply_force(f, anchor[j] - global_position); known += f * DT / mass; a.apply_force(-f, hub[j] - a.global_position)
			oil[i] = clampf(oil[i] + DT * (maxf(0, damper * s) / 2100 - (oil[i] - 24) / 220), 20, 200)
			if not touch[i]: load_[i] = 0; raw[i] = 0

## What a wheel stands on.
func _ground(i: int, what: Object) -> void:
	var rock: bool = what != null and what.has_meta("stone") # gone when its ground was just remade
	firm[i] = not what is RigidBody3D; on_board[i] = not kit.boards.is_empty() and kit.on(point[i].x, point[i].z); under[i] = 0 if on_board[i] else 4 if rock else World.kind(point[i].x, point[i].z) # a ribbed plate, not the mud
	if rock and not on_stone[i]: stone = maxf(stone, minf(8, absf(speed)))
	on_stone[i] = rock

## Two wheels that move by themselves: each is a body of its own that slides up and down under the chassis.
func _free(k: int, up: Vector3, st: PhysicsDirectBodyState3D, hold: float) -> void:
	var v := [0.0, 0.0]; var hub := []; var anchor := []
	for j in 2:
		var i := k * 2 + j; var a := axles[on[i]]; var as_ := PhysicsServer3D.body_get_direct_state(a.get_rid()); a.physics_material_override.friction = hold; var m: int = on[i]
		var real: float = push[i] + a.mass * ((as_.linear_velocity - was_v[m]) / DT + Vector3(0, 9.81, 0)).dot(up); was_v[m] = as_.linear_velocity; touch[i] = false; var best := -1.0
		hub.append(a.global_position); anchor.append(global_transform * hook(m)); length[i] = (anchor[j] - hub[j]).dot(up) + tyre.squash[i]; v[j] = (as_.linear_velocity - st.get_velocity_at_local_position(hub[j] - global_position)).dot(up)
		for c in as_.get_contact_count():
			var n := as_.get_contact_local_normal(c); var f := absf(as_.get_contact_impulse(c).dot(n)) / DT
			if n.dot(up) < .18 or f <= best or real <= 0: continue
			best = f; touch[i] = true; normal[i] = n; point[i] = as_.get_contact_collider_position(c); raw[i] = minf(24000 * bears[k], real / n.dot(up)); load_[i] = minf(LIMIT * bears[k], raw[i]); _ground(i, as_.get_contact_collider_object(c))
	var both := [length[k * 2], length[k * 2 + 1]]
	for j in 2: var a := axles[on[k * 2 + j]]; _press(k, j, both, up, v[j], hub[j], anchor[j], a, a.mass * 9.81)

## Spring, stops, damper, bar and tyre of one wheel of any vehicle but the Wildter: the same laws as below, in shares of what its corner carries.
func _press(k: int, j: int, both: Array, up: Vector3, s: float, hub: Vector3, anchor: Vector3, a: RigidBody3D, own_n: float) -> void:
	var i := k * 2 + j; var b: float = bears[k]; var flex := tyre.flex(i); var l: float = both[j] + flex; var p := EVEN + (l - ride) / play; var free: float = l - tyre.squash[i]; var x := REST - p
	var xc := clampf(x, 0, .26); var end := maxf(0, (xc - .205) / .055); var motion := .904 + .06 * maxf(0, xc - .12) / .14; var ratio := (motion / .904) * (motion / .904); var q := maxf(0, absf(s) * motion - .24) / .65
	var warm := 1 - clampf((oil[i] - 85) / 150, 0, .3); var c := ratio * (.42 + .58 / (1 + q * q)) * warm * oils; var limit_: float = light[k]
	var damp := 6820 * c * (1 + .65 * end * end) if s > 0 else 7750 * c * (1 + .32 * maxf(0, 1 - xc / .055)); var damper := s * (minf(damp, 670 * oils) if x < 0 else damp / (1 + damp * DT / limit_))
	var rally := smoothstep(.25, .55, _grounded_t); var bar: float = (both[1 - j] - both[j]) * lerpf(2200.0 if k else 3600.0, 3450.0 if k else 2350.0, rally) * bow[k]; var base := _strut(l, s, oil[i], k) / b
	if touch[i]:
		var k_: float = (3000.0 if s > 0 else 4300 * (1 + 1.4 * smoothstep(0, 1, (.15 - p) / .09))) * oils * warm; var held := s * maxf(damp / (1 + damp * DT / limit_), k_ / (1 + k_ * DT / 380)); var rest := base + bar; damper = held if s > 0 else maxf(held, minf(damper, -rest))
	var side := (damper + bar) * b; var more := side + own_n + (maxf(0, raw[i] - push[i] - 1300 * b) if touch[i] else 0.0); var hot := oil[i]
	var d_ := tyre.squeeze(i, DT, touch[i], func(d: float) -> float: return _strut(free + d, s, hot, k) + more); length[i] = free + d_
	var was := push[i]; push[i] = clampf(_strut(free + d_, s, hot, k) + side, -6500 * b, LIMIT * 2.8 * b); var f := up * push[i]; jolt = maxf(jolt, absf(push[i] - was) / b)
	apply_force(f, anchor - global_position); known += f * DT / mass; a.apply_force(-f, hub - a.global_position)
	oil[i] = clampf(oil[i] + DT * (maxf(0, damper * s) / 2100 - (oil[i] - 24) / 220), 20, 200)
	if not touch[i]: load_[i] = 0; raw[i] = 0

## Parked with its engine off the truck comes to rest, as in the web game (drive.ts): held by its brakes on four wheels, on
## something that does not move, Jolt lets it sleep and nothing is worked out until something touches it or is changed.
var still := 0; var asleep := false; var slept := 0; var lain := []; var firm: Array[bool] = [false, false, false, false]
func _ask() -> Array: return [throttle, steer_in, brake_in, handbrake, ebrake, running, tethered, wetness, mass, setup.hash(), box.mode, box.lock_front, box.lock_rear, box.lock_centre, box.target, kit.cold.duplicate(), kit.boards.size(), kit.spare.job.is_empty()]
func _rest() -> bool:
	if not asleep:
		if still < 120: return false
		for b: RigidBody3D in [self] + axles: b.linear_velocity = Vector3.ZERO; b.angular_velocity = Vector3.ZERO; b.sleeping = true
		asleep = true; slept = 0; lain = _ask(); known = Vector3.ZERO; was_v.fill(Vector3.ZERO); was_w.fill(Vector3.ZERO); speed = 0; jolt = 0; stone = 0
	kit.step(DT, setup, touch, tyre.squash, under, 0); slept += 1
	if slept % 30 == 0: # tyres and shocks go on cooling
		tyre.step(DT * 30, kit.cold, raw, touch, pace, rub, under)
		for i in 4: oil[i] = clampf(oil[i] - DT * 30 * (oil[i] - 24) / 220, 20, 200)
	if sleeping and axles.all(func(a: RigidBody3D) -> bool: return a.sleeping) and lain == _ask(): return true
	wake(); return false
func wake() -> void:
	still = 0
	if asleep: asleep = false; for b: RigidBody3D in [self] + axles: b.sleeping = false

func drive() -> void:
	if _rest(): return
	known = Vector3(0, -9.81 * DT, 0); var st := PhysicsServer3D.body_get_direct_state(get_rid()); var b := global_basis; var up := b.y; var vel := linear_velocity
	speed = vel.dot(b.z); var fast := absf(speed); var gas := throttle
	var along := signf(box.target) == signf(speed); var inter := box.auto and box.target != 0 and along and gas * signf(speed) < 0 and fast > .45
	var brake := (1.0 if inter else brake_in) if box.auto else maxf(brake_in, -gas)
	var omega := PackedFloat64Array([lab.w[1], lab.w[0], lab.w[3], lab.w[2]])
	pedal = brake; box.step(DT, (0.0 if inter else gas) if box.auto else maxf(0, gas), brake, omega, speed)
	# The front wheels are held at the slip the ground under them pays best for, with counter-steer lock and SAT in a slide.
	var across := vel.dot(b.x); var yaw_rate := angular_velocity.dot(up); var turn := yaw_rate * (1.35 if stock else half * 1.08); var den := maxf(1, fast)
	slip_angle = atan2(across, maxf(1.5, fast)) if speed > 1.5 else 0.0
	var steer_vel := (steer_in - _prev_steer) / DT; _prev_steer = steer_in
	var lift_off := clampf((_prev_gas - absf(gas)) / (DT * 3.2), 0.0, 1.0); _prev_gas = absf(gas)
	if absf(steer_in) > .32 and fast > 6.0:
		if _feint > .15 and steer_in * _feint_dir < -.2 and absf(steer_vel) > 2.0: _flick = 1.0; _feint = 0.0
		else: _feint = minf(1.0, _feint + DT * 3.2); _feint_dir = signf(steer_in)
	else: _feint = maxf(0.0, _feint - DT * 2.2)
	var tarmac := (under[0] == 0 or under[1] == 0) and (under[2] == 0 or under[3] == 0)
	if absf(steer_in) > .65 and absf(steer_vel) > 1.8 and fast > (10.5 if tarmac else 6.5):
		_flick = maxf(_flick, (.52 + .48 * maxf(lift_off, brake)) if tarmac else 1.0)
	elif not tarmac and absf(steer_in) > .72 and fast > 8.5 and lift_off > .25:
		_flick = maxf(_flick, .82)
	_flick = maxf(0.0, _flick - DT * (1.25 + absf(slip_angle) * 1.35))
	var hb_active := handbrake or ebrake
	var want_drift := clampf((absf(slip_angle) - deg_to_rad(5.5)) / deg_to_rad(17.0), 0.0, 1.0) * smoothstep(3.5, 7.2, fast)
	if hb_active and fast > 4.0 and absf(steer_in) > .2: want_drift = maxf(want_drift, .48)
	drift += (want_drift - drift) * (1.0 - exp(-DT * (9.5 if want_drift > drift else 4.5)))
	var trail := clampf((brake - .15) / .48, 0.0, 1.0) * clampf((absf(steer_in) - .14) / .42, 0.0, 1.0) * smoothstep(4.5, 8.8, fast)
	var initiate := clampf(maxf(_flick, maxf(trail, 1.0 if hb_active and fast > 4.0 else 0.0)), 0.0, 1.0)
	var held_ := 0.0; var most := 0.0; var best := 0.0
	for i in 2: if touch[i] and load_[i] > 0: held_ += load_[i]; most += lab.limit[i ^ 1]; best += load_[i] * (Dynamics.HARD[lab.kind[i ^ 1]][4] if Dynamics.HARD.has(lab.kind[i ^ 1]) else .22)
	var aim := Dynamics.steer_aim_drift(steer_in, speed, (across + turn) / den, (across - turn) / den, most / held_ if held_ > 0 else .7, best / held_ if held_ > 0 else .26, drift, initiate, wide_[0], wide_[1], wide_[2])
	var countering := slip_angle * aim > .01 or (absf(slip_angle) > .09 and absf(aim) < absf(steer))
	var blend := (.15 / (1 + fast * .05)) * (2.6 if countering else 2.15 if initiate > .22 else 1.0)
	handwheel += (steer_in * 2.5 * PI - handwheel) * blend; steer += (aim - steer) * minf(.58, blend)
	var dir := signf(box.target) if box.target else signf(gas)
	if fast < .25 and absf(gas) < .05: hill_hold = 2.0
	elif speed * dir > 1: hill_hold = 0.0
	else: hill_hold = maxf(0, hill_hold - DT)
	var back := -speed * dir if dir != 0 and absf(gas) > .05 else 0.0; var soft := false
	for i in 4: if touch[i] and under[i] in [2, 3, 5, 6, 7, 8]: soft = true
	var release := clampf((absf(gas) - .08) * 2, 0, 1) * clampf((2 - hill_hold) / .4, 0, 1) if soft and running and gas * dir > 0 else 0.0
	var assist := minf(1, back * 40) * (1 - release) if hill_hold > 0 and back > .02 else 0.0
	var tangent := tan(steer); var all: bool = touch[0] and touch[1] and touch[2] and touch[3]; var flat := Vector2(vel.x, vel.z).length()
	if not touch.has(true): _grounded_t = 0.0
	elif touch.count(true) >= 3: _grounded_t = minf(1.0, _grounded_t + DT)
	var planted := _grounded_t > .38
	var ack := ack_ * (1.0 - (.85 * drift if planted else 0.0))
	for i in 4: angle[i] = atan(tangent / (1 - (1 if i % 2 else -1) * tangent * ack)) if i < 2 else 0.0
	var hb_on := handbrake or ebrake
	var hold_speed := .6 if (hb_on or brake > .3) and all and absf(vel.y) < .35 else .18
	var hold := maxf(.045, .95 if hb_on else brake * .88) if absf(gas) < .02 and not tethered and flat < hold_speed else 0.0
	_suspend(up, st, hold); tyre.step(DT, kit.cold, raw, touch, pace, rub, under); kit.step(DT, setup, touch, tyre.squash, under, speed)
	var jack := kit.spare.hold(self, DT)
	if jack.has("push"): known += jack.push / mass; apply_impulse(jack.push, jack.at)
	elif jack: kit.messages.append("Araç krikodan kaydı · yeniden başla")
	var fw := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]; var sd := fw.duplicate()
	for i in 4:
		var k := i ^ 1; var n: Vector3 = normal[i] if touch[i] else Vector3.UP; var f := (b * Vector3(sin(angle[i]), 0, cos(angle[i]))).slide(n).normalized(); var s := n.cross(f); fw[i] = f; sd[i] = s
		var v := st.get_velocity_at_local_position(point[i] - global_position) if touch[i] else Vector3.ZERO
		lab.kind[k] = "air" if not touch[i] else "rock" if on_board[i] else "wet" if wetness == 1 and under[i] == 4 else GRIP_KIND[under[i]]; lab.surface_id[k] = 4 if on_board[i] else maxi(0, under[i]); lab.load_[k] = load_[i]; lab.scale[k] = LAX[under[i]] * (1.0 if on_board[i] else lerpf(1, SOAKED[under[i]], wetness)) * tyre.grip[i] * (1.0 if stock else holds[under[i]]) if touch[i] else 0.0
		if planted and touch[i] and (_flick > .04 or trail > .08 or (not tarmac and fast > 6.5 and absf(steer_in) > .52)):
			var loose_turn := .85 * smoothstep(6.5, 11.5, fast) * clampf((absf(steer_in) - .48) / .52, 0.0, 1.0) if under[i] != 0 and under[i] != 4 else 0.0
			var transfer := maxf(maxf(_flick * (.55 + .45 * maxf(lift_off, brake)) if under[i] == 0 else _flick, trail * .92), loose_turn)
			lab.scale[k] *= (1.0 + .22 * transfer) if i < 2 else (1.0 - .56 * transfer)
		lab.air[k] = tyre.psi[i]; lab.roll[k] = tyre.roll[i]; lab.steer[k] = angle[i]; lab.du[k] = v.dot(f); lab.dv[k] = v.dot(s)
		var sunk := maxf(0, ruts.depth(point[i].x, point[i].z)) if touch[i] and ruts and not on_board[i] else 0.0; lab.rut[k] = sunk * tyre.plough[i]
		if touch[i] and ruts and not on_board[i] and absf(normal[i].y) > .5:
			var spin := minf(1, maxf(0, absf(lab.slip[k]) - .15) * 1.5) * clampf((absf(lab.w[k]) * radius - 1.2) / 3, 0, 1); var wet := 1.0 if under[i] == 6 else wetness
			lab.scale[k] *= 1 - minf(.28, minf(.08, sunk * .65) * wet * 3.5)
			if fast > .65 or absf(gas) > .05 and (fast > .2 or spin > .06): ruts.stamp(point[i].x, point[i].z, f.x, f.z, tyre.press[i], spin, fast, wet, under[i])
	lab.simcade = planted; lab.ebrake = ebrake and planted; lab.trail_brake = trail if planted else 0.0; lab.drift_assist = drift if planted else 0.0
	lab.rear_only = box.mode == "2H"; lab.low = box.mode == "4L"; lab.front_only = setup.drive == "fwd" and not lab.rear_only; lab.centre = 0 if lab.rear_only else 2 if setup.drive == "4lock" or box.lock_centre else 1 if setup.drive == "4lsd" else 0
	lab.front = 2 if box.lock_front else 1 if setup.lsd_front else 0; lab.rear = 2 if box.lock_rear else 1 if (setup.lsd_rear or drift > .18) else 0; lab.psi = setup.psi; lab.bias = setup.bias; lab.abs_ = setup.abs; lab.tcs = setup.tcs; lab.own_clutch = setup.clutch == "auto"; lab.engage = setup.engage
	lab.ratio = box.lab() if running and box.shift_clock <= 0 else 0.0; lab.auto_box = box.auto and lab.converter; lab.off = not running
	lab.gas = 100 * maxf(0, -gas if box.auto and box.target < 0 else gas) if running and not inter else 0.0; lab.brake = 100 * maxf(brake, assist); lab.park = handbrake
	var parked := lab.angle.duplicate(); var spun := lab.w[0] + lab.w[1] + lab.w[2] + lab.w[3]; lab.advance()
	# In the air nothing slows the turning but the air itself, and the wheels are the only thing to push against:
	# throttle spins them up and lifts the nose, the brake stops them and drops it (2.4 kg·m² each).
	if aloft != not touch.has(true): aloft = not aloft; angular_damp = .04 if aloft else .45
	if aloft: apply_torque_impulse(b.x * -2.4 * (lab.IW / 3.8) * (lab.w[0] + lab.w[1] + lab.w[2] + lab.w[3] - spun))
	# The body scrapes and bounces by what it lies on.
	var lies := World.kind(global_position.x, global_position.z)
	if lies + 100 * wetness != skin: skin = lies + 100 * wetness; physics_material_override.friction = Impact.grip(lies, wetness); physics_material_override.bounce = Impact.bounce(lies)
	if not running: lab.e = maxf(0, lab.e - DT * 40)
	rpm = lab.e * 30 / PI
	for i in 4: pace[i] = lab.du[i ^ 1]; rub[i] = absf(lab.ix[i ^ 1] / DT * (lab.w[i ^ 1] * radius - pace[i])) if touch[i] and hold == 0 else 0.0
	if hold > 0 and all and flat < .04: lab.angle = parked; lab.w.fill(0)
	still = still + 1 if hold > .1 and not running and lab.e <= 0 and kit.spare.job.is_empty() and all and not on_board.has(true) and not firm.has(false) and absf(handwheel - steer_in * 2.5 * PI) < 1e-3 and vel.length() < .01 and angular_velocity.length() < .01 and axles.all(func(a: RigidBody3D) -> bool: return a.linear_velocity.length() < .015) else 0
	if not stock: var wind := -vel * minf(vel.length() * car.area * DT / mass, .2); known += wind; apply_central_impulse(wind * mass)
	if hold > 0: return
	for i in 4:
		if touch[i]:
			var j_long: Vector3 = fw[i] * lab.ix[i ^ 1]; var j_lat: Vector3 = sd[i] * lab.iy[i ^ 1]
			var arm: Vector3 = (point[i] as Vector3) - global_position
			var relief := (.25 * smoothstep(3200.0, 9200.0, absf(lab.iy[i ^ 1]) / DT / bears[i / 2])) if planted else 0.0
			known += (j_long + j_lat) / mass
			apply_impulse(j_long, arm); apply_impulse(j_lat, arm + up * relief)
	# Keep full 0.45 roll/pitch damping for jump landings; when planted on ground, free yaw during drift/flick and damp over-rotation.
	if planted and all and fast > 4.0 and up.y > .82:
		var yaw_free := clampf(maxf(drift, initiate * .9), 0.0, 1.0) * (1.0 - smoothstep(deg_to_rad(23.0), deg_to_rad(33.0), absf(slip_angle)))
		if yaw_free > .02 and absf(yaw_rate) < 2.4:
			apply_torque_impulse(up * (yaw_rate * 1150.0 * yaw_k * yaw_free * DT))
		if not tarmac and fast > 6.8 and absf(steer_in) > .58 and absf(slip_angle) < deg_to_rad(24.0):
			var off_rot := signf(steer_in) * smoothstep(6.8, 12.0, fast) * (.45 + .55 * maxf(_flick, 1.0 - absf(gas) * .5)) * (1.0 - smoothstep(deg_to_rad(18.0), deg_to_rad(26.0), absf(slip_angle)))
			apply_torque_impulse(up * (off_rot * 2400.0 * yaw_k * DT))
		if absf(slip_angle) > deg_to_rad(26.0) and slip_angle * yaw_rate < 0.0 and absf(yaw_rate) > 1.05:
			var damp_tau := -signf(yaw_rate) * (absf(yaw_rate) - 1.05) * smoothstep(deg_to_rad(26.0), deg_to_rad(45.0), absf(slip_angle)) * 1850.0 * yaw_k * DT
			apply_torque_impulse(up * damp_tau)

## At the start of a tick: what the last one did to the truck.
func feel() -> void:
	var i := touch.find(true); impact.step(DT, linear_velocity, known, angular_velocity, global_basis, touch, normal[i] if i >= 0 else global_basis.y, under[i] if i >= 0 else 5, mass + under_kg)

## The frame of an axle for the picture: the live axle itself, or the middle of its two wheels.
func beam(k: int, axle: Array) -> Transform3D:
	if solid[k]: return axle[on[k * 2]]
	var r: Transform3D = axle[on[k * 2]]; var l: Transform3D = axle[on[k * 2 + 1]]; return Transform3D(r.basis, (r.origin + l.origin) * .5)

## Wheel transforms in the truck's frame, for the picture.
func hubs(frame: Transform3D, axle: Array) -> Array:
	var o := []; var inv := frame.affine_inverse()
	for i in 4: o.append(inv * axle[on[i]] * Transform3D(Basis(Vector3.UP, angle[i]) * Basis(Vector3.RIGHT, fmod(lab.angle[i ^ 1], TAU)), Vector3(0.0 if not solid[i / 2] else track[i / 2] if i % 2 else -track[i / 2], 0, 0)))
	return o
