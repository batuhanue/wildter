class_name Gearbox extends RefCounted
## Gear choice and shift timing (drivetrain.ts). The torque itself comes from Dynamics.
const RATIOS := [3.9, 2.28, 1.51, 1.05, .81]
const LAB := [3.8, 2.25, 1.45, 1.0, .79]
const RPM := 30.0 / PI
var auto := true; var mode := "4H" ## 2H, 4H, 4L
var gear := 0; var target := 0; var shift_clock := 0.0; var hold_clock := 0.0
var lock_front := false; var lock_rear := false

func ratio(g: int) -> float: return (-3.65 if g < 0 else 0.0 if g == 0 else RATIOS[g - 1]) * 4.1 * (2.35 if mode == "4L" else 1.0)
func lab() -> float: return -3.6 if gear < 0 else 0.0 if gear == 0 else LAB[gear - 1]
func shift(g: int) -> void:
	g = clampi(g, -1, 5)
	if g == target: return
	target = g; shift_clock = .05 if g == 0 or gear == 0 else .32
func up() -> void: shift(0 if target == -1 else target + 1)
func down() -> void: shift(target - 1)

func _schedule(gas: float, brake: float, shaft: float, speed: float) -> void:
	var stopped := absf(speed) < .6
	if (stopped or target == 0) and gas < -.05 and target >= 0: shift(-1); return
	if (stopped or target == 0) and gas > .05 and target <= 0: shift(1); return
	if target < 1 or shift_clock > 0 or hold_clock > 0: return
	var t := absf(gas); var g := target; var rpm := func(k: int) -> float: return absf(shaft * ratio(k)) * RPM
	var hi := 1900.0 + 2800.0 * t; var lo := 1150.0 + 1150.0 * t
	if g < 5 and rpm.call(g) > hi and rpm.call(g + 1) > lo + 150 and brake < .1: shift(g + 1)
	elif g > 1 and rpm.call(g) < lo: shift(g - 1)
	elif g > 1 and t > .92 and rpm.call(g - 1) < 4300 and rpm.call(g) < 4700 * .62: shift(g - 1)

func step(dt: float, gas: float, brake: float, w: PackedFloat64Array, speed: float) -> void:
	var back := (w[2] + w[3]) / 2
	if auto: _schedule(gas, brake, back if mode == "2H" else (back + (w[0] + w[1]) / 2) / 2, speed)
	if hold_clock > 0: hold_clock -= dt
	if shift_clock > 0:
		shift_clock -= dt
		if shift_clock <= 0: gear = target; hold_clock = .9
