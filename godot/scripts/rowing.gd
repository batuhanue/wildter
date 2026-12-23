class_name Rowing
## A rowing boat on still or running water (rowing.ts): plain maths in the plane, no engine calls. Two oars push it on in
## strokes, the hull glides ahead easily and sideways hardly at all, the river carries it, and it stops where the bed comes up.
const LONG := 4.2; const DRAFT := .28; const NEED := .12 ## metres: length, how deep it sits, the water its bottom needs
const KG := 260.0; const SPIN := 330.0 ## with the rower aboard, and how hard it is to turn
const PERIOD := 1.5; const DRIVE := .45; const FORCE := 300.0; const ARM := 1.05 ## a stroke: seconds, share of it in the water, newtons an oar
const SEAT := -.72; const EYE := 1.13; const LOCK := [.28, .81, .55] ## behind the middle, the eye over the water; the oarlocks: ahead, to the side, up
const HULL_AT := [[1.75, 0.0], [-1.65, 0.0], [.5, .5], [.5, -.5], [-.9, .5], [-.9, -.5]] ## points that must keep water under them: ahead, to the left

var level: Callable; var bed: Callable; var flow: Callable; var open: Callable ## the water: (x, z) and, for `open`, the heading
var x := 0.0; var z := 0.0; var yaw := 0.0 ## where the bow points, as the walker's yaw
var v := 0.0; var s := 0.0; var w := 0.0 ## speed ahead and to the left, the turn to the left
var phase := 0.0; var left := 0.0; var right := 0.0 ## 0..1 through the stroke, how hard each oar works
var pitch := 0.0; var roll := 0.0; var bob := 0.0; var heard: Array[String] = [] ## how it lies on the water: for the eye only
var _t := 0.0; var _vp := 0.0; var _vr := 0.0; var _shore := false

func _init(at_x: float, at_z: float, heading: float) -> void:
	x = at_x; z = at_z; yaw = heading
	level = World.water_level; bed = World.height; flow = World.flow; open = func(_x: float, _z: float, _yaw: float) -> bool: return true

func speed() -> float: return sqrt(v * v + s * s)
func rowing() -> bool: return maxf(absf(left), absf(right)) > .12
func wet() -> bool: return rowing() and phase < DRIVE ## blades in the water now

## Water under the shallowest point of the hull, over what it needs; below 0 it sits on the ground.
func room(at_x: float, at_z: float, heading: float) -> float:
	var sn := sin(heading); var c := cos(heading); var least := 9.0
	for q in HULL_AT:
		var X: float = at_x + sn * q[0] + c * q[1]; var Z: float = at_z + c * q[0] - sn * q[1]; var top: float = level.call(X, Z)
		least = minf(least, -9.0 if top < -1e8 else top - float(bed.call(X, Z)) - DRAFT - NEED)
	return least

## The nearest place where a boat on the shore floats, or INF when the water is too far to push it.
func launch(far := 20.0) -> Vector2:
	var d := .5
	while d <= far:
		for i in 24:
			var a := i * PI / 12; var X := x + sin(a) * d; var Z := z + cos(a) * d
			if room(X, Z, yaw) > .05 and open.call(X, Z, yaw): return Vector2(X, Z)
		d += .5
	return Vector2.INF

## One tick. `forward` and `turn` (to the right) are -1..1, `hard` pulls with the back too.
func step(forward: float, turn: float, hard: bool, dt: float) -> void:
	var ease_ := 1 - exp(-dt * 7); var was := phase; var on := rowing()
	left += (clampf(forward + turn, -1, 1) - left) * ease_; right += (clampf(forward - turn, -1, 1) - right) * ease_
	# A stroke once begun is finished; then the oars rest over the water.
	if rowing() or phase > 0:
		if not on and rowing() and phase == 0: heard.append("dip")
		phase += dt / (PERIOD * (.82 if hard else 1.0))
		if was < DRIVE and phase >= DRIVE and rowing(): heard.append("lift")
		if phase >= 1:
			phase = phase - 1 if rowing() else 0.0
			if rowing(): heard.append("dip")
	var push := sin(PI * phase / DRIVE) * FORCE * (1.45 if hard else 1.0) if phase < DRIVE else 0.0
	var L := push * left; var R := push * right; var f: Vector2 = flow.call(x, z); var s0 := sin(yaw); var c0 := cos(yaw)
	# Through the water, not over the ground: the river takes it along.
	var ahead := v - (f.x * s0 + f.y * c0); var side := s - (f.x * c0 - f.y * s0)
	v += ((L + R) - ahead * (10 + 38 * absf(ahead))) / KG * dt
	s -= side * (90 + 400 * absf(side)) / KG * dt
	w += ((R - L) * ARM - w * (150 + 210 * absf(w)) - side * 30) / SPIN * dt
	# The speed keeps its way over the ground while the bow comes round.
	var vx := v * s0 + s * c0; var vz := v * c0 - s * s0; var to := yaw + w * dt
	var before := minf(0, room(x, z, yaw)); var stuck: bool = not open.call(x, z, yaw)
	if room(x + vx * dt, z + vz * dt, yaw) >= before and (stuck or open.call(x + vx * dt, z + vz * dt, yaw)):
		x += vx * dt; z += vz * dt; _shore = _shore and speed() < .3
	else:
		var fast := speed()
		if fast > .25 and not _shore: heard.append("scrape" if before < 0 or room(x + vx * dt * 4, z + vz * dt * 4, yaw) < 0 else "bump")
		_shore = true; _vp += fast * .12; v *= -.12; s *= -.12
	if room(x, z, to) >= before and (stuck or open.call(x, z, to)):
		yaw = atan2(sin(to), cos(to)); var s1 := sin(yaw); var c1 := cos(yaw); var X := v * s0 + s * c0; var Z := v * c0 - s * s0
		v = X * s1 + Z * c1; s = X * c1 - Z * s1
	else: w *= -.2
	_sway(push / FORCE, dt)

func _sway(push: float, dt: float) -> void:
	_t += dt; var p := .008 * sin(_t * 1.13) + .014 * push * (left + right) * .5 + .006 * v; var r := .012 * sin(_t * .87 + 1) - w * v * .05 + .02 * push * (right - left)
	_vp += ((p - pitch) * 30 - _vp * 5) * dt; pitch += _vp * dt; _vr += ((r - roll) * 24 - _vr * 4) * dt; roll += _vr * dt; bob = .012 * sin(_t * 1.7)

## An oar (left 1, right -1): how far its blade points ahead of square, and how far up.
func oar(side: int) -> Vector2:
	var pull := left if side > 0 else right; var k := minf(1, absf(pull) * 1.4); var back := -1.0 if pull < 0 else 1.0
	if phase < DRIVE: var u := phase / DRIVE; return Vector2(.06 + back * k * .56 * cos(PI * u), -.17 - .2 * k * sqrt(maxf(0, sin(PI * u))))
	var u := (phase - DRIVE) / (1 - DRIVE); return Vector2(.06 - back * k * .56 * cos(PI * u), -.17 + .05 * k * sin(PI * u))
