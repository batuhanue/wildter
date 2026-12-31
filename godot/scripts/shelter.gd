class_name Shelter
## The first roof, built by hand (shelter.ts): four steel poles set up where the player likes, and a canvas tied to
## one, dragged to the next and tied again. The canvas is a real cloth: points that resist stretching.
const POSTS := [Vector3(-1.45, 1.82, -1.15), Vector3(1.45, 1.82, -1.15), Vector3(1.35, .98, 1.2), Vector3(-1.35, .98, 1.2)] ## side, height, back
const COLS := 8; const ROWS := 7; const N := COLS * ROWS; const CORNER := [0, COLS - 1, N - 1, N - COLS]
const WIDE := 3.1; const DEEP := 2.72; const PLANT := 1.5; const TIE := 1.1; const REACH := 2.1; const SLIP := 2.5; const LEAN := .13; const SUNK := .42
static var from := PackedInt32Array(); static var to := PackedInt32Array(); static var rest := PackedFloat32Array()
var at := {} ## {x, z, yaw} once the first pole goes in
var planted := [false, false, false, false]; var tied := [false, false, false, false]
var out := false; var held := -1; var work := {}; var ghost := {}
var heard: Array[String] = []; var did: Array[String] = []
var pos := PackedVector3Array(); var old := PackedVector3Array(); var loose := 0.0; var time := 0.0; var calm := 0.0; var tick := 0; var tops := PackedVector3Array(); var ground := PackedFloat32Array()

func _init() -> void:
	pos.resize(N); old.resize(N); ground.resize(N)
	if from: return
	var du := WIDE / (COLS - 1); var dv := DEEP / (ROWS - 1); var link := func(a: int, b: int, l: float) -> void: from.append(a); to.append(b); rest.append(l)
	for r in ROWS: for c in COLS:
		var i := r * COLS + c
		if c + 1 < COLS: link.call(i, i + 1, du)
		if r + 1 < ROWS: link.call(i, i + COLS, dv)
		if c + 1 < COLS and r + 1 < ROWS: var odd := (r + c) % 2; link.call(i + odd, i + COLS + 1 - odd, Vector2(du, dv).length())

func done() -> bool: return not tied.has(false)
func posts() -> int: return planted.count(true)
static func turned(s: Dictionary, u: float, v: float) -> Vector3: var c := cos(s.yaw); var n := sin(s.yaw); return Vector3(u * c + v * n, 0, -u * n + v * c)
func foot(i: int, s := at) -> Vector3: var p := turned(s, POSTS[i].x, POSTS[i].z) + Vector3(s.x, 0, s.z); p.y = World.height(p.x, p.z); return p
## Top of a pole: the poles lean outwards a little, against the pull.
func top(i: int, s := at) -> Vector3: var o := turned(s, POSTS[i].x, POSTS[i].z); return foot(i, s) + o.normalized() * LEAN + Vector3(0, POSTS[i].y, 0)
func level(s: Dictionary) -> bool: var l := range(4).map(func(i: int) -> float: return foot(i, s).y); return l.max() - l.min() < .75

func begin(what: String, i: int) -> void:
	work = {what = what, i = i, t = 0.0}
	if what == "tie":
		if not out: _unroll(i)
		held = i
## The canvas comes out of the bag as a bundle hanging from the first pole.
func _unroll(i: int) -> void:
	var p := top(i); out = true; loose = 0; calm = 0; var c0: int = CORNER[i] % COLS; var r0: int = CORNER[i] / COLS
	for k in N: var n := absi(k % COLS - c0) + absi(k / COLS - r0); var x := p.x + cos(k * 2.4) * .05 * n; var z := p.z + sin(k * 2.4) * .05 * n; pos[k] = Vector3(x, maxf(World.height(x, z) + .03, p.y - .12 * n), z)
	old = pos.duplicate()
func _spread() -> void:
	var q := range(4).map(func(i: int) -> Vector3: return top(i) if tied[i] else foot(i) + Vector3(0, .03, 0))
	for k in N: var a := float(k % COLS) / (COLS - 1); var b := float(k / COLS) / (ROWS - 1); pos[k] = q[0] * (1 - a) * (1 - b) + q[1] * a * (1 - b) + q[2] * a * b + q[3] * (1 - a) * b
	old = pos.duplicate(); calm = 0
func corner(i: int) -> Vector3: return pos[CORNER[i]]
## The lowest of the canvas within `r` of a spot: a head must stay under it. INF where nothing hangs.
func head(x: float, z: float, r := .75) -> float:
	var low := INF
	if out: for p in pos: if Vector2(p.x - x, p.z - z).length() < r: low = minf(low, p.y)
	return low
func nearest(p: Vector3) -> int:
	var best := -1; var d := INF
	for i in 4: if not tied[i] and corner(i).distance_to(p) < d: d = corner(i).distance_to(p); best = i
	return best
## A corner is led on its cord: it follows the hand as far as the tied corners let it. The way beyond is in `over`.
var over := 0.0
func _led(i: int, hand: Vector3) -> Vector3:
	var c: int = CORNER[i]; var p := hand; over = 0
	for n in 2: for j in 4:
		if not tied[j]: continue
		var q := tops[j]; var e: int = CORNER[j]; var l := 1.02 * Vector2(float(c % COLS - e % COLS) / (COLS - 1) * WIDE, float(c / COLS - e / COLS) / (ROWS - 1) * DEEP).length(); var d := p.distance_to(q)
		if d > l: over = maxf(over, d - l); p = q + (p - q) * l / d
	return p

## One tick. `hand`: where the player's hand is (INF: none); `holding`: the button is down; `gust` 0..1.
func step(dt: float, hand: Vector3, holding: bool, gust := 0.0) -> void:
	var free := hand == Vector3.INF
	if work:
		var i: int = work.i; var plant: bool = work.what == "plant"; var f := foot(i); var far := free or Vector2(hand.x - f.x, hand.z - f.z).length() > REACH + .9; var before: float = work.t
		work.t += dt / (PLANT if plant else TIE) if holding and not far else -dt * 1.6
		if work.t <= 0 or far: work = {}
		elif plant: # four blows drive it in
			if floori(work.t * 4 + .35) > floori(before * 4 + .35): heard.append("peg")
			if work.t >= 1: planted[i] = true; work = {}; did.append("plant")
		elif work.t >= 1:
			tied[i] = true; held = -1; work = {}; heard.append("rope"); did.append("tie"); calm = 0
			if not done() and not free: held = nearest(top((i + 1) % 4)) # the next corner comes to hand by itself
	if not out: return
	# Tied and tight it only breathes: half the ticks and half the work are enough.
	calm = calm + dt if done() else 0.0; tick += 1
	if calm <= 5: _cloth(dt, hand, gust, 6)
	elif tick % 3 == 0: _cloth(dt * 1.5, hand, gust, 2)

func _cloth(dt: float, hand: Vector3, gust: float, rounds: int) -> void:
	var free := hand == Vector3.INF; var all := done(); var still := .955 if all else .982; var pull := 9.81 * dt * dt
	tops.clear(); for i in 4: tops.append(top(i))
	if free and not work: held = -1
	if held >= 0 and not free and not work: # the hand takes the corner whose pole the player walks towards
		var d := INF; var pick := held
		for i in 4: if not tied[i]: var e := Vector2(tops[i].x - hand.x, tops[i].z - hand.z).length() - (.5 if i == held else 0.0); if e < d: d = e; pick = i
		held = pick
	var grip := _led(held, hand) if held >= 0 and not free else Vector3.INF
	time = fmod(time + dt, 1000); var push := (.0016 + .006 * gust) * dt * 60 * (.6 if all else 1.0); var way := Vector3(sin(at.yaw + .6) * .4, .5, cos(at.yaw + .6) * .4); var most := Vector3.ONE * .12
	for i in N:
		var p := pos[i]; var v := ((p - old[i]) * still).clamp(-most, most); old[i] = p; pos[i] = p + v + way * (push * (.5 + .5 * sin(time * 3.1 + i * .7))) - Vector3(0, pull, 0)
	var tight := .955 if all else 1.0; var n := from.size() # once every corner is tied the cords are drawn tight
	for r in rounds:
		for k in n:
			var a := from[k]; var b := to[k]; var pa := pos[a]; var pb := pos[b]; var d := pb - pa; var l := maxf(1e-6, d.length()); var e := l - rest[k] * tight
			d *= e / l * (.5 if e > 0 else .045); pos[a] = pa + d; pos[b] = pb - d # it cannot stretch, but it folds easily
		for i in 4:
			var q := Vector3.INF
			if tied[i]: q = tops[i]
			elif work and work.what == "tie" and work.i == i and not free: q = hand.lerp(tops[i], smoothstep(0, 1, work.t))
			elif held == i: q = grip
			if q == Vector3.INF: continue
			var d := q - corner(i); var l := d.length(); pos[CORNER[i]] += d * (1.0 if tied[i] or l < .12 else .12 / l) # drawn to the hand, not thrown at it
	if calm <= 5: for i in N:
		var p := pos[i]; var y := World.height(p.x, p.z) + .025
		if p.y < y: pos[i].y = y; var o := old[i]; old[i] = Vector3(o.x + (p.x - o.x) * .6, y, o.z + (p.z - o.z) * .6)
	if grip != Vector3.INF and not work: # walked away with it: it slips out of the hand
		loose = loose + dt if over > SLIP else 0.0
		if loose > .15: held = -1; loose = 0; did.append("slip")

func clear() -> void: at = {}; planted.fill(false); tied.fill(false); out = false; held = -1; work = {}; ghost = {}
func snapshot() -> Array: return [at.x, at.z, at.yaw, planted.map(func(b: bool) -> int: return int(b)), tied.map(func(b: bool) -> int: return int(b)), int(out)] if at and posts() else []
func restore(d: Variant) -> void:
	clear()
	if not d is Array or d.size() != 6 or not d.slice(0, 3).all(Things.number) or maxf(absf(d[0]), absf(d[1])) > World.HALF - 4 or not d[3] is Array or not d[4] is Array or d[3].size() != 4 or d[4].size() != 4: return
	at = {x = d[0], z = d[1], yaw = d[2]}; out = d[5] == 1
	for i in 4: planted[i] = d[3][i] == 1; tied[i] = d[4][i] == 1 and planted[i] and out
	if out: _spread()
