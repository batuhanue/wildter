class_name Kick
## What the chase camera feels: the truck's own knocks, not a canned animation. It hangs on a spring behind the truck
## and keeps its own speed when the truck loses some, so a wall throws it forward, a landing drops it and a wheel that
## lands first tips it. In a long flight the rig leans over the roof to look down the flight path, and the touchdown
## snaps it back to the horizon. Same formulas as src/simulation/kick.ts.
var amount := 1.0; var trauma := 0.0; var rough := 0.0; var air := 0.0; var landed := 0.0 ## speed of the last touchdown
var x := 0.0; var y := 0.0; var z := 0.0; var pitch := 0.0; var yaw := 0.0; var roll := 0.0; var fov := 0.0 ## camera offsets: right, up, forward, turns, view
var dive := 0.0; var fly := 0.0; var way := 0.0 ## lean of the rig over the truck, how much it is flying, where the flight goes
var known := false; var last_y := 0.0; var slow := 0.0; var lift := 0.0; var clock := 0.0; var buzz := 0.0; var punch := 0.0; var fall := 0.0; var dive_v := 0.0
var s := PackedFloat64Array([0, 0, 0, 0, 0]); var sv := PackedFloat64Array([0, 0, 0, 0, 0]) ## springs: left, up, forward, pitch, roll

static func hash_(n: float) -> float: var q := sin(n * 127.1) * 43758.5453; return (q - floorf(q)) * 2 - 1
static func noise(t: float, lane: int) -> float: var i := floorf(t); var f := t - i; var u := f * f * (3 - 2 * f); return hash_(i + lane * 57) * (1 - u) + hash_(i + 1 + lane * 57) * u
func reset() -> void:
	trauma = 0; rough = 0; air = 0; landed = 0; slow = 0; lift = 0; buzz = 0; punch = 0; fall = 0; dive = 0; dive_v = 0; fly = 0; x = 0; y = 0; z = 0; pitch = 0; yaw = 0; roll = 0; fov = 0; s.fill(0); sv.fill(0); known = false
func add(n: float) -> void: trauma = minf(1, trauma + n)

## Once a physics step, with what that step did to the truck.
func step(dt: float, i: Impact) -> void:
	var v := i.v; var was := last_y; var first := not known; last_y = v.y; known = true; air = i.air
	if first: return
	var ay := (v.y - was) / dt; var jolt := minf(60, absf(ay - slow))
	if i.down: sv[1] -= clampf(ay - slow, -30, 30) * dt * .45
	slow += (ay - slow) * (1 - exp(-dt * 4)); rough += ((jolt if i.down else 0.0) - rough) * (1 - exp(-dt * 7))
	if i.down and jolt > 22: add((jolt - 22) * .006)
	# A knock along the ground: the camera flies on while the truck is stopped.
	var k := i.knock; var flat := Vector2(k.x, k.z).length()
	if flat > .6:
		var g := .95 * minf(1, 13 / flat); sv[0] -= k.x * g; sv[2] -= k.z * g; add((flat - .6) * .11 + .12); buzz = maxf(buzz, minf(1, flat / 8)); punch = minf(9, punch + flat * .45)
	# A sudden turn of the body tips the picture with it.
	if absf(i.twist.x) > .25: sv[3] -= clampf(i.twist.x, -1.4, 1.4) * .3
	if absf(i.twist.z) > .25: sv[4] -= clampf(i.twist.z, -1.4, 1.4) * .45
	if i.landed > 0:
		var n := i.landed; var part := minf(1, n / 6); landed = maxf(landed, n); add(minf(.85, n * .115)); buzz = maxf(buzz, minf(1, n / 8))
		punch = minf(9, punch + n * .9); sv[1] -= minf(4.2, n * .6); sv[3] -= i.nose * part * .55; sv[4] += i.side * part * .8
	# Where the flight will be going a moment from now, so the landing is in the picture before it comes.
	fall = atan2(4 - v.y, maxf(4, Vector2(v.x, v.z).length())) * smoothstep(2, 8, Vector2(v.x, v.z).length())
	if i.air > 0 and Vector2(v.x, v.z).length() > 2: way = atan2(v.x, v.z)
	trauma = maxf(0, trauma - dt * 1.35)

## Once a frame: how far the camera is off its place.
func pose(dt: float, speed: float) -> void:
	dt = clampf(dt, 0, .05); clock += dt; var h := dt / 3; var up := air > .15; var m := amount; var fast := absf(speed); fly = smoothstep(.28, .8, air)
	var aim := fly * clampf(fall * (1.15 if fall > 0 else .3), -.12, 1.05); var stiff := 42.0 if air > .28 else 210.0; var damp := 12.0 if air > .28 else 15.0
	for n in 3:
		for j in 5: sv[j] += ((-170.0 if j < 3 else -240.0) * s[j] - (13.0 if j < 3 else 14.0) * sv[j]) * h; s[j] += sv[j] * h
		dive_v += ((aim - dive) * stiff - dive_v * damp) * h; dive += dive_v * h
	lift += ((minf(1, air / .7) if up else 0.0) - lift) * (1 - exp(-dt * (4.0 if up else 8.0))); buzz *= exp(-dt * 7); punch *= exp(-dt * 4.5)
	# Two shakes: the slow heave of a body on springs, and the short hard rattle of the hit itself.
	var a := minf(1, trauma * trauma + smoothstep(1.5, 9, rough) * .6 * minf(1, fast / 5)) * m; var b := buzz * m; var t := clock * 9; var q := clock * 19
	yaw = .026 * a * noise(t, 1) + .007 * b * noise(q, 6); pitch = .042 * a * noise(t, 2) + .014 * b * noise(q, 7) + (s[1] * .16 + s[3]) * m; roll = .06 * a * noise(t * .8, 3) + .012 * b * noise(q, 8) + s[4] * m
	x = .09 * a * noise(t, 4) + .03 * b * noise(q, 9) - s[0] * m; y = .11 * a * noise(t, 5) + .045 * b * noise(q, 10) + (s[1] - lift * .3) * m; z = s[2] * m
	fov = (4 * lift + 4 * fly + 4 * smoothstep(9, 30, fast) + punch - s[1] * 6) * m
