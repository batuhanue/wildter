class_name Gearbox extends RefCounted
## Gear choice and shift timing (drivetrain.ts). The torque itself comes from Dynamics.
const RATIOS := [3.9, 2.28, 1.51, 1.05, .81]
const LAB := [3.8, 2.25, 1.45, 1.0, .79]
const RPM := 30.0 / PI
var auto := true; var mode := "4H" ## 2H, 4H, 4L
var gear := 0; var target := 0; var shift_clock := 0.0; var hold_clock := 0.0
var lock_front := false; var lock_rear := false; var lock_centre := false
# Another vehicle's box (cars.gd): its ratios, what this one's shift points are to the Wildter's, and how quickly it changes.
var ratios: Array = RATIOS; var lab_: Array = LAB; var back_ := -3.65; var back_lab := -3.6; var final := 4.1; var low := 2.35; var red := 1.0; var pause := .32; var hold := .9
var modes: Array = ["2H", "4H", "4L"]; var locks := "rf" ## the ranges its lever has; what its driver can lock: c centre, r rear, f front
var belt: Array = []; var at := 0.0 ## a belt box: its longest and shortest ratio, and where it stands now
var own := false

func fit(c: Dictionary) -> void:
	own = true; belt = []; ratios = c.box; lab_ = c.box; back_ = c.reverse; back_lab = c.reverse; final = c.final; low = c.low; red = c.red / 5700.0; modes = c.modes; locks = c.locks; mode = modes[0] if modes.size() < 3 else "4H"
	if c.shift == "CVT": # without the driver's say it has no steps; with it, eight marked ones
		belt = c.box; ratios = range(8).map(func(i: int) -> float: return c.box[0] * pow(c.box[1] / c.box[0], i / 7.0)); lab_ = ratios; at = belt[0]
	pause = .34 if c.shift == "MT" else .16 if ratios.size() > 5 else .36; hold = .9 if ratios.size() < 6 else .35; gear = 0; target = 0; shift_clock = 0; hold_clock = 0; lock_front = false; lock_rear = false; lock_centre = false
## One more differential locked with every press, and then all open again. Says how they stand.
func next_lock() -> String:
	var on := {c = lock_centre, r = lock_rear, f = lock_front}; var n := (on.values().count(true) + 1) % (locks.length() + 1); var names: Array[String] = []
	for i in locks.length(): on[locks[i]] = i < n; if i < n: names.append({c = "orta", r = "arka", f = "ön"}[locks[i]])
	lock_centre = on.c; lock_rear = on.r; lock_front = on.f
	if not n: return "Diferansiyel açık" if locks.length() == 1 else "Diferansiyeller açık"
	if names[-1] == "ön" and n == 2: names.reverse()
	var s := " ve ".join([", ".join(names.slice(0, -1)), names[-1]]) if n > 1 else names[0]; return ("Ö" + s.substr(1) if s[0] == "ö" else s[0].to_upper() + s.substr(1)) + " kilitli"
func locked() -> bool: return lock_centre or lock_rear or lock_front
func stepless() -> bool: return auto and not belt.is_empty()
func ratio(g: int) -> float: return (back_ if g < 0 else 0.0 if g == 0 else ratios[g - 1]) * final * (low if mode == "4L" else 1.0)
func lab() -> float: return back_lab if gear < 0 else 0.0 if gear == 0 else at if stepless() else lab_[gear - 1]
func shift(g: int) -> void:
	g = clampi(g, -1, ratios.size())
	if g == target: return
	target = g; shift_clock = .05 if g == 0 or gear == 0 else pause
func up() -> void: shift(0 if target == -1 else target + 1)
func down() -> void: shift(target - 1)

func _schedule(gas: float, brake: float, shaft: float, speed: float, dt: float) -> void:
	var stopped := absf(speed) < .6
	if (stopped or target == 0) and gas < -.05 and target >= 0: shift(-1); return
	if (stopped or target == 0) and gas > .05 and target <= 0: shift(1); return
	if belt and target > 0:
		target = 1; gear = mini(gear, 1); var spin := absf(shaft) * final * RPM; var want := (1350.0 + 3900.0 * maxf(absf(gas), .35 * minf(1, brake * 3))) * red # the engine is held where it is wanted, the belt does the rest
		at += (clampf(want / maxf(1, spin), belt[1], belt[0]) - at) * (1 - exp(-dt / .28)); return
	if target < 1 or shift_clock > 0 or hold_clock > 0: return
	var t := absf(gas); var g := target; var rpm := func(k: int) -> float: return absf(shaft * ratio(k)) * RPM
	var hi := (1900.0 + 2800.0 * t) * red; var lo := (1150.0 + 1150.0 * t) * red; var top := ratios.size()
	if g < top and rpm.call(g) > hi and rpm.call(g + 1) > lo + 150 and brake < .1: shift(g + 1)
	elif own and g < top and rpm.call(g) > 5250 * red and brake < .1: shift(g + 1) # a wide gap in the box: before it runs into the stop
	elif g > 1 and rpm.call(g) < lo: shift(g - 1)
	elif g > 1 and t > .92 and rpm.call(g - 1) < 4300 * red and rpm.call(g) < 4700 * .62 * red: shift(g - 1)

func step(dt: float, gas: float, brake: float, w: PackedFloat64Array, speed: float) -> void:
	var back := (w[2] + w[3]) / 2
	if auto: _schedule(gas, brake, back if mode == "2H" else (back + (w[0] + w[1]) / 2) / 2, speed, dt)
	if hold_clock > 0: hold_clock -= dt
	if shift_clock > 0:
		shift_clock -= dt
		if shift_clock <= 0: gear = target; hold_clock = hold
