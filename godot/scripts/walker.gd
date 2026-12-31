class_name Walker extends CharacterBody3D
const PERSON_LAYER := 4
## On-foot player (walker.ts): a capsule 1.7 m tall, eyes at 1.62 m. The origin is at the feet.
var forward := 0.0; var strafe := 0.0; var run := false; var jump := false; var yaw := 0.0
var seat := Vector3.INF ## sitting: the eye rests here and the feet stay
var bound := false ## inside a vehicle: the stick moves the seat itself (Camp.shift), only a jump gets one out
var vx := 0.0; var vz := 0.0 ## a body takes a moment to start and to stop
var speed := 0.0; var vy := 0.0; var grounded := false
const FLOAT := 1.28
var depth := 0.0; var swim := false ## metres of water above the soles; past FLOAT it carries the swimmer

func _ready() -> void:
	collision_mask |= PERSON_LAYER
	var c := CollisionShape3D.new(); var s := CapsuleShape3D.new(); s.radius = .3; s.height = 1.7; c.shape = s; c.position.y = .87; add_child(c)
	floor_max_angle = deg_to_rad(48); floor_snap_length = .35; safe_margin = .02; floor_stop_on_slope = true

static func clear(space: PhysicsDirectSpaceState3D, feet: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); var s := CapsuleShape3D.new(); s.radius = .3; s.height = 1.7; q.shape = s; q.transform.origin = feet + Vector3(0, .97, 0)
	return space.intersect_shape(q, 1).is_empty()

func eye() -> Vector3: return seat if seat != Vector3.INF else global_position + Vector3(0, 1.62, 0)

## `slow`: 0..1, how much a load in the arms holds back.
func step(dt: float, slow := 0.0) -> void:
	if seat != Vector3.INF:
		speed = 0; vx = 0; vz = 0
		if not bound and (absf(forward) > .35 or absf(strafe) > .35) or jump: seat = Vector3.INF
		return
	var f := Vector3(sin(yaw), 0, cos(yaw)); var r := Vector3(-f.z, 0, f.x); var d := f * forward + r * strafe
	if d.length() > 1: d = d.normalized()
	var was := global_position; depth = maxf(0, World.water_level(was.x, was.z) - was.y); swim = depth > FLOAT - .06
	# Water holds the legs back; a swimmer has one pace and a slightly faster one.
	var wet := 1 - .62 * clampf(depth - .15, 0, 1); var top := ((1.9 if run else 1.25) if swim else (5.8 * minf(1, wet + .08) if run else 2.6) * wet) * (1 - slow)
	var k := 1 - exp(-dt * (2.6 if swim else (11.0 if d.length() > .05 else 20.0) if grounded else 2.5))
	vx += (d.x * top - vx) * k; vz += (d.z * top - vz) * k
	# Feet planted: the last of the speed is held by the soles, on a slope too.
	if grounded and d.length() <= .05 and Vector2(vx, vz).length() < .35: vx = 0; vz = 0
	if grounded and jump: vy = 4.6
	if swim: # held up by the water: eyes just above it, and one strong kick to climb out on a pier
		if jump and vy < 1 and depth < FLOAT + .25: vy = 3.9
		else: vy += ((depth - FLOAT - .02) * 26 - vy * 7) * dt
		var f_ := World.flow(was.x, was.z); vx += f_.x * dt * 2.6; vz += f_.y * dt * 2.6
	else: vy -= 9.81 * 1.7 * (1 - .35 * minf(1, depth)) * dt
	floor_snap_length = 0.0 if swim else .35
	velocity = Vector3(vx, vy, vz)
	# A kerb or a porch step up to 40 cm: try the same move from higher up, then settle down onto it.
	var go := Vector3(velocity.x, 0, velocity.z) * dt
	if grounded and go.length() > .001 and test_move(global_transform, go):
		var up := global_transform.translated(Vector3(0, .4, 0)); var ahead := go.normalized() * maxf(go.length(), .12)
		if not test_move(global_transform, Vector3(0, .4, 0)) and not test_move(up, ahead):
			var hit := KinematicCollision3D.new()
			if test_move(up.translated(ahead), Vector3(0, -.42, 0), hit) and hit.get_normal().y > .67: global_position += ahead + Vector3(0, .4 + hit.get_travel().y, 0); velocity.x = 0; velocity.z = 0
	move_and_slide(); grounded = is_on_floor()
	if grounded and vy < 0: vy = 0
	if vy > 0 and velocity.y < vy * .5: vy = 0
	var floor_y := World.height(global_position.x, global_position.z) - .05
	if global_position.y < floor_y: global_position.y = floor_y; vy = maxf(0, vy); grounded = true
	speed = Vector2(global_position.x - was.x, global_position.z - was.z).length() / dt
	if speed < Vector2(vx, vz).length() * .6: vx = (global_position.x - was.x) / dt; vz = (global_position.z - was.z) / dt
