class_name Ground extends Node3D
## Collision near the truck only: ground tiles cut from the height grid and the placed solids
## (64 m cells), created and dropped as it drives. A tile is one shape for its untouched 2.5 m squares and one
## of its own, on the 25 cm grid, for every rutted square, so a passing wheel changes a square and not the tile.
const TILE := 10.0
const CELL := 32.0
static var _unit_rock: ConvexPolygonShape3D
var ruts := Ruts.new()
var fine := {} ## rutted square -> its faces
var parts := {} ## rutted square on a standing tile -> its shape
var stale := {}
var tiles := {}
var cells := {}
var index := {}
var blocks: PackedFloat32Array
var corner := Vector2i(1 << 20, 0)
var solid := PhysicsMaterial.new()
var soil := PhysicsMaterial.new()

func _ready() -> void:
	solid.friction = .5; soil.friction = .9
	blocks = World.t.blocks.duplicate(); var b := blocks
	for i in b.size() / 8:
		var k := Vector2i(floori(b[i * 8 + 1] / CELL), floori(b[i * 8 + 3] / CELL))
		if not index.has(k): index[k] = PackedInt32Array()
		index[k].append(i)

## Takes the solid at a place out of the world, or puts one in.
func lift(x: float, z: float) -> void:
	var k := Vector2i(floori(x / CELL), floori(z / CELL)); var l: PackedInt32Array = index.get(k, PackedInt32Array())
	for j in range(l.size() - 1, -1, -1): if absf(blocks[l[j] * 8 + 1] - x) < .06 and absf(blocks[l[j] * 8 + 3] - z) < .06: l.remove_at(j); index[k] = l; _again(k); return
var lean := {} ## block -> how far a log on a slope leans
func put(b: Array, tilt := 0.0) -> void:
	if tilt: lean[blocks.size() / 8] = tilt
	var k := Vector2i(floori(b[1] / CELL), floori(b[3] / CELL)); var l: PackedInt32Array = index.get(k, PackedInt32Array()); l.append(blocks.size() / 8); index[k] = l; blocks.append_array(PackedFloat32Array(b)); _again(k)
func _again(k: Vector2i) -> void: if cells.has(k): cells[k].queue_free(); cells[k].process_mode = PROCESS_MODE_DISABLED; cells[k] = cell(k)

static func squares(k: Vector2i) -> Array:
	var l := []; var i0 := k.x * 4 + World.GRID / 2; var j0 := k.y * 4 + World.GRID / 2
	for j in 4: for i in 4: l.append(Vector2i(i0 + i, j0 + j))
	return l
static func home(q: Vector2i) -> Vector2i: return Vector2i((q.x >> 2) - 144, (q.y >> 2) - 144)

## The untouched squares of a tile.
func faces(k: Vector2i) -> PackedVector3Array:
	var f := PackedVector3Array(); var h := World.heights
	for q in squares(k):
		if parts.has(q): continue
		var o: int = q.y * World.SIDE + q.x; var x: float = q.x * World.CELL - World.HALF; var z: float = q.y * World.CELL - World.HALF; var x1 := x + World.CELL; var z1 := z + World.CELL
		var b := Vector3(x1, h[o + 1], z); var c := Vector3(x, h[o + World.SIDE], z1)
		f.append_array(PackedVector3Array([Vector3(x, h[o], z), b, c, b, Vector3(x1, h[o + World.SIDE + 1], z1), c]))
	return f

func square(i: int, j: int) -> PackedVector3Array:
	var h := World.heights; var o := j * World.SIDE + i; var A := h[o]; var B := h[o + 1]; var C := h[o + World.SIDE]; var D := h[o + World.SIDE + 1]
	var gx := i * 10 - 5760; var gz := j * 10 - 5760; var p := PackedVector3Array(); var f := PackedVector3Array()
	for y in 11: for u in 11:
		var v := A + (B - A) * u * .1 + (C - A) * y * .1 if u + y <= 10 else D + (C - D) * (1 - u * .1) + (B - D) * (1 - y * .1)
		p.append(Vector3((gx + u) * .25, v - ruts.node(gx + u, gz + y) * .001, (gz + y) * .25))
	for y in 10: for u in 10:
		var a := y * 11 + u; f.append(p[a]); f.append(p[a + 1]); f.append(p[a + 11]); f.append(p[a + 1]); f.append(p[a + 12]); f.append(p[a + 11])
	return f

## Moves only the nodes that changed (each belongs to up to six corners of the faces); the rest is as `square` made it.
func _patch(q: Vector2i, nodes: PackedInt32Array) -> void:
	var f: PackedVector3Array = fine[q]; var h := World.heights; var o := q.y * World.SIDE + q.x; var A := h[o]; var B := h[o + 1]; var C := h[o + World.SIDE]; var D := h[o + World.SIDE + 1]; var gx := q.x * 10 - 5760; var gz := q.y * 10 - 5760
	for n in nodes:
		var u := n % 11; var y := n / 11; var v := A + (B - A) * u * .1 + (C - A) * y * .1 if u + y <= 10 else D + (C - D) * (1 - u * .1) + (B - D) * (1 - y * .1)
		var p := Vector3((gx + u) * .25, v - ruts.node(gx + u, gz + y) * .001, (gz + y) * .25); var a := (y * 10 + u) * 6
		if u < 10 and y < 10: f[a] = p
		if u > 0 and y < 10: f[a - 5] = p; f[a - 3] = p
		if u < 10 and y > 0: f[a - 58] = p; f[a - 55] = p
		if u > 0 and y > 0: f[a - 62] = p
	fine[q] = f

func tile(k: Vector2i) -> StaticBody3D:
	var o := StaticBody3D.new(); o.physics_material_override = soil; o.collision_layer = 1; o.set_meta("ground", true)
	for q in squares(k): if ruts.squares.has(q): _part(o, q)
	var cs := CollisionShape3D.new(); cs.shape = ConcavePolygonShape3D.new(); o.add_child(cs); o.move_child(cs, 0); _rest(o, k); add_child(o); return o

func _part(o: StaticBody3D, q: Vector2i) -> void:
	if not fine.has(q): fine[q] = square(q.x, q.y)
	var c := CollisionShape3D.new(); c.shape = ConcavePolygonShape3D.new(); c.shape.set_faces(fine[q]); parts[q] = c.shape; o.add_child(c)

func _rest(o: StaticBody3D, k: Vector2i) -> void:
	var f := faces(k); var c: CollisionShape3D = o.get_child(0); c.disabled = f.is_empty()
	if f: c.shape.set_faces(f)

## A boulder w, h, d with its foot at the origin: a wheel climbs its shoulder instead of a box's wall.
static func rock(s: Vector3, at: Transform3D) -> CollisionShape3D:
	if not _unit_rock:
		var p := PackedVector3Array()
		for r in [[.47, .22], [.37, .62], [.16, .93]]: for i in 8: p.append(Vector3(cos(i * PI / 4) * r[0], r[1], sin(i * PI / 4) * r[0]))
		_unit_rock = ConvexPolygonShape3D.new(); _unit_rock.points = p; _unit_rock.margin = .01
	var c := CollisionShape3D.new(); c.shape = _unit_rock; c.transform = at * Transform3D(Basis.from_scale(s), Vector3.ZERO); return c

## Whether something solid stands between two points: a house, a barn, a boulder. Trunks, signs and what is lower
## than a man's chest do not count: one sees past and over them. For the eye only (K7): the bodies the physics knows
## exist only round the truck, this goes over the same blocks anywhere. What is built counts as one whole box, as
## the eye sees it: a house's blocks are walls and posts, a greenhouse has none, and neither is looked through.
const OPEN := ["wood_bridge", "stone_bridge", "radio_mast", "derrick", "parasol", "gazebo", "water_tower", "lookout_tower", "kayak_rack", "camp_fire", "well"]
var walls := PackedFloat32Array(); var walled := {}; var _walls := false
func _built() -> void:
	_walls = true
	for s in World.t.sites:
		if s.high < 1.6 or s.id in Scenery.TREES or s.id in OPEN or s.id.begins_with("mossy_rock"): continue
		var b: PackedFloat32Array = s.buffer
		for i in b.size() / 16:
			var o := i * 16; var w := Vector2(b[o], b[o + 8]).length(); var d := Vector2(b[o + 2], b[o + 10]).length(); var h := b[o + 5]
			if h < 1.6 or w < 1.2 or d < 1.2: continue
			var k := Vector2i(floori(b[o + 3] / CELL), floori(b[o + 11] / CELL)); if not walled.has(k): walled[k] = PackedInt32Array()
			walled[k].append(walls.size()); walls.append_array(PackedFloat32Array([2, b[o + 3], b[o + 7] + h * .5 - 1.0, b[o + 11], w, h + 2.0, d, atan2(b[o + 2] / d, b[o] / w)]))
func hides(a: Vector3, b: Vector3) -> bool:
	var d := b - a; var far := Vector2(d.x, d.z).length(); var seen := {}
	if not _walls: _built()
	for s in ceili(far / 16.0) + 1:
		var p := a + d * minf(1.0, s * 16.0 / maxf(far, .01))
		for u in range(-1, 2): for v in range(-1, 2):
			var k := Vector2i(floori(p.x / CELL) + u, floori(p.z / CELL) + v)
			if seen.has(k): continue
			seen[k] = true
			for i in index.get(k, PackedInt32Array()):
				var q: int = i * 8
				if blocks[q] != 0 and blocks[q] != 4 and blocks[q + 5] >= 1.4 and _crosses(a, d, blocks, q): return true
			for q in walled.get(k, PackedInt32Array()): if _crosses(a, d, walls, q): return true
	return false
func _crosses(a: Vector3, d: Vector3, of: PackedFloat32Array, q: int) -> bool:
	var c := cos(of[q + 7]); var s := sin(of[q + 7]); var o := a - Vector3(of[q + 1], of[q + 2] - (of[q + 5] * .5 if of[q] == 1 else 0.0), of[q + 3])
	var lo := Vector3(o.x * c - o.z * s, o.y, o.x * s + o.z * c); var ld := Vector3(d.x * c - d.z * s, d.y, d.x * s + d.z * c) # into the box's own frame
	var half := Vector3(of[q + 4], of[q + 5], of[q + 6]) * .5; var t0 := 0.0; var t1 := 1.0
	for k in 3:
		if absf(ld[k]) < 1e-6:
			if absf(lo[k]) > half[k]: return false
		else:
			var x := (-half[k] - lo[k]) / ld[k]; var y := (half[k] - lo[k]) / ld[k]; t0 = maxf(t0, minf(x, y)); t1 = minf(t1, maxf(x, y))
			if t0 > t1: return false
	return true

func cell(k: Vector2i) -> StaticBody3D:
	var o := StaticBody3D.new(); o.physics_material_override = solid; var b := blocks; var rocks: StaticBody3D
	for i in index.get(k, PackedInt32Array()):
		var q: int = i * 8
		if b[q] == 1: # natural boulders have shoulders; the block is a little narrower than the stone
			if not rocks: rocks = StaticBody3D.new(); rocks.physics_material_override = solid; rocks.set_meta("stone", true); o.add_child(rocks)
			rocks.add_child(rock(Vector3(b[q + 4] / .9, b[q + 5], b[q + 6] / .9), Transform3D(Basis(Vector3.UP, b[q + 7]) * Basis(Vector3.BACK, lean.get(i, 0.0)), Vector3(b[q + 1], b[q + 2] - b[q + 5] * .5, b[q + 3])))); continue
		var s := BoxShape3D.new(); s.size = Vector3(b[q + 4], b[q + 5], b[q + 6]).max(Vector3.ONE * .02); s.margin = minf(.01, minf(s.size.x, minf(s.size.y, s.size.z)) * .2)
		var c := CollisionShape3D.new(); c.shape = s; c.transform = Transform3D(Basis(Vector3.UP, b[q + 7]), Vector3(b[q + 1], b[q + 2], b[q + 3])); o.add_child(c)
	add_child(o); return o

func _sync(have: Dictionary, size: float, reach: float, p: Vector3, make: Callable, all: bool) -> bool:
	var want := {}
	for x in range(floori((p.x - reach) / size), floori((p.x + reach) / size) + 1): for z in range(floori((p.z - reach) / size), floori((p.z + reach) / size) + 1):
		var k := Vector2i(x, z)
		if absf((x + .5) * size) < World.HALF and absf((z + .5) * size) < World.HALF: want[k] = true
	for k in have.keys():
		var c := Vector2((k.x + .5) * size - p.x, (k.y + .5) * size - p.z)
		if maxf(absf(c.x), absf(c.y)) > reach + size * 1.5:
			have[k].queue_free(); have.erase(k)
			if size == TILE: for q in squares(k): parts.erase(q); if stale.has(q): stale.erase(q); fine.erase(q)
	var made := false
	for k in want:
		if not have.has(k):
			have[k] = make.call(k); made = true
			if not all: return true # one new piece a tick keeps the frame even
	return made

## Is there ground to stand on yet around a point? Tiles come one a tick after a jump across the map.
func ready_at(p: Vector3) -> bool:
	for o in [Vector2(-2.6, -2.6), Vector2(2.6, -2.6), Vector2(-2.6, 2.6), Vector2(2.6, 2.6)]: if not tiles.has(Vector2i(floori((p.x + o.x) / TILE), floori((p.z + o.y) / TILE))): return false
	return true

func update(p: Vector3, all := false) -> void:
	var built := _sync(tiles, TILE, 22.0, p, tile, all)
	if all or not built: built = _sync(cells, CELL, 40.0, p, cell, all) or built
	for q in ruts.touched:
		if not tiles.has(home(q)): fine.erase(q)
		elif stale.has(q): stale[q].append_array(ruts.touched[q])
		else: stale[q] = ruts.touched[q]
	ruts.touched.clear()
	if not all and built and stale.size() < 4: return
	for n in stale.size() if all else mini(1, stale.size()): # one square a tick, the nearest first
		var best := Vector2i.ZERO; var d := INF
		for q in stale: var e := Vector2(q.x * World.CELL - World.HALF + 1.25 - p.x, q.y * World.CELL - World.HALF + 1.25 - p.z).length_squared(); if e < d: d = e; best = q
		var moved: PackedInt32Array = stale[best]; stale.erase(best); var o: StaticBody3D = tiles.get(home(best)); if not o: fine.erase(best); continue
		if fine.has(best) and moved.size() < 80: _patch(best, moved)
		else: fine[best] = square(best.x, best.y)
		if parts.has(best): parts[best].set_faces(fine[best])
		else: _part(o, best); _rest(o, home(best))
