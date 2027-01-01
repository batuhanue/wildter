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

var phases := ["", ""]
var barriers: Array[StaticBody3D] = [null, null]
var signs: Array[MeshInstance3D] = [null, null]
var stock := -1
var depot_crates := -1
var supply_view: MeshInstance3D
var depot: StaticBody3D

var slide_node := -2 ## the node the slide lies on; -1: none; -2: not looked yet
var slide: StaticBody3D

func _on_road(point: Vector3) -> Vector3:
	var world := slide.transform * point
	point.y += World.height(world.x, world.z) - slide.position.y
	return point

# Irregular rings form a low snow bank or individual chunks of fallen rock.
func _stone(st: SurfaceTool, at: Vector3, size_: Vector3, color: Color, seed_: int) -> void:
	var ring := PackedVector3Array()
	for h in 2:
		for index in 7:
			var a := index * TAU / 7 + seed_ + h * .24
			var r := (.53 if h else 1.0) * (1.0 + sin(index*7 + seed_) * .13)
			ring.append(_on_road(at + Vector3(cos(a)*r, .71 + .08*sin(a*3) if h else -.45, sin(a)*r) * size_))
	for index in 7:
		var j := (index + 1) % 7
		var top := _on_road(at + Vector3.UP * size_.y)
		for tri in [[ring[index],ring[j],ring[index+7]], [ring[j],ring[j+7],ring[index+7]], [ring[index+7],ring[j+7],top]]:
			var normal: Vector3 = (tri[2] - tri[0]).cross(tri[1] - tri[0]).normalized()
			st.set_normal(normal)
			st.set_color(color)
			for v in tri: st.add_vertex(v)

func _slide() -> void:
	var p := game.freight.peak
	var node := p.blocked()
	if node == slide_node: return
	var here := game.place()
	for n: int in [node, slide_node]: # nothing falls or melts before one's eyes: the road changes while nobody is by
		if slide_node > -2 and n >= 0 and Vector2(here.x, here.z).distance_to(Route.net().p[n]) < 90: return
	slide_node = node
	if slide:
		slide.collision_layer = 0
		slide.queue_free()
		slide = null
	if node < 0: return
	var net := Route.net()
	var center := net.p[node]
	var dir := net.p[net.links[node][0]] - center
	var snow := p.now == Freight.Peak.SNOW
	slide = StaticBody3D.new()
	slide.position = Vector3(center.x, World.height(center.x,center.y), center.y)
	slide.rotation.y = atan2(dir.x, dir.y)
	var hit := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(7.6, 2.2, 2.6)
	hit.position.y = .85
	hit.shape = box
	slide.add_child(hit)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in 7:
		var x := j * 1.15 - 3.45
		var h := 1.35 + .75 * cos(x * .91)
		var color := Color("dce8ec") if snow else Color("78675e").lightened(.07 * (j % 3))
		_stone(st, Vector3(x,0,sin(j)*.42),Vector3(1.55,h,1.97) if snow else Vector3(1.05,h+.35,1.48),color,j)
		_stone(st, Vector3(x,0,1.7 if j%2 else -1.7),Vector3(.85,.55,.83),color,j+12)
	for side in [-1,1]:
		var base := _on_road(Vector3(0,0,side*2.8))
		for x in [-1.35,1.35]:
			_box(st,Vector3(.14,2.1,.14),base + Vector3(x,.27,0),CRATE)
		for j in 10:
			_box(st,Vector3(.36,.37,.12),base + Vector3(.36*j-1.62,1.14,0),MARK if j%2 else Color("fff3cf"))
	var mesh := MeshInstance3D.new()
	mesh.mesh = st.commit()
	mesh.material_override = paint
	mesh.visibility_range_end = 300
	slide.add_child(mesh)
	add_child(slide)

func _crossing() -> void:
	_slide()
	var c := game.freight.crossing
	var n := game.freight.north
	_signal_bridge(0, c.bridge, ("closed" if game.blocked_road() >= 0 else c.plan) if c.plan else "")
	_signal_bridge(1, n.bridge, ("open" if n.open() else "closed") if n.phase else "")
	var crates: int = game.freight.valley.stock[2] if n.phase == Freight.North.SUPPLY else 0
	if stock != n.phase or depot_crates != crates:
		depot_crates = crates
		stock = n.phase
		_depot()

func _signal_bridge(index: int, b: Dictionary, phase: String) -> void:
	if phase == phases[index]: return
	phases[index] = phase
	if barriers[index]:
		barriers[index].collision_layer = 0
		barriers[index].queue_free()
		barriers[index] = null
	if signs[index]:
		signs[index].queue_free()
		signs[index] = null
	if phase.is_empty(): return
	var frame := Transform3D(Basis(Vector3.UP, b.yaw), Vector3(b.x, b.y, b.z))
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var closed := phase == "closed"
	var stripe := MARK if closed else AMBER if phase == "light" else GREEN
	for side in [-1, 1]:
		var edge := Vector3(side * (b.w * .5 - .44), 0, 0)
		_box(st, Vector3(.17, 1.6, .2), edge + Vector3.UP * .8, CRATE)
		_box(st, Vector3(.48, .38, .25), edge + Vector3.UP * 1.45, stripe)
	if closed:
		for i in 14:
			var x: float = b.w * ((i + .5) / 14.0 - .5)
			for y in [.56, 1.16]:
				_box(st, Vector3(b.w / 14.0, .32, .18), Vector3(x, y, 0), MARK if i % 2 else Color("ffefca"))
		var barrier := StaticBody3D.new()
		barriers[index] = barrier
		var hit := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(b.w, 1.65, .48)
		hit.shape = shape
		hit.position.y = .8
		barrier.add_child(hit)
		barrier.transform = frame
		add_child(barrier)
	var crossing_sign := MeshInstance3D.new()
	signs[index] = crossing_sign
	crossing_sign.mesh = st.commit()
	crossing_sign.material_override = paint
	crossing_sign.transform = frame
	crossing_sign.visibility_range_end = 280
	add_child(crossing_sign)

# Small covered depot beside the turnaround, clear of the lane and Murat's walking strip.
func _depot() -> void:
	if supply_view:
		supply_view.queue_free()
		supply_view = null
	if not stock:
		if depot:
			depot.collision_layer = 0
			depot.queue_free()
			depot = null
		return
	if not depot:
		depot = StaticBody3D.new()
		depot.position = Vector3(-4.4, World.height(-4.4, 507), 507)
		var shape := BoxShape3D.new()
		shape.size = Vector3(3.1, 2.7, 4.6)
		var hit := CollisionShape3D.new()
		hit.position.y = 1.25
		hit.shape = shape
		depot.add_child(hit)
		add_child(depot)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_box(st, Vector3(3.1,.64,4.6), Vector3(0,-.15,0), CRATE)
	for x in [-1.4,1.4]:
		for z in [-2.1,2.1]: _box(st, Vector3(.2,2.5,.2), Vector3(x,1.4,z), SLAT)
	_box(st, Vector3(3.7,.21,5.2), Vector3(0,2.66,0), Color("3a6764"))
	_box(st, Vector3(.14,2.4,4.4), Vector3(1.4,1.4,0), CRATE)
	for j in 5: _box(st, Vector3(.18,.12,4.4), Vector3(1.38,.4 + j*.45,0), SLAT)
	if stock == Freight.North.EXPORT:
		for j in 4:
			var at := Vector3(-.65 + (j%2)*.68,.5 + floori(j/2.0)*.66,0)
			_box(st, Vector3(.63,.63,3.6), at, CRATE)
			for z in [-1.81,1.81]: _box(st, Vector3(.56,.56,.04), at + Vector3(0,0,z), STRAW)
	elif stock == Freight.North.SUPPLY:
		for j in depot_crates:
			var at := Vector3(0,.51 + (j/4)*.72,-1.5 + j%4)
			_box(st, Vector3(1.3,.65,.9), at, SLAT)
			_box(st, Vector3(1.34,.1,.96), at+Vector3.UP*.3, GREEN)
	supply_view = MeshInstance3D.new()
	supply_view.mesh = st.commit()
	supply_view.material_override = paint
	supply_view.visibility_range_end = 250
	depot.add_child(supply_view)

func update(dt: float) -> void:
	if not paint:
		if game.scenery.shapes.is_empty(): return
		paint = game.scenery.plain(); stakes.material_override = paint; rack.material_override = paint
	_crossing()
	_port()
	_tunnel()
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

var vessel: MeshInstance3D
var shore: MeshInstance3D

func _port_mesh(st: SurfaceTool) -> MeshInstance3D:
	var part := MeshInstance3D.new()
	part.mesh = st.commit()
	part.material_override = paint
	add_child(part)
	return part

var market_stock := -1
var produce: MeshInstance3D

func _display_market(count: int) -> void:
	if count == market_stock: return
	market_stock = count
	if not count:
		if produce: produce.visible = false
		return
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in count:
		var i := j%3
		var x := 875+i*6
		var at := Vector3(x+(j/3-1.5)*.95,World.height(x,117)+1.07,117)
		_box(st, Vector3(.82,.41,.88), at, CRATE)
		_box(st, Vector3(.72,.12,.77), at+Vector3.UP*.2, STRAW if i%2 else Color("92baba"))
	if not produce: produce = _port_mesh(st)
	else: produce.mesh = st.commit()
	produce.visible = true

var notice := {x=889.0,y=World.height(889,112),z=112.0}

func _port() -> void:
	var line := game.freight.ferry
	if line.built and not game.camp.boards.has(notice): game.camp.boards.append(notice)
	elif not line.built and game.camp.boards.has(notice): game.camp.boards.erase(notice)
	if not vessel and line.built:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var teal := Color("30626b")
		var cream := Color("f6e3bf")
		_box(st, Vector3(12,1.2,7), Vector3(0,-.72,0), teal)
		_box(st, Vector3(12,.24,7), Vector3(0,-.12,0), SLAT)
		for side in [-1,1]:
			_box(st, Vector3(12,.12,.12), Vector3(0,.91,side*3.4), cream)
			_box(st, Vector3(12,.18,.12), Vector3(0,-.26,side*3.5), MARK)
			for x in range(-5,6,2):
				_box(st, Vector3(.1,.92,.1), Vector3(x,.46,side*3.4), teal)
				_box(st, Vector3(.48,.54,.28), Vector3(x,-.35,side*3.6), Color("29343a"))
		_box(st, Vector3(2.4,1.35,1.25), Vector3(0,.675,2.55), cream)
		_box(st, Vector3(2.36,.78,1.2), Vector3(0,1.74,2.55), teal)
		_box(st, Vector3(2.8,.18,1.68), Vector3(0,2.22,2.55), MARK)
		_box(st, Vector3(.18,.7,.18), Vector3(0,2.65,2.55), cream)
		_box(st, Vector3(.38,.27,.38), Vector3(0,3,2.55), AMBER)
		vessel = _port_mesh(st)
		st = SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for x in [916,1054]:
			_box(st, Vector3(12,.36,6), Vector3(x,13.52,line.Z), SLAT)
			for side in [-1,1]:
				for dx in [-5,0,5]:
					var p := Vector3(x+dx,13,line.Z+side*3)
					_box(st, Vector3(.34,3.4,.34), p, CRATE)
					_box(st, Vector3(.36,.25,.36), p+Vector3.UP*1.56, cream)
		for i in 3:
			var at := Vector3(875+i*6,World.height(875+i*6,117),117)
			for side in [-1,1]:
				_box(st, Vector3(.14,3,.14), at+Vector3(side*2,1,0), CRATE)
			_box(st, Vector3(4.4,1.2,1.4), at+Vector3(0,.27,0), SLAT)
			for k in 9:
				var stripe := cream if k%2 else teal if i%2 else MARK
				_box(st, Vector3(.55,.14,3), at+Vector3((k-4)*.55,2.5,0), stripe)
				_box(st, Vector3(.55,.3,.12), at+Vector3((k-4)*.55,2.3,-1.44), stripe)
		var point := Vector3(notice.x,notice.y,notice.z)
		for side in [-1,1]:
			_box(st,Vector3(.15,2.8,.16),point+Vector3(.88*side,1,0),CRATE)
		_box(st,Vector3(2,1.28,.16),point+Vector3.UP*1.53,teal)
		_box(st,Vector3(2.25,.14,.62),point+Vector3.UP*2.3,MARK)
		for i in 3: _box(st,Vector3(.42,.59,.19),point+Vector3(.54*(i-1),1.46+.14*(i%2),0),cream)
		shore = _port_mesh(st)
	_display_market(game.freight.valley.stock[4] if line.built else 0)
	if vessel:
		vessel.visible = line.built
		shore.visible = line.built
		vessel.position = line.deck()

var portals: MeshInstance3D
var tunnel_view: MeshInstance3D
var portal_state := -1

func _tunnel() -> void:
	var bore := game.freight.tunnel
	var state := int(bore.opened) if game.freight.ferry.rounds else -1
	if state != portal_state:
		portal_state = state
		if portals:
			portals.queue_free()
			portals = null
		if state >= 0:
			var st := SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			for gate in [bore.north,bore.south]:
				var at := Vector3(gate.x,gate.y,gate.z)
				for side in [-1,1]:
					_box(st, Vector3(1.2,8,5),at+Vector3(side*5,2,0),Color("626873"))
					_box(st, Vector3(.5,1,5),at+Vector3(side*4.18,5.2,0),Color("434954"))
					for j in 5:
						_box(st, Vector3(.64,.37,5.12),at+Vector3(side*4.83,.48+j*.37,0),STRAW if j%2 else Color("373737"))
				_box(st,Vector3(11.7,1.3,5.4),at+Vector3(0,6,0),Color("868582"))
				_box(st,Vector3(6,.8,5.55),at+Vector3(0,6,0),Color("2e3937"))
				for j in [-2,0,2]:
					_box(st,Vector3(.52,.52,5.6),at+Vector3(j,6,0),GREEN if state else MARK)
			portals = _port_mesh(st)
			var concrete := StandardMaterial3D.new()
			concrete.vertex_color_use_as_albedo = true
			concrete.vertex_color_is_srgb = true
			portals.material_override = concrete
	if tunnel_view: tunnel_view.visible = bore.moving
	if not bore.moving or tunnel_view: return
	var builder := SurfaceTool.new()
	builder.begin(Mesh.PRIMITIVE_TRIANGLES)
	var length := bore.MOUNTAIN.distance_to(bore.LAKE)
	var mid := Vector3(0,0,length*.5)
	var slate := Color("495566")
	var asphalt := Color("3e434d")
	_box(builder,Vector3(12,.4,length+60),mid-Vector3.UP*.2,asphalt)
	_box(builder,Vector3(12,.4,length+60),mid+Vector3.UP*7,slate)
	for sign_ in [-1,1]:
		_box(builder,Vector3(.5,7,length+60),mid+Vector3(5.75*sign_,3.5,0),Color("7e8b8c"))
		_box(builder,Vector3(.1,.34,length+60),mid+Vector3(5.48*sign_,1.1,0),STRAW)
		_box(builder,Vector3(.17,.04,length+60),mid+Vector3(3.75*sign_,0,0),Color("eee1bb"))
		_box(builder,Vector3(12,8,.4),mid+Vector3(0,3.6,sign_*(length*.5+29)),Color("fff6de"))
	for z in range(-20, int(length)+22,10):
		for side in [-1,1]:
			_box(builder,Vector3(.6,7,.48),Vector3(5.25*side,3.5,z),slate)
			_box(builder,Vector3(1.7,1,.55),Vector3(4.52*side,6.1,z),slate)
			_box(builder,Vector3(.18,.03,3),Vector3(2*side,0,z),STRAW)
			_box(builder,Vector3(.22,.42,.58),Vector3(4.91*side,1.12,z),AMBER)
		_box(builder,Vector3(10,.35,.55),Vector3(0,6.58,z),slate)
		_box(builder,Vector3(3,.15,.64),Vector3(0,6.36,z),Color("fff0b5"))
	tunnel_view = _port_mesh(builder)
	tunnel_view.position = Vector3(bore.MOUNTAIN.x,bore.HEIGHT,bore.MOUNTAIN.y)
	tunnel_view.rotation.y = atan2(bore.LAKE.x-bore.MOUNTAIN.x,bore.LAKE.y-bore.MOUNTAIN.y)
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/tunnel.gdshader")
	tunnel_view.material_override = mat
