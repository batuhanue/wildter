class_name Chase
## Where the chase camera believes the truck is headed, and how far behind it there is room to stand.
## Same formulas as src/simulation/chase.ts.

var course := 0.0
var loose := 0.0 ## 1 while the truck has gone over, falling to 0 in the second after it is back on its wheels
var boom := 99.0; var side := 0.0; var slack := false

func reset(yaw: float) -> void: course = yaw; loose = 0; boom = 99; side = 0; slack = false

## `f` is the truck's forward axis, `up` the height of its up axis, `v` its speed.
func head(dt: float, f: Vector3, up: float, v: Vector3) -> float:
	var lost := up < .55 or Vector2(f.x, f.z).length() < .5; var yaw := atan2(f.x, f.z)
	loose = 1.0 if lost else maxf(0, loose - dt / .9)
	# Back on its wheels: swing round at a pace the eye can follow, then ride with the nose again.
	if not lost:
		var by := angle_difference(course, yaw)
		if loose == 0 and (not slack or absf(by) < .12): slack = false; course = yaw
		else: course += clampf(by * (1 - exp(-dt * 5)), -2.6 * dt, 2.6 * dt)
		return course
	slack = true
	if Vector2(v.x, v.z).length() > 3:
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
