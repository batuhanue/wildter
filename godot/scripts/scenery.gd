class_name Scenery extends Node3D
## 124 thousand placed models. A worker thread packs the visible 32 m cells into MultiMesh buffers;
## the shader dissolves each instance by its own distance (landscape.ts, fade.ts).
const CELL := 32.0
var batches := []
var forest := {}
var forest_mm := MultiMesh.new()
var forest_mat := ShaderMaterial.new()
var task := -1
var out := []
var sent: Array[PackedFloat32Array] = []; var room: Array[int] = [] ## what each list holds on the graphics card now, and how many it has room for
const WIDE := AABB(Vector3.ONE * -5000, Vector3.ONE * 10000)
var last_eye := Vector3(1e9, 0, 0)
var last_dir := Vector3.ZERO

const TREES := ["spruce", "fir", "scots_pine", "larch", "birch", "birch_bent", "oak"]
const CAMP := ["camp_tent", "tent_gear", "backpack", "camp_fire", "log_seat", "log_stack", "chop_block", "felled_trunk", "felled_birch", "bough_fir", "bough_leaf", "camp_table", "lantern_post", "smoke_rack", "smoke_rack_full", "water_barrel", "camp_awning", "camp_sign"]
const STONES := ["mossy_rock", "pebble", "boulder", "fallen_log", "tree_stump", "felled_trunk", "felled_birch"]
const CLOTH := ["stall", "stall_green", "stall_yellow", "parasol", "flagpole", "clothesline", "camp_awning"]
const GLAZED := ["green_cabin", "wooden_cabin", "stone_house", "market", "repair_shop"]
const HOUSES := ["barn", "red_cabin", "two_story_house", "balcony_townhouse", "church", "shed"]
var cover := Cover.new()
var by := {} ## id -> its table entry
var extra := {} ## things put down since: id -> {cell: buffer}
var last := {} ## id -> the light model of it, for the eye far up
var shapes := {} ## id -> [mesh, material] pairs of the close-up look
var edits: Array[Callable] = [] ## changes wait until the packing thread is idle

## Where a thing is drawn, as MultiMesh wants it.
static func row(s: Dictionary) -> PackedFloat32Array:
	var c := cos(s.yaw); var n := sin(s.yaw); var u := cos(s.get("tilt", 0.0)); var v := sin(s.get("tilt", 0.0))
	return PackedFloat32Array([c * u * s.w, -c * v * s.h, n * s.d, s.x, v * s.w, u * s.h, 0, s.y, -n * u * s.w, n * v * s.h, c * s.d, s.z, s.tint[0], s.tint[1], s.tint[2], 1])

func edit(f: Callable) -> void:
	edits.append(f); last_eye.x = 1e9

func _write(s: Dictionary, r: PackedFloat32Array) -> void:
	var b: PackedFloat32Array = by[s.home].buffer
	for j in 16: b[s.i * 16 + j] = r[j]
	by[s.home].buffer = b

func _none(s: Dictionary) -> PackedFloat32Array: 
	var r := row(s); r[7] = -500
	for j in [0, 1, 2, 4, 5, 8, 9, 10]: r[j] = 0
	return r

func show_thing(s: Dictionary) -> void:
	if s.has("i") and s.id == s.home: edit(_write.bind(s, row(s))); return
	var id: String = s.id; var r := row(s); var k := Vector2i(floori(s.x / CELL), floori(s.z / CELL))
	edit(func() -> void:
		if not extra.has(id): extra[id] = {}
		var b: PackedFloat32Array = extra[id].get(k, PackedFloat32Array()); b.append_array(r); extra[id][k] = b)

func hide_thing(s: Dictionary, brush: Brush) -> void:
	if s.has("loose"):
		var at := Things.spot(s.x, s.z); var k := Vector2i(floori(s.x / CELL), floori(s.z / CELL)); brush.lose(at, k); edit(func() -> void: cover.lost[at] = true; cover.cells.erase(k)); return
	if s.has("i") and s.id == s.home:
		edit(_write.bind(s, _none(s)))
		if Things.KINDS[s.id] == "tree": edit(_card.bind(s.x, s.z))
		return
	var id: String = s.id; var x: float = s.x; var z: float = s.z; var k := Vector2i(floori(x / CELL), floori(z / CELL))
	edit(func() -> void:
		var b: PackedFloat32Array = extra.get(id, {}).get(k, PackedFloat32Array())
		for i in b.size() / 16: if absf(b[i * 16 + 3] - x) < .002 and absf(b[i * 16 + 11] - z) < .002: extra[id][k] = b.slice(0, i * 16) + b.slice(i * 16 + 16); return)

## A felled tree leaves the far forest too.
func _card(x: float, z: float) -> void:
	var k := Vector2i(floori(x / 128), floori(z / 128)); if not forest.has(k): return
	var b: PackedFloat32Array = forest[k]
	for i in b.size() / 16: if absf(b[i * 16 + 3] - x) < .01 and absf(b[i * 16 + 11] - z) < .01: b[i * 16] = 0; b[i * 16 + 5] = 0
	forest[k] = b

## One loose copy, for a hand, the truck or a tree on its way down.
func loose(id: String, tint := [1.0, 1.0, 1.0]) -> Node3D:
	var n := Node3D.new()
	for p in shapes.get(id, []):
		var o := MeshInstance3D.new(); o.mesh = p[0]; var m: ShaderMaterial = p[1].duplicate(); var c: Vector3 = m.get_shader_parameter("color"); m.set_shader_parameter("color", c * Vector3(tint[0], tint[1], tint[2])); m.set_shader_parameter("single", true); m.set_shader_parameter("band", Vector4(-2, -1, 900, 1000)); m.set_shader_parameter("sway", 0.0)
		o.material_override = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.extra_cull_margin = 2; n.add_child(o)
	return n

## The paint for vertex-coloured pieces that stand alone; `life` as in the shader.
func plain(life := 0) -> ShaderMaterial:
	var m: ShaderMaterial = shapes.firewood[0][1].duplicate(); m.set_shader_parameter("color", Vector3.ONE); m.set_shader_parameter("single", true); m.set_shader_parameter("band", Vector4(-2, -1, 900, 1000)); m.set_shader_parameter("sway", 0.0); m.set_shader_parameter("life", life); return m

## The paint of one placed model: its pictures, its colour, how it moves, and between which distances it shows.
func dress(s: Dictionary, p: Dictionary, band: Vector4, invert: bool, solid := false) -> ShaderMaterial:
	var m := ShaderMaterial.new(); var file: String = "scenery_cut" if p.cut > 0 else "building" if s.station and p.normal else "scenery_two" if p.two else "scenery"
	m.shader = load("res://shaders/%s.gdshader" % (file + "_solid" if solid and p.cut <= 0 else file))
	for q in [["albedo", p.albedo], ["bump", p.normal]]: if q[1]: m.set_shader_parameter(q[0], q[1])
	m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("cut", p.cut); m.set_shader_parameter("painted", p.tint)
	m.set_shader_parameter("band", band); m.set_shader_parameter("invert", invert); look(s.id, m); return m

## How far a plant bows: grass and flowers with every gust, woody bushes hardly.
const LIMP := {heather = .13, berry_bush = .13, fern_plant = .26, tall_grass = .4, grass_clump = .32, cattail_reeds = .22, sapling = .1}
func look(id: String, m: ShaderMaterial) -> void: # landscape.ts
	if id in TREES: m.set_shader_parameter("sway", .017); m.set_shader_parameter("facet", .3)
	elif id in STONES: m.set_shader_parameter("facet", .75)
	elif id in CLOTH: m.set_shader_parameter("life", 3)
	elif id in GLAZED: m.set_shader_parameter("life", 2)
	elif id in HOUSES: m.set_shader_parameter("life", 1)
	elif id == "cattail_reeds" or id in cover.ids: m.set_shader_parameter("sway", LIMP.get(id, .24)); m.set_shader_parameter("facet", .25)

## A second batch for the cells wholly inside the band draws without discard (`clear`: from, to).
func batch(mesh: Mesh, site: Dictionary, near: float, far: float, mat: Material, shadow: bool, clear := Vector2(1, 0)) -> void:
	if clear.y - clear.x > 46:
		var plain: ShaderMaterial = mat.duplicate(); plain.shader = load(mat.shader.resource_path.replace(".gdshader", "_solid.gdshader"))
		one(mesh, site, near, far, plain, shadow, clear, true)
	one(mesh, site, near, far, mat, shadow, clear, false)

func one(mesh: Mesh, site: Dictionary, near: float, far: float, mat: Material, shadow: bool, clear: Vector2, solid: bool) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = mesh; mm.custom_aabb = WIDE
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = mat; o.custom_aabb = WIDE
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o); batches.append({mm = mm, site = site, near = near, far = far, big = site.big, shadow = shadow, node = o, id = site.id, clear = clear, solid = solid})

func _ready() -> void:
	var models: Dictionary = (load("res://world/models.res") as Pack).data; var k: float = Quality.current().reach
	for s in World.t.sites: by[s.id] = s
	for id in Things.KINDS.keys() + Things.RACKS + Things.FINDS:
		if not by.has(id) and models.has(id): by[id] = {id = id, station = false, buffer = PackedFloat32Array(), cells = {}, high = 1.2 if Things.KINDS.get(id, "") in ["trunk", "bough", "lamp", "smoker", "barrel", "part", "sign"] else 1.0, big = 1.0}; World.t.sites.append(by[id])
	for id in ["axe", "pole", "mallet", "pot", "bedroll", "firewood", "rod_piece", "rod_ring", "rod_grip", "float", "fish_perch", "fish_trout", "fish_carp", "fish_pike", "compressor", "recovery_board", "plug_tool", "plug_kit", "jerrycan", "fuel_side", "fuel_side_open", "fuel_nozzle", "fuel_holster", "fuel_holster_bare"]: shapes[id] = _plain(models[id][0])
	for s in World.t.sites:
		var parts: Array = models[s.id]; var tall: bool = s.high > 5 or s.id in TREES; var end: float = (260 if s.station else 215 if tall else 135 if s.high > 1 else 85) * k
		var lod: bool = parts.size() > 1; var split := (44.0 if s.id in TREES else 52.0 if s.high > 1 else 38.0) if lod else end; var fade := end * .82
		var casts: bool = s.station or s.high > 3 or s.id in CAMP
		for i in parts.size():
			var p: Dictionary = parts[i]; var far := lod and i > 0; var m := dress(s, p, Vector4(split - 8, split + 8, fade, end) if far else Vector4(-2, -1, split - 8 if lod else fade, split + 8 if lod else end), far); last[s.id] = p
			if not far and (Things.KINDS.has(s.id) or s.id in Things.RACKS): shapes[s.id] = shapes.get(s.id, []) + [[p.mesh, m]]
			batch(p.mesh, s, split - 10 if far else 0.0, end + 2 if far or not lod else split + 10, m, false, Vector2(1, 0) if p.cut > 0 or lod and not far else Vector2(split + 8 if far else -100.0, fade))
			# Near shadows only, cast by the light model: a shadow shows no more than the outline.
			if casts and (not lod or i == 1 or s.station):
				var sm := m.duplicate(); sm.set_shader_parameter("band", Vector4(-2, -1, 900, 1000)); batch(p.mesh, s, 0.0, 75.0, sm, true)
	var under := Cover.REACH * float(Quality.current().cover)
	for id in cover.ids:
		var parts: Array = models[id]; var end := under * (.5 if id == "turf" else 1.0 if id in ["bell_spikes", "berry_bush", "heather", "boulder", "sapling", "arnica"] else .8); var lod := parts.size() > 1
		for i in parts.size():
			var p: Dictionary = parts[i]; var far := i > 0; var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % ("scenery_two" if p.two else "scenery"))
			if p.albedo: m.set_shader_parameter("albedo", p.albedo)
			m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("painted", p.tint); m.set_shader_parameter("invert", far); look(id, m)
			m.set_shader_parameter("band", Vector4(14, 20, end * .82, end) if far else Vector4(-2, -1, 14, 20) if lod else Vector4(-2, -1, end * .82, end))
			one(p.mesh, {id = id, cells = {}, buffer = null, big = 1.0}, 14.0 if far else 0.0, end if far or not lod else 20.0, m, false, Vector2.ZERO, false)
	var f: Dictionary = (load("res://world/forest.res") as Pack).data; forest = f.cells
	var q := QuadMesh.new(); q.center_offset = Vector3(0, .5, 0)
	forest_mat.shader = load("res://shaders/forest.gdshader"); forest_mat.set_shader_parameter("card", f.card); forest_mat.set_shader_parameter("near", Vector2(215 * k * .91, 215 * k * .09))
	forest_mm.transform_format = MultiMesh.TRANSFORM_3D; forest_mm.use_custom_data = true; forest_mm.mesh = q; forest_mm.custom_aabb = WIDE
	var o := MultiMeshInstance3D.new(); o.multimesh = forest_mm; o.material_override = forest_mat; o.custom_aabb = WIDE; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o)

func _plain(p: Dictionary) -> Array:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/scenery.gdshader"); m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("painted", true); m.set_shader_parameter("facet", .5); return [[p.mesh, m]]

func seen(planes: Array[Plane], p: Vector3, r: float) -> bool:
	for q in planes: if q.distance_to(p) > r: return false
	return true

func pack(eye: Vector3, focus: Vector3, planes: Array[Plane]) -> void:
	var res := []; var reach := 1.0; var dark := 0.0
	for b in batches:
		reach = maxf(reach, b.far)
		if b.shadow: dark = maxf(dark, b.far)
	var n := ceili(reach / CELL) + 1; var ex := floori(eye.x / CELL); var ez := floori(eye.z / CELL); var list := []
	for i in range(-n, n + 1): for j in range(-n, n + 1):
		var c := Vector3((ex + i + .5) * CELL, 0, (ez + j + .5) * CELL); var d := Vector2(c.x - eye.x, c.z - eye.z).length()
		if d > reach + 23: continue
		c.y = World.height(c.x, c.z) + 6
		list.append([d, Vector2i(ex + i, ez + j), d < 45 or seen(planes, c, 40.0), Vector2(c.x - focus.x, c.z - focus.z).length()])
	list.sort_custom(func(a, b): return a[0] < b[0])
	var beds := cover.beds(eye, list, planes, self); var where := {}; var mine := {}
	for i in list.size(): if list[i][2] or list[i][3] <= dark: where[list[i][1]] = i # seen, or near enough to cast a shadow into view
	for b in batches:
		var buf := PackedFloat32Array(); var more = extra.get(b.id)
		if b.site.buffer == null:
			for e in beds:
				if e[0] - 6 > b.far: break
				if e[0] + 6 >= b.near and e[1].has(b.id): buf.append_array(e[1][b.id])
			res.append(news(res.size(), buf)); continue
		if not mine.has(b.id): mine[b.id] = here(b.site.cells, more, list, where)
		for m in mine[b.id]:
			var e: Array = m[0]
			if e[0] - 23 > b.far: break
			if (e[3] > b.far) if b.shadow else (not e[2] or e[0] + 23 < b.near): continue
			if not b.shadow and b.solid != (e[0] - 23 >= b.clear.x and e[0] + 23 <= b.clear.y): continue
			if m[1] != null: buf.append_array(b.site.buffer.slice(m[1].x * 16, (m[1].x + m[1].y) * 16))
			if m[2] != null: buf.append_array(m[2])
		res.append(news(res.size(), buf))
	var far := PackedFloat32Array(); var limit := minf(Quality.current().far, 2.302 / Quality.current().fog)
	for k in forest:
		var c := Vector3(k.x * 128 + 64, 0, k.y * 128 + 64); var d := Vector2(c.x - eye.x, c.z - eye.z).length(); c.y = World.height(clampf(c.x, -1439, 1439), clampf(c.z, -1439, 1439))
		if d - 91 < limit and seen(planes, c, 130.0): far.append_array(forest[k])
	res.append(news(res.size(), far)); out = res

## The squares in reach where this model stands at all, nearest first. Its near, far and shadow lists share the answer.
func here(cells: Dictionary, more, list: Array, where: Dictionary) -> Array:
	var at := PackedInt32Array()
	for k in cells: if where.has(k): at.append(where[k])
	if more: for k in more: if where.has(k) and not cells.has(k): at.append(where[k])
	at.sort(); var res := []
	for i in at: var k: Vector2i = list[i][1]; res.append([list[i], cells.get(k), more.get(k) if more else null])
	return res

## What the graphics card has to be told about list `i`: how many, room for how many, the numbers. Null when it
## holds exactly this already. Runs on the worker, so the frame only hands the finished lists over.
func news(i: int, buf: PackedFloat32Array) -> Variant:
	if i >= sent.size(): sent.append(PackedFloat32Array()); room.append(0)
	if sent[i] == buf: return null
	var n := buf.size() / 16; var had: int = room[i]; if n > had or n < had / 4: room[i] = ceili(n * 1.3)
	sent[i] = buf; var all := buf.duplicate(); all.resize(room[i] * 16); return [n, room[i], all]

func apply() -> void:
	for i in out.size():
		if out[i] == null: continue
		var mm: MultiMesh = batches[i].mm if i < batches.size() else forest_mm; var n: int = out[i][0]
		if mm.instance_count != out[i][1]: mm.instance_count = out[i][1]
		if i < batches.size(): batches[i].node.visible = n > 0
		if n: mm.buffer = out[i][2]
		mm.visible_instance_count = n
	out = []

## Nothing on its way: the lists and the changes to them are as the world is now.
func rest() -> void:
	if task >= 0: WorkerThreadPool.wait_for_task_completion(task); task = -1; apply()
	for f in edits: f.call()
	edits.clear()

func update(cam: Camera3D, focus: Vector3, now := false) -> void:
	if task >= 0:
		if not WorkerThreadPool.is_task_completed(task): return
		WorkerThreadPool.wait_for_task_completion(task); task = -1; apply()
	rest()
	var eye := cam.global_position; var dir := -cam.global_basis.z
	if not now and eye.distance_squared_to(last_eye) < 9 and dir.dot(last_dir) > .992: return
	last_eye = eye; last_dir = dir; var planes := cam.get_frustum()
	if now: pack(eye, focus, planes); apply()
	else: task = WorkerThreadPool.add_task(pack.bind(eye, focus, planes))

func _exit_tree() -> void:
	if task >= 0: WorkerThreadPool.wait_for_task_completion(task)
