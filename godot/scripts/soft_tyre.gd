class_name SoftTyre
## The four tyres as soft things, worked out every tick of every drive. Same formulas as src/simulation/softTyre.ts:
## the carcass is a spring whose rate comes from the air in it, the air gains pressure as the tyre warms, soft ground
## pushes back on each patch of the tread (resistive force theory: Li, Zhang, Goldman, Science 339, 2013), and loads
## that pull the frame's corners apart twist it.
const R := .43; const W := .27; const N0 := 1800 * 9.81 / 4; const PSI := 14.0; const AMBIENT := 20.0; const SIDEWALL := .125; const HEAT := 9000.0; const FRONT := 8
const REST := [0.0, .024, .045, .085, 0.0, .045, .08, .085, .10] ## how deep the standing truck sinks, by World.KINDS
static var rise := PackedFloat64Array(); static var up := PackedFloat64Array(); static var back := PackedFloat64Array(); static var flat_lift := 0.0
static var strength := PackedFloat64Array(); static var drag := PackedFloat64Array()
var heat := PackedFloat64Array([20, 20, 20, 20]); var psi := PackedFloat64Array([14, 14, 14, 14]); var squash := PackedFloat64Array([0, 0, 0, 0]); var speed := PackedFloat64Array([0, 0, 0, 0])
var sink := PackedFloat64Array([0, 0, 0, 0]); var press := PackedFloat64Array([1, 1, 1, 1]) ## depth the ground gives way to, and that against the standing truck's own
var grip := PackedFloat64Array([1, 1, 1, 1]); var plough := PackedFloat64Array([1, 1, 1, 1]); var roll := PackedFloat64Array([1, 1, 1, 1])
var share := PackedFloat64Array([1, 1, 1, 1]); var size := 1.0; var per := 1.0; var bends := 1.0 ## another vehicle's: what a corner carries and how big its tyre is against the Wildter's, its 14 psi, how soft its frame
var twist := 0.0 ## frame twist, radians: left front and right rear corners up positive

static func hot_psi(cold: float, c: float) -> float: return (cold + 14.7) * (273 + c) / (273 + AMBIENT) - 14.7
static func squash_of(n: float, p: float) -> float:
	var k := 65000 * (.5 + .5 * smoothstep(0, 1, p / 6)) + 4800 * p; var d := n / k; return d if d < SIDEWALL else minf(.16, SIDEWALL + (n - k * SIDEWALL) / 900000)
static func flat_of(n: float, p: float) -> float: return clampf(n / (p * 5860.5 + 21000), .012, .24) / .28
static func _lift(b: float, g: float) -> float: return .206 + .169 * cos(2 * b) + .212 * sin(2 * b + g) + .358 * sin(g) + .055 * sin(g - 2 * b)
static func _drag(b: float, g: float) -> float: return absf(-.124 * cos(2 * b + g) + .253 * cos(g) + .007 * cos(g - 2 * b) + .088 * sin(2 * b))
## What the ground answers at a depth, per unit of its strength: upward, its growth with depth, backward.
static func bearing(z: float, flat: float) -> Vector3:
	var f := flat_lift * flat * z; var k := flat_lift * flat; var b := 0.0
	for i in FRONT:
		var d := z - rise[i]
		if d <= 0: break
		f += up[i] * d; k += up[i]; b += back[i] * d
	return Vector3(f, k, b) * W * 1e6
static func _static_init() -> void:
	var st := 6 * PI / 180; flat_lift = _lift(0, PI / 2)
	for i in FRONT: var a := (i + .5) * st; var g := atan2(sin(a), 1 - cos(a)); rise.append(R * (1 - cos(a))); up.append(_lift(a, g) * R * st); back.append(_drag(a, g) * R * st)
	for z: float in REST: var o := bearing(z, flat_of(N0, PSI)) if z else Vector3.ZERO; strength.append(N0 / o.x if z else 0.0); drag.append(o.z / o.x if z else 0.0)

func _init() -> void: reset()
func reset() -> void: squash.fill(squash_of(N0, PSI) * size); sink.fill(0); twist = 0
## Presses tyre i for one tick against a strut whose force falls as the tyre gives. Returns the squash.
func squeeze(i: int, dt: float, contact: bool, strut: Callable) -> float:
	var was := squash[i]; var p := psi[i]; var a := 1 - exp(-dt / .028); var d0 := was; var d1 := was + a * (squash_of(maxf(0, strut.call(was)) / share[i] if contact else 0.0, p) * size - was); var g0 := d0 - d1
	for n in 2:
		if absf(d1 - d0) <= 1e-5: break
		var g1 := d1 - was - a * (squash_of(maxf(0, strut.call(d1)) / share[i] if contact else 0.0, p) * size - was); var d := clampf(d1 - g1 * (d1 - d0) / (g1 - g0) if absf(g1 - g0) > 1e-9 else d1, 0, .16); d0 = d1; g0 = g1; d1 = d
	speed[i] = (d1 - was) / dt; squash[i] = d1; return d1

## Wheels in the truck's own order: load, touching, speed along the ground, sliding watts, kind of ground.
func step(dt: float, cold: PackedFloat64Array, load_: PackedFloat64Array, touch: Array[bool], pace: PackedFloat64Array, slip_w: PackedFloat64Array, kind: PackedInt32Array) -> void:
	for i in 4:
		var n := load_[i] / share[i] if touch[i] else 0.0; var v := absf(pace[i]); var k: int = kind[i]; var p := maxf(0, hot_psi(cold[i] * per, heat[i])); psi[i] = p
		var bend := n * v * .012 * sqrt(PSI / maxf(1, p)); var hit := maxf(0, speed[i]) * n * .15; var wet := touch[i] and (k == 6 or k == 8 or k == 3); var air := 0.0 if touch[i] and k == 8 else AMBIENT
		var h := clampf(heat[i] + dt * (bend + .5 * minf(30000, slip_w[i] / share[i]) + hit - (6 + 1.8 * v) * (3 if wet else 1) * (heat[i] - air)) / HEAT, -10, 130); heat[i] = h
		grip[i] = clampf(pow((PSI * 5.8605 + 21) / (p * 5.8605 + 21), .12), .86, 1.08) * (.5 + .5 * smoothstep(0, 1, p / 6)) * (1 + .05 * smoothstep(0, 1, (h - 20) / 40) - .14 * smoothstep(0, 1, (h - 85) / 40)); roll[i] = sqrt(PSI / maxf(1, p))
		var s := strength[k] if k >= 0 else 0.0
		if n == 0 or s == 0: sink[i] *= .8; press[i] = n / N0; plough[i] = 1; continue
		var flat := flat_of(n, p); var o := bearing(sink[i], flat); var z := clampf(sink[i] + (n - o.x * s) / (o.y * s), 0, .26); sink[i] = z; var b := bearing(z, flat)
		press[i] = (z / REST[k]) * (z / REST[k]); plough[i] = clampf(b.z / b.x / drag[k], .4, 2.2) if b.x > 0 else 1.0
	var q := [0.0, 0.0, 0.0, 0.0]; for i in 4: if touch[i]: q[i] = load_[i] / share[i]
	var torque: float = .405 * (q[1] - q[0] - q[3] + q[2]); twist += (clampf(torque / 149000, -.05, .05) - twist) * (1 - exp(-dt / .06))
func flex(i: int) -> float: return (1 if i % 2 else -1) * (1 if i < 2 else -1) * twist * .405 * bends
