class_name Scenery extends Node3D
## 124 thousand placed models. A worker thread packs the visible 32 m cells into MultiMesh buffers;
## the shader dissolves each instance by its own distance (landscape.ts, fade.ts).
const CELL := 32.0
var batches := []
var forest := {}
var forest_mm := MultiMesh.new()
var forest_mat := ShaderMaterial.new()
var cards := MultiMeshInstance3D.new()
var task := -1
var out := []
var sent: Array[PackedFloat32Array] = []; var room: Array[int] = []; var shown_n: Array[int] = [] ## what each list holds on the graphics card now, how many it has room for, and how many are visible
const WIDE := AABB(Vector3.ONE * -5000, Vector3.ONE * 10000)
var last_eye := Vector3(1e9, 0, 0)
var last_dir := Vector3.ZERO
var was := {at = 0, eye = Vector3.ZERO, dir = Vector3.FORWARD}; var slip := 3.5; var swing := .1; var wide := 0.0

const TREES := ["spruce", "fir", "scots_pine", "larch", "birch", "birch_bent", "oak"]
const CAMP := ["camp_tent", "tent_gear", "backpack", "camp_fire", "log_seat", "log_stack", "chop_block", "felled_trunk", "felled_birch", "bough_fir", "bough_leaf", "camp_table", "lantern_post", "smoke_rack", "smoke_rack_full", "water_barrel", "camp_awning", "camp_sign", "fold_table", "camp_chest", "hammock", "water_keg", "cooler"]
const STONES := ["boulder", "felled_trunk", "felled_birch"] ## the others are cut in whole facets and bring their own planes
const CLOTH := ["stall", "stall_green", "stall_yellow", "parasol", "flagpole", "clothesline", "camp_awning"]
const GLAZED := ["green_cabin", "stone_house"]
const RELIEF := 36.0 ## up to here a building's shadow comes from its fine model, shutters and all; beyond, the light one has the same outline
const HOUSES := ["barn", "hangar", "hangar_door", "hangar_inside", "red_cabin", "two_story_house", "balcony_townhouse", "church", "shed", "chalet", "chalet_inn", "gallery_house", "red_farm", "fisher_house", "blue_house", "town_house", "modern_house", "garage_house", "porch_house", "villa", "manor", "fuel_station", "chapel", "market", "repair_shop", "workshop", "lumber_mill", "wooden_cabin", "watermill", "oil_lantern"]
var cover := Cover.new()
var by := {} ## id -> its table entry
var extra := {} ## things put down since: id -> {cell: buffer}
var last := {} ## id -> the light model of it, for the eye far up
var shapes := {} ## id -> [mesh, material] pairs of the close-up look
var looks := [] ## each model's lists together
var edits: Array[Callable] = [] ## changes wait until the packing thread is idle

## Where a thing is drawn, as MultiMesh wants it.
const WET := [1.0, .84, .68] ## how much of its colour a dry, a damp and a wet thing keeps
static func row(s: Dictionary) -> PackedFloat32Array:
	var c := cos(s.yaw); var n := sin(s.yaw); var u := cos(s.get("tilt", 0.0)); var v := sin(s.get("tilt", 0.0)); var k: float = WET[Climate.level(s.get("wet", 0.0))] # wet cloth and wood are darker and a shade cooler
	return PackedFloat32Array([c * u * s.w, -c * v * s.h, n * s.d, s.x, v * s.w, u * s.h, 0, s.y, -n * u * s.w, n * v * s.h, c * s.d, s.z, s.tint[0] * k, s.tint[1] * k, s.tint[2] * lerpf(1.0, k, .7), 1])

func edit(f: Callable) -> void:
	edits.append(f); last_eye.x = 1e9

func _write(home: String, i: int, r: PackedFloat32Array) -> void: # by value: the thing itself may have moved on before this runs
	var b: PackedFloat32Array = by[home].buffer
	for j in 16: b[i * 16 + j] = r[j]
	by[home].buffer = b

func _none(s: Dictionary) -> PackedFloat32Array: 
	var r := row(s); r[7] = -500
	for j in [0, 1, 2, 4, 5, 8, 9, 10]: r[j] = 0
	return r

func show_thing(s: Dictionary) -> void:
	if s.has("i") and s.id == s.home: edit(_write.bind(s.home, s.i, row(s))); return
	var id: String = s.id; var r := row(s); var k := Vector2i(floori(s.x / CELL), floori(s.z / CELL))
	edit(func() -> void:
		if not extra.has(id): extra[id] = {}
		var b: PackedFloat32Array = extra[id].get(k, PackedFloat32Array()); b.append_array(r); extra[id][k] = b)

func hide_thing(s: Dictionary, brush: Brush) -> void:
	if s.has("loose"):
		var at := Things.spot(s.x, s.z); var k := Vector2i(floori(s.x / CELL), floori(s.z / CELL)); brush.lose(at, k); edit(func() -> void: cover.lost[at] = true; cover.cells.erase(k)); return
	if s.has("i") and s.id == s.home:
		edit(_write.bind(s.home, s.i, _none(s)))
		if Things.KINDS.get(s.id, "") == "tree": edit(_card.bind(s.x, s.z))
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

## What work puts into the valley (tools/godot/art/made_work.ts): each fills a box of one metre, to be stretched.
const WORK := ["cargo_crate", "cargo_crate_glass", "cargo_strap", "supply_crate", "plot_stake", "road_closed", "road_rail", "gate_post", "signal_red", "signal_amber", "signal_green", "slide_rock", "snow_lump"]
## Adds the model `id` to a mesh under way: its foot at `at`, stretched to `size`, turned by `yaw`.
func add(st: SurfaceTool, id: String, at: Vector3, size: Vector3, yaw := 0.0) -> void: st.append_from(shapes[id][0][0], 0, Transform3D(Basis(Vector3.UP, yaw) * Basis.from_scale(size), at))
## The paint for such a mesh: what one hand made brings its own normals.
func fine() -> ShaderMaterial: var m := plain(); m.set_shader_parameter("facet", -1.0); return m

## The paint for vertex-coloured pieces that stand alone; `life` as in the shader.
func plain(life := 0) -> ShaderMaterial:
	var m: ShaderMaterial = shapes.firewood[0][1].duplicate(); m.set_shader_parameter("color", Vector3.ONE); m.set_shader_parameter("single", true); m.set_shader_parameter("band", Vector4(-2, -1, 900, 1000)); m.set_shader_parameter("sway", 0.0); m.set_shader_parameter("life", life); m.set_shader_parameter("facet", .5); return m

static func _bind_albedo(material: ShaderMaterial, texture: Texture2D) -> void:
	if texture:
		material.set_shader_parameter("has_albedo", true)
		material.set_shader_parameter("albedo", texture)

## The paint of one placed model: its pictures, its colour, how it moves, and between which distances it shows.
func dress(s: Dictionary, p: Dictionary, band: Vector4, invert: bool, solid := false) -> ShaderMaterial:
	var m := ShaderMaterial.new(); var file: String = "scenery_cut" if p.cut > 0 else "building" if s.station and p.normal else "scenery_two" if p.two else "scenery"
	m.shader = load("res://shaders/%s.gdshader" % (file + "_solid" if solid and p.cut <= 0 else file))
	_bind_albedo(m, p.albedo)
	if p.normal: m.set_shader_parameter("bump", p.normal)
	m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("cut", p.cut); m.set_shader_parameter("painted", p.tint)
	m.set_shader_parameter("band", band); m.set_shader_parameter("invert", invert); look(s.id, m)
	if p.get("hand", false): m.set_shader_parameter("facet", -1.0)
	if p.mesh.surface_get_format(0) & Mesh.ARRAY_FORMAT_TEX_UV2: m.set_shader_parameter("grain", true); m.set_shader_parameter("uSkins", load("res://textures/skins.png")); m.set_shader_parameter("uFinish", load("res://textures/skins_orm.png"))
	return m

## How far a plant bows: grass and flowers with every gust, woody bushes hardly.
const LIMP := {heather = .13, berry_bush = .13, fern_plant = .26, tall_grass = .4, grass_clump = .32, cattail_reeds = .22, sapling = .1}
func look(id: String, m: ShaderMaterial) -> void: # landscape.ts
	if id in TREES: m.set_shader_parameter("sway", .017); m.set_shader_parameter("facet", .3)
	elif id in STONES: m.set_shader_parameter("facet", .75)
	elif id in CLOTH: m.set_shader_parameter("life", 3)
	elif id in GLAZED: m.set_shader_parameter("life", 2)
	elif id in HOUSES: m.set_shader_parameter("life", 1)
	elif id == "cattail_reeds" or id in cover.all and id != "fallen_leaves": m.set_shader_parameter("sway", LIMP.get(id, .24)); m.set_shader_parameter("facet", .25)

## One look of a model between two distances, as two lists: things dissolving at an end of the band, and things
## wholly there, which draw without discard so the graphics card can reject what they hide before shading it.
func batch(mesh: Mesh, site: Dictionary, mat: ShaderMaterial, shadow := false, reach := 0.0, side := 0) -> void:
	var band: Vector4 = mat.get_shader_parameter("band"); var ball := _ball(mesh); var tris := 0
	for i in mesh.get_surface_count(): var n: int = mesh.surface_get_array_index_len(i); tris += (n if n else mesh.surface_get_array_len(i)) / 3
	# to: the lists for things dissolving and things whole, then the same two for beyond the shadow's reach.
	var look := {band = band, shadow = shadow, side = side, far = reach if shadow else band.w, ball = ball, tris = tris, to = [-1, -1, -1, -1]}; var file: String = mat.shader.resource_path
	var slots := [0] if shadow else ([0, 2] if band.w > 65 else [0]) if file.contains("cut") else ([0, 1, 2, 3] if band.w > 65 else [0, 1])
	for i in slots:
		var m := mat
		if i > 0: m = mat.duplicate(); m.shader = load(file.replace(".gdshader", ["", "_solid", "_far", "_solid_far"][i] + ".gdshader"))
		look.to[i] = batches.size(); one(mesh, site, m, look, i % 2 == 1)
	if looks.is_empty() or looks[-1].site.id != site.id: looks.append({site = site, list = []})
	looks[-1].list.append(look)

## The ball round a model of size one: how high its middle is, and how far it reaches from there.
static func _ball(mesh: Mesh) -> Vector2:
	var b := mesh.get_aabb(); var y := b.get_center().y; return Vector2(y, Vector3(maxf(absf(b.position.x), absf(b.end.x)), b.size.y * .5, maxf(absf(b.position.z), absf(b.end.z))).length())

func one(mesh: Mesh, site: Dictionary, mat: Material, look: Dictionary, solid: bool) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = mesh; mm.custom_aabb = WIDE
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = mat; o.custom_aabb = WIDE; o.visible = false
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if look.shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o); batches.append({mm = mm, site = site, node = o, id = site.id, shadow = look.shadow, solid = solid, far = look.far, tris = look.tris})

func _ready() -> void:
	var models: Dictionary = (load("res://world/models.res") as Pack).data; var k: float = Quality.current().reach
	for s in World.t.sites: by[s.id] = s
	for id in Things.KINDS.keys() + Things.RACKS + Things.FINDS + ["barn_inside", "hangar_inside", "hangar_door"]:
		if not by.has(id) and models.has(id): by[id] = {id = id, station = false, buffer = PackedFloat32Array(), cells = {}, high = 1.2 if Things.KINDS.get(id, "") in ["trunk", "bough", "lamp", "smoker", "barrel", "part", "sign"] else 1.0, big = 1.0}; World.t.sites.append(by[id])
	for id in ["axe", "pole", "mallet", "pot", "bedroll", "firewood", "rod_piece", "rod_ring", "rod_grip", "float", "fish_perch", "fish_trout", "fish_carp", "fish_pike", "compressor", "recovery_board", "plug_tool", "jack_bar", "jack_runner", "jack_handle", "cross_wrench", "oar", "rowlock", "motor_saw", "saw_link", "vent", "mill_wheel", "plug_kit", "jerrycan", "fuel_nozzle", "fuel_holster", "fuel_holster_bare"]: shapes[id] = _plain(models[id][0])
	for id: String in WORK: if models.has(id): shapes[id] = _plain(models[id][0]) # what the day's work sets down (trade_view.gd)
	for id: String in Kitchen.SIZE.keys() + Kitchen.SERVE.keys(): if id != "pot" and models.has(id): shapes[id] = _plain(models[id][0]) # the camp kitchen: pots on the heat, a cup in the hand
	for s in World.t.sites:
		var parts: Array = models[s.id]; var tall: bool = s.high > 5 or s.id in TREES; var end: float = (260 if s.station else 215 if tall else 135 if s.high > 1 else 48 if Things.KINDS.get(s.id, "") == "mushroom" else 85) * k # a mushroom is a hand high: beyond fifty metres it is less than a pixel
		var lod: bool = parts.size() > 1; var split := (44.0 if s.id in TREES else 52.0 if s.high > 1 else 38.0) * float(Quality.current().split) if lod else end; var fade := end * .82
		var casts: bool = s.station or s.high > 3 or s.id in CAMP
		for i in parts.size():
			var p: Dictionary = parts[i]; var far := lod and i > 0; var m := dress(s, p, Vector4(split - 8, split + 8, fade, end) if far else Vector4(-2, -1, split - 8 if lod else fade, split + 8 if lod else end), far); last[s.id] = p
			if not far and (Things.KINDS.has(s.id) or s.id in Things.RACKS or s.id in Things.FINDS or s.id in ["barn_door", "hangar_door"]): shapes[s.id] = shapes.get(s.id, []) + [[p.mesh, m]]
			batch(p.mesh, s, m)
			# Near shadows only, cast by the light model: a shadow shows no more than the outline.
			if casts and (not lod or i == 1 or s.station):
				var sm := m.duplicate(); sm.set_shader_parameter("band", Vector4(-2, -1, 900, 1000)); batch(p.mesh, s, sm, true, float(Quality.current().shade) + 17, 0 if not lod or not s.station else 1 if i == 0 else 2)
	var under := Cover.REACH * float(Quality.current().cover)
	for id in cover.all:
		var parts: Array = models[id]; var end := under * (.5 if id in ["turf", "fallen_leaves"] else 1.0 if id in ["bell_spikes", "berry_bush", "heather", "boulder", "sapling", "arnica"] else .8); var lod := parts.size() > 1
		for i in parts.size():
			var p: Dictionary = parts[i]; var far := i > 0; var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % ("scenery_two" if p.two else "scenery"))
			_bind_albedo(m, p.albedo)
			m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("painted", p.tint); m.set_shader_parameter("invert", far); look(id, m)
			m.set_shader_parameter("band", Vector4(14, 20, end * .82, end) if far else Vector4(-2, -1, 14, 20) if lod else Vector4(-2, -1, end * .82, end))
			batch(p.mesh, {id = id, cells = {}, buffer = null}, m)
	var f: Dictionary = (load("res://world/forest.res") as Pack).data; forest = f.cells
	var q := QuadMesh.new(); q.center_offset = Vector3(0, .5, 0)
	forest_mat.shader = load("res://shaders/forest.gdshader"); forest_mat.set_shader_parameter("card", f.card); forest_mat.set_shader_parameter("near", Vector2(215 * k * .91, 215 * k * .09))
	forest_mm.transform_format = MultiMesh.TRANSFORM_3D; forest_mm.use_custom_data = true; forest_mm.mesh = q; forest_mm.custom_aabb = WIDE
	var o := cards; o.multimesh = forest_mm; o.material_override = forest_mat; o.custom_aabb = WIDE; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o)

func _plain(p: Dictionary) -> Array:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/scenery.gdshader"); m.set_shader_parameter("grain", true); m.set_shader_parameter("uSkins", load("res://textures/skins.png")); m.set_shader_parameter("uFinish", load("res://textures/skins_orm.png")); m.set_shader_parameter("color", Vector3(p.color[0], p.color[1], p.color[2])); m.set_shader_parameter("painted", true); m.set_shader_parameter("facet", -1.0 if p.get("hand", false) else .5); return [[p.mesh, m]] # what one hand made brings its own normals

## Fills every list with what can be seen until the next filling: the eye may have moved `slip` metres by then and
## turned by an angle of which `swing` is the sine. No shadow is seen beyond `bare` metres. A square that lies wholly in view and wholly inside a band goes
## over in one piece; in the squares on an edge each thing is looked at by itself.
func pack(eye: Vector3, focus: Vector3, planes: Array[Plane], slip: float, swing: float, bare: float, way := Vector3.ZERO, shade := -1.0) -> void:
	var reach := 1.0; var dark := 0.0; var full: Array[PackedFloat32Array] = []
	for b in batches:
		full.append(PackedFloat32Array())
		if b.shadow: dark = maxf(dark, b.far)
		else: reach = maxf(reach, b.far)
	var n := ceili(reach / CELL) + 1; var ex := floori(eye.x / CELL); var ez := floori(eye.z / CELL); var list := []
	for i in range(-n, n + 1): for j in range(-n, n + 1):
		var c := Vector3((ex + i + .5) * CELL, 0, (ez + j + .5) * CELL); var d := Vector2(c.x - eye.x, c.z - eye.z).length()
		if d > reach + 23 + slip: continue
		c.y = World.height(c.x, c.z) + 6; var gap := outside(planes, c); var d3 := c.distance_to(eye)
		var vz := (c - eye).dot(way) if way != Vector3.ZERO else d
		# [distance, square, distance to the car, half its size, how far out of view its nearest and its farthest corner are, min view-z, max view-z]
		list.append([d, Vector2i(ex + i, ez + j), Vector2(c.x - focus.x, c.z - focus.z).length(), 23.0, gap - 34 - slip - (d3 + 23) * swing, gap + 34 - slip - maxf(0, d3 - 23) * swing, vz - 36.0 - slip - d3 * swing, vz + 36.0])
	list.sort_custom(func(a, b): return a[0] < b[0])
	var beds := cover.beds(eye, list, planes, slip, swing, way); var where := {}
	for i in list.size(): if list[i][4] < 20 or list[i][2] <= dark: where[list[i][1]] = i # seen, or near enough to cast a shadow into view
	for g in looks:
		if g.site.buffer == null:
			for e in beds: if e[1].has(g.site.id): _sort(e, e[1][g.site.id], 0, -1, g.list, eye, planes, slip, swing, bare, full, way, shade)
			continue
		for m in here(g.site.cells, extra.get(g.site.id), list, where):
			if m[1] != null: _sort(m[0], g.site.buffer, m[1].x, m[1].y, g.list, eye, planes, slip, swing, bare, full, way, shade)
			if m[2] != null: _sort(m[0], m[2], 0, -1, g.list, eye, planes, slip, swing, bare, full, way, shade)
	var res := []
	for buf in full: res.append(news(res.size(), buf))
	var far := PackedFloat32Array(); var limit := minf(Quality.current().far, 2.302 / Quality.current().fog); var near: Vector2 = forest_mat.get_shader_parameter("near")
	for k in forest:
		var c := Vector3(k.x * 128 + 64, 0, k.y * 128 + 64); var d := Vector2(c.x - eye.x, c.z - eye.z).length(); c.y = World.height(clampf(c.x, -1439, 1439), clampf(c.z, -1439, 1439))
		if d - 91 < limit and d + 91 + slip > near.x - near.y and outside(planes, c) < 130.0 + slip + d * swing: far.append_array(forest[k])
	res.append(news(res.size(), far)); out = res

## How far beyond the edge of the view a point lies; below 0 it is inside.
static func outside(planes: Array[Plane], p: Vector3) -> float:
	var far := -1e9
	for q in planes: far = maxf(far, q.distance_to(p))
	return far

## Hands `count` things of a buffer, the plants of square `e`, to the lists that show them.
func _sort(e: Array, buf: PackedFloat32Array, first: int, count: int, list: Array, eye: Vector3, planes: Array[Plane], slip: float, swing: float, bare: float, full: Array[PackedFloat32Array], way := Vector3.ZERO, shade := -1.0) -> void:
	if count < 0: count = buf.size() / 16
	var d: float = e[0]; var h: float = e[3]; var whole: Variant = null
	var use_vz := shade > 0.0 and way != Vector3.ZERO and e.size() > 6
	var shade_reach := shade + 16.0
	var cell_unshaded := (float(e[6]) > shade_reach) if use_vz else (d - h > bare)
	var cell_straddles_shade := use_vz and not cell_unshaded and e.size() > 7 and float(e[7]) > shade_reach + 8.0
	for l in list:
		if l.shadow:
			if e[2] > l.far: continue
			if l.side == 0: full[l.to[0]].append_array(buf.slice(first * 16, (first + count) * 16)); continue
			for i in range(first * 16, (first + count) * 16, 16): # a building throws the shadow of one model, never of both
				if (Vector2(buf[i + 3] - eye.x, buf[i + 11] - eye.z).length() < RELIEF) == (l.side == 1): full[l.to[0]].append_array(buf.slice(i, i + 16))
			continue
		var band: Vector4 = l.band
		if d - h > band.w + slip or d + h < band.x - slip or e[4] > 20: continue
		var near_solid: bool = band.y <= 0.0 or d - h >= band.y + slip
		var to: Array = l.to; var even: bool = to[1] >= 0 and near_solid and d + h <= band.z - slip
		if not (cell_straddles_shade and to[2] >= 0) and (e[5] <= 0 or l.tris < 60 and e[4] <= 0) and (even or to[1] < 0 and d + h <= band.w):
			if whole == null: whole = buf if first == 0 and count * 16 == buf.size() else buf.slice(first * 16, (first + count) * 16)
			full[to[(1 if even else 0) + (2 if to[2] >= 0 and cell_unshaded else 0)]].append_array(whole); continue
		var ball: Vector2 = l.ball; var some: PackedFloat32Array = full[to[0]]; var most: PackedFloat32Array = full[maxi(to[1], to[0])]; var some2: PackedFloat32Array = full[maxi(to[2], to[0])]; var most2: PackedFloat32Array = full[to[3] if to[3] >= 0 else maxi(to[2], maxi(to[1], to[0]))]; var c1 := bare * bare; var edge: bool = e[5] > 0
		var a0 := maxf(0, band.x - slip) ** 2 if band.x > slip else -1.0; var a1 := (band.w + slip) ** 2; var b0 := -1.0 if band.y <= 0.0 else ((band.y + slip) ** 2 if band.y + slip > 0 else -1.0); var b1 := maxf(0, band.z - slip) ** 2
		for i in range(first * 16, (first + count) * 16, 16):
			var p := Vector3(buf[i + 3], buf[i + 7], buf[i + 11]); var x := p.x - eye.x; var z := p.z - eye.z; var a := x * x + z * z
			if a > a1 or a < a0: continue
			var sc := -1.0
			if edge:
				p.y += ball.x * buf[i + 5]; var gap := -1e9
				for q in planes: gap = maxf(gap, q.distance_to(p))
				gap -= .5 + slip + sqrt(a) * swing
				if gap > 0:
					sc = ball.y * 1.05 * maxf(absf(buf[i + 5]), sqrt(maxf(buf[i] * buf[i] + buf[i + 8] * buf[i + 8], buf[i + 2] * buf[i + 2] + buf[i + 10] * buf[i + 10])))
					if gap > sc: continue
			var unsh: bool
			if use_vz and to[2] >= 0:
				var py := (buf[i + 7] + ball.x * buf[i + 5]) - eye.y
				if sc < 0.0: sc = ball.y * 1.05 * maxf(absf(buf[i + 5]), sqrt(maxf(buf[i] * buf[i] + buf[i + 8] * buf[i + 8], buf[i + 2] * buf[i + 2] + buf[i + 10] * buf[i + 10])))
				var d3 := sqrt(a + py * py)
				unsh = (x * way.x + py * way.y + z * way.z) - sc - slip - d3 * swing > shade_reach
			else:
				unsh = a >= c1
			((most if not unsh else most2) if a >= b0 and a <= b1 else some if not unsh else some2).append_array(buf.slice(i, i + 16))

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
	if i >= sent.size(): sent.append(PackedFloat32Array()); room.append(0); shown_n.append(-1)
	var n := buf.size() / 16; var had: int = room[i]
	if n == 0:
		if shown_n[i] == 0: return null
		shown_n[i] = 0; return [0, had, null]
	var bsz := buf.size(); var ssz := sent[i].size()
	if bsz == ssz and sent[i] == buf:
		if shown_n[i] == n: return null
		shown_n[i] = n; return [n, had, null]
	if bsz < ssz and n >= had / 4 and sent[i].slice(0, bsz) == buf:
		if shown_n[i] == n: return null
		shown_n[i] = n; return [n, had, null]
	if n > had or n < had / 4: room[i] = ceili(n * 1.3)
	sent[i] = buf; shown_n[i] = n; var all := buf.duplicate(); all.resize(room[i] * 16); return [n, room[i], all]

func apply() -> void:
	for i in out.size():
		if out[i] == null: continue
		var mm: MultiMesh = batches[i].mm if i < batches.size() else forest_mm; var n: int = out[i][0]
		if mm.instance_count != out[i][1]: mm.instance_count = out[i][1]
		if i < batches.size(): batches[i].node.visible = n > 0
		if n and out[i][2] != null: mm.buffer = out[i][2]
		mm.visible_instance_count = n
	out = []

## Nothing on its way: the lists and the changes to them are as the world is now.
func rest() -> void:
	if task >= 0: WorkerThreadPool.wait_for_task_completion(task); task = -1; apply()
	for f in edits: f.call()
	edits.clear()

func update(cam: Camera3D, focus: Vector3, now := false) -> void:
	# The lists must hold until the next ones arrive: 3 m or 5 degrees of the eye, and what it covers meanwhile.
	var us := Time.get_ticks_usec(); var dt := clampf((us - was.at) / 1e6, .004, .1); var to := cam.global_position; var way := -cam.global_basis.z
	if was.at == 0: was = {at = us, eye = to, dir = way}
	slip = clampf(maxf(slip * exp(-dt * 8.0), 3.5 + to.distance_to(was.eye) / dt * .045), 3.5, 7.0); swing = clampf(maxf(swing * exp(-dt * 10.0), .1 + way.distance_to(was.dir) / dt * .04), .1, .28); was = {at = us, eye = to, dir = way}
	if task >= 0:
		if not WorkerThreadPool.is_task_completed(task): return
		WorkerThreadPool.wait_for_task_completion(task); task = -1; apply()
	rest()
	var eye := cam.global_position; var dir := -cam.global_basis.z
	# Once a quick turn is over the lists are packed again without its wide margins, and a last time when the eye has come to rest.
	if not now and eye.distance_squared_to(last_eye) < 9 and dir.dot(last_dir) > .9962 and wide < slip * .1 + swing + (.02 if slip <= 3.51 and swing <= .11 else .3): return
	last_eye = eye; last_dir = dir; wide = slip * .1 + swing; var planes := cam.get_frustum()
	var bare := Land.unshaded(cam) + slip; var shade := float(Quality.current().shade)
	if now: pack(eye, focus, planes, slip, swing, bare, dir, shade); apply()
	# High priority: a third of the cores do all the low work, and shaders being compiled can keep those for seconds.
	else: task = WorkerThreadPool.add_task(pack.bind(eye, focus, planes, slip, swing, bare, dir, shade), true, "scenery")

func _exit_tree() -> void:
	if task >= 0: WorkerThreadPool.wait_for_task_completion(task)
