class_name Impact
## Crashes and landings, with the numbers of the WILDTER World Physics Lab v2: the truck's real weight, how hard it is
## to turn over, what its body does on the ground, and what a knock did to it. Local axes: x left, y up, z forward.
## Same formulas as src/simulation/impact.ts.
const KG := 1800.0; const CG := .83; const AXLES := 264.0
const UP := (KG * CG - AXLES * .43) / (KG - AXLES) ## height of the sprung part's centre
const LIFT := AXLES * (CG - .43) * (CG - .43) + (KG - AXLES) * (UP - CG) * (UP - CG)
const SPRUNG := {kg = KG - AXLES, at = Vector3(0, UP - .76, -.07), turn = Vector3(2950 - AXLES * 1.5625 - LIFT, 3250 - AXLES * 1.5625 - 116, 990 - 116 - LIFT)}
# By World.KINDS: asphalt, gravel, dirt, mud, rock, grass, water, sand, snow.
const MU := [.78, .68, .66, .38, .78, .6, .38, .55, .2]
const GIVE := [1.0, .92, .9, .7, 1.0, .86, .75, .72, .68] ## soft ground swallows part of a landing
var stock := KG ## what the vehicle weighs by itself
var air := 0.0; var time := 0.0; var metres := 0.0 ## in flight now; the flight before the last touchdown
var landed := 0.0 ## speed into the ground at this step's touchdown, as a stock truck on asphalt would feel it
var hits := 0; var force := 0.0; var crashed := false ## hard hits, landings and crashes alike
var nose := 0.0; var side := 0.0 ## what came down first: -1..1, front and left positive
var knock := Vector3.ZERO; var twist := Vector3.ZERO ## this step's speed change that nothing explains, and the change of turning
var crash := {count = 0, closing = 0.0, dv = 0.0, impulse = 0.0, yaw = 0.0, from = Vector3.FORWARD}
var v := Vector3.ZERO; var down := 4
var last := Vector3.INF; var spin := Vector3.ZERO; var start := Vector3.ZERO; var since := 9.0; var gone := 0.0; var belly := 0.0; var quiet := 0.0

static func grip(kind: int, wet := 0.0) -> float: return .65 * MU[kind] * (1 - .3 * wet) ## bare metal keeps 65 % of the tyre's friction
static func bounce(kind: int) -> float: return .08 if kind == 0 or kind == 4 else .03

## Set down somewhere: settling on the springs is not a landing.
func reset() -> void: air = 0; landed = 0; nose = 0; side = 0; gone = 0; belly = 0; since = 9; quiet = 1.2; down = 4; last = Vector3.INF; knock = Vector3.ZERO; twist = Vector3.ZERO
func _strike(n: float, c: bool) -> void:
	if quiet <= 0: hits += 1; force = n; crashed = c

func step(dt: float, vel: Vector3, known: Vector3, turn_: Vector3, b: Basis, touch: Array[bool], ground: Vector3, kind: int, kg: float) -> void:
	var before := last; var turn := turn_ * b; v = vel; last = vel; down = touch.count(true); landed = 0; quiet = maxf(0, quiet - dt)
	if before == Vector3.INF: spin = turn; return
	var r := vel - before - known; knock = r * b; twist = turn - spin; spin = turn
	# Touchdown: only the speed into the slope counts, so a landing along a descent is a soft one.
	if down == 0:
		air += dt; gone += Vector2(vel.x, vel.z).length() * dt
		# Wheels up but held by something: the truck lies on its side or roof, it does not fly.
		belly = belly + dt if r.length() > .08 else maxf(0, belly - dt)
		if belly > .1: air = 0; gone = 0
	else:
		var into := -before.dot(ground)
		if air > .12 and into > .8 and quiet <= 0:
			landed = into * sqrt(kg / stock) * GIVE[kind]; var t := touch.map(func(o): return float(o))
			nose = (t[0] + t[1] - t[2] - t[3]) / down; side = (t[1] + t[3] - t[0] - t[2]) / down; time = air; metres = gone
			if landed > 1.6: _strike(landed, false)
		air = 0; gone = 0; belly = 0
	# Crash: opened by a sharp knock across the ground, then watched for 150 ms as the lab does.
	var flat := Vector2(knock.x, knock.z).length(); var hit := r.length()
	if since > .4 and flat > .6:
		start = before; since = 0
		if flat > 1.2: _strike(flat, true)
		crash = {count = crash.count + 1, closing = maxf(0, -before.dot(r / hit)), dv = 0.0, impulse = 0.0, yaw = 0.0, from = -knock / hit}
	if since < .15: crash.dv = maxf(crash.dv, (vel - start).length()); crash.impulse += hit * kg; crash.yaw = maxf(crash.yaw, absf(turn.y))
	since = clampf(since + dt, 0, 9)
