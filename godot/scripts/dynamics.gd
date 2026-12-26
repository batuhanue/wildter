class_name Dynamics extends RefCounted
## Engine, converter, clutch, differentials and tyres: the live path of src/simulation/dynamics.mjs,
## formula by formula. Wheels: FL FR RL RR. tools/godot/trace.mjs holds both to the same numbers.
const DT := 1.0 / 480.0
const RAD := 180.0 / PI
const ENGINE := [[0.0, 0.0], [500.0, 95.0], [850.0, 165.0], [1500.0, 235.0], [2500.0, 275.0], [3500.0, 265.0], [4500.0, 220.0], [5200.0, 130.0], [5700.0, 0.0]]
# What a vehicle is, in numbers; these are the Wildter's. `fit` puts another one's in their place (cars.gd).
var R := .43; var IW := 3.8; var IE := .42; var M := 1840.0; var IZ := 2950.0; var FINAL := 4.1; var LOW := 2.7
var table: Array = ENGINE; var idle := 850.0; var red := 5700.0; var over := 6500.0; var rub_ := 1.0 ## its torque, where it idles and stops, and its own friction
var grab_ := 440.0; var pump_ := 290.0; var stall := 2300.0; var joins := 1250.0; var converter := true ## clutch, torque converter
var turns := 1.0; var stop_ := 1700.0; var tail_ := .78; var air_ := .46; var heavy_ := 4512.6; var tread_ := .28 ## what the hubs rub, brakes, the wind, a wheel's share of the weight, the tyre's width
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
var simcade := false ## Android physics-first drift extensions: load sensitivity, Stribeck plateau, plowing, active centre diff
var ebrake := false; var trail_brake := 0.0; var drift_assist := 0.0
var surface_id := PackedInt32Array([5, 5, 5, 5])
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

## Another vehicle's numbers (cars.gd).
func fit(c: Dictionary) -> void:
	R = c.R; M = c.kg; IZ = c.iz; FINAL = c.final; LOW = c.low; IW = maxf(.5, 3.8 * c.wheel * c.R * c.R / 6.6564); IE = c.spin
	table = c.engine; idle = c.idle; red = c.red; over = c.red + 700.0; rub_ = c.drag; var big: float = c.peak / 275.0
	grab_ = 440.0 * big; pump_ = 290.0 * big; stall = clampf(2300.0 * c.red / 5700.0, 1350.0, 2700.0); joins = c.idle * 1.45; converter = c.shift != "MT"
	turns = c.kg * c.R / 791.2; stop_ = c.brake; tail_ = c.tail; air_ = c.area; heavy_ = c.kg * 2.4525; tread_ = c.width * 1.037
	var h: float = c.half; px = PackedFloat64Array([h, h, -h, -h]); py = PackedFloat64Array([c.track[0], -c.track[0], c.track[1], -c.track[1]]); e = idle * TAU / 60.0
static func torque(rpm: float, table_: Array = ENGINE) -> float:
	for i in range(1, table_.size()):
		if rpm <= table_[i][0]:
			var a: Array = table_[i - 1]; var b: Array = table_[i]
			return a[1] + (b[1] - a[1]) * clampf((rpm - a[0]) / (b[0] - a[0]), 0.0, 1.0)
	return 0.0

func _slip(o: float, v: float) -> float: return (R * o - v) / maxf(.55, maxf(absf(R * o), absf(v)))

# What stays the same through the eight steps of a tick is worked out once, in _ready_tick. The order of every sum and
# product is that of dynamics.mjs, so the numbers are the same to the last bit.
var _cos := PackedFloat64Array([0, 0, 0, 0]); var _sin := PackedFloat64Array([0, 0, 0, 0]); var _inv_x := PackedFloat64Array([0, 0, 0, 0]); var _inv_y := PackedFloat64Array([0, 0, 0, 0])
var _peak := PackedFloat64Array([0, 0, 0, 0]); var _length := PackedFloat64Array([0, 0, 0, 0]); var _deep := PackedFloat64Array([0, 0, 0, 0]); var _rr := PackedFloat64Array([0, 0, 0, 0])
var _load_k := PackedFloat64Array([1, 1, 1, 1]); var _fy := PackedFloat64Array([0, 0, 0, 0])
var _hard: Array[Array] = [[], [], [], []]; var _soft: Array[Array] = [[], [], [], []]
var _yielding := false; var _mud := false
var _J := PackedFloat64Array([0, 0, 0, 0]); var _L := PackedFloat64Array([0, 0, 0, 0]) ## impulses so far in a step: to each wheel; through the centre, front, rear, clutch

func _ready_tick() -> void:
	_yielding = false; _mud = false
	for i in 4:
		var name := kind[i]; var N := load_[i]; var a := steer[i]; var ca := cos(a); var sa := sin(a); var hard: Array = HARD.get(name, []); var soft: Array = SOFT.get(name, [])
		_cos[i] = ca; _sin[i] = sa; _hard[i] = hard; _soft[i] = soft; var is_soft := not soft.is_empty()
		if N > 0.0:
			if is_soft: _yielding = true
			if name == "mud": _mud = true
		var bx := px[i] * sa - py[i] * ca; var by := px[i] * ca + py[i] * sa; _inv_x[i] = 1.0 / M + bx * bx / IZ; _inv_y[i] = 1.0 / M + by * by / IZ
		var peak := 0.0; var length := 0.0; var deep := 0.0; var rr := 0.0; var lk := 1.0
		if N > 0.0 and name != "air":
			var A := clampf(N / (air[i] * 6894.76 * .85 + 21000.0), .012, .24); length = clampf(A / tread_, .08, .8)
			if is_soft: peak = soft[0] * A + N * tan(soft[1] / RAD); deep = clampf(pow(N / (A * soft[3]), 1.0 / soft[4]), 0.0, .32)
			else:
				var sens := 1.0
				if simcade:
					# Tire load sensitivity (mu drops with heavy vertical load, optimum slip angle widens: RBR NGP / Pacejka).
					var kl := .145 if name in ["asphalt", "rock"] else .085 if name in ["gravel", "wet"] else .05
					sens = clampf(1.0 - kl * (N - heavy_) / heavy_, .78, 1.08)
					lk = lerpf(.93, 1.15, clampf((N / heavy_ - .45) / 1.25, 0.0, 1.0))
				peak = hard[0] * N * sens; rr = hard[3] * roll[i]
		else: _fy[i] = 0.0
		_peak[i] = peak; _length[i] = length; _deep[i] = deep; _rr[i] = rr; _load_k[i] = lk

func advance() -> void:
	vx = 0; vy = 0; r = 0; yaw = 0
	for i in 4: ix[i] = 0; iy[i] = 0; fx_[i] = 0
	_ready_tick()
	for s in 8: _step()

func _step() -> void:
	var co := cos(yaw); var sn := sin(yaw); var rpm := e * 60.0 / TAU
	var g := gas / 100.0; var G := ratio * FINAL * (LOW if low else 1.0)
	var hb := park or (simcade and ebrake); var hb_free := simcade and hb and (absf(w[0]) + absf(w[1])) * R > 1.1
	var tb_free := simcade and not low and brake > 15.0 and trail_brake > .28 and (absf(w[0]) + absf(w[1])) * R > 3.5
	var loose_drive := float(kind[2] == "gravel" or _yielding) * clampf(absf(steer[0]) / .20, 0.0, 1.0) * clampf(g, .25, 1.0)
	var rear_bias_k := maxf(drift_assist, loose_drive)
	var bias_4h := .135 * rear_bias_k if simcade and not rear_only and not front_only and not low and not hb_free and not tb_free else 0.0
	var c0 := 0.0 if rear_only else .5 if (front_only or hb_free or tb_free) else (.25 - bias_4h); var c2 := .5 if rear_only else 0.0 if (front_only or hb_free or tb_free) else (.25 + bias_4h)
	var cc := 2.0 * (c0 * c0 + c2 * c2); var speed_ratio := 0.0
	if auto_box and G != 0.0:
		speed_ratio = clampf(absf(G * (c0 * (w[0] + w[1]) + c2 * (w[2] + w[3]))) / maxf(1.0, e), 0.0, 1.0)
		G *= 2.1 - 1.1 * minf(speed_ratio, .86) / .86
	if g > 0.0: g = 1.0 - pow(1.0 - g, 1.0 + 2.5 * clampf(1.0 - rpm / red, 0.0, 1.0))
	var way := -1.0 if G < 0.0 else 1.0; var free := gas > 85.0 and _mud
	var tcs_fade := (0.0 if hb else 1.0 - .92 * rear_bias_k) if simcade else 1.0
	if tcs and tcs_fade > 0.0:
		var mx := 0.0
		if not free and _seen:
			var from := .48 if _yielding else .18
			for i in 4:
				if (c0 if i < 2 else c2) != 0.0 and load_[i] > 0.0: mx = maxf(mx, clampf((slip[i] * way - from) / .55, 0.0, 1.0))
		g *= 1.0 - .68 * mx * tcs_fade
	cut = g
	var burn := 0.0 if off else (g * torque(rpm, table) + clampf((idle - rpm) / 400.0, 0.0, 1.0) * 100.0 * rub_) * clampf((red - rpm) / 350.0, 0.0, 1.0)
	et = burn - (16.0 + .014 * rpm + .000001 * rpm * rpm) * rub_
	e = maxf(0.0, e + et / IE * DT)
	var mag := sqrt(vx * vx + vy * vy)
	if mag > .001: vx -= air_ * mag * vx / M * DT; vy -= air_ * mag * vy / M * DT
	var fore := vx * co + vy * sn; var left := -vx * sn + vy * co; var push := stop_ * brake / 100.0; var firm := stop_ / 1700.0; var grab := .45 if _yielding else .16
	for i in 4:
		var o := w[i]; var u := (fore - r * py[i]) * _cos[i] + (left + r * px[i]) * _sin[i] + du[i]; var ro := R * o; var k := (ro - u) / maxf(.55, maxf(absf(ro), absf(u))); var tc := 0.0
		if tcs and tcs_fade > 0.0 and not free and (c0 if i < 2 else c2) != 0.0: tc = clampf((k * way - grab) / .45, 0.0, 1.0) * 750.0 * firm * tcs_fade
		var abs_slip := .17; var front_share := 1.0; var rear_share := tail_; var abs_cut := .82
		if simcade:
			# Cornering EBD: trail-braking reserves front friction circle for turn-in lateral bite and saturates unloaded rear.
			front_share = lerpf(1.0, .44, trail_brake)
			rear_share = lerpf(tail_, 2.25, trail_brake)
			var loose_surface := .55 if kind[i] == "gravel" or _yielding else 0.0
			abs_slip = lerpf(.17, .68, maxf(trail_brake if i >= 2 else 0.0, loose_surface))
			if i >= 2 and trail_brake > .12: abs_cut = lerpf(.82, .05, trail_brake)
		var ab := 1.0 - abs_cut * clampf((-k - abs_slip) / .55, 0.0, 1.0) if abs_ else 1.0
		var hb_cap := (4000.0 if simcade else 2800.0) * firm if hb and i >= 2 else 0.0
		var cap := (hb_cap + push * ab * (front_share if i < 2 else rear_share) + tc) * DT
		var b := clampf(-o * IW, -cap, cap); braked[i] = -b / DT; o += b / IW
		var d := (4.0 + .12 * absf(o)) * turns * DT; w[i] = o + clampf(-o * IW, -d, d) / IW
	var bite := clampf((rpm - (idle - 290.0)) / 420.0, 0.0, 1.0) * (.95 if gas > 1.0 else clampf((rpm - (idle - 50.0)) / 350.0, 0.0, 1.0)) if own_clutch else engage / 100.0; var clutch := grab_ * bite * DT
	if auto_box:
		var pump := pump_ * minf(1.25, (rpm / stall) * (rpm / stall)) * clampf((1.0 - speed_ratio) / .12, 0.0, 1.0); var locked := speed_ratio > .9 and rpm > joins
		bite = 1.0 if locked else clampf(pump / grab_, 0.0, 1.0); clutch = (grab_ if locked else pump) * DT
	if hb_free and rear_only: clutch = 0.0
	engagement = bite
	_J.fill(0); _L.fill(0); var heavy := 1.0 / IE + G * G * cc / IW
	var lsd_4h := rear_bias_k > .14
	_solve(6, G, c0, c2, heavy, clutch, hb_free or tb_free, lsd_4h)
	for i in 4:
		var N := load_[i]; var soft := _soft[i]; var is_soft := not soft.is_empty(); var ow := w[i]; var ca := _cos[i]; var sa := _sin[i]
		var ahead := (vx * co + vy * sn) - r * py[i]; var aside := (-vx * sn + vy * co) + r * px[i]; var u := ahead * ca + aside * sa + du[i]; var v := -ahead * sa + aside * ca + dv[i]
		var peak := _peak[i]; var length := _length[i]; var rr := _rr[i]; var sp := .15; var sl := 0.0; var side := 1.0; var scrub := 1.0; var bed := 1.0; var worn := 0.0
		if is_soft: bed = soft[2]; worn = soft[6]
		elif _hard[i]:
			var hard := _hard[i]; sp = hard[1]; sl = hard[2]; side = float(hard[4]) * _load_k[i]; scrub = hard[5]
			if simcade and kind[i] == "gravel": scrub = maxf(scrub, .93)
		var decay := (1.15 if kind[i] == "gravel" else 1.45) if simcade else 2.1
		var target := 0.0
		if is_soft and N > 0.0: var rk := R * ow; target = clampf(_deep[i] * (1.0 + absf((rk - u) / maxf(.55, maxf(absf(rk), absf(u)))) * .65), 0.0, .32)
		sink[i] += clampf((target - sink[i]) * DT * 3.0, -DT * .16, DT * .16)
		if is_soft and kind[i] == "mud": peak *= 1.0 + .7 * clampf((absf(ow) * R - 2.5) / 8.0, 0.0, 1.0)
		peak *= scale[i]; limit[i] = peak
		if is_soft: rr = soft[5] * minf(1.0, absf(u) / 2.0) + .65 * rut[i]
		var inv_x := _inv_x[i]; var inv_y := _inv_y[i]
		# Both directions draw on one budget: see `shear` in dynamics.mjs. y is the slip angle's share, fixed for the step.
		var den := maxf(.7, absf(u)); var ta := v / den; var y := ta * 2.5 if is_soft else ta / side; var fx := clampf(fx_[i], -peak, peak); var fy := 0.0
		if peak > 0.0:
			var lo := -peak; var hi := peak; var glo := -2.0 * peak; var ghi := 2.0 * peak; var last := 0; var kw := R * DT / IW; var ku := DT * inv_x; var sx := 1.0 if is_soft else sp; var yy := y * y
			for n in 12:
				var rw := R * (ow - kw * fx); var gv := u + fx * ku; var x := (rw - gv) / maxf(.55, maxf(absf(rw), absf(gv))) / sx; var q := sqrt(x * x + yy); var share := 0.0
				if q > 1e-9: share = x * (((1.0 - exp(-q * length / bed)) * (1.0 - worn * clampf((q - .35) / .65, 0.0, 1.0))) / q if is_soft else 2.0 - q if q <= 1.0 else (1.0 - (1.0 - sl - (scrub - sl) * y * y / q / q) * (1.0 - exp(-decay * (q - 1.0)))) / q)
				var g_ := fx - peak * share
				if absf(g_) < .25: break
				if g_ > 0.0:
					hi = fx; ghi = g_; if last > 0: glo *= .5
					last = 1
				else:
					lo = fx; glo = g_; if last < 0: ghi *= .5
					last = -1
				fx = (lo * ghi - hi * glo) / (ghi - glo)
			if ta != 0.0:
				var x := _slip(ow - R * fx * DT / IW, u + fx * DT * inv_x) / (1.0 if is_soft else sp); var q := sqrt(x * x + yy); var side_ := 0.0
				if q > 1e-9: side_ = y * (((1.0 - exp(-q * length / bed)) * (1.0 - worn * clampf((q - .35) / .65, 0.0, 1.0))) / q if is_soft else 2.0 - q if q <= 1.0 else (1.0 - (1.0 - sl - (scrub - sl) * y * y / q / q) * (1.0 - exp(-decay * (q - 1.0)))) / q)
				# The walls of a rut lean on the tyre whatever its tread is doing.
				var hold := peak * (side_ / ta + (minf(.45, rut[i] * 3.0) * minf(1.0 / absf(ta), 5.5) if is_soft else 0.0)); fy = -ta * hold / (1.0 + DT * inv_y * hold / den)
		# Terramechanics plowing/bulldozing cushion at deep off-road drift angles (>16°) + tyre relaxation length filter.
		var plow_drag := 0.0
		if simcade and N > 0.0:
			var sid := surface_id[i]
			if sid in [1, 2, 3, 5, 6, 7, 8] and absf(v) > .35:
				var kp := .13 if sid == 1 else .16 if sid == 2 else .20 if sid in [3, 6] else .11 if sid == 5 else .18 if sid == 7 else .15
				kp += minf(.10, rut[i] * .85)
				var sin_a := absf(v) / maxf(.8, sqrt(u * u + v * v))
				var deep_slide := smoothstep(.27, .60, sin_a)
				var pf := N * kp * deep_slide * clampf(absf(v) / 3.0, 0.0, 1.0)
				var fy_cap := maxf(absf(fy), absf(v) / maxf(DT * inv_y, 1e-6) * .92)
				fy = clampf(fy - signf(v) * pf, -fy_cap, fy_cap)
				plow_drag = pf * .30 * sin_a
			if absf(u) + absf(v) < 1.2: _fy[i] = fy
			else:
				var rel := 1.0 - exp(-maxf(1.8, absf(u)) / .065 * DT)
				_fy[i] += (fy - _fy[i]) * rel
				if _fy[i] * v > 0.0: _fy[i] *= .3
				fy = _fy[i]
		var drag := -signf(u) * minf(N * rr + plow_drag, absf(u) / maxf(DT * inv_x, 1e-6)); var along := fx + drag
		w[i] -= R * fx * DT / IW; ix[i] += along * DT; iy[i] += fy * DT; fx_[i] = fx
		var gx := ca * along - sa * fy; var gy := sa * along + ca * fy
		vx += (gx * co - gy * sn) * DT / M; vy += (gx * sn + gy * co) * DT / M; r += (px[i] * gy - py[i] * gx) * DT / IZ
	_solve(12, G, c0, c2, heavy, clutch, hb_free or tb_free, lsd_4h); fore = vx * co + vy * sn; left = -vx * sn + vy * co
	for i in 4:
		slip[i] = _slip(w[i], (fore - r * py[i]) * _cos[i] + (left + r * px[i]) * _sin[i] + du[i]); drive[i] = _J[i] / DT; angle[i] += w[i] * DT
	_seen = true; yaw += r * DT; e = clampf(e, 0.0, over * TAU / 60.0); ct = _L[3] / DT
	cs = e - G * (c0 * (w[0] + w[1]) + c2 * (w[2] + w[3]))

## Where the driver's hands put the front wheels: `steerAim` in dynamics.mjs. nose and tail are the tangents of the ways
## the two axles travel, mu and side_ the grip under the front wheels and the slip its tyres peak at.
static func steer_aim(input: float, speed: float, nose: float, tail: float, mu: float, side_: float) -> float:
	var v := absf(speed); var slow := maxf(0.0, 1.0 - v / 7.0); var lock := .54 + .11 * slow * slow; var fast := clampf((speed - 3.0) / 3.0, 0.0, 1.0)
	var best := maxf(2.7 * mu * 9.81 / maxf(1.0, v * v) + .05, atan(nose) * signf(input) + atan(side_) * 1.05)
	var cap := lerpf(lock, minf(lock, best), fast); var out := atan(tail); var loose := (out - clampf(out, -.09, .09)) * fast
	return clampf(input * cap + loose * (1.0 - absf(input)), -lock, lock)

## Layered simcade steering: tracks front-axle travel vector, preserves optimum slip on gentle turns,
## opens full peak turn-in bite on aggressive entry/handbrake/trail-brake, and grants 45° counter-steer + SAT self-steer.
static func steer_aim_drift(input: float, speed: float, nose: float, tail: float, _mu: float, side_: float, drift: float, initiate: float, far := .54, more := .11, most := .785) -> float:
	var v := absf(speed); var slow := maxf(0.0, 1.0 - v / 7.0); var base_lock := far + more * slow * slow
	var lock := lerpf(base_lock, most, clampf(drift * 1.3, 0.0, 1.0)); var fast := clampf((speed - 3.0) / 3.0, 0.0, 1.0)
	var beta_f := atan(nose); var beta_r := atan(tail)
	var counter := clampf(drift * (1.0 if input * beta_r > .01 else 0.0), 0.0, 1.0)
	var alpha_cap := atan(side_) * (1.28 + .42 * initiate)
	var span := lerpf(lock, minf(lock, lerpf(alpha_cap, lock * .88, counter)), fast)
	var sat := clampf(.54 * beta_r + .22 * beta_f, -lock, lock) * smoothstep(.06, .22, absf(beta_r)) * fast
	var track := beta_f * (.72 * drift + .28 * initiate) * fast
	var manual := track + input * span
	return clampf(lerpf(sat, manual, clampf(absf(input) * 1.25, 0.0, 1.0)), -lock, lock)

## Clutch, centre and axle differentials, `times` rounds over. `heavy`: what the clutch feels of the engine and the wheels.
func _solve(times: int, G: float, c0: float, c2: float, heavy: float, clutch: float, hb_free := false, lsd_4h := false) -> void:
	var w0 := w[0]; var w1 := w[1]; var w2 := w[2]; var w3 := w[3]; var j0 := _J[0]; var j1 := _J[1]; var j2 := _J[2]; var j3 := _J[3]; var l0 := _L[0]; var l1 := _L[1]; var l2 := _L[2]; var l3 := _L[3]
	var en := e; var share := .5 * (bias - 1.0) / (bias + 1.0); var g0 := G * c0; var g2 := G * c2
	var c_mode := 1 if (simcade and centre == 2 and not low and (drift_assist > .14 or lsd_4h)) else centre
	for n in times:
		if G != 0.0:
			var d := clampf((en - G * (c0 * (w0 + w1) + c2 * (w2 + w3))) / heavy, -clutch - l3, clutch - l3)
			if en - d / IE < 0.0: d = en * IE
			l3 += d; en -= d / IE; var a := g0 * d; var b := g2 * d; var aw := a / IW; var bw := b / IW
			w0 += aw; w1 += aw; w2 += bw; w3 += bw; j0 += a; j1 += a; j2 += b; j3 += b
		if c_mode and not hb_free:
			var x := -.5 * (w0 + w1 - w2 - w3) * IW
			if c_mode == 1: var cap := (35.0 + absf(l3 * G / DT) * share) * DT; x = clampf(x, -cap - l0, cap - l0)
			l0 += x; x *= .5; var xw := x / IW; w0 += xw; w1 += xw; w2 -= xw; w3 -= xw; j0 += x; j1 += x; j2 -= x; j3 -= x
		if front:
			var x := -(w0 - w1) * IW * .5
			if front == 1: var cap := (35.0 + absf((j0 + j1) / DT) * share) * DT; x = clampf(x, -cap - l1, cap - l1)
			l1 += x; var xw := x / IW; w0 += xw; w1 -= xw; j0 += x; j1 -= x
		if rear:
			var x := -(w2 - w3) * IW * .5
			if rear == 1: var cap := (35.0 + absf((j2 + j3) / DT) * share) * DT; x = clampf(x, -cap - l2, cap - l2)
			l2 += x; var xw := x / IW; w2 += xw; w3 -= xw; j2 += x; j3 -= x
	w[0] = w0; w[1] = w1; w[2] = w2; w[3] = w3; _J[0] = j0; _J[1] = j1; _J[2] = j2; _J[3] = j3; _L[0] = l0; _L[1] = l1; _L[2] = l2; _L[3] = l3; e = en
