class_name Ground extends Node3D
## Collision near the truck only: ground tiles cut from the height grid and the placed solids
## (64 m cells), created and dropped as it drives. Rutted 2.5 m squares get the 25 cm grid.
const TILE := 10.0
const CELL := 64.0
var ruts := Ruts.new()
var fine := {} ## faces of the rutted squares
var stale := {}
var beat := 0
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

func faces(k: Vector2i) -> PackedVector3Array:
	var f := PackedVector3Array(); var i0 := k.x * 4 + World.GRID / 2; var j0 := k.y * 4 + World.GRID / 2; var h := World.heights
	for j in range(j0, j0 + 4): for i in range(i0, i0 + 4):
		var q := Vector2i(i, j)
		if ruts.squares.has(q):
			if not fine.has(q): fine[q] = square(i, j)
			f.append_array(fine[q]); continue
		var o := j * World.SIDE + i; var x := i * World.CELL - World.HALF; var z := j * World.CELL - World.HALF; var x1 := x + World.CELL; var z1 := z + World.CELL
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

func tile(k: Vector2i) -> StaticBody3D:
	var s := ConcavePolygonShape3D.new(); s.set_faces(faces(k)); var o := StaticBody3D.new(); o.physics_material_override = soil; o.collision_layer = 1; o.set_meta("ground", true)
	var cs := CollisionShape3D.new(); cs.shape = s; o.add_child(cs); add_child(o); return o

## A boulder w, h, d with its foot at the origin: a wheel climbs its shoulder instead of a box's wall.
static func rock(s: Vector3, at: Transform3D) -> CollisionShape3D:
	var p := PackedVector3Array()
	for r in [[.47, .22], [.37, .62], [.16, .93]]: for i in 8: p.append(Vector3(cos(i * PI / 4) * r[0] * s.x, r[1] * s.y, sin(i * PI / 4) * r[0] * s.z))
	var h := ConvexPolygonShape3D.new(); h.points = p; h.margin = .01; var c := CollisionShape3D.new(); c.shape = h; c.transform = at; return c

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

func _sync(have: Dictionary, size: float, reach: float, p: Vector3, make: Callable, all: bool) -> void:
	var want := {}
	for x in range(floori((p.x - reach) / size), floori((p.x + reach) / size) + 1): for z in range(floori((p.z - reach) / size), floori((p.z + reach) / size) + 1):
		var k := Vector2i(x, z)
		if absf((x + .5) * size) < World.HALF and absf((z + .5) * size) < World.HALF: want[k] = true
	for k in have.keys():
		var c := Vector2((k.x + .5) * size - p.x, (k.y + .5) * size - p.z)
		if maxf(absf(c.x), absf(c.y)) > reach + size * 1.5: have[k].queue_free(); have.erase(k)
	for k in want:
		if not have.has(k):
			have[k] = make.call(k)
			if not all: return # one new piece a tick keeps the frame even

## Is there ground to stand on yet around a point? Tiles come one a tick after a jump across the map.
func ready_at(p: Vector3) -> bool:
	for o in [Vector2(-2.6, -2.6), Vector2(2.6, -2.6), Vector2(-2.6, 2.6), Vector2(2.6, 2.6)]: if not tiles.has(Vector2i(floori((p.x + o.x) / TILE), floori((p.z + o.y) / TILE))): return false
	return true

func update(p: Vector3, all := false) -> void:
	_sync(tiles, TILE, 22.0, p, tile, all); _sync(cells, CELL, 40.0, p, cell, all)
	for q in ruts.touched: fine.erase(q); stale[Vector2i((q.x >> 2) - 144, (q.y >> 2) - 144)] = true
	ruts.touched.clear(); beat += 1
	if beat % 3 == 0 and stale: # one 10 m tile at a time, the nearest first
		var best := Vector2i.ZERO; var d := INF
		for k in stale: var e := Vector2(k.x * 10 + 5 - p.x, k.y * 10 + 5 - p.z).length_squared(); if e < d: d = e; best = k
		stale.erase(best)
		if tiles.has(best): (tiles[best].get_child(0).shape as ConcavePolygonShape3D).set_faces(faces(best))

