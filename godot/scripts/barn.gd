class_name Barns
## The doors of the barns (barn.ts): two boarded leaves on a rail that slide apart along the wall, so that they clear a
## truck, a bank or a snow drift in front. Behind them stands a barn one can walk and drive into. A shut gate is a
## block of the valley's own table; opening takes it out, shutting puts it back.
const HALF := 2.07; const HEAD := 3.32
const BOX := {x = -1.21, y = -.03, w = 11.8, h = 7.59, d = 13.48} ## the model's own box
const SHUT := 1.05; const WAY := 2.06; const OUT := 6.35; const TIME := 2.1 ## middle of a shut leaf, how far it runs, where it hangs, seconds for the whole way
const LEAF := {w = 2.14, h = 3.54, d = .17, y = .19}; const HOLD := {w = 8.1, h = 7.24, d = 12.38, y = .08}
var list: Array[Dictionary] = []
var heard: Array[Dictionary] = [] ## for the ear: what sounded, and where
var ground: Ground

static func spot(s: Dictionary, x: float, z: float) -> Vector2:
	var u: float = (x - BOX.x) * s.w / BOX.w; var v: float = z * s.d / BOX.d; var c := cos(s.yaw); var n := sin(s.yaw)
	return Vector2(s.x + u * c + v * n, s.z - u * n + v * c)

## Where a point of the valley lies on the model.
static func inside(s: Dictionary, x: float, z: float) -> Vector2:
	var dx: float = x - s.x; var dz: float = z - s.z; var c := cos(s.yaw); var n := sin(s.yaw)
	return Vector2((dx * c - dz * n) * BOX.w / s.w + BOX.x, (dx * n + dz * c) * BOX.d / s.d)

static func run(open: float, i: int) -> float: return smoothstep(0.0, 1.0, open * 1.18 - i * .18) * WAY

static func leaf(s: Dictionary, i: int, open := 0.0) -> Dictionary:
	var p := spot(s, (1 if i else -1) * (SHUT + run(open, i)), OUT + .055); var h: float = s.h / BOX.h
	return {id = "barn_door", home = "barn_door", x = p.x, y = s.y + (LEAF.y - BOX.y) * h, z = p.y, w = LEAF.w * s.w / BOX.w, h = LEAF.h * h, d = LEAF.d, yaw = s.yaw, tint = [1.0, 1.0, 1.0]}

static func hold(s: Dictionary) -> Dictionary:
	var p := spot(s, 0, 0); var h: float = s.h / BOX.h
	return {id = "barn_inside", home = "barn_inside", x = p.x, y = s.y + (HOLD.y - BOX.y) * h, z = p.y, w = HOLD.w * s.w / BOX.w, h = HOLD.h * h, d = HOLD.d * s.d / BOX.d, yaw = s.yaw, tint = [1.0, 1.0, 1.0]}

func _init(g: Ground = null) -> void:
	ground = g; var barns := {}; var doors := PackedFloat32Array()
	for s in World.t.sites:
		if s.id == "barn": barns = s
		elif s.id == "barn_door": doors = s.buffer
	if barns.is_empty(): return
	var b: PackedFloat32Array = barns.buffer
	for i in b.size() / 16:
		var o := i * 16; var w := Vector2(b[o], b[o + 8]).length(); var d := Vector2(b[o + 2], b[o + 10]).length()
		var s := {id = "barn", x = b[o + 3], y = b[o + 7], z = b[o + 11], w = w, h = b[o + 5], d = d, yaw = atan2(b[o + 2] / d, b[o] / w)}; var at := []
		for j in 2:
			var l := leaf(s, j)
			for q in doors.size() / 16: if absf(doors[q * 16 + 3] - l.x) < .05 and absf(doors[q * 16 + 11] - l.z) < .05: at.append(q)
		if at.size() < 2: continue
		for j in 2: at[j] = leaf(s, j).merged({i = at[j]})
		list.append({site = s, leaves = at, hold = hold(s), open = 0.0, to = 0})

func _gate(b: Dictionary, shut: bool) -> void:
	if not ground: return
	var p := spot(b.site, 0, OUT)
	if shut: ground.put([3, p.x, b.site.y + HEAD / 2, p.y, HALF * 2, HEAD, .2, b.site.yaw])
	else: ground.lift(p.x, p.y)

func near(x: float, z: float, r := 12.0) -> Dictionary:
	for b in list: if (b.site.x - x) ** 2 + (b.site.z - z) ** 2 < r * r: return b
	return {}

func roofed(x: float, z: float) -> bool:
	var b := near(x, z)
	if b.is_empty(): return false
	var p := inside(b.site, x, z); return absf(p.x) < 4.1 and absf(p.y) < 6.2

## Where a hand would take hold: the nearest part of the leaves for eyes at (x, z).
func grip(b: Dictionary, x: float, z: float) -> Vector3:
	var u := clampf(inside(b.site, x, z).x, -3.9, 3.9); var edge := HALF + .12
	if b.to and absf(u) < edge: u = -edge if u < 0 else edge
	var p := spot(b.site, u, OUT); return Vector3(p.x, b.site.y + 1.5, p.y)

## Slides the doors; `body` are points that must not stand in the doorway when they shut.
func use(b: Dictionary, body: Array) -> String:
	if b.to:
		for q in body:
			var p := inside(b.site, q.x, q.z)
			if absf(p.x) < HALF + .25 and absf(p.y - OUT) < .55: return "Kapının arası dolu"
	b.to = 0 if b.to else 1; var at := spot(b.site, 0, OUT); heard.append({id = "gate", p = Vector3(at.x, b.site.y + 3, at.y)}); _gate(b, b.to == 0); return ""

func step(dt: float) -> void:
	for b in list:
		if b.open == b.to: continue
		b.open = move_toward(b.open, float(b.to), dt / TIME)
		if b.open == b.to: var at := spot(b.site, 0, OUT); heard.append({id = "gatestop", p = Vector3(at.x, b.site.y + 2, at.y)})

func _put(b: Dictionary, to: int) -> void:
	if b.to != to: _gate(b, to == 0)
	b.to = to; b.open = float(to)

func reset() -> void:
	for b in list: _put(b, 0)
	heard.clear()

func snapshot() -> Array: return list.filter(func(b: Dictionary) -> bool: return b.to == 1).map(func(b: Dictionary) -> Array: return [roundi(b.site.x), roundi(b.site.z)])

func restore(d: Variant) -> void:
	if not d is Array: return
	for e in d: for b in list: if e is Array and e.size() == 2 and roundi(b.site.x) == int(e[0]) and roundi(b.site.z) == int(e[1]): _put(b, 1)
