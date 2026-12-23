class_name ShelterView extends Node3D
## The shelter as it is built and after (storyView.ts): poles, the plan of those to come, the canvas with its
## cords as one mesh, the bed under it and the mallet in the hand. Nothing is drawn while there is none of it.
const CORD := Color("cdbb8d"); const CREAM := Color("f4ecd2"); const RED := Color("c65a48")
var game: Game; var poles: Array[Node3D] = []; var plan: Array[MeshInstance3D] = []; var rings: Array[MeshInstance3D] = []; var glass := StandardMaterial3D.new(); var bed: Node3D; var mallet: Node3D
var canvas := MeshInstance3D.new(); var mesh := ArrayMesh.new(); var index := PackedInt32Array(); var tint := PackedColorArray(); var was := -1; var _cell := Vector2i.ZERO; var v := PackedVector3Array(); var n := PackedVector3Array(); var c := PackedColorArray()

func _late() -> void:
	bed = game.tools._one("bedroll"); mallet = game.tools._one("mallet"); glass.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; glass.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; glass.disable_fog = true
	var ring := TorusMesh.new(); ring.inner_radius = .15; ring.outer_radius = .19; ring.rings = 28; ring.ring_segments = 3
	for i in 4:
		poles.append(game.tools._one("pole"))
		for l: Array in [[plan, game.scenery.shapes.pole[0][0]], [rings, ring]]: var o := MeshInstance3D.new(); o.mesh = l[1]; o.material_override = glass; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.visible = false; add_child(o); l[0].append(o)
	for r in Shelter.ROWS - 1: for k in Shelter.COLS - 1: var a := r * Shelter.COLS + k; var b := a + 1; var d := a + Shelter.COLS; var e := d + 1; index.append_array([a, d, b, b, d, e] if (r + k) % 2 else [a, d, e, a, e, b])
	for f in range(0, index.size(), 3):
		var at := [index[f], index[f + 1], index[f + 2]]; var rim := at.any(func(i: int) -> bool: return i % Shelter.COLS in [0, Shelter.COLS - 1] or i < Shelter.COLS or i >= Shelter.COLS * (Shelter.ROWS - 1)); var seam := at.all(func(i: int) -> bool: return i % Shelter.COLS in [3, 4])
		var q := Color("8a7d57") if rim else Color("968a62") if seam else Color("9f9269"); var k := .95 + .1 * (f * 37 % 23) / 23.0; tint.append(Color(q.r * k, q.g * k, q.b * k))
	canvas.mesh = mesh; canvas.material_override = game.scenery.plain(); canvas.visible = false; canvas.extra_cull_margin = 2; add_child(canvas)

func _tri(a: Vector3, b: Vector3, d: Vector3, q: Color) -> void: var u := (d - a).cross(b - a).normalized(); v.append_array([a, b, d]); n.append_array([u, u, u]); c.append_array([q, q, q])
## A cord from a to b, three sides are enough at this thickness.
func _cord(a: Vector3, b: Vector3, r := .008) -> void:
	var d := (b - a).normalized(); var s := (Vector3.RIGHT if absf(d.y) > .9 else Vector3.UP).cross(d).normalized(); var t := d.cross(s)
	for i in 3: var p := (s * cos(i * TAU / 3) + t * sin(i * TAU / 3)) * r; var q := (s * cos((i + 1) * TAU / 3) + t * sin((i + 1) * TAU / 3)) * r; _tri(a + p, a + q, b + p, CORD); _tri(b + p, a + q, b + q, CORD)

func _stand(i: int, at: Dictionary, up := 0.0) -> Transform3D:
	var s := game.camp.shelter; var f := s.foot(i, at); var d := (s.top(i, at) - f).normalized(); return Transform3D(Basis(Quaternion(Vector3.UP, d)) * Basis.from_scale(Vector3(1, Shelter.POSTS[i].y, 1)), f + Vector3(0, up, 0))

func update() -> void:
	if not bed:
		if game.scenery.shapes.is_empty() or game.tools.boards.is_empty(): return
		_late()
	var s := game.camp.shelter; var w := s.work; var now := Time.get_ticks_msec() / 1000.0; var site := s.at if s.at else s.ghost; glass.albedo_color = Color(CREAM if s.at or s.ghost.get("ok", false) else RED, .5)
	for i in 4:
		var driven: bool = w.get("what", "") == "plant" and w.i == i; var up: bool = s.at.size() > 0 and (s.planted[i] or driven); poles[i].visible = up; plan[i].visible = site.size() > 0 and not s.planted[i]; rings[i].visible = plan[i].visible
		if up: var b: float = w.t * 4 + .35 if driven else 0.0; poles[i].transform = _stand(i, s.at, Shelter.SUNK * maxf(0, 1 - (floorf(b) + minf(1, fmod(b, 1) * 7)) / 4.4) if driven else 0.0)
		if plan[i].visible: plan[i].transform = _stand(i, site); rings[i].transform = Transform3D(Basis.from_scale(Vector3(1, .12, 1) * (1 + .08 * sin(now * 4 + i))), s.foot(i, site) + Vector3(0, .05, 0))
	if bed.visible != s.done():
		var at := s.at.duplicate() if s.done() else {}; var was_: Vector2i = _cell
		if at: _cell = Vector2i(floori(at.x / Cover.CELL), floori(at.z / Cover.CELL)); was_ = _cell
		var cover: Cover = game.scenery.cover; game.scenery.edit(func() -> void: cover.bare = at; for i in 9: cover.cells.erase(was_ + Vector2i(i % 3 - 1, i / 3 - 1)))
	bed.visible = s.done()
	if bed.visible: var k := cos(s.at.yaw); var d := sin(s.at.yaw); var x: float = s.at.x - .45 * k + .1 * d; var z: float = s.at.z + .45 * d + .1 * k; bed.transform = Transform3D(Basis(Vector3.UP, s.at.yaw + PI), Vector3(x, World.height(x, z), z))
	mallet.visible = w.get("what", "") == "plant" and game.walker != null
	if mallet.visible: # up slowly, down fast: the blow lands as the count goes over
		var f := fmod(w.t * 4 + .35, 1); var up := 0.0 if f < .18 else sin((f - .18) / .62 * PI / 2) if f < .8 else 1 - pow((f - .8) / .2, 2); var show_ := minf(1, w.t * 9)
		mallet.transform = game.cam.global_transform * Transform3D(Basis.from_euler(Vector3(-.95 + 1.35 * up, .12, -.1)).scaled(Vector3.ONE * .72), Vector3(.25, -.4 + .12 * up - .4 * (1 - show_), -.72))
	canvas.visible = s.out and s.at.size() > 0 and Vector2(s.at.x - game.cam.global_position.x, s.at.z - game.cam.global_position.z).length() < 160
	if canvas.visible and (s.tick != was or s.held >= 0): was = s.tick; _sew(s)

## The canvas and its cords, seen from both sides, every facet with its own light.
func _sew(s: Shelter) -> void:
	var o := Vector3(s.at.x, World.height(s.at.x, s.at.z), s.at.z); canvas.position = o; v.clear(); n.clear(); c.clear()
	for f in range(0, index.size(), 3): var a := s.pos[index[f]] - o; var b := s.pos[index[f + 1]] - o; var d := s.pos[index[f + 2]] - o; var q := tint[f / 3]; var dim := (d - a).cross(b - a).y < 0; _tri(a, b, d, q * 1.4 if dim else q); _tri(a, d, b, q if dim else q * 1.4) # the sun comes through to the side below
	for i in 4:
		if not s.tied[i]: continue
		var t := s.top(i) - o; var f := s.foot(i) - o; var out := Vector3(f.x, 0, f.z).normalized() * (.95 if i < 2 else .6); var g := f + out; g.y = World.height(g.x + o.x, g.z + o.z) - o.y - .05
		_cord(t - Vector3(0, .03, 0), g); _cord(t, s.corner(i) - o); _cord(t - Vector3(0, .04, 0), t - Vector3(0, .1, 0), .034) # and the turns round the pole
	if s.held >= 0 and game.walker: _cord(s.corner(s.held) - o, game.cam.global_transform * Vector3(.2, -.42, -.55) - o)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = n; a[Mesh.ARRAY_COLOR] = c; mesh.clear_surfaces(); mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
