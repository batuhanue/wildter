class_name Hangar
## The house of WILDTER at the edge of Çamlıgöl (tools/godot/art/hangar.ts): two leaves on a rail behind which the
## player's cars stand, and a counter under the lean-to where the catalogue lies open. It also keeps what the player
## owns. Shut, the gate is a block of the valley's own table, as at the barns (barn.gd).
const HALF := 3.1; const HEAD := 4.05; const OUT := 7.62; const SHUT := 1.55; const WAY := 3.22; const TIME := 3.4 ## opening, where the leaves hang, middle of a shut leaf, how far it runs, seconds for the whole way
const HALL := Vector2(6.4, 7.4) ## half of the hall within its walls
const DESK := Vector3(-8.0, 1.12, 5.15); const BAY := Vector2(0, -.9) ## where the catalogue lies; where a car stands
const FIRST := "wildter"
var site := {}; var open := 0.0; var to := 0; var owned: Array[String] = [FIRST]; var heard: Array[Dictionary] = []; var ground: Ground

func _init(g: Ground = null) -> void:
	ground = g
	for s in World.t.sites: if s.id == "hangar": var b: PackedFloat32Array = s.buffer; var w := Vector2(b[0], b[8]).length(); site = {x = b[3], y = b[7], z = b[11], yaw = atan2(b[2], b[10]), w = w}
	if site and ground: _gate(true)

## A point of the hall (right, up, out of the door) in the valley, and the other way round.
func at(u: float, y: float, v: float) -> Vector3: var c := cos(site.yaw); var n := sin(site.yaw); return Vector3(site.x + u * c + v * n, site.y + y, site.z - u * n + v * c)
func inside(x: float, z: float) -> Vector2: var dx: float = x - site.x; var dz: float = z - site.z; var c := cos(site.yaw); var n := sin(site.yaw); return Vector2(dx * c - dz * n, dx * n + dz * c)
func near(x: float, z: float, r := 14.0) -> bool: return not site.is_empty() and (site.x - x) ** 2 + (site.z - z) ** 2 < r * r
func roofed(x: float, z: float) -> bool:
	if not near(x, z): return false
	var p := inside(x, z); return absf(p.x) < HALL.x and absf(p.y) < HALL.y or p.x < -HALL.x and p.x > -9.9 and p.y > 1.0 and p.y < 7.35
func has(id: String) -> bool: return owned.has(id)
func own(id: String) -> void: if not has(id): owned.append(id)

## How far leaf i has run. They do not start as one: the second hangs a moment on its catch.
func run(i: int) -> float: return smoothstep(0.0, 1.0, open * 1.14 - i * .14) * WAY
func _gate(shut: bool) -> void:
	if not ground: return
	var p := at(0, 0, OUT)
	if shut: ground.put([3, p.x, site.y + HEAD / 2, p.z, HALF * 2, HEAD, .2, site.yaw])
	else: ground.lift(p.x, p.z)

## Where a hand would take hold of the doors.
func grip(x: float, z: float) -> Vector3:
	var u := clampf(inside(x, z).x, -4.6, 4.6); var edge := HALF + .15
	if to and absf(u) < edge: u = -edge if u < 0 else edge
	return at(u, 1.5, OUT)

func use(body: Array) -> String:
	if not to and owned.is_empty(): return "Kapılar kilitli · önce katalogdan bir araç seç"
	if to:
		for q in body:
			var p := inside(q.x, q.z)
			if absf(p.x) < HALF + .25 and absf(p.y - OUT) < .6: return "Kapının arası dolu"
	slide(0 if to else 1); return ""
func slide(way: int) -> void:
	if way == to: return
	to = way; heard.append({id = "hangar_roll", p = at(0, 3, OUT)}); _gate(to == 0)
func put(way: int) -> void:
	if not site: return
	if to != way: _gate(way == 0)
	to = way; open = float(way)
func step(dt: float) -> void:
	if open == to: return
	open = move_toward(open, float(to), dt / TIME)

## Before there was a hangar everyone had the truck from the start.
func snapshot() -> Dictionary: return {open = to, owned = owned.duplicate()}
func restore(d: Variant) -> void:
	owned.assign([FIRST])
	if not d is Dictionary: return
	if d.get("owned") is Array: owned.assign(d.owned.filter(func(e: Variant) -> bool: return e is String))
	if Things.number(d.get("open")): put(int(d.open) if owned else 0)
