class_name Gear
## The tools that get an off-roader home (src/simulation/gear.ts): a compressor with a hose to every valve,
## plugs for a cut tyre and a pair of recovery boards. Rules only; gear_view.gd shows them.
const PUMP := {up = .9, down = 1.6, leak = 1.5, mend = 4.0, steps = [8, 11, 14, 18, 22, 28]}
const BOARD := {l = 1.16, w = .33, gap = .66}
const STOCK: Array[Vector2] = [Vector2(-.81, 1.25), Vector2(.81, 1.25), Vector2(-.81, -1.25), Vector2(.81, -1.25)]
static var HUBS: Array[Vector2] = STOCK ## where the wheels of the vehicle in use stand: x, z in the truck's order
const WHERE := ["Ön sağ", "Ön sol", "Arka sağ", "Arka sol"]
var cold := PackedFloat64Array([14, 14, 14, 14]); var hole: Array[bool] = [false, false, false, false] ## psi of each tyre when cold, and which are cut
var base := 14.0; var size := 1.0; var steps: Array = PUMP.steps ## the pressure its tyres are made for, how big they are, the marks on the gauge
var pump := {} ## {wheel, goal, rest}: stands by a wheel until every sound tyre has reached its goal
var mending := {} ## {wheel, t}
var stowed := true; var boards: Array[Vector3] = [] ## on the truck, in the hands (neither), or lying at x, heading y, z
var pops: Array[int] = []; var messages: Array[String] = []; var asked := 14.0; var spare := Spare.new() ## torn sidewalls, the fifth wheel and the jack

## Towed home: nobody is left standing on a flat tyre.
func rescue() -> void:
	for i in 4: if hole[i]: hole[i] = false; cold[i] = asked
	pump = {}; mending = {}; spare.reset()
## Another vehicle: sound tyres at its own pressure.
func fit(c: Dictionary) -> void:
	base = c.get("psi", 14.0); size = c.get("R", .43) / .43; HUBS = STOCK
	if c: var f: float = c.half; var a: float = c.track[0]; var b: float = c.track[1]; HUBS = [Vector2(-a, f), Vector2(a, f), Vector2(-b, -f), Vector2(b, -f)]
	steps = [.55, .75, .9, 1.0, 1.15, 1.3].map(func(k: float) -> float: return roundf(base * k)) if c else PUMP.steps
	asked = base; cold.fill(base); hole.fill(false); pump = {}; mending = {}; pops.clear(); spare.reset()
## New tyres from the stack at a workshop: every torn one, and the one on the tailgate.
func worn() -> int: return spare.torn.count(true) + int(not spare.good)
func renew() -> void:
	for i in 4: if spare.torn[i]: hole[i] = false; cold[i] = asked
	spare.reset()

func step(dt: float, setup: Dictionary, touch: Array[bool], squash: PackedFloat64Array, kind: PackedInt32Array, speed: float) -> void:
	if setup.psi != asked:
		asked = setup.psi; pump = {}
		for i in 4: if not hole[i]: cold[i] = asked
	for i in 4:
		# Rock cuts a tyre that is squeezed onto its rim; one run nearly empty is pinched by any hard ground.
		if not hole[i] and touch[i] and (kind[i] == 4 and squash[i] > .146 * size or cold[i] < 9.5 * base / 14 and squash[i] > .15 * size and kind[i] != 3 and kind[i] != 6):
			# Taken at speed the edge goes through the side of the tyre, where no plug holds.
			spare.torn[i] = kind[i] == 4 and absf(speed) > Spare.JACK.rip; hole[i] = true; pops.append(i); messages.append(("%s lastiğin yanağı yırtıldı · tekerleği değiştir" if spare.torn[i] else "%s lastik patladı · yanına gidip onar") % WHERE[i])
		if hole[i]: cold[i] = maxf(0, cold[i] - PUMP.leak * dt)
	if absf(speed) > .8: pump = {}; mending = {}
	if mending:
		mending.t += dt
		if mending.t >= PUMP.mend: hole[mending.wheel] = false; pump = {wheel = mending.wheel, goal = asked, rest = 0.0}; mending = {}; messages.append("Delik kapandı · hava basılıyor")
	if spare.step(dt): hole[spare.job.wheel] = false; cold[spare.job.wheel] = asked
	if pump.is_empty(): return
	var busy := false
	for i in 4:
		if hole[i]: continue
		var d: float = pump.goal - cold[i]; busy = busy or absf(d) > 1e-6; cold[i] += clampf(d, -PUMP.down * base / 14 * dt, PUMP.up * base / 14 * dt)
	if busy: pump.rest = 0.0; return
	if pump.rest == 0: asked = pump.goal; setup.psi = asked; messages.append("Lastikler %d psi" % asked)
	pump.rest += dt; if pump.rest > 2.5: pump = {}

func blowing() -> int:
	if pump.is_empty() or pump.rest > 0: return 0
	for i in 4: if not hole[i] and cold[i] < pump.goal - 1e-6: return 1
	return -1
## The next mark on the gauge above or below what the tyres are heading for.
func turn(wheel: int, up: bool) -> String:
	var now: float = pump.goal if pump and pump.rest == 0 else asked; var l: Array = steps.filter(func(v: int) -> bool: return v > now + .1 if up else v < now - .1)
	if l.is_empty(): return "Bundan fazlası lastiğe zarar" if up else "Bundan azında lastik janttan çıkar"
	var goal: float = l[0] if up else l[-1]; pump = {wheel = pump.get("wheel", wheel), goal = goal, rest = 0.0}
	return "%d psi'ye şişiriliyor" % goal if up else "%d psi'ye indiriliyor" % goal + (" · yumuşak zeminde daha az batar" if goal < base else "")
func mend(wheel: int) -> void: mending = {wheel = wheel, t = 0.0}

## Lays the pair against both tyres of an axle, ahead (+1) or behind (-1).
func lay(p: Vector3, yaw: float, wheel: int, side: int) -> void:
	var w: float = HUBS[wheel].y + side * BOARD.gap; boards.clear()
	for u in [-absf(HUBS[wheel].x), absf(HUBS[wheel].x)]: var o := Basis(Vector3.UP, yaw) * Vector3(u, 0, w); boards.append(Vector3(p.x + o.x, yaw, p.z + o.z))
## Drops the pair side by side ahead of the feet.
func drop(p: Vector3, yaw: float) -> void:
	boards.clear(); for u in [-.24, .24]: var o := Basis(Vector3.UP, yaw) * Vector3(u, 0, 1.2); boards.append(Vector3(p.x + o.x, yaw, p.z + o.z))
func on(x: float, z: float) -> bool:
	for b in boards:
		var dx := x - b.x; var dz := z - b.z
		if dx * dx + dz * dz > .6: continue
		var s := sin(b.y); var c := cos(b.y); if absf(dx * s + dz * c) < BOARD.l / 2 + .1 and absf(dx * c - dz * s) < BOARD.w / 2 + .1: return true
	return false
## How a board lies on the ground.
static func lie(b: Vector3) -> Transform3D:
	var s := sin(b.y); var c := cos(b.y); var h: float = BOARD.l * .42; var w: float = BOARD.w * .4
	var f := World.height(b.x + s * h, b.z + c * h); var k := World.height(b.x - s * h, b.z - c * h); var l := World.height(b.x + c * w, b.z - s * w); var r := World.height(b.x - c * w, b.z + s * w)
	return Transform3D(Basis.from_euler(Vector3(-atan2(f - k, 2 * h), b.y, atan2(l - r, 2 * w))), Vector3(b.x, maxf((f + k) / 2, World.height(b.x, b.z)), b.z))

## Where the compressor stands beside wheel w, in the truck's own metres.
static func pump_at(w: int) -> Vector2: return Vector2(HUBS[w].x + signf(HUBS[w].x) * .43, HUBS[w].y - signf(HUBS[w].y) * .72)
## The hose from the compressor to the valve of wheel i: x and z in the truck's metres, y over the ground.
static func hose(w: int, i: int) -> PackedVector3Array:
	var a := pump_at(w); var s := signf(a.x); var e := signf(HUBS[w].y); var h := HUBS[i]; var r := absf(h.x); var o := signf(h.x); var k := .02 * i
	var p := [Vector3(a.x + s * .02, .11, a.y + e * .19), Vector3(a.x + s * (.07 + k), .03, a.y + e * .32)]
	if o != s: p.append_array([Vector3(s * (1.3 + k), .03, e * 1.7), Vector3(s * .95, .03, e * (2.42 + k)), Vector3(-s * .1, .03, e * (2.5 + k)), Vector3(-s * .98, .03, e * (2.38 + k)), Vector3(-s * (1.28 + k), .03, e * 1.75)])
	if h.y * e < 0: p.append_array([Vector3(o * (1.34 + k), .03, e * .55), Vector3(o * (1.22 + k), .03, -e * .35)])
	p.append_array([Vector3(o * (1.2 + k), .03, h.y + .16 * e), Vector3(o * (r + .32), .2, h.y + .1), Vector3(o * (r + .24), .36, h.y + .1), Vector3(o * (r + .13), .4, h.y + .09)])
	var out := PackedVector3Array(); var n := p.size()
	for j in n - 1: for q in 4: var v: Vector3 = p[j].cubic_interpolate(p[j + 1], p[maxi(0, j - 1)], p[mini(n - 1, j + 2)], q / 4.0); v.y = maxf(.03, v.y); out.append(v)
	out.append(p[-1]); return out

func snapshot() -> Dictionary: return {set = asked, cold = Array(cold), hole = hole.map(func(h: bool) -> int: return int(h)), torn = spare.torn.map(func(h: bool) -> int: return int(h)), spare = int(spare.good), boards = boards.map(func(b: Vector3) -> Array: return [b.x, b.y, b.z])}
func restore(d: Variant, setup: Dictionary) -> void:
	if not d is Dictionary: return
	var c: Variant = d.get("cold"); var h: Variant = d.get("hole"); var b: Variant = d.get("boards")
	if Things.number(d.get("set")) and d.set >= 8 and d.set <= 100: asked = d.set; setup.psi = asked
	if c is Array and c.size() == 4 and c.all(Things.number): for i in 4: cold[i] = clampf(c[i], 0, 100)
	if h is Array and h.size() == 4 and h.all(Things.number): for i in 4: hole[i] = h[i] == 1
	var w: Variant = d.get("torn"); spare.reset(); spare.good = not Things.number(d.get("spare")) or d.spare != 0
	if w is Array and w.size() == 4 and w.all(Things.number): for i in 4: spare.torn[i] = w[i] == 1 and hole[i]
	if b is Array and b.size() == 2 and b.all(func(e: Variant) -> bool: return e is Array and e.size() == 3 and e.all(Things.number) and maxf(absf(e[0]), absf(e[2])) < World.HALF - 4):
		stowed = false; boards.clear(); for e in b: boards.append(Vector3(e[0], e[1], e[2]))
