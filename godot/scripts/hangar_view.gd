class_name HangarView extends Node3D
## The leaves of the hangar on their rail, and what is behind them while they stand open: the hall, the day that falls
## in through its windows, and its lamps. Shut and far away it costs two small draws, beyond sight none.
const PANES := [[1, -5.4, 2.85, 1.75, 1.05], [1, -1.8, 2.85, 1.75, 1.05], [1, 1.8, 2.85, 1.75, 1.05], [1, 5.4, 2.85, 1.75, 1.05], [3, -6.0, 2.85, 1.75, 1.05], [3, -3.4, 2.85, 1.75, 1.05], [3, 2.75, 2.1, 1.2, 1.05], [2, -4.3, 2.85, 1.75, 1.05], [2, 4.3, 2.85, 1.75, 1.05], [2, 0.0, 6.1, 1.5, .95], [0, 0.0, 7.06, .7, .56]] ## WINDOWS of hangar.ts
const LAMPS := [Vector3(-2.6, 4.55, 3.2), Vector3(2.6, 4.55, 3.2), Vector3(-2.6, 4.55, -3.2), Vector3(2.6, 4.55, -3.2)]
var game: Game; var leaves: Array[Node3D] = []; var hall := {}; var shown := false; var glow: MeshInstance3D; var panes: MeshInstance3D; var beams: ShaderMaterial; var glass: ShaderMaterial; var lamp := OmniLight3D.new()
var burn := 1.0; var spot := Vector3(0, 3.4, 1.2) ## how bright the lamps burn (the reveal turns them up) and where their light stands, in the hall

func _late() -> void:
	var h := game.camp.hangar; var b := Basis(Vector3.UP, h.site.yaw)
	for i in 2:
		var o := game.scenery.loose("hangar_door"); add_child(o); leaves.append(o)
		for c in o.get_children(): c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; c.visibility_range_end = 330
	hall = {id = "hangar_inside", home = "hangar_inside", x = h.site.x, y = h.site.y, z = h.site.z, w = 1.0, h = 1.0, d = 1.0, yaw = h.site.yaw, tint = [1.0, 1.0, 1.0]}
	beams = ShaderMaterial.new(); beams.shader = load("res://shaders/hangar_light.gdshader"); beams.render_priority = 12; glass = ShaderMaterial.new(); glass.shader = load("res://shaders/hangar_pane.gdshader")
	panes = _mesh(_panes(), glass); glow = _mesh(_shafts(), beams); for o in [panes, glow]: o.transform = Transform3D(b, h.at(0, 0, 0))
	lamp.light_color = Color("ffc98c"); lamp.omni_range = 15; lamp.omni_attenuation = 1.1; lamp.visible = false; lamp.shadow_enabled = false; add_child(lamp)

func _mesh(m: Mesh, mat: Material) -> MeshInstance3D: var o := MeshInstance3D.new(); o.mesh = m; o.material_override = mat; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.visible = false; add_child(o); return o
## A point on wall t: u along it, y up, o out of it (hangar.ts, at).
static func _wall(t: int, u: float, y: float, o: float) -> Vector3: return [Vector3(u, y, 7.5 + o), Vector3(6.5 + o, y, -u), Vector3(-u, y, -7.5 - o), Vector3(-6.5 - o, y, u)][t]
func _panes() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for p in PANES:
		for q in [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]: st.set_uv(Vector2(q[0], q[1]) * .5 + Vector2.ONE * .5); st.set_normal(Vector3.UP); st.add_vertex(_wall(p[0], p[1] - q[0] * p[3] / 2, p[2] + q[1] * p[4] / 2, -.105))
	return st.commit()
## From every pane two crossed sheets of lit dust lean down into the hall; under every lamp a cone of three.
func _shafts() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_normal(Vector3.UP)
	for p in PANES:
		var a := _wall(p[0], p[1], p[2], -.12); var into := (_wall(p[0], p[1], p[2], -1.12) - a); var way := (into + Vector3(0, -.62 if p[2] < 5 else -1.05, 0)).normalized(); var run: float = (p[2] + .1) / -way.y; run = minf(run, 6.4); var across: Vector3 = Vector3.UP.cross(into).normalized() * p[3] * .5; var up: Vector3 = Vector3.UP * p[4] * .5
		for s: Vector3 in [across, up]: _sheet(st, a, way * run, s, s * 1.35, 0.0)
	for l in LAMPS: for k in 3: var s := Basis(Vector3.UP, k * PI / 3) * Vector3.RIGHT; _sheet(st, l, Vector3(0, -4.4, 0), s * .16, s * 1.9, 1.0)
	return st.commit()
func _sheet(st: SurfaceTool, a: Vector3, down: Vector3, s: Vector3, e: Vector3, kind: float) -> void:
	st.set_normal(down.cross(s).normalized())
	for q in [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]: st.set_uv(Vector2(q[0] * .5 + .5, q[1])); st.set_uv2(Vector2(kind, 0)); st.add_vertex(a + down * q[1] + (s if q[1] == 0 else e) * q[0])

func update() -> void:
	var h := game.camp.hangar
	if h.site.is_empty() or not game.scenery or not game.scenery.shapes.has("hangar_door"): return
	if leaves.is_empty(): _late()
	var eye := game.cam.global_position; var b := Basis(Vector3.UP, h.site.yaw); var there := h.near(eye.x, eye.z, 330)
	for i in 2: leaves[i].visible = there; if there: leaves[i].global_transform = Transform3D(b, h.at((1 if i else -1) * (Hangar.SHUT + h.run(i)), 0, Hangar.OUT))
	var p := h.inside(eye.x, eye.z); var on := there and (h.open > 0 or h.to > 0 or game.cinema.on or absf(p.x) < Hangar.HALL.x and absf(p.y) < Hangar.HALL.y)
	if on != shown:
		shown = on; if on: game.scenery.show_thing(hall)
		else: game.scenery.hide_thing(hall, null)
	var close := on and h.near(eye.x, eye.z, 60); panes.visible = on; glow.visible = close; lamp.visible = close
	if not on: return
	var s := game.day.state; var light: float = s.daylight; var sky := Color(1.0, .93, .80).lerp(Color(.70, .82, 1.0), .35)
	glass.set_shader_parameter("day", Vector3(sky.r, sky.g, sky.b) * (.045 + 1.15 * light)); beams.set_shader_parameter("day", Vector3(1.0, .90, .72) * light * .30); beams.set_shader_parameter("lamp", Vector3(1.0, .74, .42) * .34 * burn); lamp.global_position = h.at(spot.x, spot.y, spot.z); lamp.light_energy = burn * lerpf(26, 13, light) / PI * Day.gain
