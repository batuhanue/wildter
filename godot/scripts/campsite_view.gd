class_name CampsiteView extends Node3D
## The player's camp while it is being built (campsiteView.ts): the plan of every piece that is due, seen through like
## glass, and the piece under way, board by board. A finished piece is drawn by the scenery with all its likes, so a camp
## that stands costs nothing here. Two draw calls for each open piece within 45 m.
const SEEN := 45.0; const CREAM := Color("f4ecd2"); const RED := Color("c65a48"); const YARD := 80
var game: Game; var glass := StandardMaterial3D.new(); var nodes := {}; var mallet: Node3D; var trod := ""; var turf: ShaderMaterial ## the meadow's, given by main.gd
var cells := []

## Packed models hold their triangles in any order: lowest first, so they grow from the ground up.
static func _tris(m: Mesh, sorted: bool) -> Array:
	var a := m.surface_get_arrays(0); var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] else PackedInt32Array(range(a[Mesh.ARRAY_VERTEX].size()))
	if sorted:
		var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var f := range(idx.size() / 3); var y := f.map(func(i: int) -> float: return v[idx[i * 3]].y + v[idx[i * 3 + 1]].y + v[idx[i * 3 + 2]].y)
		f.sort_custom(func(i: int, j: int) -> bool: return y[i] < y[j]); var out := PackedInt32Array()
		for i in f: out.append_array(idx.slice(i * 3, i * 3 + 3))
		idx = out
	return [a, idx]
func _node(thing: String) -> Dictionary:
	if nodes.has(thing): return nodes[thing]
	var n := {plan = Node3D.new(), solid = game.scenery.loose(thing), parts = [], shown = -1.0}
	for o: MeshInstance3D in n.solid.get_children():
		var p := MeshInstance3D.new(); p.mesh = o.mesh; p.material_override = glass; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.plan.add_child(p); o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; n.parts.append([o, o.mesh] + _tris(o.mesh, thing.begins_with("wood_rack")))
	for o: Node3D in [n.plan, n.solid]: o.visible = false; add_child(o)
	nodes[thing] = n; return n
## The first part of the triangles; a new mesh only when the share changes by a board or so.
func _grow(n: Dictionary, k: float) -> void:
	if absf(n.shown - k) < .004: return
	n.shown = k
	for p in n.parts:
		if k >= 1: p[0].mesh = p[1]; continue
		var a: Array = p[2].duplicate(); a[Mesh.ARRAY_INDEX] = p[3].slice(0, maxi(1, int(p[3].size() / 3 * k)) * 3); var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); p[0].mesh = m

## Where the ground is trodden no plant and no grass grows: the undergrowth is planted again there, the turf reads a small picture.
func _tread() -> void:
	var c := game.camp; var s := c.shelter; var o := c.campsite; var roof: Dictionary = s.at if s.done() else {}; var key := "%s|%s|%d" % [roof, o.at, c.laid]
	if key == trod: return
	trod = key; var was := cells; cells = []; var yards := []; var img := Image.create_empty(YARD * 2, YARD, false, Image.FORMAT_R8); var at := [Vector2(1e6, 0), Vector2(1e6, 0)]; var i := 0
	for q in [[roof, false], [o.at, true]]:
		if q[0]:
			yards.append([q[0].duplicate(), q[1]]); at[i] = Vector2(q[0].x, q[0].z); var k := Vector2i(floori(q[0].x / Cover.CELL), floori(q[0].z / Cover.CELL)); for j in 9: cells.append(k + Vector2i(j % 3 - 1, j / 3 - 1))
			for y in YARD: for x in YARD: if Cover.trodden(yards.back(), q[0].x + (x + .5 - YARD / 2) * .2, q[0].z + (y + .5 - YARD / 2) * .2): img.set_pixel(i * YARD + x, y, Color.WHITE)
		i += 1
	# Camp gear stands on the ground, not in the flowers: nothing grows up through a rug, a table or a hammock. The turf stays.
	var spots := yards.duplicate()
	for t in c.kit:
		if t.id in Outfit.SMALL: continue
		spots.append([{x = t.x, z = t.z, yaw = t.yaw, rx = t.w / 2 + .08, rz = t.d / 2 + .08}, false]); var r: float = maxf(t.w, t.d) / 2 + .2
		for kx in range(floori((t.x - r) / Cover.CELL), floori((t.x + r) / Cover.CELL) + 1): for kz in range(floori((t.z - r) / Cover.CELL), floori((t.z + r) / Cover.CELL) + 1): if not Vector2i(kx, kz) in cells: cells.append(Vector2i(kx, kz))
	var cover: Cover = game.scenery.cover; var both := was + cells; game.scenery.edit(func() -> void: cover.bare = spots; for k in both: cover.cells.erase(k))
	RenderingServer.global_shader_parameter_set("w_yards", Vector4(at[0].x, at[0].y, at[1].x, at[1].y)); if turf: turf.set_shader_parameter("yard", ImageTexture.create_from_image(img))

func update() -> void:
	if not mallet:
		if game.scenery.shapes.is_empty() or game.tools.boards.is_empty(): return
		mallet = game.tools._one("mallet"); glass.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; glass.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; glass.disable_fog = true
	_tread(); var c := game.camp; var o := c.campsite; var founded := not o.at.is_empty(); var s: Dictionary = o.at if founded else o.ghost; var eye := game.cam.global_position; var now := Time.get_ticks_msec() / 1000.0
	for n in nodes.values(): n.plan.visible = false; n.solid.visible = false
	if s and Vector2(s.x - eye.x, s.z - eye.z).length() < SEEN:
		var l := o.open() if founded else Campsite.PARTS + [Campsite.SIGN]
		glass.albedo_color = Color(CREAM if founded or s.ok else RED, .2 + .06 * sin(now * 2.4) if founded else .3)
		for p in l:
			var n := _node(p.thing); var q := Campsite.site(p, s); var t := Transform3D(Basis(Vector3.UP, q.yaw) * Basis.from_scale(Vector3(q.w, q.h, q.d)), Vector3(q.x, q.y, q.z)); var k := o.part(p) if founded else 0.0
			n.plan.transform = t; n.plan.visible = true
			if k <= 0: continue
			# Canvas goes up as a whole; everything else is added to.
			if p.how == "raise": _grow(n, 1); t.basis = t.basis * Basis.from_scale(Vector3(1, .06 + .94 * k * k * (3 - 2 * k), 1))
			else: _grow(n, k)
			n.solid.transform = t; n.solid.visible = true
	# The mallet: up slowly and down fast while something is raised, on the arc while it is nailed.
	var nail: bool = c.work != null and c.work.job == "nail"; mallet.visible = game.walker != null and (nail or not o.work.is_empty())
	if not mallet.visible: return
	var at := Transform3D.IDENTITY
	if nail:
		var w := c.work; var rise := 1 - clampf((CampView.stroke(w.stroke, w.time) + .35) / 1.8, 0, 1); var up := minf(1, w.time / .25); var slip := .35 if w.stroke and not w.stroke.clean and w.stroke.landed else 0.0
		at = Transform3D(Basis.from_euler(Vector3(-1.05 + 1.5 * rise, .12, -.1 - slip)).scaled(Vector3.ONE * .72), Vector3(.23, -.42 + .17 * rise - (1 - up) * .5, -.7))
	else:
		var f := fmod(o.work.t * 6 + .35, 1); var up := 0.0 if f < .18 else sin((f - .18) / .62 * PI / 2) if f < .8 else 1 - pow((f - .8) / .2, 2); var seen := minf(1, o.work.t * 9)
		at = Transform3D(Basis.from_euler(Vector3(-.95 + 1.35 * up, .12, -.1)).scaled(Vector3.ONE * .72), Vector3(.25, -.4 + .12 * up - .4 * (1 - seen), -.72))
	mallet.transform = game.cam.global_transform * at
