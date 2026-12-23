class_name Dynamics extends RefCounted
## Engine, converter, clutch, differentials and tyres: the live path of src/simulation/dynamics.mjs,
## formula by formula. Wheels: FL FR RL RR. tools/godot/trace.mjs holds both to the same numbers.
const DT := 1.0 / 480.0
const R := .43
const IW := 3.8
const IE := .42
const M := 1840.0
const IZ := 2950.0
const FINAL := 4.1
const RAD := 180.0 / PI
const ENGINE := [[0.0, 0.0], [500.0, 95.0], [850.0, 165.0], [1500.0, 235.0], [2500.0, 275.0], [3500.0, 265.0], [4500.0, 220.0], [5200.0, 130.0], [5700.0, 0.0]]
# hard: mu, peak, slide, rr, side, scrub. soft: c, tan phi, K, k, n, rr, wear.
const HARD := {rock = [.90, .11, .73, .025, .19, .86], asphalt = [1.03, .10, .78, .014, .17, .86], gravel = [.68, .19, .78, .035, .26, .95], ice = [.09, .07, .55, .012, .11, .7], wet = [.42, .13, .69, .022, .20, .8]}
const SOFT := {mud = [1800.0, 19.0, .064, 180000.0, 1.12, .08, .39], sand = [350.0, 30.0, .045, 310000.0, 1.08, .055, .25]}

# Settings
var gas := 0.0; var brake := 0.0; var psi := 14.0; var bias := 3.0
var ratio := 0.0 ## signed gearbox ratio, 0 in neutral
var low := false; var rear_only := false; var front_only := false; var own_clutch := true ## the clutch works itself: a manual box in the game
var centre := 1 ## centre differential: 0 open, 1 lsd, 2 lock
var front := 0; var rear := 0
var tcs := true; var abs_ := true; var off := false; var park := false; var auto_box := true; var engage := 100.0
# State
var e := 850.0 * TAU / 60.0
var w := PackedFloat64Array([0, 0, 0, 0]); var angle := PackedFloat64Array([0, 0, 0, 0]); var sink := PackedFloat64Array([0, 0, 0, 0]); var slip := PackedFloat64Array([0, 0, 0, 0])
var et := 0.0; var ct := 0.0; var cs := 0.0; var cut := 0.0; var engagement := 0.0
# Contacts, set before each advance()
var kind: Array[String] = ["air", "air", "air", "air"]
var air := PackedFloat64Array([14, 14, 14, 14]); var roll := PackedFloat64Array([1, 1, 1, 1]) ## each tyre's own pressure now, and what it adds to rolling
var rut := PackedFloat64Array([0, 0, 0, 0]); var load_ := PackedFloat64Array([0, 0, 0, 0]); var scale := PackedFloat64Array([0, 0, 0, 0]); var steer := PackedFloat64Array([0, 0, 0, 0])
var du := PackedFloat64Array([0, 0, 0, 0]); var dv := PackedFloat64Array([0, 0, 0, 0]); var px := PackedFloat64Array([1.25, 1.25, -1.25, -1.25]); var py := PackedFloat64Array([.81, -.81, .81, -.81])
# Results
var ix := PackedFloat64Array([0, 0, 0, 0]); var iy := PackedFloat64Array([0, 0, 0, 0]); var limit := PackedFloat64Array([0, 0, 0, 0]); var drive := PackedFloat64Array([0, 0, 0, 0]); var braked := PackedFloat64Array([0, 0, 0, 0]); var fx_ := PackedFloat64Array([0, 0, 0, 0])
var vx := 0.0; var vy := 0.0; var r := 0.0; var yaw := 0.0
var _seen := false

static func torque(rpm: float) -> float:
	for i in range(1, ENGINE.size()):
		if rpm <= ENGINE[i][0]:
			var a: Array = ENGINE[i - 1]; var b: Array = ENGINE[i]
			return a[1] + (b[1] - a[1]) * clampf((rpm - a[0]) / (b[0] - a[0]), 0.0, 1.0)
	return 0.0

func _along(i: int, co: float, sn: float) -> float:
	var a := steer[i]; return ((vx * co + vy * sn) - r * py[i]) * cos(a) + ((-vx * sn + vy * co) + r * px[i]) * sin(a) + du[i]
func _slip(o: float, v: float) -> float: return (R * o - v) / maxf(.55, maxf(absf(R * o), absf(v)))

func advance() -> void:
	vx = 0; vy = 0; r = 0; yaw = 0
	for i in 4: ix[i] = 0; iy[i] = 0; fx_[i] = 0
	for s in 8: _step()

func _step() -> void:
	var co := cos(yaw); var sn := sin(yaw); var rpm := e * 60.0 / TAU
	var g := gas / 100.0; var G := ratio * FINAL * (2.7 if low else 1.0)
	var c0 := 0.0 if rear_only else .5 if front_only else .25; var c2 := .5 if rear_only else 0.0 if front_only else .25
	var cc := 2.0 * (c0 * c0 + c2 * c2); var speed_ratio := 0.0
	if auto_box and G != 0.0:
		speed_ratio = clampf(absf(G * (c0 * (w[0] + w[1]) + c2 * (w[2] + w[3]))) / maxf(1.0, e), 0.0, 1.0)
		G *= 2.1 - 1.1 * minf(speed_ratio, .86) / .86
	var yielding := false; var mud := false
	for i in 4:
		if load_[i] > 0.0:
			if SOFT.has(kind[i]): yielding = true
			if kind[i] == "mud": mud = true
	if g > 0.0: g = 1.0 - pow(1.0 - g, 1.0 + 2.5 * clampf(1.0 - rpm / 5700.0, 0.0, 1.0))
	var way := -1.0 if G < 0.0 else 1.0; var free := gas > 85.0 and mud
	if tcs:
		var mx := 0.0
		if not free and _seen:
			for i in 4:
				if (c0 if i < 2 else c2) != 0.0 and load_[i] > 0.0: mx = maxf(mx, clampf((slip[i] * way - (.48 if yielding else .18)) / .55, 0.0, 1.0))
		g *= 1.0 - .68 * mx
	cut = g
	var burn := 0.0 if off else (g * torque(rpm) + clampf((850.0 - rpm) / 400.0, 0.0, 1.0) * 100.0) * clampf((5700.0 - rpm) / 350.0, 0.0, 1.0)
	et = burn - (16.0 + .014 * rpm + .000001 * rpm * rpm)
	e = maxf(0.0, e + et / IE * DT)
	var mag := sqrt(vx * vx + vy * vy)
	if mag > .001: vx -= .46 * mag * vx / M * DT; vy -= .46 * mag * vy / M * DT
	var J := PackedFloat64Array([0, 0, 0, 0])
	for i in 4:
		var o := w[i]; var k := _slip(o, _along(i, co, sn)); var tc := 0.0
		if tcs and not free and (c0 if i < 2 else c2) != 0.0: tc = clampf((k * way - (.45 if yielding else .16)) / .45, 0.0, 1.0) * 750.0
		var ab := 1.0 - .82 * clampf((-k - .17) / .55, 0.0, 1.0) if abs_ else 1.0
		var cap := ((2800.0 if park and i >= 2 else 0.0) + 1700.0 * brake / 100.0 * ab * (1.0 if i < 2 else .78) + tc) * DT
		var b := clampf(-o * IW, -cap, cap); braked[i] = -b / DT; o += b / IW
		var d := (4.0 + .12 * absf(o)) * DT; w[i] = o + clampf(-o * IW, -d, d) / IW
	var bite := clampf((rpm - 560.0) / 420.0, 0.0, 1.0) * (.95 if gas > 1.0 else clampf((rpm - 800.0) / 350.0, 0.0, 1.0)) if own_clutch else engage / 100.0; var clutch := 440.0 * bite * DT
	if auto_box:
		var pump := 290.0 * minf(1.25, (rpm / 2300.0) * (rpm / 2300.0)) * clampf((1.0 - speed_ratio) / .12, 0.0, 1.0); var locked := speed_ratio > .9 and rpm > 1250.0
		bite = 1.0 if locked else clampf(pump / 440.0, 0.0, 1.0); clutch = (440.0 if locked else pump) * DT
	engagement = bite
	var L := PackedFloat64Array([0, 0, 0, 0]) # impulses so far: centre, front, rear, clutch
	for n in 6: _solve(G, c0, c2, cc, clutch, J, L)
	for i in 4:
		var name := kind[i]; var N := load_[i]; var hard: Array = HARD.get(name, []); var soft: Array = SOFT.get(name, [])
		var is_soft := not soft.is_empty(); var ow := w[i]; var u := _along(i, co, sn); var a := steer[i]; var ca := cos(a); var sa := sin(a)
		var v := -((vx * co + vy * sn) - r * py[i]) * sa + ((-vx * sn + vy * co) + r * px[i]) * ca + dv[i]
		var peak := 0.0; var length := 0.0; var deep := 0.0; var rr := 0.0; var sp := .15; var sl := 0.0; var side := 1.0; var scrub := 1.0
		if N > 0.0 and name != "air":
			var A := clampf(N / (air[i] * 6894.76 * .85 + 21000.0), .012, .24); length = clampf(A / .28, .08, .8)
			if is_soft:
				var z := clampf(pow(N / (A * soft[3]), 1.0 / soft[4]), 0.0, .32)
				peak = soft[0] * A + N * tan(soft[1] / RAD); deep = z; rr = soft[5] + maxf(sink[i], z) * .65
			else: peak = hard[0] * N; rr = hard[3] * roll[i]
		if hard: sp = hard[1]; sl = hard[2]; side = hard[4]; scrub = hard[5]
		var k := _slip(ow, u); var target := clampf(deep * (1.0 + absf(k) * .65), 0.0, .32) if is_soft and N > 0.0 else 0.0
		sink[i] += clampf((target - sink[i]) * DT * 3.0, -DT * .16, DT * .16)
		if name == "mud": peak *= 1.0 + .7 * clampf((absf(ow) * R - 2.5) / 8.0, 0.0, 1.0)
		peak *= scale[i]; limit[i] = peak
		if is_soft: rr = soft[5] * minf(1.0, absf(u) / 2.0) + .65 * rut[i]
		var bx := px[i] * sa - py[i] * ca; var by := px[i] * ca + py[i] * sa; var inv_x := 1.0 / M + bx * bx / IZ; var inv_y := 1.0 / M + by * by / IZ
		# Both directions draw on one budget: see `shear` in dynamics.mjs. y is the slip angle's share, fixed for the step.
		var den := maxf(.7, absf(u)); var ta := v / den; var y := ta * 2.5 if is_soft else ta / side; var fx := clampf(fx_[i], -peak, peak); var fy := 0.0
		if peak > 0.0:
			var lo := -peak; var hi := peak; var glo := -2.0 * peak; var ghi := 2.0 * peak; var last := 0; var kw := R * DT / IW; var ku := DT * inv_x; var sx := 1.0 if is_soft else sp
			for n in 12:
				var rw := R * (ow - kw * fx); var gv := u + fx * ku; var x := (rw - gv) / maxf(.55, maxf(absf(rw), absf(gv))) / sx; var q := sqrt(x * x + y * y); var share := 0.0
				if q > 1e-9: share = x * (((1.0 - exp(-q * length / soft[2])) * (1.0 - soft[6] * clampf((q - .35) / .65, 0.0, 1.0))) / q if is_soft else 2.0 - q if q <= 1.0 else (1.0 - (1.0 - sl - (scrub - sl) * y * y / q / q) * (1.0 - exp(-2.1 * (q - 1.0)))) / q)
				var g_ := fx - peak * share
				if absf(g_) < .25: break
				if g_ > 0.0:
					hi = fx; ghi = g_; if last > 0: glo *= .5
					last = 1
				else:
					lo = fx; glo = g_; if last < 0: ghi *= .5
					last = -1
				fx = (lo * ghi - hi * glo) / (ghi - glo)
		if peak > 0.0 and ta != 0.0:
			var x := _slip(ow - R * fx * DT / IW, u + fx * DT * inv_x) / (1.0 if is_soft else sp); var q := sqrt(x * x + y * y); var side_ := 0.0
			if q > 1e-9: side_ = y * (((1.0 - exp(-q * length / soft[2])) * (1.0 - soft[6] * clampf((q - .35) / .65, 0.0, 1.0))) / q if is_soft else 2.0 - q if q <= 1.0 else (1.0 - (1.0 - sl - (scrub - sl) * y * y / q / q) * (1.0 - exp(-2.1 * (q - 1.0)))) / q)
			# The walls of a rut lean on the tyre whatever its tread is doing.
			var hold := peak * (side_ / ta + (minf(.45, rut[i] * 3.0) * minf(1.0 / absf(ta), 5.5) if is_soft else 0.0)); fy = -ta * hold / (1.0 + DT * inv_y * hold / den)
		var roll := -signf(u) * minf(N * rr, absf(u) / maxf(DT * inv_x, 1e-6))
		w[i] -= R * fx * DT / IW; ix[i] += (fx + roll) * DT; iy[i] += fy * DT; fx_[i] = fx
		var gx := ca * (fx + roll) - sa * fy; var gy := sa * (fx + roll) + ca * fy
		vx += (gx * co - gy * sn) * DT / M; vy += (gx * sn + gy * co) * DT / M; r += (px[i] * gy - py[i] * gx) * DT / IZ
	for n in 12: _solve(G, c0, c2, cc, clutch, J, L)
	for i in 4:
		slip[i] = _slip(w[i], _along(i, co, sn)); drive[i] = J[i] / DT; angle[i] += w[i] * DT
	_seen = true; yaw += r * DT; e = clampf(e, 0.0, 6500.0 * TAU / 60.0); ct = L[3] / DT
	cs = e - G * (c0 * (w[0] + w[1]) + c2 * (w[2] + w[3]))

## Where the driver's hands put the front wheels: `steerAim` in dynamics.mjs. nose and tail are the tangents of the ways
## the two axles travel, mu and side_ the grip under the front wheels and the slip its tyres peak at.
static func steer_aim(input: float, speed: float, nose: float, tail: float, mu: float, side_: float) -> float:
	var v := absf(speed); var slow := maxf(0.0, 1.0 - v / 7.0); var lock := .54 + .11 * slow * slow; var fast := clampf((speed - 3.0) / 3.0, 0.0, 1.0)
	var best := maxf(2.7 * mu * 9.81 / maxf(1.0, v * v) + .05, atan(nose) * signf(input) + atan(side_) * 1.05)
	var cap := lerpf(lock, minf(lock, best), fast); var out := atan(tail); var loose := (out - clampf(out, -.09, .09)) * fast
	return clampf(input * cap + loose * (1.0 - absf(input)), -lock, lock)

func _solve(G: float, c0: float, c2: float, cc: float, clutch: float, J: PackedFloat64Array, L: PackedFloat64Array) -> void:
	if G != 0.0:
		var d := clampf((e - G * (c0 * (w[0] + w[1]) + c2 * (w[2] + w[3]))) / (1.0 / IE + G * G * cc / IW), -clutch - L[3], clutch - L[3])
		if e - d / IE < 0.0: d = e * IE
		L[3] += d; e -= d / IE; var a := G * c0 * d; var b := G * c2 * d
		w[0] += a / IW; w[1] += a / IW; w[2] += b / IW; w[3] += b / IW; J[0] += a; J[1] += a; J[2] += b; J[3] += b
	var share := .5 * (bias - 1.0) / (bias + 1.0)
	if centre:
		var x := -.5 * (w[0] + w[1] - w[2] - w[3]) * IW
		if centre == 1: var cap := (35.0 + absf(L[3] * G / DT) * share) * DT; x = clampf(x, -cap - L[0], cap - L[0])
		L[0] += x; x *= .5; w[0] += x / IW; w[1] += x / IW; w[2] -= x / IW; w[3] -= x / IW; J[0] += x; J[1] += x; J[2] -= x; J[3] -= x
	if front: _axle(0, front, share, J, L)
	if rear: _axle(2, rear, share, J, L)

func _axle(i: int, mode: int, share: float, J: PackedFloat64Array, L: PackedFloat64Array) -> void:
	var n := 1 + i / 2; var x := -(w[i] - w[i + 1]) * IW * .5
	if mode == 1: var cap := (35.0 + absf((J[i] + J[i + 1]) / DT) * share) * DT; x = clampf(x, -cap - L[n], cap - L[n])
	L[n] += x; w[i] += x / IW; w[i + 1] -= x / IW; J[i] += x; J[i + 1] -= x
