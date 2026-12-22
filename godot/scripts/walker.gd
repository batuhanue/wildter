class_name Walker extends CharacterBody3D
## On-foot player (walker.ts): a capsule 1.7 m tall, eyes at 1.62 m. The origin is at the feet.
var forward := 0.0; var strafe := 0.0; var run := false; var jump := false; var yaw := 0.0
var speed := 0.0; var vy := 0.0; var grounded := false

func _ready() -> void:
	var c := CollisionShape3D.new(); var s := CapsuleShape3D.new(); s.radius = .3; s.height = 1.7; c.shape = s; c.position.y = .87; add_child(c)
	floor_max_angle = deg_to_rad(48); floor_snap_length = .35; safe_margin = .02; floor_stop_on_slope = true

static func clear(space: PhysicsDirectSpaceState3D, feet: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); var s := CapsuleShape3D.new(); s.radius = .3; s.height = 1.7; q.shape = s; q.transform.origin = feet + Vector3(0, .97, 0)
	return space.intersect_shape(q, 1).is_empty()

func eye() -> Vector3: return global_position + Vector3(0, 1.62, 0)

func step(dt: float) -> void:
	var f := Vector3(sin(yaw), 0, cos(yaw)); var r := Vector3(-f.z, 0, f.x); var d := f * forward + r * strafe
	if d.length() > 1: d = d.normalized()
	if grounded and jump: vy = 4.6
	vy -= 9.81 * 1.7 * dt
	var was := global_position; velocity = d * (6.0 if run else 3.2); velocity.y = vy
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
