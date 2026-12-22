class_name Gait
## How a walking head moves (gait.ts): up over the standing leg once a step, sideways once in two, springs for
## landing and starting. Small on purpose: a head is held steady.
var phase := 0.0; var x := 0.0; var y := 0.0; var roll := 0.0; var pitch := 0.0
var foot := 0 ## struck the ground this frame: -1 left, 1 right, 0 none
var amount := 0.0; var side := 0.0; var ahead := 0.0; var dip := 0.0; var fall := 0.0; var air := 0.0; var was := true; var rest := 0.0

func step(dt: float, forward: float, strafe: float, grounded: bool, vy: float) -> void:
	dt = minf(dt, .05); var v := Vector2(forward, strafe).length(); foot = 0
	amount += ((minf(1, v / 1.6) if grounded else 0.0) - amount) * (1 - exp(-dt * (7 if v > .3 else 5))); side += (strafe - side) * (1 - exp(-dt * 6)); ahead += (forward - ahead) * (1 - exp(-dt * 5))
	if grounded and v > .15:
		var before := floori(phase); phase += dt * v / clampf(.46 + .21 * v, .5, 1.75)
		if floori(phase) != before: foot = 1 if floori(phase) % 2 else -1
	if not grounded: air = minf(air, vy)
	elif not was: fall -= minf(2.2, maxf(0, -air - 1.2) * .34); air = 0
	was = grounded; fall += (-dip * 190 - fall * 19) * dt; dip += fall * dt
	var run := clampf((v - 3) / 2.5, 0, 1); var p := fmod(phase, 1); var a := amount; var arc := pow(sin(PI * p), .8) - .62; var bounce := -cos(TAU * (p - .08)) * .5
	rest += dt; y = a * ((1 - run) * .026 * arc + run * .05 * bounce) + dip + (1 - a) * .0035 * sin(rest * 1.5)
	var sway := sin(PI * phase); x = a * sway * (.017 + .006 * run); roll = -a * sway * (.0032 + .003 * run) - side * .0035
	pitch = a * .0035 * sin(TAU * p) * (1 + run) - ahead * .0012 + dip * .12
