class_name Land extends Node3D
## Ground, roads, squares, water and lines. Everything heavy is shared meshes plus the height
## texture, so the CPU only switches detail levels (bigTerrain.ts).
const STEPS := [1, 2, 4, 8, 16]
const RANGES := [140.0, 260.0, 400.0, 700.0]
const GRASS_CLOSE := 7.5 ## as in grass.gdshader
const GRASS_SHARES := [1.0, .88, .77, .66, .56, .46, .37, .30, .25, .221]
const RUT_PX := 768
var mats := {}
var lods: Array[ArrayMesh] = []
var hole_lods := {}
var _pos0 := PackedVector3Array(); var _uv0 := PackedVector2Array(); var _ring0 := PackedInt32Array()
var _grass_bytes := PackedByteArray(); var _grass_n := 0
var chunks: Array[MeshInstance3D] = []
var level := PackedInt32Array()
var patch := Node3D.new()
var corner := Vector2(1e9, 1e9)
var mid := PackedVector2Array(); var shown := PackedInt32Array() ## where each piece's middle is; what it was last given: 0 nothing, 1 + detail + 10 for the plain and 20 for the far material
var eye_was := Vector3.INF; var way_was := Vector3.FORWARD; var bare_was := 0.0; var due := 0.0; var turn := 0; var road_turn := 0
var ribbons := []
var grass_chunks := {}
var grass_lods := []
var grass_pool: Array[MeshInstance3D] = []
var grass_y := {}
var grass_thin := .8
var near_eye_was := Vector3.INF
var bald := {}
var rut_image: Image
var rut_tex: ImageTexture
var painted := Vector2(1e9, 1e9)
var wire: MeshInstance3D
var squares: Array[MeshInstance3D] = [] ## the whole ground in 480 m squares, five metres fine, for the big map

func ground_mat(file: String, priority := 0) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % file); m.render_priority = priority
	var w := World.maps
	for p in [["uTerrainAlbedo", load("res://textures/terrain_albedo.webp")], ["uTerrainPbr", load("res://textures/terrain_pbr.png")], ["uWorldNormal", w.normal],
		["uWorldContext", w.context], ["uRoadMask", w.road], ["uNoise", w.noise], ["uRut", rut_tex], ["uHeight", w.height], ["uWorldSize", 2880.0], ["uOcc", w.occ], ["uTops", w.tops], ["uRim", w.rim], ["uShade", float(Quality.current().shade)],
		["uNormalFit", Vector2(1152.0 / 1153.0, .5 / 1153.0)], ["uLean", Quality.current().lean]]: m.set_shader_parameter(p[0], p[1])
	return m

func instance(mesh: Mesh, mat: Material, shadow := false) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = mesh; o.material_override = mat
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(o); return o

func surface(pos: PackedVector3Array, idx: PackedInt32Array, uv := PackedVector2Array(), nor := PackedVector3Array(), mix := PackedFloat32Array()) -> ArrayMesh:
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = pos; a[Mesh.ARRAY_INDEX] = idx
	if uv.size(): a[Mesh.ARRAY_TEX_UV] = uv
	if nor.size(): a[Mesh.ARRAY_NORMAL] = nor
	var f := 0
	if mix.size(): a[Mesh.ARRAY_CUSTOM0] = mix; f = Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, f); return m

func _ready() -> void:
	rut_image = Image.create(RUT_PX, RUT_PX, false, Image.FORMAT_R8); rut_image.fill(Color8(82, 82, 82)); rut_tex = ImageTexture.create_from_image(rut_image)
	build_chunks(); build_patch(); build_roads(); build_grass()
	var s: Dictionary = (load("res://world/scene.res") as Pack).data
	var yard := ground_mat("yard", -8); var paint := ground_mat("yard", 8)
	for g in s.ground: instance(g.mesh, paint if g.paint else yard)
	var sea := ShaderMaterial.new(); sea.shader = load("res://shaders/water.gdshader"); sea.render_priority = 10; sea.set_shader_parameter("uNoise", World.maps.noise); sea.set_shader_parameter("uWaves", load("res://textures/ripples.png")); sea.set_shader_parameter("uTerrainAlbedo", load("res://textures/terrain_albedo.webp")); mats.sea = sea
	for w in s.water: instance(w, sea)
	build_lines(s.infra)

func build_chunks() -> void:
	var b: PackedVector2Array = (load("res://world/bounds.res") as Pack).data.bounds
	for st in STEPS:
		var pos := PackedVector3Array(); var uv := PackedVector2Array(); var idx := PackedInt32Array(); var n: int = 32 / st + 1
		for j in n: for i in n: pos.append(Vector3(i * st * 2.5, 0, j * st * 2.5)); uv.append(Vector2.ZERO)
		for j in n - 1: for i in n - 1:
			var a: int = j * n + i; idx.append_array([a, a + 1, a + n, a + 1, a + n + 1, a + n])
		var ring := []
		for i in n - 1: ring.append(i)
		for j in n - 1: ring.append(j * n + n - 1)
		for i in range(n - 1, 0, -1): ring.append((n - 1) * n + i)
		for j in range(n - 1, 0, -1): ring.append(j * n)
		var base := pos.size()
		for r in ring: pos.append(pos[r]); uv.append(Vector2(1, 0))
		for k in ring.size():
			var q := (k + 1) % ring.size()
			idx.append_array([ring[k], base + k, ring[q], ring[q], base + k, base + q, ring[k], ring[q], base + k, ring[q], base + q, base + k])
		if st == 1: _pos0 = pos; _uv0 = uv; _ring0 = PackedInt32Array(ring)
		lods.append(surface(pos, idx, uv))
	mats.ground = ground_mat("terrain", 20); mats.whole = ground_mat("terrain_solid", 20); mats.far = ground_mat("terrain_far", 20)
	for cz in 36: for cx in 36:
		var o := instance(lods[4], mats.ground); var h := b[cz * 36 + cx]
		o.position = Vector3(cx * 80 - 1440, 0, cz * 80 - 1440); o.custom_aabb = AABB(Vector3(0, h.x - 6, 0), Vector3(80, h.y - h.x + 6.5, 80))
		chunks.append(o); level.append(4); mid.append(Vector2(o.position.x + 40, o.position.z + 40)); shown.append(-1)

func build_patch() -> void:
	var axis := PackedFloat32Array(); var u := -48.0
	while u < 48.0:
		axis.append(u); var r := absf(u + .125); u += (.25 if r < 14 else .5 if r < 30 else 1.0) if not Quality.current().lean else .5 if r < 14 else 1.0
	axis.append(48.0)
	mats.patch = ground_mat("patch", 19); mats.patch.set_shader_parameter("parallax", Quality.current().parallax)
	# In 16 squares of 24 m: those out of view cost nothing, and the nearest are drawn first.
	add_child(patch)
	for q in 16:
		var u0 := axis.bsearch(q % 4 * 24 - 48.0); var v0 := axis.bsearch(q / 4 * 24 - 48.0); var nu := axis.bsearch(q % 4 * 24 - 24.0) - u0 + 1; var nv := axis.bsearch(q / 4 * 24 - 24.0) - v0 + 1
		var pos := PackedVector3Array(); var idx := PackedInt32Array()
		for j in nv: for i in nu: pos.append(Vector3(axis[u0 + i], 0, axis[v0 + j]))
		for j in nv - 1: for i in nu - 1: var a := j * nu + i; idx.append_array([a, a + 1, a + nu, a + 1, a + nu + 1, a + nu])
		var o := instance(surface(pos, idx), mats.patch); o.reparent(patch, false); o.custom_aabb = AABB(Vector3(q % 4 * 24 - 48, -500, q / 4 * 24 - 48), Vector3(24, 1500, 24))

func build_roads() -> void:
	var d: Dictionary = (load("res://world/lines.res") as Pack).data; var by := {}
	for r in d.ribbons:
		var p := int(r.order * 100.0) - 100 # ribbons keep the web game's stacking: dirt first, asphalt last
		p = clampi(p / 16 - 6, -7, 7)
		if not by.has(p): by[p] = [ground_mat("road", p), ground_mat("road_far", p)]
		var mid := surface(r.mid.pos, r.mid.idx, r.mid.uv, r.mid.nor, r.mid.mix); var o := instance(mid, by[p][0])
		var box := mid.get_aabb().grow(.6)
		o.custom_aabb = box; ribbons.append({node = o, mats = by[p], lods = [null, mid, surface(r.far.pos, r.far.idx, r.far.uv, r.far.nor, r.far.mix)], src = r.mid, c = box.get_center(), r = box.size.length() * .5, lod = 1})
	mats.roads = []
	for q in by.values(): mats.roads.append_array(q)
	for l in d.lamps:
		if l.mat.transparent or l.mat.color[0] >= .031: continue # light pools and bulbs: Effects
		var iron := plain(l.mat); var squares_ := {}
		for i in l.at.size() / 16:
			var e: PackedFloat32Array = l.at.slice(i * 16, i * 16 + 16); var k := Vector2i(floori(e[12] / 80), floori(e[14] / 80))
			if not squares_.has(k): squares_[k] = []
			squares_[k].append(Transform3D(Basis(Vector3(e[0], e[1], e[2]), Vector3(e[4], e[5], e[6]), Vector3(e[8], e[9], e[10])), Vector3(e[12], e[13], e[14])))
		for k in squares_: # the lamps of one 80 m square at a time: only those in view, or near enough to cast a shadow into it, are drawn
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = l.mesh; mm.instance_count = squares_[k].size()
			for i in mm.instance_count: mm.set_instance_transform(i, squares_[k][i])
			var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.material_override = iron; add_child(o)

func plain(m: Dictionary) -> ShaderMaterial:
	var s := ShaderMaterial.new(); s.shader = load("res://shaders/scenery_two.gdshader"); s.set_shader_parameter("color", Vector3(m.color[0], m.color[1], m.color[2]))
	s.set_shader_parameter("band", Vector4(-2, -1, 5000, 6000)); s.set_shader_parameter("single", true); return s

func build_lines(infra: Dictionary) -> void:
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = infra.cables; a[Mesh.ARRAY_TEX_UV] = infra.sway; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_LINES, a)
	var line := ShaderMaterial.new(); line.shader = load("res://shaders/wire.gdshader"); wire = instance(m, line)
	for k in infra:
		if k == "cables" or k == "sway": continue
		var s := plain({color = [1, 1, 1]}); s.set_shader_parameter("painted", k != "sign-faces")
		if k == "sign-faces": Scenery._bind_albedo(s, load("res://textures/town_signs.webp"))
		for piece: ArrayMesh in infra[k]: instance(piece, s, true) # in squares, so what stands behind the eye or far from the shadow is not drawn

func build_grass() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 11; var cells := []
	var side := int(67 * sqrt(Quality.current().grass)); var half := side / 2; var count := side * side
	for i in count: cells.append(i)
	for i in range(count - 1, 0, -1):
		var j := rng.randi_range(0, i); var t = cells[i]; cells[i] = cells[j]; cells[j] = t
	for q in 4: grass_lods.append([])
	# First the sward at one's feet: half its blades bend, and on the finest settings more of them (they shrink away
	# before the next cut takes over); then ever fewer straight ones.
	for step in GRASS_SHARES.size() + 1:
		var close: bool = step == 0; var lim := int(count * GRASS_SHARES[maxi(0, step - 1)]); var blades := 8 if close and Quality.current().grass >= 1.0 else 5
		for q in 4:
			var qx := q & 1; var qz := q >> 1
			var x0 := 0 if qx == 0 else half; var x1 := half if qx == 0 else side
			var z0 := 0 if qz == 0 else half; var z1 := half if qz == 0 else side
			var pos := PackedVector3Array(); var uv := PackedVector2Array(); var idx := PackedInt32Array()
			for i in lim:
				var cx: int = cells[i] % side; var cz: int = cells[i] / side
				if cx < x0 or cx >= x1 or cz < z0 or cz >= z1: continue
				for b in blades:
					var n := pos.size(); idx.append_array([n, n + 1, n + 2] if not close or b > 2 else [n, n + 1, n + 3, n + 1, n + 4, n + 3, n + 3, n + 4, n + 2])
					for k in (5 if close and b < 3 else 3): pos.append(Vector3(cx, k, cz)); uv.append(Vector2(float(i) / count, b))
				# Nearby meadow blooms share the first blade's root, gust and wheel press.
				# A six-petal fan joins its tip without a texture, alpha or extra draw.
				if step <= 2 and i < count * .38:
					var heart := pos.size()
					for v in 13:
						pos.append(Vector3(cx,5+v,cz))
						uv.append(Vector2(float(i)/count,0))
					for v in 12:
						idx.append_array([heart,heart+1+v,heart+1+(v+1)%12])
			grass_lods[q].append(surface(pos, idx, uv))
	grass_thin = .8 if Quality.current().grass <= 1.0 else .78
	var gim: Image = World.maps.grass_image; _grass_n = gim.get_width(); _grass_bytes = gim.get_data()
	mats.grass = ground_mat("grass", 5); mats.grass.set_shader_parameter("cover", World.maps.grass); mats.grass.set_shader_parameter("step_", 20.0 / side); mats.grass.set_shader_parameter("thin_", grass_thin)

## The near ribbon is the middle one cut finer (50 cm rows, 24 across), so ruts can bend it.
static func fine(src: Dictionary) -> Array:
	var uv: PackedVector2Array = src.uv; var across := 1
	while across < uv.size() and uv[across].x > uv[across - 1].x: across += 1
	var rows := uv.size() / across; var a2 := (across - 1) * 3 + 1; var pos := PackedVector3Array(); var nor := PackedVector3Array(); var u2 := PackedVector2Array(); var mix := PackedFloat32Array(); var idx := PackedInt32Array()
	for j in rows:
		for q in (4 if j < rows - 1 else 1):
			var o := j * across; var o2 := mini(j + 1, rows - 1) * across; var f := q / 4.0
			for i in a2:
				var k := mini(i / 3, across - 2); var g := (i - k * 3) / 3.0
				pos.append((src.pos[o + k] as Vector3).lerp(src.pos[o + k + 1], g).lerp((src.pos[o2 + k] as Vector3).lerp(src.pos[o2 + k + 1], g), f))
				u2.append(uv[o + k].lerp(uv[o + k + 1], g).lerp(uv[o2 + k].lerp(uv[o2 + k + 1], g), f)); nor.append(src.nor[o])
				for c in 4: mix.append(src.mix[o * 4 + c])
	var n2 := pos.size() / a2
	for j in n2 - 1: for i in a2 - 1:
		var a := j * a2 + i; idx.append_array([a, a + 1, a + a2, a + 1, a + a2 + 1, a + a2])
	return [pos, idx, u2, nor, mix]

## Presses the drawn ground where the tyres did.
func press(ruts: Ruts) -> void:
	var all := corner != painted
	if not all and ruts.dirty.is_empty(): return
	painted = corner
	var org := Vector2i(roundi((corner.x - 96) * 4), roundi((corner.y - 96) * 4))
	if ruts.paint(rut_image, org, all): rut_tex.update(rut_image)
	RenderingServer.global_shader_parameter_set("uRutBox", ruts.window_box(org, RUT_PX))
	RenderingServer.global_shader_parameter_set("uRutGrid", ruts.window_grid(Vector2(corner.x - 96.125, corner.y - 96.125), 192.0))

## For the big map: the ground in one fineness, all of it or the finest near by, and the roads with it.
func spread(near: bool) -> void:
	if squares.is_empty():
		var pos := PackedVector3Array(); var idx := PackedInt32Array()
		for j in 97: for i in 97: pos.append(Vector3(i * 5, 0, j * 5))
		for j in 96: for i in 96: var a := j * 97 + i; idx.append_array([a, a + 1, a + 97, a + 1, a + 98, a + 97])
		var uv := PackedVector2Array(); uv.resize(pos.size()); var m := surface(pos, idx, uv)
		for z in 6: for x in 6:
			var o := instance(m, mats.ground); var low := 1e9; var top := -1e9
			for j in 6: for i in 6: var b := chunks[(z * 6 + j) * 36 + x * 6 + i].custom_aabb; low = minf(low, b.position.y); top = maxf(top, b.end.y)
			o.position = Vector3(x * 480 - 1440, 0, z * 480 - 1440); o.custom_aabb = AABB(Vector3(0, low, 0), Vector3(480, top - low, 480)); squares.append(o)
			if top - low > 70: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON # only hills throw a shadow that shows
	for o in squares: o.visible = not near
	for i in chunks.size():
		chunks[i].visible = near
		if near and (level[i] or chunks[i].mesh != lods[0]): level[i] = 0; chunks[i].mesh = lods[0]
		chunks[i].material_override = mats.ground
	for r in ribbons: var l := 1 if near else 2; r.node.visible = true; r.node.material_override = r.mats[0]; r.lod = l; r.node.mesh = r.lods[l]
	if corner.x < 1e8: corner.x = 1e9; RenderingServer.global_shader_parameter_set("uPatch", Vector4.ZERO)

## Whether any grass at all stands on this 10 m quadrant: roads, water, woods and rock have none.
func grown(q: Vector2i) -> bool:
	if not bald.has(q):
		var n := _grass_n; var a := Vector2i(q.x * 10 + n / 2, q.y * 10 + n / 2); var full := Rect2i(a - Vector2i.ONE, Vector2i(13, 13)).intersection(Rect2i(0, 0, n, n))
		var ok := false
		if full.has_area():
			if _grass_bytes.size() == n * n:
				var x0 := full.position.x; var w := full.size.x
				for y in range(full.position.y, full.end.y):
					var row := y * n + x0
					if _grass_bytes.slice(row, row + w).count(0) < w: ok = true; break
			else:
				ok = (World.maps.grass_image as Image).get_region(full).get_data().count(0) < full.get_area()
		bald[q] = ok
	return bald[q]

## l == 0 mesh with 2.5 m squares strictly inside uPatch stripped out, so Adreno never rasterizes 3M discarded pixels.
func _hole_mesh(p: Vector2) -> ArrayMesh:
	if corner.x > 1e8: return lods[0]
	var off := corner - (p - Vector2(40.0, 40.0))
	var key := Vector2i(roundi(off.x / 8.0), roundi(off.y / 8.0))
	if not hole_lods.has(key):
		var hx0 := key.x * 8.0 - 47.8; var hx1 := key.x * 8.0 + 47.8
		var hz0 := key.y * 8.0 - 47.8; var hz1 := key.y * 8.0 + 47.8
		var idx := PackedInt32Array()
		for j in 32:
			var z_in: bool = j * 2.5 >= hz0 and (j + 1) * 2.5 <= hz1
			for i in 32:
				if z_in and i * 2.5 >= hx0 and (i + 1) * 2.5 <= hx1: continue
				var a: int = j * 33 + i; idx.append_array([a, a + 1, a + 33, a + 1, a + 34, a + 33])
		var base := 33 * 33; var rn := _ring0.size()
		for k in rn:
			var q := (k + 1) % rn; var v0: Vector3 = _pos0[_ring0[k]]; var v1: Vector3 = _pos0[_ring0[q]]
			if minf(v0.x, v1.x) >= hx0 and maxf(v0.x, v1.x) <= hx1 and minf(v0.z, v1.z) >= hz0 and maxf(v0.z, v1.z) <= hz1: continue
			var rk: int = _ring0[k]; var rq: int = _ring0[q]
			idx.append_array([rk, base + k, rq, rq, base + k, base + q, rk, rq, base + k, rq, base + q, base + k])
		if idx.is_empty(): idx.append_array([0, 0, 0])
		hole_lods[key] = surface(_pos0, idx, _uv0)
	return hole_lods[key]

func fold(cam: Camera3D, focus: Vector3) -> void:
	for o in squares: o.visible = false
	wire.visible = true; update(cam, focus)

## So far from the eye, everything in view lies deeper than the sun shadow reaches.
static func unshaded(cam: Camera3D) -> float:
	var v := tan(deg_to_rad(cam.fov * .5 + 1.5)); var h := v * cam.get_viewport().get_visible_rect().size.aspect(); return Quality.current().shade * sqrt(1 + v * v + h * h)

static func _cut(src: Dictionary, into: Array) -> void: into.append_array(fine(src))
func _ready_cut(r: Dictionary) -> Array:
	if not r.has("task"): return fine(r.src)
	WorkerThreadPool.wait_for_task_completion(r.task); r.erase("task"); var made: Array = r.made; r.erase("made"); return made
func _exit_tree() -> void:
	for r in ribbons: if r.has("task"): WorkerThreadPool.wait_for_task_completion(r.task); r.erase("task")

## Everything at once: at the start, after the big map and after a jump.
func update(cam: Camera3D, focus: Vector3) -> void:
	shown.fill(-1); near_eye_was = Vector3.INF; eye_was = cam.position; way_was = -cam.global_basis.z; due = .05; bare_was = unshaded(cam) + 10; var bare := bare_was; _near(cam.position, focus)
	for i in chunks.size(): _chunk(i, cam.position, bare)
	for r in ribbons: r.seen = -1; _ribbon(r, cam.position, bare)

## The same work dealt out over the frames, so that none of them carries it all: every piece has its turn within a fifth
## of a second, and only a piece that changes is touched.
func step(cam: Camera3D, focus: Vector3, dt: float) -> void:
	var eye := cam.position; way_was = -cam.global_basis.z
	if eye.distance_squared_to(eye_was) > 1600: update(cam, focus); return
	eye_was = eye; due -= dt; bare_was = unshaded(cam) + 10; var bare := bare_was; var part := minf(1, dt / .2)
	if due < .004: due = .2; _near(eye, focus)
	for k in ceili(chunks.size() * part): turn = (turn + 1) % chunks.size(); _chunk(turn, eye, bare)
	for k in ceili(ribbons.size() * part): road_turn = (road_turn + 1) % ribbons.size(); _ribbon(ribbons[road_turn], eye, bare)

func _chunk(i: int, eye: Vector3, bare: float) -> void:
	var p := mid[i]; var d := p.distance_to(Vector2(eye.x, eye.z)); var s := 0; var had := shown[i]
	if d < float(Quality.current().far) + 60.0:
		var l := 0
		while l < 4 and d > RANGES[l]: l += 1
		# Hysteresis only ever keeps the finer look a few metres longer; a coarser one never stays.
		if had > 0 and level[i] < l and d <= RANGES[level[i]] + 3.5: l = level[i]
		var sh_cut := bare + (3.0 if had > 0 and had < 20 else 0.0)
		s = 1 + l + (0 if absf(p.x - corner.x) < 87.9 and absf(p.y - corner.y) < 87.9 else 20 if d - 57 > sh_cut else 10)
	if s == had: return
	var c := chunks[i]; shown[i] = s; c.visible = s > 0
	if s == 0: return
	var l := (s - 1) % 10
	level[i] = l
	var want_mesh: ArrayMesh = _hole_mesh(p) if s < 10 and l == 0 else lods[l]
	if c.mesh != want_mesh: c.mesh = want_mesh
	c.material_override = mats.ground if s < 10 else mats.whole if s < 20 else mats.far

func _ribbon(r: Dictionary, eye: Vector3, bare: float) -> void:
	var d := maxf(0.0, r.c.distance_to(eye) - r.r); var close: bool = r.src.mix[0] > 1.5; var had: int = r.get("seen", -1)
	var l := 0 if d < 70 and close else 1 if d < 220 else 2
	# As with the land: only the finer cut and the shadowed material are kept a little longer.
	if had >= 0 and r.lod < l and (r.lod == 0 and close and d < 73.5 or r.lod == 1 and d < 223.5): l = r.lod
	var sh := d > bare + (3.0 if had >= 0 and (had % 6) < 3 else 0.0)
	var vis := d < float(Quality.current().far)
	var s := l + (3 if sh else 0) + (6 if vis else 0)
	# The near cut of a road that comes closer is worked out in the background: 90 m ahead, well before it is shown.
	if d < 160 and close and l != 0 and r.lods[0] == null and not r.has("task"):
		var made := []; r.made = made; r.task = WorkerThreadPool.add_task(_cut.bind(r.src, made), true, "road")
	if s == had: return
	r.seen = s; r.node.visible = s >= 6; r.node.material_override = r.mats[1 if sh else 0]
	if l != r.lod:
		if l == 0 and r.lods[0] == null: r.lods[0] = surface.callv(_ready_cut(r))
		r.lod = l; r.node.mesh = r.lods[l]

## The fine ground under the player and the grass on it (in 10 m quadrants of the 20 m lattice).
func _near(eye: Vector3, focus: Vector3) -> void:
	var at := Vector2(roundf(focus.x / 8) * 8, roundf(focus.z / 8) * 8)
	if at != corner:
		var prev := corner
		corner = at; patch.position = Vector3(at.x, 0, at.y)
		RenderingServer.global_shader_parameter_set("uPatch", Vector4(at.x - 48, at.y - 48, at.x + 48, at.y + 48))
		RenderingServer.global_shader_parameter_set("uRutWin", Vector4(at.x - 96.125, at.y - 96.125, 192, 0))
		# The pieces round both the old and the new patch take or leave the holed mesh in the same frame.
		for spot: Vector2 in ([at] if prev.x > 1e8 else [prev, at]):
			var c := Vector2i(floori((spot.x + 1440) / 80), floori((spot.y + 1440) / 80))
			for z in range(maxi(0, c.y - 2), mini(36, c.y + 3)): for x in range(maxi(0, c.x - 2), mini(36, c.x + 3)):
				var ci := z * 36 + x; shown[ci] = -1; _chunk(ci, eye, bare_was)
	var travel := 0.0 if near_eye_was == Vector3.INF else clampf(Vector2(eye.x - near_eye_was.x, eye.z - near_eye_was.z).length() * 1.2, 0.0, 7.5)
	near_eye_was = eye
	var here := Vector2i(floori(eye.x / 10), floori(eye.z / 10)); var want := {}
	for i in range(-7, 8): for j in range(-7, 8):
		var q := here + Vector2i(i, j)
		var dx := maxf(0.0, absf(q.x * 10.0 + 5.0 - eye.x) - 5.35)
		var dz := maxf(0.0, absf(q.y * 10.0 + 5.0 - eye.z) - 5.35)
		var raw_away := sqrt(dx * dx + dz * dz)
		if raw_away <= 59.0 and grown(q):
			var min_away := maxf(0.0, raw_away - travel)
			var max_keep := 1.0 - grass_thin * clampf((min_away - 9.0) / 34.0, 0.0, 1.0)
			var lod := 0
			while lod < GRASS_SHARES.size() - 1 and GRASS_SHARES[lod + 1] >= max_keep + .002: lod += 1
			want[q] = 0 if raw_away - travel * .2 < GRASS_CLOSE else lod + 1
	for q in grass_chunks.keys():
		if not want.has(q):
			var old: MeshInstance3D = grass_chunks[q]; old.visible = false; grass_pool.append(old); grass_chunks.erase(q)
	for q: Vector2i in want:
		var q_idx := ((q.y & 1) << 1) | (q.x & 1)
		var mesh_lod: ArrayMesh = grass_lods[q_idx][want[q]]
		if not grass_chunks.has(q):
			var o: MeshInstance3D = grass_pool.pop_back() if not grass_pool.is_empty() else instance(mesh_lod, mats.grass)
			o.mesh = mesh_lod; o.visible = true
			var h: float = grass_y.get(q, NAN)
			if is_nan(h): h = World.height(q.x * 10 + 5, q.y * 10 + 5); grass_y[q] = h
			var kx := q.x >> 1; var kz := q.y >> 1
			o.position = Vector3(kx * 20, 0, kz * 20); o.custom_aabb = AABB(Vector3((q.x & 1) * 10 - 2, h - 25, (q.y & 1) * 10 - 2), Vector3(14, 50, 14)); grass_chunks[q] = o
		elif grass_chunks[q].mesh != mesh_lod: grass_chunks[q].mesh = mesh_lod
