class_name Overview extends Node3D
## The valley itself, seen from above for the big map (src/client/overview.ts): the game's own ground, water, trees,
## houses and light through an eye of its own, while the game stands still. Everything borrowed is given back on closing.
const FOV := 22.0
const HALF_VIEW := .19438 ## tan of half the angle
const CSS := 1.85 ## canvas units in one pixel of the web map, so both change their look at the same nearness
## Trees a square metre and triangles a tree: full models are drawn while the view holds fewer than MOST triangles of them.
const WOOD := .0057 * 750
const MOST := {low = .8e6, medium = 1.1e6, high = 1.5e6, ultra = 1.9e6}
const TABLE := 0x2f362b
const GREEN := {spruce = 0x4d5a2a, fir = 0x47572f, scots_pine = 0x55642f, larch = 0x8b8a38, birch = 0x7f8f42, birch_bent = 0x7f8f42, oak = 0x4f6129}
const BARK := {spruce = 0x4a3a28, fir = 0x4a3a28, scots_pine = 0x7d5136, larch = 0x5a4530, birch = 0xb9b4a2, birch_bent = 0xb9b4a2, oak = 0x54432f}

var day: Day; var land: Land; var scenery: Scenery; var game: Game; var eye: Camera3D ## the game's own eye
var cam := Camera3D.new(); var on := false; var level := 0.0; var far := 1000.0
var lists := [] ## {id, tree, light, shade, node, mm}
var cells := {} ## every 32 m square something stands on -> its middle
var slab: MeshInstance3D; var hidden: Array[Node3D] = []; var kept := {}
var packed := Vector4(1e9, 0, 1, 0); var wood := true; var task := -1; var out := []

func _ready() -> void:
	name = "Overview"; visible = false; cam.fov = FOV; cam.near = 10; cam.far = 5000; add_child(cam)

static func steepness(zoom: float) -> float:
	var t := clampf(log(2.6 * CSS / zoom) / log(2.6 / .5), 0, 1); return deg_to_rad(38 + 16 * t * t * (3 - 2 * t))
func _size() -> Vector2: return get_viewport().get_visible_rect().size
## A gaze is x, z, canvas units a metre, turn (0 has north up).
func full(g: Vector4) -> bool: var s := _size(); return s.x * s.y / (g.z * g.z) / sin(steepness(g.z)) * WOOD < MOST[Quality.name_]

func aim(g: Vector4) -> void:
	var pitch := steepness(g.z); far = _size().y / (2 * HALF_VIEW * g.z); cam.near = far * .35; cam.far = far * 3 + 900
	var at := Vector3(g.x, level, g.y); cam.position = at + Vector3(-sin(g.w) * cos(pitch), sin(pitch), -cos(g.w) * cos(pitch)) * far; cam.look_at(at)

func open(g: Vector4) -> void:
	if on: return
	on = true; visible = true; level = World.height(g.x, g.y); scenery.rest()
	if lists.is_empty(): _build()
	for n in [scenery, land.patch, day.dome, game.air] + day.clouds + land.grass_chunks.values(): if n.visible: n.visible = false; hidden.append(n)
	var s := day.sun; kept = {reach = s.directional_shadow_max_distance, pancake = s.directional_shadow_pancake_size}
	day.aloft = .0002; RenderingServer.global_shader_parameter_set("w_aloft", 1.0); packed.x = 1e9; aim(g); cam.make_current(); draw(g, 0)

func close() -> void:
	if not on: return
	on = false; visible = false
	if task >= 0: WorkerThreadPool.wait_for_task_completion(task); task = -1; out = []
	for n in hidden: n.visible = true
	hidden.clear(); day.aloft = 0.0; RenderingServer.global_shader_parameter_set("w_aloft", 0.0)
	var s := day.sun; s.directional_shadow_max_distance = kept.reach; s.directional_shadow_pancake_size = kept.pancake
	land.fold(eye, game.focus); eye.make_current(); day.tick(0, eye.position)

func draw(g: Vector4, dt: float) -> void:
	# The eye keeps its height over the land as the map slides, instead of riding every bump.
	level += (World.height(g.x, g.y) - level) * (1 - exp(-dt * 7.5)); aim(g)
	day.aloft = (.05 + .12 * minf(1, g.z / CSS / 2)) / far; day.sun.directional_shadow_max_distance = far * 1.5
	day.tick(0, cam.position)
	if task >= 0 and WorkerThreadPool.is_task_completed(task): WorkerThreadPool.wait_for_task_completion(task); task = -1; _show()
	var r := g.z / packed.z; var slack := .08 * minf(_size().x, _size().y) / packed.z
	if task < 0 and (Vector2(g.x - packed.x, g.y - packed.y).length() > slack or r < .93 or r > 1.18 or absf(g.w - packed.w) > .05 or full(g) != wood): _pack(g)

## Lists and fineness again, wide enough that the view can slide a good way before the next time.
func _pack(g: Vector4) -> void:
	var first := packed.x > 1e8; packed = g; wood = full(g); var s := _size(); var slack := .11 * minf(s.x, s.y / sin(steepness(g.z))) / g.z
	var near := .816 * s.y / g.z < 140; land.spread(near); land.wire.visible = g.z > 1.6 * CSS
	var job := _sort.bind(cam.get_frustum(), slack, g.z, wood, near)
	if first: job.call(); _show()
	else: task = WorkerThreadPool.add_task(job, true, "map")

## On a worker: what stands on the squares in view, list by list.
func _sort(planes: Array[Plane], slack: float, px: float, trees: bool, near: bool) -> void:
	var view := {}; var res := []; var mine := {}
	for k in cells: if Scenery.outside(planes, cells[k]) <= 30.0 + slack: view[k] = true
	var all := view.size() == cells.size()
	for l in lists:
		var site: Dictionary = scenery.by[l.id]
		if not ((l.light != trees and not (near and l.shade)) if l.tree else site.high * px > 3): res.append([]); continue
		if not mine.has(l.id): # a tree's shadow stands on the same places
			var buf := PackedFloat32Array(); var more = scenery.extra.get(l.id)
			if all: buf = site.buffer
			elif view.size() < site.cells.size():
				for k in view: var c = site.cells.get(k); if c != null: buf.append_array(site.buffer.slice(c.x * 16, (c.x + c.y) * 16))
			else:
				for k in site.cells: if view.has(k): var c = site.cells[k]; buf.append_array(site.buffer.slice(c.x * 16, (c.x + c.y) * 16))
			if more: for k in more: if all or view.has(k): buf.append_array(more[k])
			mine[l.id] = buf
		res.append([mine[l.id], near if l.tree else site.high * px > 8])
	out = res

func _show() -> void:
	for i in out.size():
		var l: Dictionary = lists[i]; var n: int = out[i][0].size() / 16 if out[i] else 0; l.node.visible = n > 0
		if n == 0: continue
		if l.mm.instance_count != n: l.mm.instance_count = n
		l.mm.buffer = out[i][0]
		if not l.shade: l.node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if out[i][1] else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	out = []

func _build() -> void:
	for id in scenery.by:
		var s: Dictionary = scenery.by[id]
		for k in s.cells: if not cells.has(k): cells[k] = null
		if not scenery.last.has(id): continue
		var p: Dictionary = scenery.last[id]; var tree: bool = id in Scenery.TREES; _list(id, tree, false, false, p.mesh, scenery.dress(s, p, Vector4(-2, -1, 1e6, 2e6), false, true))
		if not tree: continue
		# But for the nearest look, trees throw their shadow from a plainer body: only its outline shows.
		var m := scenery.plain(); m.shader = load("res://shaders/scenery_solid.gdshader"); m.set_shader_parameter("single", false); m.set_shader_parameter("facet", 1.0); m.set_shader_parameter("band", Vector4(-2, -1, 1e6, 2e6))
		var few := light_tree(id); _list(id, true, true, false, few, m); _list(id, true, false, true, few, m); _list(id, true, true, true, shade_tree(id), m)
	for id in scenery.extra: for k in scenery.extra[id]: cells[k] = null
	for k in cells: var x: float = (k.x + .5) * Scenery.CELL; var z: float = (k.y + .5) * Scenery.CELL; cells[k] = Vector3(x, World.height(x, z) + 6, z)
	var side := land.plain({color = [1, 1, 1]}); side.set_shader_parameter("painted", true); side.set_shader_parameter("facet", 1.0); slab = MeshInstance3D.new(); slab.mesh = _slab(); slab.material_override = side; slab.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(slab)

func _list(id: String, tree: bool, light: bool, shade: bool, mesh: Mesh, mat: Material) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = mesh; mm.custom_aabb = Scenery.WIDE
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = mat; o.custom_aabb = Scenery.WIDE; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if shade else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); lists.append({id = id, tree = tree, light = light, shade = shade, node = o, mm = mm})

static func _tone(hex: int, s: float) -> Color: var c := Color.hex((hex << 8) | 255).srgb_to_linear(); return Color(c.r * s, c.g * s, c.b * s).linear_to_srgb()

## Trees for the eye far up (mapTrees.ts): some forty facets and none underneath, in the unit box of the real models.
static func light_tree(id: String) -> ArrayMesh:
	var pos := PackedVector3Array(); var col := PackedColorArray(); var g: int = GREEN[id]; var b: int = BARK[id]
	if id in ["spruce", "fir", "larch"]:
		var w := .4 if id == "larch" else .46
		_body(pos, col, g, [[.1, w, .62], [.48, w * .38, .9]], 6); _body(pos, col, g, [[.37, w * .74, .74], [.71, w * .25, 1.05]], 6, .5); _body(pos, col, g, [[.63, w * .48, .86], [1, 0, 1.2]], 6, 1); _body(pos, col, b, [[0, .045, .8], [.14, .04, .8]], 3, 0, 0)
	elif id == "scots_pine":
		_body(pos, col, b, [[0, .05, .75], [.72, .032, 1.05]], 4, 0, 0); _body(pos, col, g, [[.6, .3, .66], [.72, .27, .92], [.78, 0, 1.05]], 6, .4, .22); _body(pos, col, g, [[.75, .44, .72], [.88, .36, 1], [.99, 0, 1.2]], 7, 0, .2)
	else:
		var low := .26 if id == "oak" else .3
		_body(pos, col, b, [[0, .05, .9], [low + .12, .036, 1]], 3, 0, 0); _body(pos, col, g, [[low + .08, .34, .7], [low + .38, .46, .95], [low + .6, .26, 1.12], [.99, 0, 1.2]], 7, 0, .16)
	return _solid(pos, col)

## What throws a light tree's shadow: its outline in four to fifteen facets.
static func shade_tree(id: String) -> ArrayMesh:
	var pos := PackedVector3Array(); var col := PackedColorArray()
	if id in ["spruce", "fir", "larch"]: _body(pos, col, 0, [[.1, .34, 1], [1, 0, 1]], 4, 0, 0)
	else: var low := .52 if id == "scots_pine" else .26 if id == "oak" else .3; _body(pos, col, 0, [[low + .08, .32, 1], [low + (.3 if id == "scots_pine" else .38), .42, 1], [.99, 0, 1]], 5, 0, 0)
	return _solid(pos, col)

static func _solid(pos: PackedVector3Array, col: PackedColorArray) -> ArrayMesh:
	var nor := PackedVector3Array(); nor.resize(pos.size()); nor.fill(Vector3.UP); var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = pos; a[Mesh.ARRAY_NORMAL] = nor; a[Mesh.ARRAY_COLOR] = col
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m

## A body of rings [height, radius, shade] round the trunk; every other corner a little further out.
static func _body(pos: PackedVector3Array, col: PackedColorArray, hex: int, rings: Array, sides: int, turn := 0.0, rough := .12) -> void:
	var at := func(q: Array, i: int) -> Vector3: var a := float(i % sides) / sides * TAU + turn; var r: float = q[1] * (1 + (-rough if i % sides % 2 else rough)); return Vector3(cos(a) * r, q[0], sin(a) * r)
	for k in range(1, rings.size()): for i in sides:
		var a: Vector3 = at.call(rings[k - 1], i); var b: Vector3 = at.call(rings[k - 1], i + 1); var d: Vector3 = at.call(rings[k], i); var e: Vector3 = at.call(rings[k], i + 1); var c := _tone(hex, rings[k][2] * (.94 + .12 * ((i * 7 + k * 3) % 5) / 4.0))
		pos.append_array([a, b, d]); col.append_array([c, c, c])
		if rings[k][1] > 0: pos.append_array([b, e, d]); col.append_array([c, c, c])

## The cut sides of the land where the map ends: turf, earth and rock in layers, like a model on a table.
static func _slab() -> ArrayMesh:
	var pos := PackedVector3Array(); var nor := PackedVector3Array(); var col := PackedColorArray(); var idx := PackedInt32Array(); var h := World.HALF; var half := h + .25; var n := int(h * 2 / 10)
	var bands := [[0.0, 0x5f6636], [1.6, 0x6d5436], [7.0, 0x7d6140], [16.0, 0x6a5640], [27.0, 0x77716a], [44.0, 0x666461], [1e3, 0x575654]]; var w := bands.size()
	for d in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]:
		var base := pos.size()
		for i in n + 1:
			var t: float = (float(i) / n - .5) * h * 2 * (d.x - d.y); var x: float = d.x * half if d.x else t; var z: float = d.y * half if d.y else t; var top := World.height(clampf(x, -h, h), clampf(z, -h, h))
			for b in bands: pos.append(Vector3(x, maxf(-78, top - b[0] - (1.4 * sin(i * .37 + b[0]) + .9 * sin(i * 1.3 + b[0] * 2) if b[0] > 0 and b[0] < 1e3 else 0.0)), z)); nor.append(Vector3(d.x, .25, d.y).normalized()); col.append(_tone(b[1], 1))
			if i: for k in w - 1: var a := base + (i - 1) * w + k; var c := a + w; idx.append_array([a, c, a + 1, c, c + 1, a + 1])
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = pos; a[Mesh.ARRAY_NORMAL] = nor; a[Mesh.ARRAY_COLOR] = col; a[Mesh.ARRAY_INDEX] = idx; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m

## A place on the ground on the canvas.
func project(x: float, z: float, y := NAN) -> Vector2:
	var p := Vector3(x, World.height(x, z) if is_nan(y) else y, z); return Vector2(-1e4, -1e4) if cam.is_position_behind(p) else cam.unproject_position(p)

## The ground under a point of the canvas, as x and z; `flat` asks the level plane the map slides on.
func pick(at: Vector2, flat := false) -> Vector2:
	var o := cam.position; var d := cam.project_ray_normal(at)
	if d.y > -.05: d.y = -.05; d = d.normalized()
	var t := (o.y - level) / -d.y
	if not flat: # down the ray from the highest a hill can be, then halve in on the ground
		var a := maxf(0, (o.y - level - 420) / -d.y); var b := a; var step := maxf(2, t / 500); var over := func(s: float) -> float: return o.y + d.y * s - World.height(o.x + d.x * s, o.z + d.z * s)
		while b < t * 1.6 and over.call(b) > 0: a = b; b += step
		for i in 14:
			var c := (a + b) / 2
			if over.call(c) > 0: a = c
			else: b = c
		t = b
	return Vector2(o.x + d.x * t, o.z + d.z * t)

func _exit_tree() -> void: if task >= 0: WorkerThreadPool.wait_for_task_completion(task)
