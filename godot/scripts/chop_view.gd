class_name ChopView extends Node3D
## What the axe leaves to see (chopView.ts): a dashed ring where the cut goes, the notch that opens in a standing trunk,
## the pieces that fall off a log. Ring and notch are laid on the tree's own surface. Three draw calls at most, none without work.
const COLS := 19; const ROWS := 3; const SPAN := .98; const HALF := .19; const SEG := 5
const CREAM := Color("f6eed6"); const DONE := Color("f2a24a")
var game: Game; var ring := MeshInstance3D.new(); var notch := MeshInstance3D.new(); var wood := MultiMeshInstance3D.new(); var bits := []
var aim := Vector3.INF ## where the eye should rest
var was: Chop; var site := {}; var drawn := -1; var after := 0.0; var trunk := {}; var skins := {} ## id -> triangle meshes
var pale := Color("f2d6a4"); var shade := Color("cfa56c"); var core := Color("7d5836") ## as painted: the shader turns them linear

func _ready() -> void:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true; m.vertex_color_is_srgb = true; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; ring.material_override = m
	for o: GeometryInstance3D in [ring, notch, wood]: o.visible = false; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.extra_cull_margin = 4; add_child(o)

func _pieces() -> void:
	var p: Array = game.scenery.shapes.firewood[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = 8
	for i in 8: mm.set_instance_custom_data(i, Color.WHITE)
	wood.multimesh = mm; wood.material_override = p[1]; wood.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; notch.material_override = game.scenery.plain()

## Distance from the middle to the trunk's surface; what lies far out is a bough, so the innermost face counts.
func _skin(s: Dictionary, back: Transform3D, c: Vector3, t: float) -> float:
	var out := c + Vector3(sin(t), 0, cos(t)) * 1.1; var a := back * out; var b := back * c; var way := (b - a).normalized(); var least := NAN
	for q: TriangleMesh in skins[s.id]:
		var p := a
		for k in 6:
			var h := q.intersect_segment(p, b); if h.is_empty(): break
			var r := (back.affine_inverse() * (h.position as Vector3)).distance_to(c); least = r if is_nan(least) else minf(least, r); p = h.position + way * (b - a).length() * .002
	return least

func _feel(s: Dictionary) -> Dictionary:
	if not skins.has(s.id): skins[s.id] = game.scenery.shapes[s.id].map(func(p: Array) -> TriangleMesh: return (p[0] as Mesh).generate_triangle_mesh())
	var back: Transform3D = Transform3D(Basis(Vector3.UP, s.yaw) * Basis.from_scale(Vector3(s.w, s.h, s.d)), Vector3(s.x, s.y, s.z)).affine_inverse(); var c: Vector3 = Chop.cut_at(s, Vector3.ZERO)[0]; var r := .25
	for turn in 2:
		var got := []
		for i in 14: var t := i / 14.0 * TAU; var l := _skin(s, back, c, t); if l > 0: got.append([t, l])
		if got.is_empty(): break
		var by := got.map(func(g: Array) -> float: return g[1]); by.sort(); r = by[by.size() / 2]; var near := got.filter(func(g: Array) -> bool: return g[1] < r * 1.5); var d := Vector3.ZERO
		for g in near: d += Vector3(sin(g[0]), 0, cos(g[0])) * g[1] / near.size()
		c += d
	var f := game.place(); var face := atan2(f.x - c.x, f.z - c.z); var flat := PackedFloat32Array(); var skin := PackedFloat32Array()
	for j in ROWS: for i in COLS: var l := _skin(s, back, c + Vector3(0, (j - 1) * HALF, 0), face + (i / (COLS - 1.0) * 2 - 1) * SPAN); flat.append(l if l > r * .6 and l < r * 1.5 else r)
	# Lifted to the sharpest edge beside it, or the patch would sink behind the ridges of the bark.
	for j in ROWS: for i in COLS:
		var top := 0.0
		for p in [-1, 0, 1]: for v in ROWS: top = maxf(top, flat[v * COLS + clampi(i + p, 0, COLS - 1)] * (.992 if p else 1.0))
		skin.append(top)
	return {at = c, r = r, face = face, skin = skin}

## A band of `n` dashes round an axis; the first `full` of them are filled.
func _band(at: Vector3, axis: Vector3, r: float, n: int, full: int, hue: Color, start: float, wide := .022) -> void:
	var up := axis.normalized(); var u := (Vector3.BACK if up.y > .8 else Vector3.UP).cross(up).normalized(); var w := up.cross(u); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for s in n:
		var on := s < full; var t := wide * (1.25 if on else .75); st.set_color(hue if on else Color(CREAM, .42))
		for j in SEG:
			var a := start + (s + .1 + .8 * j / SEG) / n * TAU; var b := start + (s + .1 + .8 * (j + 1) / SEG) / n * TAU
			for q in [[a, -t], [b, -t], [b, t], [a, -t], [b, t], [a, t]]: st.add_vertex(at + u * cos(q[0]) * r + w * sin(q[0]) * r + up * q[1])
	ring.mesh = st.commit(); ring.visible = true

func _at(x: float, y: float) -> float:
	var i := clampf((x + 1) / 2 * (COLS - 1), 0, COLS - 1.001); var j := clampf((y + 1) / 2 * (ROWS - 1), 0, ROWS - 1.001); var a := int(i); var b := int(j); var s: PackedFloat32Array = trunk.skin; var o := b * COLS + a
	return lerpf(lerpf(s[o], s[o + 1], i - a), lerpf(s[o + COLS], s[o + COLS + 1], i - a), j - b)
## The axe opens a notch, the saw a cut no wider than its chain.
func _carve(part: float, saw := false) -> void:
	notch.visible = part > 0; if part <= 0: return
	var wide := .92 if saw else .42 + .58 * part; var tall := .075 if saw else .3 + .7 * part; var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in COLS - 1: for s: float in [1.0, -1.0]:
		var x0 := j / (COLS - 1.0) * 2 - 1; var x1 := (j + 1) / (COLS - 1.0) * 2 - 1; var t: float = trunk.face + (x0 + x1) / 2 * wide * SPAN; var v := .94 + .12 * ((j * 7 + (3 if s > 0 else 0)) % 5) / 5
		# The upper face looks down into shade, the lower one up at the sky.
		st.set_normal(Vector3(sin(t) * .7, -s * .75, cos(t) * .7).normalized()); var l := [[x0, 0.0], [x1, 1.0], [x1, 0.0], [x0, 0.0], [x0, 1.0], [x1, 1.0]]; if s < 0: l.reverse()
		for q in l:
			var y: float = s * q[1] * tall * pow(maxf(0, 1 - q[0] * q[0]), .7); var a: float = trunk.face + q[0] * wide * SPAN; var r := _at(q[0] * wide, y) + (.012 if q[1] else .008)
			st.set_color(((shade if s > 0 else pale) if q[1] else core) * v); st.add_vertex(trunk.at + Vector3(sin(a) * r, y * HALF, cos(a) * r))
	notch.mesh = st.commit()

func update(dt: float) -> void:
	if not game.scenery or game.scenery.shapes.is_empty(): return
	if not wood.multimesh: _pieces()
	var c := game.camp; var job := c.work; var f := game.place(); aim = Vector3.INF
	for s in c.chips:
		for side in [-1, 1]:
			var d: Vector3 = Vector3(-sin(s[1]), 0, -cos(s[1])) * side; if bits.size() >= 8: bits.pop_front()
			bits.append({p = s[0] + d * .1, v = d * randf_range(1.3, 1.9) + Vector3(0, randf_range(1.5, 2.1), 0), t = 0.0, spin = side * randf_range(5, 9), yaw = s[1]})
	c.chips.clear(); var n := 0
	for s in bits.duplicate():
		s.t += dt; s.v.y -= 9.81 * dt; s.p += s.v * dt; var y := World.height(s.p.x, s.p.z) + .07
		if s.p.y < y: s.p.y = y; s.v = Vector3(s.v.x * .3, -s.v.y * .25 if absf(s.v.y) > 1 else 0.0, s.v.z * .3); s.spin *= .3
		if s.t > 1.5 or not game.walker: bits.erase(s); continue
		# It lies a moment and is picked up.
		var up := maxf(0, (s.t - 1.15) / .35); s.yaw += dt * s.spin * .2; wood.multimesh.set_instance_transform(n, Transform3D(Basis.from_euler(Vector3(s.t * s.spin if s.t < .5 else 0.0, s.yaw, 0)) * Basis.from_scale(Vector3.ONE * 1.1 * (1 - up * .7)), s.p.lerp(f + Vector3(0, .9, 0), up * up))); n += 1
	wood.visible = n > 0; wood.multimesh.visible_instance_count = n
	if job != was or job and job.site != site:
		# The last stroke turns the whole ring; it goes when the tree does.
		if not job and was and was.job == "fell" and was.done >= was.need: after = .7
		was = job; site = job.site if job else {}; drawn = -1; if job: trunk = _feel(site) if job.job == "fell" else {}
	if not job:
		after -= dt; ring.visible = false
		if after > 0 and trunk: _band(trunk.at, Vector3.UP, trunk.r + .09 + (.7 - after) * .25, 8, 8, DONE, trunk.face)
		if after < .45: notch.visible = false
		return
	var cut := Chop.cut_at(site, f); aim = Vector3(trunk.at.x, cut[0].y, trunk.at.z) if trunk else cut[0]
	if drawn == job.done: return
	drawn = job.done
	if trunk: _band(trunk.at, Vector3.UP, trunk.r + .09, job.need, job.done, CREAM, trunk.face + PI / 2); _carve(float(job.done) / job.need, job is Saw); return
	notch.visible = false; var r: float = .11 if job.job == "limb" else site.d / 2 + .045 if (site.id as String).begins_with("fallen_log") else 0.0
	if r > 0: _band(cut[0], cut[1], r, 12, 12, CREAM, 0, .012)
	else: ring.visible = false
