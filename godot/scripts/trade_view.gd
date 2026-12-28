class_name TradeView extends Node3D
## What work and money put into the valley: the light over the next stop with its stakes, logs on the roof, the
## winch cable, and the plots with their cabins (freightView.ts, landView.ts).
const FAR := 420.0; const AMBER := Color("ffc35a"); const GREEN := Color("8fe08a")
var game: Game; var beam := MeshInstance3D.new(); var stakes := MeshInstance3D.new(); var rack := MeshInstance3D.new(); var cable := MeshInstance3D.new(); var rope := ImmediateMesh.new(); var paint: ShaderMaterial; var placed := ""; var shown := 0; var homes := {}; var wait := 0.0

func _ready() -> void:
	var c := CylinderMesh.new(); c.top_radius = 1.3; c.bottom_radius = 2.2; c.height = 70; c.radial_segments = 20; c.rings = 0; c.cap_top = false; c.cap_bottom = false; beam.mesh = c
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/beam.gdshader"); m.render_priority = 5; beam.material_override = m; cable.mesh = rope; var dark := StandardMaterial3D.new(); dark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; dark.albedo_color = Color("1c1c1c"); dark.cull_mode = BaseMaterial3D.CULL_DISABLED; cable.material_override = dark
	for o in [beam, stakes, cable]: o.visible = false; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)
	cable.custom_aabb = AABB(Vector3.ONE * -5000, Vector3.ONE * 10000); rack.visible = false; rack.position = Vector3(0, 1.235, -.80); game.view.add_child(rack)

static func _box(st: SurfaceTool, size: Vector3, at: Vector3, c: Color) -> void:
	st.set_color(c)
	for a in 3: for s in [-1.0, 1.0]:
		var n := Vector3.ZERO; n[a] = s; var u := Vector3.ZERO; u[(a + 1) % 3] = 1; var v := n.cross(u); st.set_normal(n)
		for q in [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]: st.add_vertex(at + (n + u * q[0] + v * q[1]) * size * .5)

func _stakes(s: Dictionary) -> void:
	placed = s.id; var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 16: var p: Vector3 = Vector3(cos(i * TAU / 16), 0, sin(i * TAU / 16)) * s.radius; p.y = World.height(s.x + p.x, s.z + p.z) - .05 - s.y; _box(st, Vector3(.08, 1.1, .08), p + Vector3(0, .55, 0), Color("e8e4da")); _box(st, Vector3(.1, .22, .1), p + Vector3(0, 1, 0), Color("ff8a1f"))
	stakes.mesh = st.commit(); stakes.position = Vector3(s.x, s.y, s.z)

const CRATE := Color("9a6f45"); const SLAT := Color("b98a58"); const STRAW := Color("d8bd6a"); const MARK := Color("b5452f")
## Crates in two rows on the roof, straw showing in those with glass: four to a layer on the Wildter's short rack, six on the others.
func _crates(n: int, glass: bool) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var s := Vector3(.52, .34, .56) if not glass else Vector3(.5, .4, .62); var own: bool = Cars.id == Cars.FIRST; var row := 4 if own else 6; var first := .06 if own else .78
	for i in n:
		var at := Vector3((i % 2 - .5) * .62, s.y * .5 + (-.006 if own else .012) + (i / row) * (s.y + .02), first - (i % row) / 2 * .72); var u := s * .5; _box(st, s * Vector3(.93, .9, .95), at, CRATE.darkened(.06 * (i % 3)))
		for y in [-.36, 0.0, .36]:
			for k in [-1, 1]: _box(st, Vector3(s.x, s.y * .24, .025), at + Vector3(0, y * s.y, k * u.z), SLAT.darkened(.05 * (i % 2))); _box(st, Vector3(.025, s.y * .24, s.z), at + Vector3(k * u.x, y * s.y, 0), SLAT)
		for k in [-1, 1]: for l in [-1, 1]: _box(st, Vector3(.05, s.y * 1.02, .05), at + Vector3(k * u.x, 0, l * u.z), CRATE.lightened(.08))
		if glass: _box(st, Vector3(s.x * .86, .06, s.z * .88), at + Vector3(0, u.y + .01, 0), STRAW); _box(st, Vector3(.028, s.y * .5, .2), at + Vector3(u.x + .008, 0, 0), MARK); _box(st, Vector3(.028, s.y * .5, .2), at - Vector3(u.x + .008, 0, 0), MARK)
		else: _box(st, Vector3(s.x * .96, .03, s.z * .96), at + Vector3(0, u.y, 0), SLAT.darkened(.08))
	for k in row / 2: if n > k * 2: var top := s.y + (s.y + .02) * float(n > row + k * 2); _box(st, Vector3(1.16, .012, .05), Vector3(0, top + (.018 if not glass else .046), first - k * .72 + .06), Color("4a4f3a")) # a strap over each pair
	rack.mesh = st.commit()

func _logs(n: int) -> void:
	shown = n; rack.visible = n > 0; rack.position = Vector3(0, 1.235, -.80) + Cars.at.load
	if not n: return
	if game.freight.active.load != "log": _crates(n, game.freight.active.load == "glass"); return
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var parts: Array = (load("res://world/kit.res") as Pack).data.roofLogs
	for i in parts.size(): if i < n or i >= 5: st.append_from(parts[i].mesh, 0, Transform3D())
	for i in range(5, n): st.append_from(parts[i - 5].mesh, 0, Transform3D(Basis(), Vector3(.1, .4, 0))) # a second layer on the stronger rack
	rack.mesh = st.commit()

func update(dt: float) -> void:
	if not paint:
		if game.scenery.shapes.is_empty(): return
		paint = game.scenery.plain(); stakes.material_override = paint; rack.material_override = paint
	var eye := game.cam.global_position; var f := game.freight; var s := f.target(); beam.visible = not s.is_empty(); stakes.visible = beam.visible
	if s:
		if placed != s.id: _stakes(s)
		var at := Vector3(s.x, s.y, s.z); beam.position = at + Vector3(0, 35, 0); var m: ShaderMaterial = beam.material_override; var c := (GREEN if f.logs else AMBER).srgb_to_linear(); m.set_shader_parameter("color", Vector3(c.r, c.g, c.b)); m.set_shader_parameter("fade", clampf((at.distance_to(eye) - s.radius) / 60, .03, 1)) # hardly there once the truck stands in it
		stakes.visible = at.distance_to(eye) < 160
	if f.logs != shown: _logs(f.logs)
	_cable(eye); wait -= dt
	if wait <= 0: wait = .25; for p in game.plots.list: _plot(p, eye)
	for p in game.plots.grown: _solid(p)
	game.plots.grown.clear()

func _cable(eye: Vector3) -> void:
	var w := game.winch; cable.visible = w.attached()
	if not cable.visible: return
	var h := game.view.global_transform * Winch.HOOK; var a := w.anchor; var sag := maxf(0, w.length - h.distance_to(a)) * .5 + (0.0 if w.tension > 0 else .05); rope.clear_surfaces(); rope.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); var way := (a - h).normalized()
	for i in 17: var t := i / 16.0; var p := h.lerp(a, t) - Vector3(0, sag * 4 * t * (1 - t), 0); var side := way.cross(p - eye).normalized() * maxf(.009, p.distance_to(eye) * .0009); rope.surface_add_vertex(p - side); rope.surface_add_vertex(p + side)
	rope.surface_end()

## A plot is made again only when something on it changed; the cabin is one mesh, drawn up to where the builder is.
func _plot(p: Dictionary, eye: Vector3) -> void:
	var o: MeshInstance3D = homes.get(p.id); var near := Vector2(p.x - eye.x, p.z - eye.z).length_squared() < FAR * FAR
	if not near: if o: o.visible = false
	if not near: return
	if not o: o = MeshInstance3D.new(); o.transform = Transform3D(Basis(Vector3.UP, p.yaw), Vector3(p.x, p.y, p.z)); o.material_override = game.scenery.plain(1); add_child(o); homes[p.id] = o
	o.visible = true; var step := int(p.progress * 10) if p.stage and p.stage < Plots.DONE else 0; var key := [p.owned, p.wood, p.metal, p.stage, step]
	if o.get_meta("key", []) == key: return
	o.set_meta("key", key); o.mesh = mesh(p, step)

static func mesh(p: Dictionary, step: int) -> ArrayMesh:
	var l: Dictionary = p.look; var out := {}
	if not p.owned: out = l.sale
	else:
		var n: int = l.sign if p.stage == 0 else l.steps[(p.stage - 1) * 10 + step]; for k in ["pos", "nor", "col", "uv"]: out[k] = l.cabin[k].slice(0, n)
		if p.stage == 0: for q in [["wood", p.wood, Plots.WOOD], ["metal", p.metal, Plots.METAL]]: for k in ["pos", "nor", "col", "uv"]: out[k].append_array(l[q[0]][k].slice(0, l[q[0]][k].size() / q[2] * q[1]))
		if p.stage == Plots.DONE or p.stage == 3 and step >= 7: _panes(p, out)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = out.pos; a[Mesh.ARRAY_NORMAL] = out.nor; a[Mesh.ARRAY_COLOR] = out.col; a[Mesh.ARRAY_TEX_UV] = out.uv; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m

## Two window panes, marked for the scenery shader's evening light.
static func _panes(p: Dictionary, out: Dictionary) -> void:
	var floor_ := -INF; var b := Basis(Vector3.UP, p.yaw)
	for x in [-2.6, 0.0, 2.6]: for z in [-3.1, 0.0, 3.1]: var q := b * Vector3(x, 0, z); floor_ = maxf(floor_, World.height(p.x + q.x, p.z + q.z) - p.y + .55)
	for s in [-1.0, 1.0]: for q in [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]: out.pos.append(Vector3(s * 2.61, floor_ + 1.3 + q[1] * .36, q[0] * -s * .33)); out.nor.append(Vector3(s, 0, 0)); out.col.append(Color("1d2326")); out.uv.append(Vector2(2.1, 0))

func _solid(p: Dictionary) -> void:
	var b := StaticBody3D.new(); var c := CollisionShape3D.new(); var s := BoxShape3D.new(); s.size = Vector3(5.2, 3.2, 6.2); c.shape = s; b.add_child(c); b.collision_layer = 1; b.transform = Transform3D(Basis(Vector3.UP, p.yaw), Vector3(p.x, p.y + 1.9, p.z)); add_child(b)
