class_name Angling
## Fishing as a game of the hand (angling.ts, line by line): load the cast and let go, watch the float, strike when it
## goes under, then keep the line's tension in the green while the fish pulls. One button does it all.
const LINE := {near = 5.0, far = 19.0, load = 1.15, fly = .95, bite = .85, snap = 1.15, slack = 1.9, close = 2.2}
const FISHES := [ ## kilograms, how hard each pulls, how wide its green is, how common, how it likes dawn
	{id = "perch", name = "Tatlısu levreği", min = .2, max = .9, pull = .55, zone = .34, often = 5.0, dawn = 0.0},
	{id = "trout", name = "Alabalık", min = .4, max = 2.4, pull = .8, zone = .3, often = 4.0, dawn = 2.0},
	{id = "carp", name = "Sazan", min = 1.0, max = 6.0, pull = .7, zone = .28, often = 2.0, dawn = 0.0},
	{id = "pike", name = "Turna", min = 1.4, max = 7.5, pull = 1.1, zone = .24, often = 1.0, dawn = 1.0}]
var phase := "ready"; var t := 0.0; var down := false ## ready load fly wait fight landed; seconds in it
var power := 0.0; var dist := 0.0; var side := 0.0; var cast := 0.0; var dip := 0.0 ## 0..1 how far the float is under
var tension := .3; var at := .5; var wide := .3; var fish := {}; var heard: Array[String] = []; var still := false
var x := 0.0; var z := 0.0; var yaw := 0.0; var bank: float = LINE.close
var _speed := 0.0; var _next := 0.0; var _bites := 0; var _over := 0.0; var _under := 0.0; var _surge := 0.0; var _surge_for := 0.0; var _way := 1.0; var _seed := 1; var _keen := 1.0

var open := 0.0 ## 0..1: how far from the bank the angler is, in a boat
func _init(seed_ := 1, open_ := 0.0) -> void: open = open_; _seed = (absi(seed_) + 1) & 0xffffffff
func _random() -> float: _seed = (_seed * 1664525 + 1013904223) & 0xffffffff; return _seed / 4294967296.0
func _go(p: String) -> void: phase = p; t = 0
static func keen(minutes: float) -> float: var h := minutes / 60; return .55 + .75 * maxf(maxf(0, 1 - absf(h - 6.3) / 2.6), maxf(0, 1 - absf(h - 19.2) / 2.6))
static func portions(kg: float) -> int: return 1 if kg < 1 else 2 if kg < 2.8 else 3
static func kilo(kg: float) -> String: return "%d g" % roundi(kg * 1000) if kg < 1 else (("%.2f" if kg < 3 else "%.1f") % kg).replace(".", ",") + " kg"

func press() -> void:
	if down: return
	down = true
	if phase == "ready": power = 0; _go("load")
	elif phase == "wait":
		if biting(): heard.append("hook"); _over = 0; _under = 0; tension = .42; _speed = 0; _surge_for = 0; _go("fight")
		elif t > .5: heard.append("early"); _bites = 0; dip = 0; _next = t + 4 + _random() * 4
	elif phase == "landed" and t > 1: again()
func release() -> void:
	if not down: return
	down = false
	if phase == "load": cast = lerpf(LINE.near, LINE.far, power); heard.append("cast"); _go("fly")
func again() -> void: fish = {}; bank = LINE.close; dist = 0; side = 0; dip = 0; power = 0; _go("ready")
func biting() -> bool: return phase == "wait" and not fish.is_empty() and dip > .8
## The rod follows the eye until the line is out.
func aim(p: Vector3, h: float) -> void: if phase in ["ready", "load"]: x = p.x; z = p.z; yaw = h
## The float over the ground: down the line and off to the side.
func spot(d := NAN) -> Vector2:
	if is_nan(d): d = cast * minf(1, t / LINE.fly) if phase == "fly" else dist
	var s := sin(yaw); var c := cos(yaw); var o := 0.0 if phase == "fly" else side * minf(1, d / 7); return Vector2(x + s * d - c * o, z + c * d + s * o)
## The float has come down: `wet` tells water from land.
func settle(wet: Callable, minutes: float) -> void:
	var on := func(d: float) -> bool: var q := spot(d); return wet.call(q.x, q.y)
	dist = cast; side = 0
	if not on.call(cast): heard.append("dry"); again(); return
	var d := cast
	while d > LINE.close and on.call(d - .4): d -= .4
	bank = maxf(LINE.close, d + .3); heard.append("plop"); _keen = keen(minutes); _plan(2.5); _go("wait")
func _plan(least: float) -> void: fish = {}; _bites = 1 + int(_random() * 3); _next = t + least + (3 + _random() * 7) / _keen
func _choose() -> Dictionary:
	# Farther out there is deeper water and bigger fish.
	var deep: float = minf(1, open + (cast - LINE.near) / (LINE.far - LINE.near)); var w := FISHES.map(func(k: Dictionary) -> float: return k.often * (.4 + 1.4 * deep if k.max > 3 else 1.3 - .5 * deep) * (1 + k.dawn * maxf(0, _keen - .8)))
	var r: float = _random() * w.reduce(func(a: float, b: float) -> float: return a + b); var i := 0
	for j in w.size(): r -= w[j]; if r < 0: i = j; break
	var k: Dictionary = FISHES[i]; var s := pow(_random(), 2.2) * (.55 + .45 * deep); var kg: float = roundf((k.min + (k.max - k.min) * s) * 20) / 20
	return {id = k.id, name = k.name, kg = kg, pull = k.pull * (.75 + .45 * (kg - k.min) / (k.max - k.min)), zone = k.zone}
## One tick; true in the tick the float comes down and `settle` must be told where.
func step(dt: float) -> bool:
	t += dt
	match phase:
		"load": var u := fmod(t / LINE.load, 2); power = u if u < 1 else 2 - u
		"fly": return t >= LINE.fly and t - dt < LINE.fly
		"wait": _wait()
		"fight": _fight(dt)
	return false
func _wait() -> void:
	var u := t - _next
	if u < 0: dip = 0; return
	if _bites > 0: # nibbles: short tugs that must not be answered
		dip = .42 * maxf(0, sin(minf(1, u / .34) * PI)); if u - 1 / 60.0 <= 0: heard.append("nibble")
		if u >= .34: _bites -= 1; _next = t + .5 + _random() * 1.6
	else:
		if fish.is_empty(): fish = _choose(); heard.append("bite")
		dip = 1.0 if u < LINE.bite else 0.0
		if u >= LINE.bite: heard.append("gone"); _plan(3)
func _fight(dt: float) -> void:
	# It runs, rests and turns; a heavy one longer.
	_surge_for -= dt
	if _surge_for <= 0:
		var run := _surge <= 0; _surge = fish.pull * (.6 + .5 * _random()) if run else -.25 * _random(); _surge_for = .7 + _random() * 1.1 + fish.kg * .06 if run else .8 + _random() * 1.2
		if run: heard.append("run"); if _random() < .55: _way = -_way
	var tired := maxf(.45, 1 - t * .018); var pull := maxf(0, _surge) * tired
	_speed += ((1.05 if down else -.95) + _surge * .75 * tired - _speed * 2.1) * dt; tension += _speed * dt
	if tension < 0: tension = 0; _speed = maxf(0, _speed)
	if tension > 1: tension = 1; _speed = minf(0, _speed)
	# The green drifts slowly and shrinks for the strong ones.
	wide = fish.zone + .1 * (1 - minf(1, fish.kg / 5)); at = .54 + .14 * sin(t * .55 + fish.kg); var off := (tension - at) / (wide / 2); side += (_way * pull * 2.6 - side * .35) * dt
	if absf(off) <= 1: dist -= (1.75 - pull * .75) * dt; _over = maxf(0, _over - dt * 1.5); _under = maxf(0, _under - dt * 1.5)
	elif off > 1:
		_over += dt; dist -= .5 * dt; if _over >= LINE.snap: _lose("snap"); return
	else:
		_under += dt; dist = minf(LINE.far + 6, dist + (.4 + pull * 1.6) * dt); if _under >= LINE.slack: _lose("slip"); return
	dip = 1
	if dist <= bank: heard.append("land"); _go("landed")
func _lose(how: String) -> void: heard.append(how); again()
## 0..1: how near the line is to breaking, or the hook to slipping.
func strain() -> float: return maxf(_over / LINE.snap, _under / LINE.slack)
