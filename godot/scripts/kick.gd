class_name Kick
## What the chase camera feels: the truck's own jolts, not a canned animation. Knocks add up to a "trauma" that
## fades fast and shows squared. Same formulas as src/simulation/kick.ts.
var amount := 1.0; var trauma := 0.0; var rough := 0.0; var air := 0.0; var landed := 0.0 ## speed of the last touchdown
var x := 0.0; var y := 0.0; var pitch := 0.0; var yaw := 0.0; var roll := 0.0; var fov := 0.0
var last := Vector3.INF; var slow := 0.0; var fall := 0.0; var dip := 0.0; var dip_v := 0.0; var lift := 0.0; var clock := 0.0

static func hash_(n: float) -> float: var s := sin(n * 127.1) * 43758.5453; return (s - floorf(s)) * 2 - 1
static func noise(t: float, lane: int) -> float: var i := floorf(t); var f := t - i; var u := f * f * (3 - 2 * f); return hash_(i + lane * 57) * (1 - u) + hash_(i + 1 + lane * 57) * u
func reset() -> void: trauma = 0; rough = 0; air = 0; landed = 0; slow = 0; fall = 0; dip = 0; dip_v = 0; lift = 0; x = 0; y = 0; pitch = 0; yaw = 0; roll = 0; fov = 0; last = Vector3.INF
func add(n: float) -> void: trauma = minf(1, trauma + n)

## Once a physics step: velocity of the body and how many wheels touch.
func step(dt: float, v: Vector3, down: int) -> void:
	var l := last; last = v
	if l == Vector3.INF: return
	var ay := (v.y - l.y) / dt; var jolt := minf(60, absf(ay - slow))
	if down: dip_v -= clampf(ay - slow, -30, 30) * dt * .45 # the camera hangs on a spring behind the truck
	slow += (ay - slow) * (1 - exp(-dt * 4)); rough += ((jolt if down else 0.0) - rough) * (1 - exp(-dt * 7))
	var hit := Vector2(v.x - l.x, v.z - l.z).length()
	if hit > .9: add((hit - .9) * .16 + .12)
	if down and jolt > 22: add((jolt - 22) * .006)
	if not down: air += dt; fall = minf(fall, l.y)
	else:
		if air > .12 and fall < -.8: landed = -fall; add(minf(.8, landed * .115)); dip_v -= minf(3.4, landed * .55)
		air = 0; fall = 0
	trauma = maxf(0, trauma - dt * 1.35)

## Once a frame: how far the camera is off its place (m, rad, degrees of view).
func pose(dt: float, speed: float) -> void:
	dt = clampf(dt, 0, .05); clock += dt; var h := dt / 2
	for i in 2: dip_v += (-170 * dip - 13 * dip_v) * h; dip += dip_v * h
	var up := air > .15; lift += ((minf(1, air / .7) if up else 0.0) - lift) * (1 - exp(-dt * (4.0 if up else 8.0)))
	var m := amount; var fast := absf(speed); var a := minf(1, trauma * trauma + smoothstep(1.5, 9, rough) * .6 * minf(1, fast / 5)) * m; var t := clock * 9
	yaw = .026 * a * noise(t, 1); pitch = .042 * a * noise(t, 2) + dip * .16 * m; roll = .06 * a * noise(t * .8, 3)
	x = .09 * a * noise(t, 4); y = .11 * a * noise(t, 5) + (dip - lift * .3) * m; fov = (4 * lift + 4 * smoothstep(9, 30, fast) - dip * 12) * m
