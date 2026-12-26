extends SceneTree
## Turns the web game's export (tools/godot/bake.mjs) into Godot resources:
## godot --headless --path godot --script res://tools/cook.gd -- <bake folder>

const Order := preload("res://tools/order.gd")
const Stand := preload("res://tools/stand.gd")
var bin: PackedByteArray
var dir: String

func arr(a, as_type := "") -> Variant:
	if a == null: return null
	var o := int(a.o); var n := int(a.n)
	match a.t:
		"u8": return bin.slice(o, o + n)
		"u32": return bin.slice(o, o + n * 4).to_int32_array()
	var b := bin.slice(o, o + n * 4)
	if as_type == "v3": return b.to_vector3_array()
	if as_type == "v2": return b.to_vector2_array()
	return b.to_float32_array()

func srgb(v: float) -> float:
	return v * 12.92 if v <= .0031308 else 1.055 * pow(v, 1.0 / 2.4) - .055

func mesh(p: Dictionary, o := {}) -> ArrayMesh:
	var a := []; a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = arr(p.pos, "v3")
	a[Mesh.ARRAY_NORMAL] = arr(p.nor, "v3")
	if p.get("uv") != null: a[Mesh.ARRAY_TEX_UV] = arr(p.uv, "v2")
	if p.get("uv2") != null: a[Mesh.ARRAY_TEX_UV2] = arr(p.uv2, "v2")
	if o.get("flip", false): # pictures drawn on a canvas run bottom up in the web game
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		for i in uv.size(): uv[i].y = 1.0 - uv[i].y
		a[Mesh.ARRAY_TEX_UV] = uv
	var n: int = a[Mesh.ARRAY_VERTEX].size()
	if p.get("col") != null:
		# Vertex colours are linear in the web game. Eight bits keep their darks only in sRGB.
		var f: PackedFloat32Array = arr(p.col); var k := int(p.col.k)
		var c := PackedColorArray(); c.resize(n)
		for i in n: c[i] = Color(srgb(f[i * k]), srgb(f[i * k + 1]), srgb(f[i * k + 2]))
		a[Mesh.ARRAY_COLOR] = c
	if p.get("tan") != null: a[Mesh.ARRAY_TANGENT] = arr(p.tan)
	var flags := 0
	if o.has("custom"):
		a[Mesh.ARRAY_CUSTOM0] = o.custom
		flags |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	if p.get("bough") != null: # four small numbers a point (treeWind.ts)
		a[Mesh.ARRAY_CUSTOM0] = arr(p.bough)
		flags |= Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	a[Mesh.ARRAY_INDEX] = arr(p.idx)
	var st := SurfaceTool.new()
	if o.get("tangents", false) or o.get("weld", false):
		st.create_from_arrays(a)
		if o.get("weld", false): st.deindex(); st.index()
		if o.get("tangents", false): st.generate_tangents()
		st.optimize_indices_for_cache()
		a = st.commit_to_arrays()
	if o.get("tidy", true): Order.tidy(a)
	if o.get("compress", false): flags |= Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, flags)
	return m

## The camp is built board by board in the order of its triangles (campsite_view.gd).
static func grows(id: String) -> bool: return ["camp_", "wood_rack", "smoke_rack", "log_", "chop_block", "tent_gear", "backpack", "felled_", "bough_", "lantern_post", "water_barrel"].any(func(k: String) -> bool: return id.begins_with(k))

func keep(name: String, data: Dictionary) -> void:
	var p := Pack.new(); p.data = data
	var e := ResourceSaver.save(p, "res://world/%s.res" % name, ResourceSaver.FLAG_COMPRESS)
	if e: push_error("save %s %d" % [name, e])

## One model's places, sorted into 32 m cells, laid out the way MultiMesh.buffer wants them:
## three rows of the transform, then the tint (linear) as custom data.
func pack(s: Dictionary) -> Dictionary:
	var d: PackedFloat32Array = arr(s.data); var n := d.size() / 8
	var cells := {}
	for i in n:
		var k := Vector2i(floori(d[i * 8] / 32.0), floori(d[i * 8 + 2] / 32.0))
		if not cells.has(k): cells[k] = PackedInt32Array()
		cells[k].append(i)
	var out := PackedFloat32Array(); out.resize(n * 16)
	var index := {}; var at := 0; var big := 0.0
	for k in cells:
		index[k] = Vector2i(at, cells[k].size())
		for i in cells[k]:
			var o: int = i * 8; var c := cos(d[o + 3]); var sn := sin(d[o + 3]); var t := Color.hex((int(d[o + 7]) << 8) | 255).srgb_to_linear()
			var r := [c * d[o + 4], 0.0, sn * d[o + 6], d[o], 0.0, d[o + 5], 0.0, d[o + 1], -sn * d[o + 4], 0.0, c * d[o + 6], d[o + 2], t.r, t.g, t.b, 1.0]
			for j in 16: out[at * 16 + j] = r[j]
			big = maxf(big, maxf(d[o + 5], maxf(d[o + 4], d[o + 6]))); at += 1
	return {id = s.id, station = s.station, buffer = out, cells = index, high = d[5], big = big}

func tex(m: Dictionary, format: int, mip := false) -> ImageTexture:
	var im := Image.create_from_data(int(m.w), int(m.h), false, format, arr(m))
	if mip: im.generate_mipmaps()
	return ImageTexture.create_from_image(im)

func picture(name: String) -> Texture2D:
	var p := "res://textures/%s.webp" % name
	return load(p) if ResourceLoader.exists(p) else null

func _init() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://world")) # not in the repository: a fresh copy has none
	dir = OS.get_cmdline_user_args()[0]
	bin = FileAccess.get_file_as_bytes(dir + "/world.bin")
	var w: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(dir + "/world.json"))
	var t := Time.get_ticks_msec()
	# Tables and height field.
	var roads := []
	for r in w.roads: roads.append({id = r.id, kind = r.kind, width = r.width, length = r.length, x = arr(r.x), z = arr(r.z), s = arr(r.s), h = arr(r.h), mix = arr(r.mix)})
	var sites := []
	for s in w.sites: sites.append(pack(s))
	var plain := {}
	for k in ["SIZE", "GRID", "blockKinds", "lines", "signs", "beacons", "yards", "depots", "joins", "sights", "shops", "hauls", "services", "lakes", "bridges", "river", "towns", "campgrounds", "plots", "lots", "aprons", "pickups", "surfaces", "surfaceSpec"]: plain[k] = w[k]
	keep("tables", plain.merged({roads = roads, sites = sites, blocks = arr(w.blocks), surface = FileAccess.get_file_as_bytes(dir + "/surface.bin"), river_z = arr(w.riverZ), river_y = arr(w.riverY),
		brooks = w.brooks.map(func(b: Dictionary) -> Dictionary: return {half = b.half, x = arr(b.x), z = arr(b.z), y = arr(b.y)})}))
	var gn := int(w.GRID) + 1
	var hs: PackedFloat32Array = arr(w.height); var bounds := PackedVector2Array()
	for cz in 36: for cx in 36:
		var lo := 1e9; var up := -1e9
		for j in 33: for i in 33:
			var v := hs[(cz * 32 + j) * gn + cx * 32 + i]; lo = minf(lo, v); up = maxf(up, v)
		bounds.append(Vector2(lo, up))
	# Undergrowth: plants per cell, then two bytes each (cover.gd).
	var cb := FileAccess.get_file_as_bytes(dir + "/cover.bin"); var side := int(w.SIZE) / int(w.cover.cell); var start := PackedInt32Array([0])
	for i in side * side: start.append(start[i] + cb.decode_u16(i * 2))
	var eb := FileAccess.get_file_as_bytes(dir + "/extra.bin"); var from := PackedInt32Array([0]) # and those with a place of their own, eight bytes each
	for i in side * side: from.append(from[i] + eb.decode_u16(i * 2))
	keep("cover", {ids = w.cover.ids, side = side, start = start, plants = cb.slice(side * side * 2), from = from, more = eb.slice(side * side * 2)})
	keep("bounds", {bounds = bounds})
	var hi := Image.create_from_data(gn, gn, false, Image.FORMAT_RF, (arr(w.height) as PackedFloat32Array).to_byte_array())
	var gi := Image.create_from_data(int(w.SIZE), int(w.SIZE), false, Image.FORMAT_R8, FileAccess.get_file_as_bytes(dir + "/grass.bin"))
	keep("maps", {height = ImageTexture.create_from_image(hi), grass = ImageTexture.create_from_image(gi), normal = tex(w.worldNormal, Image.FORMAT_RGBA8),
		context = tex(w.worldContext, Image.FORMAT_RGBA8), road = tex(w.roadMask, Image.FORMAT_R8), noise = tex(w.noise, Image.FORMAT_R8, true)})
	Stand.cook(dir)
	# Ground cover, water, cables and signs.
	var ground := []
	for g in w.ground:
		var s: PackedFloat32Array = arr(g.aSurf); var c := PackedFloat32Array(); c.resize(s.size() / 3 * 4)
		for i in s.size() / 3: c[i * 4] = s[i * 3]; c[i * 4 + 1] = s[i * 3 + 1]; c[i * 4 + 2] = s[i * 3 + 2]
		ground.append({paint = g.name == "town-paint", mesh = mesh(g, {custom = c, weld = true})})
	var water := []
	for g in w.water:
		var s: PackedFloat32Array = arr(g.aShore); var uv := PackedVector2Array(); uv.resize(s.size())
		for i in s.size(): uv[i] = Vector2(s[i], 0)
		var a := []; a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = arr(g.pos, "v3"); a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_INDEX] = arr(g.idx)
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); water.append(m)
	var infra := {}
	for g in w.infra:
		if g.name == "power-cables": infra.cables = arr(g.pos, "v3"); infra.sway = arr(g.uv, "v2")
		else: infra[g.name] = Order.split(mesh(g, {flip = g.name == "sign-faces"}), Order.square)
	var vista := []
	for g in w.vista: for m in [mesh(g)] if g.name == "clouds" else Order.split(mesh(g), Order.side): vista.append({name = g.name, mesh = m})
	keep("scene", {ground = ground, water = water, infra = infra, vista = vista, load = mesh(w.load)})
	var ribbons := []
	for r in w.ribbons:
		var e := {road = r.road, order = r.order}
		for k in ["mid", "far"]:
			var rt: PackedFloat32Array = arr(r[k].aRight); var mx: PackedFloat32Array = arr(r[k].aMix); var n := rt.size() / 2
			var nor := PackedVector3Array(); nor.resize(n); var cus := PackedFloat32Array(); cus.resize(n * 4)
			for i in n:
				nor[i] = Vector3(rt[i * 2], 0, rt[i * 2 + 1])
				for j in 3: cus[i * 4 + j] = mx[i * 3 + j]
			e[k] = {pos = arr(r[k].pos, "v3"), nor = nor, uv = arr(r[k].uv, "v2"), mix = cus, idx = arr(r[k].idx)}
		ribbons.append(e)
	var lamps := []
	for l in w.lamps: lamps.append({mesh = mesh(l), at = arr(l.at), mat = l.mat, shadow = l.shadow})
	keep("lines", {ribbons = ribbons, lamps = lamps, smoke = arr(w.smoke.pos, "v3"), puff = arr(w.smoke.puff, "v2")})
	# Far forest: one card per tree of the seven species, in 128 m cells.
	var kinds := ["spruce", "fir", "scots_pine", "larch", "birch", "birch_bent", "oak"]; var fc := {}
	for s in w.sites:
		var sp := kinds.find(s.id); if sp < 0: continue
		var d: PackedFloat32Array = arr(s.data)
		for i in d.size() / 8:
			var o := i * 8; if d[o + 5] <= 5.0: continue
			var k := Vector2i(floori(d[o] / 128.0), floori(d[o + 2] / 128.0)); var tn := Color.hex((int(d[o + 7]) << 8) | 255).srgb_to_linear()
			if not fc.has(k): fc[k] = PackedFloat32Array()
			fc[k].append_array(PackedFloat32Array([d[o + 4] * .92, 0, 0, d[o], 0, d[o + 5], 0, d[o + 1], 0, 0, 1, d[o + 2], tn.r, tn.g, tn.b, sp]))
	var ci: Image = Image.create_from_data(int(w.cards.w), int(w.cards.h), false, Image.FORMAT_RGBA8, arr(w.cards)); ci.flip_y(); ci.generate_mipmaps()
	keep("forest", {cells = fc, card = ImageTexture.create_from_image(ci)})
	# Models in their unit boxes.
	var models := {}
	for id in w.models:
		var parts := []; var skin: String = "wood_rack" if id.begins_with("wood_rack") else id
		for i in w.models[id].size():
			var p: Dictionary = w.models[id][i]; var mt: Dictionary = p.mat
			var proc: bool = p.proc
			var alb: Texture2D = (picture("%s_%d" % [id, i]) if proc else picture(skin + "_albedo")) if mt.map else null
			var nrm: Texture2D = picture(skin + "_normal") if mt.normalMap else null
			parts.append({mesh = mesh(p, {tangents = nrm != null, flip = proc and alb != null, tidy = not grows(id)}), lod = int(p.lod), albedo = alb, normal = nrm, emissive = picture(skin + "_emissive") if mt.emissiveMap else null,
				color = mt.color, cut = mt.alphaTest, two = mt.side == 2, tint = mt.vertexColors, proc = proc})
		models[id] = parts
	keep("models", models)
	var beasts := {}
	for k in w.beasts: beasts[k] = mesh(w.beasts[k])
	keep("life", {herds = w.herds, joints = w.joints, crows = w.crows, beasts = beasts})
	var kit := {}
	for id in w.kit:
		var parts := []
		for p in w.kit[id]: parts.append({mesh = mesh(p), mat = p.mat})
		kit[id] = parts
	keep("kit", kit)
	# The truck: one mesh per moving part and material, repeated meshes counted once.
	var truck := {pivots = {}, parts = [], mats = {}}
	for k in w.truck.pivots:
		var e: Array = w.truck.pivots[k]
		truck.pivots[k] = Transform3D(Basis(Vector3(e[0], e[1], e[2]), Vector3(e[4], e[5], e[6]), Vector3(e[8], e[9], e[10])), Vector3(e[12], e[13], e[14]))
	for p in w.truck.meshes: truck.parts.append({name = p.name, part = p.part, mat = p.mat, mesh = mesh(p, {tangents = p.tan == null and w.truck.mats[p.mat].normalMap})})
	for k in w.truck.mats:
		var m: Dictionary = w.truck.mats[k].duplicate()
		for s in ["albedo", "normal", "orm"]: m[s] = picture("truck_%s_%s" % [k, s])
		truck.mats[k] = m
	keep("truck", truck)
	print("cooked in ", Time.get_ticks_msec() - t, " ms")
	quit()
