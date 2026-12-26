class_name Chase
## Where the chase camera believes the truck is headed, and how far behind it there is room to stand.
## Aligns smoothly with the travel trajectory during lateral slides so the corner exit stays open in the frame.

var course := 0.0
var loose := 0.0 ## 1 while the truck has gone over, falling to 0 in the second after it is back on its wheels
var boom := 99.0; var side := 0.0; var slack := false
var drift := 0.0; var pan := 0.0; var slip := 0.0 ## 0..1 active drift framing, -1..1 lateral opening, signed slip angle

func reset(yaw: float) -> void:
	course = yaw; loose = 0; boom = 99; side = 0; slack = false; drift = 0; pan = 0; slip = 0

## `f` is the truck's forward axis, `up` the height of its up axis, `v` its speed.
func head(dt: float, f: Vector3, up: float, v: Vector3, fly := 0.0, yaw_rate := 0.0, ebrake := false) -> float:
	var lost := up < .55 or Vector2(f.x, f.z).length() < .5; var yaw := atan2(f.x, f.z)
	var flat := Vector2(v.x, v.z).length(); var fwd_v := v.dot(f)
	loose = 1.0 if lost else maxf(0, loose - dt / .9)
	if not lost and flat > 2.4 and fwd_v > 1.6 and up > .68:
		var vel_yaw := atan2(v.x, v.z); var beta := angle_difference(yaw, vel_yaw)
		slip = beta if absf(beta) < 1.35 else 0.0
		var mag := clampf((absf(slip) - deg_to_rad(6.0)) / deg_to_rad(18.0), 0.0, 1.0)
		var lead := .24 * clampf(absf(yaw_rate) - .40, 0.0, 1.0) if ebrake and flat > 4.5 else 0.0
		var want := clampf(mag + lead, 0.0, 1.0) * smoothstep(3.8, 7.6, flat) * (1.0 - clampf(fly * 1.4, 0.0, 1.0)) * smoothstep(.68, .85, up)
		drift += (want - drift) * (1.0 - exp(-dt * (6.2 if want > drift else 2.6)))
		var want_pan := clampf(slip / deg_to_rad(21.0), -1.0, 1.0) * sqrt(drift)
		pan += (want_pan - pan) * (1.0 - exp(-dt * 6.0))
	else:
		slip = 0.0
		drift += (0.0 - drift) * (1.0 - exp(-dt * 3.5))
		pan += (0.0 - pan) * (1.0 - exp(-dt * 4.0))
	# Back on its wheels: swing round at a pace the eye can follow, aligning toward trajectory while drifting.
	if not lost:
		var goal := yaw + slip * (.88 * drift)
		var by := angle_difference(course, goal)
		if loose == 0 and drift < .02 and (not slack or absf(by) < .12): slack = false; course = goal
		else:
			var cap := (2.6 + 2.2 * drift) * dt
			course += clampf(by * (1 - exp(-dt * (5.0 + 3.5 * drift))), -cap, cap)
		return course
	slack = true
	if flat > 3:
		var by := angle_difference(course, atan2(v.x, v.z))
		if absf(by) <= 1.2: course += by * (1 - exp(-dt * 2))
	return course

## In flight it looks where the truck is going, not where it is turning; `way` is that direction, `fly` how much it flies.
func ahead(dt: float, way: float, fly: float) -> float:
	var off := angle_difference(course, way); side += ((off * fly if absf(off) < 1.2 else 0.0) - side) * (1 - exp(-dt * 9))
	return course + side

## Distance to stand at: something passing between the two pulls the camera in quickly and lets it out slowly.
func reach(dt: float, want: float, free: float) -> float:
	var to := minf(want, free)
	boom = to if boom > want else boom + (to - boom) * (1 - exp(-dt * (16.0 if to < boom else 3.0)))
	return boom

## With no room behind, it looks over the roof instead of standing inside the truck.
static func lift(d: float) -> float: return maxf(0, 2.8 - d) * .95
