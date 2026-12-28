class_name Catalogue extends Control
## The order book on the hangar's desk: an open book on a table, whose sheets bend as they are turned. It is drawn in a
## little world of its own at the full size of the screen, while the big one stands still. Ordering ticks the box at the
## foot of the page with a pencil nobody holds. Which page is what stands in data/catalogue.json: the Wildter, the
## contents (a tap on a name opens the book there), a page for each of the fifty, and what WILDTER sells besides.
signal ordered(id: String)
signal fetched(id: String)
const WHEN := 1.65 ## seconds a sheet takes
const BOX := Vector2(.5183, .950); const BOX_CAR := Vector2(.8733, .8401) ## the box of the order, on the first page and on the others
const CONTENTS := 1 ## the opening with the names
static var BOOK := {}; static var SPREADS := 6
const HIGH := 1.44; const FOV := 26.0
const TICK := [[-.62, -.05], [-.44, .10], [-.28, .30], [-.14, .52], [-.04, .70], [.06, .58], [.17, .28], [.31, -.10], [.48, -.50], [.68, -.90], [.90, -1.30], [1.12, -1.64], [1.34, -1.94], [1.54, -2.16], [1.70, -2.32], [1.82, -2.42]] ## in half boxes
var game: Game; var hud: Hud
var view := SubViewport.new(); var pic := TextureRect.new(); var veil := ColorRect.new(); var eye := Camera3D.new(); var buys: Array[Button] = []; var quit_: Button; var names: Button; var purse: Label
var left := MeshInstance3D.new(); var right := MeshInstance3D.new(); var sheet := MeshInstance3D.new(); var pencil := MeshInstance3D.new(); var shade := MeshInstance3D.new(); var desk := MeshInstance3D.new()
var spread := 0; var turn := 0.0; var way := 0; var goal := 0.0; var pace := 0.0; var held := false; var clock := 0.0
var pages := {}; var drag := Vector2.INF; var last := 0.0; var rush := 0.0; var idle := 0.0; var leap := 1; var pick := 0 ## how many openings are turned at once; the page a controller means
var side := 0; var want := "" ## the page being signed, and for what
var sign_ := -1.0 ## seconds since "take it" was said
var tip := Vector3.ZERO; var axis := Vector3.ZERO; var near := 0.0
var busy := false; var _made := false

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; pic.visible = false; mouse_filter = MOUSE_FILTER_STOP; set_process(false)
	view.own_world_3d = true; view.msaa_3d = Viewport.MSAA_4X; view.render_target_update_mode = SubViewport.UPDATE_DISABLED; view.gui_disable_input = true; view.anisotropic_filtering_level = Viewport.ANISOTROPY_16X; add_child(view)
	pic.texture = view.get_texture(); pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; veil.color = Color(.02, .015, .01, 1)
	for c: Control in [pic, veil]: c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	if BOOK.is_empty(): BOOK = JSON.parse_string(FileAccess.get_file_as_string("res://data/catalogue.json")); SPREADS = BOOK.pages.size() / 2
	for i in 2: buys.append(Ui.button("Al", take.bind(i), true, "check", 28, Vector2(150, 64)))
	quit_ = Ui.button("", close, false, "back", 30, Vector2(66, 62), true); names = Ui.button("İçindekiler", func() -> void: _open_at(CONTENTS), false, "list", 24, Vector2(150, 62), true); purse = Ui.label("", 26); purse.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; purse.mouse_filter = MOUSE_FILTER_IGNORE
	for b: Control in [buys[0], buys[1], quit_, names, purse]: add_child(b); b.focus_mode = FOCUS_NONE
	resized.connect(_fit)

## The table, the book and the pencil are only built when somebody first opens the book.
func _make() -> void:
	_made = true; var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color("17100a"); e.tonemap_mode = Environment.TONE_MAPPER_LINEAR; eye.environment = e; eye.fov = FOV; eye.near = .05; eye.far = 12; view.add_child(eye); eye.make_current()
	var q := QuadMesh.new(); q.size = Vector2(3.6 * 3, 1.52 * 3); desk.mesh = q; var wood := _mat("desk"); desk.material_override = wood; view.add_child(desk)
	var grid := _grid(56, 24)
	for m: MeshInstance3D in [left, right, sheet]: m.mesh = grid; m.material_override = _mat("page"); m.custom_aabb = AABB(Vector3(-1.2, -.8, -.1), Vector3(2.4, 1.6, 1.3)); view.add_child(m)
	var ink := PackedVector2Array(); for p in TICK: ink.append(Vector2(p[0] * .0122, p[1] * .0098 * 1.25))
	for m: MeshInstance3D in [left, right, sheet]: m.material_override.set_shader_parameter("ink", ink)
	left.material_override.set_shader_parameter("turn", 1.0)
	for r in [[left, .003], [right, .003], [sheet, .0065]]: r[0].material_override.set_shader_parameter("base", r[1])
	pencil.mesh = _pencil(); pencil.material_override = _mat("pencil"); view.add_child(pencil); q = QuadMesh.new(); q.size = Vector2(4, 2); shade.mesh = q; shade.position.z = .009; shade.material_override = _mat("pencil_shade"); view.add_child(shade)
static func _mat(name_: String) -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % name_); return m
static func _grid(nx: int, ny: int) -> ArrayMesh:
	var v := PackedVector3Array(); var u := PackedVector2Array(); var t := PackedInt32Array(); var w := nx + 1
	for y in ny + 1: for x in w: v.append(Vector3(float(x) / nx, .5 - float(y) / ny, 0)); u.append(Vector2(float(x) / nx, float(y) / ny))
	for y in ny: for x in nx: var i := y * w + x; t.append_array([i, i + 1, i + w, i + 1, i + w + 1, i + w])
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_TEX_UV] = u; a[Mesh.ARRAY_INDEX] = t; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
## Its point is at the origin and it runs up y. The knife's cone cuts the hexagon, which leaves the scallops.
static func _pencil() -> ArrayMesh:
	const N := 72; const R := .0150; const LONG := .54; var ys := PackedFloat32Array([0, .0008, .003, .008, .0165, .0166]); for i in 26: ys.append(.0167 + (.076 - .0167) * (i + 1) / 26.0)
	ys.append_array([.12, .3, LONG - .003, LONG - .0012, LONG, LONG]); var v := PackedVector3Array(); var n := PackedVector3Array(); var c := PackedColorArray(); var t := PackedInt32Array()
	for j in ys.size(): for i in N + 1:
		var a := i * TAU / N; var y := ys[j]; var hex := R / cos(fposmod(a, TAU / 6) - TAU / 12); var cone := .0009 + y * .245; var r := minf(hex, cone); var shaved := cone < hex; var ny := -.24 if shaved else 0.0
		if y > LONG - .002: r = hex - (y - LONG + .003) * .5
		if j == ys.size() - 1: r = 0
		var mid := floorf(a / (TAU / 6)) * TAU / 6 + TAU / 12; var rim := absf(fposmod(a, TAU / 6) - TAU / 12) / (TAU / 12); var b := a if shaved else lerp_angle(mid, a, smoothstep(.55, 1.0, rim))
		v.append(Vector3(cos(a) * r, y, sin(a) * r)); n.append(Vector3(0, 1, 0) if j >= ys.size() - 1 else Vector3(cos(b), ny, sin(b)).normalized()); c.append(Color(1.0 if y < .0166 or j >= ys.size() - 1 and r < R * .2 else 0.0, 1.0 if shaved and y >= .0166 or y >= LONG - .0005 else 0.0, 0))
	for j in ys.size() - 1: for i in N: var k := j * (N + 1) + i; t.append_array([k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1])
	var a_ := []; a_.resize(Mesh.ARRAY_MAX); a_[Mesh.ARRAY_VERTEX] = v; a_[Mesh.ARRAY_NORMAL] = n; a_[Mesh.ARRAY_COLOR] = c; a_[Mesh.ARRAY_INDEX] = t; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a_); return m

func _fit() -> void:
	var s := size; var rim := maxf(28, (hud.map.position.x if hud else 28.0)); quit_.position = Vector2(rim, 26); names.position = Vector2(rim + 78, 26); purse.size = Vector2(260, 40); purse.position = Vector2(s.x - rim - 260, 36)
	for i in 2: buys[i].position = Vector2(s.x - buys[i].size.x - rim if i else rim, s.y - buys[i].size.y - 26)
	if visible: view.size = Vector2i(get_tree().root.size) # every pixel of the screen, whatever the layout is scaled by

func open() -> void:
	if visible or game.frozen: return
	if not _made: _make()
	hud.visible = false; game.frozen = true; game.aloud = true; visible = true; busy = true; veil.color.a = 0; pic.visible = false; _bare(); mouse_filter = MOUSE_FILTER_STOP
	spread = 0; way = 0; sign_ = -1; near = 0; idle = 0; clock = 0; _want(); ResourceLoader.load_threaded_request("res://catalogue/desk.webp")
	var t := create_tween(); t.tween_property(veil, "color:a", 1.0, .32); await t.finished
	if not is_inside_tree() or not visible: return
	desk.material_override.set_shader_parameter("wood", ResourceLoader.load_threaded_get("res://catalogue/desk.webp")); get_viewport().disable_3d = true; _fit(); _lay(); _rest(0); view.render_target_update_mode = SubViewport.UPDATE_ALWAYS; pic.visible = true; set_process(true); game.sound.ui("book", .8)
	busy = false; _buttons(); near = -.10; var o := create_tween().set_parallel(); o.tween_property(veil, "color:a", 0.0, .55); o.tween_property(self, "near", 0.0, 1.5).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _bare() -> void: for b: Control in [buys[0], buys[1], quit_, names, purse]: b.visible = false
func close(then := Callable()) -> void:
	if busy or not visible: return
	busy = true; _bare(); var t := create_tween(); t.tween_property(veil, "color:a", 1.0, .35); await t.finished
	set_process(false); view.render_target_update_mode = SubViewport.UPDATE_DISABLED; _drop(); pages.clear(); for m: MeshInstance3D in [left, right, sheet]: for k in ["front", "back"]: m.material_override.set_shader_parameter(k, null)
	desk.material_override.set_shader_parameter("wood", null); view.size = Vector2i(2, 2); pic.visible = false; get_viewport().disable_3d = false; game.frozen = false; game.aloud = false; hud.visible = true; hud.let_go(); busy = false
	if then.is_valid(): then.call()
	mouse_filter = MOUSE_FILTER_IGNORE; var o := create_tween(); o.tween_property(veil, "color:a", 0.0, .4); await o.finished
	if not pic.visible: visible = false

## A page as it is printed, read off the main thread. The game carries the pictures as they were made (`keep` in
## their import): written out again by the engine they are four times the size and not one pixel better.
class Leaf:
	var job := -1; var pic: Texture2D
	func read(path: String) -> void: var o := Image.new(); o.load_webp_from_buffer(FileAccess.get_file_as_bytes(path)); o.generate_mipmaps(); pic = ImageTexture.create_from_image(o)
	func done() -> Texture2D:
		if job >= 0: WorkerThreadPool.wait_for_task_completion(job); job = -1
		return pic

## The sheets at hand: this opening and the ones beside it. The rest of the book stays on the disk.
func _want() -> void:
	var there := spread + way * leap; var keep := range(maxi(0, spread * 2 - 2), mini(SPREADS * 2, spread * 2 + 4)) + [there * 2, there * 2 + 1]
	for i: int in keep: if not pages.has(i): var l := Leaf.new(); l.job = WorkerThreadPool.add_task(l.read.bind(_path(i))); pages[i] = l
	for i: int in pages.keys():
		if i in keep: continue
		pages[i].done(); pages.erase(i)
func _drop() -> void: for l: Leaf in pages.values(): l.done()
func _exit_tree() -> void: _drop()
static func _path(i: int) -> String: return "res://catalogue/%s.webp" % BOOK.pages[i]
## The vehicle a page sells, if any.
static func who(i: int) -> String: return "" if i < 0 or i >= SPREADS * 2 else Cars.FIRST if i == 0 else BOOK.pages[i].trim_prefix("car_") if BOOK.pages[i].begins_with("car_") else ""
static func place_of(id: String) -> int: return 0 if id == Cars.FIRST else BOOK.pages.find("car_" + id)
static func _box(i: int) -> Vector2: return BOX if i == 0 else BOX_CAR
func _has(id: String) -> bool: return id != "" and game.camp.hangar.has(id)
func _page(i: int) -> Texture2D:
	if i < 0 or i >= SPREADS * 2: return null
	if not pages.has(i): pages[i] = Leaf.new(); pages[i].read(_path(i))
	return pages[i].done()
## One side of a sheet: its picture, and the tick if that one is theirs.
func _face(m: MeshInstance3D, face: String, i: int) -> void:
	var s: ShaderMaterial = m.material_override; var b := _box(i); s.set_shader_parameter(face, _page(i)); s.set_shader_parameter("drawn_" + face, 15.0 if _has(who(i)) else 0.0); s.set_shader_parameter("box_" + face, Vector2(b.x, b.y * 1.25))
## Which page lies where. With a sheet in the air the one under it shows already.
func _lay() -> void:
	var l := spread * 2; var r := spread * 2 + 1; sheet.visible = way != 0
	var there := (spread + way * leap) * 2
	if way > 0: r = there + 1; _face(sheet, "front", spread * 2 + 1); _face(sheet, "back", there)
	if way < 0: l = there; _face(sheet, "front", there + 1); _face(sheet, "back", spread * 2)
	_face(left, "back", l); _face(right, "front", r)

## `far`: that many openings at once, as a thumb takes a stack of sheets.
func _start(d: int, by_hand := false, far := 1) -> bool:
	if busy or sign_ >= 0 or way != 0 or spread + d * far < 0 or spread + d * far >= SPREADS: return false
	leap = far; way = d
	if far > 1: _want()
	turn = 0.0 if d > 0 else 1.0; pace = turn; goal = -1.0 if by_hand else 1.0 if d > 0 else 0.0; clock = 0; held = by_hand; idle = -1e9; _lay(); _buttons()
	if not by_hand: game.sound.ui("page%d" % (randi() % 3), .85, randf_range(.95, 1.04))
	return true
func _open_at(s: int) -> void: if s != spread: _start(signi(s - spread), false, absi(s - spread))
func _land() -> void:
	var there := goal == (1.0 if way > 0 else 0.0)
	if there: spread += way * leap; pick = 0
	way = 0; leap = 1; held = false; rush = 0; _want(); _lay(); _buttons()
## What can be done about the vehicle on a page: [words of the button, may it be pressed], or nothing.
func offer(id: String) -> Array:
	if id == "": return []
	var f := game.freight; var price: int = Cars.of(id).get("price", 0)
	if not _has(id): return ["%s eksik" % Freight.lira(price - f.money), false] if f.money < price else ["Önce yükü teslim et", false] if f.logs else ["Al · " + Freight.lira(price) if price else "Al", true]
	var b := Hangar.BAY; if id == game.truck.id and game.truck.global_position.distance_to(game.camp.hangar.at(b.x, 0, b.y)) <= 9: return []
	return ["Önce yükü teslim et", false] if f.logs else ["Hangara getir", true]
func _buttons() -> void:
	var here := way == 0 and sign_ < 0 and not busy; quit_.visible = sign_ < 0 and not busy; names.visible = here and spread != CONTENTS; purse.visible = not busy; purse.text = Freight.lira(game.freight.money)
	for i in 2:
		var o := offer(who(spread * 2 + i)) if here else []; var b := buys[i]
		if o.is_empty(): b.visible = false; continue
		b.text = o[0]; b.disabled = not o[1]; b.size = Vector2.ZERO; var full := 1.0 if o[1] else .5
		if b.visible: b.modulate.a = full; _fit(); continue
		b.modulate.a = 0; b.visible = true; _fit(); b.pivot_offset = b.size * .5; b.scale = Vector2(.8, .8); var t := create_tween().set_parallel(); t.tween_property(b, "modulate:a", full, .2); t.tween_property(b, "scale", Vector2.ONE, .42).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
func _open_to(i: int) -> bool: var o := offer(who(spread * 2 + i)); return not o.is_empty() and o[1]

## Orders the vehicle on that page, or has it brought round if it is theirs already. Without a page: the one a
## controller means, or the other if nothing can be done about that.
func take(i := -1) -> void:
	if busy or way != 0 or sign_ >= 0: return
	if i < 0: i = pick if _open_to(pick) else 1 - pick
	if not _open_to(i): return
	var id := who(spread * 2 + i); _ready_model(id)
	if _has(id): close(func() -> void: fetched.emit(id)); return
	side = i; want = id; sign_ = 0; _buttons()
## Up or down on a controller: the other of two that can be had.
func other() -> void:
	if _open_to(0) and _open_to(1): pick = 1 - pick; var b := buys[pick]; b.pivot_offset = b.size * .5; var t := create_tween(); t.tween_property(b, "scale", Vector2(1.12, 1.12), .09); t.tween_property(b, "scale", Vector2.ONE, .3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
## Its model is read from the disk while the pencil writes.
static func _ready_model(id: String) -> void: if id != Cars.FIRST: ResourceLoader.load_threaded_request("res://world/cars/%s.res" % id)

func _spot(u: float, v: float, page := 0) -> Vector3: return Vector3(-.0035 + u * .9735 if page else -.0035 - (1 - u) * .9665, lerpf(.6125, -.6075, v), .004) ## a point of the left page, or of the right one
func _here(p: Vector2) -> Vector3: # the point of a page under a finger: u, v, and which page
	var w := eye.project_position(p / size * Vector2(view.size), eye.position.z - .004); return Vector3((w.x + .0035) / .9735, (.6125 - w.y) / 1.22, 1) if w.x > -.0035 else Vector3(1 + (w.x + .0035) / .9665, (.6125 - w.y) / 1.22, 0)
func _mark(k: float) -> Vector3: # where the pencil's point is, k points into the tick
	var i := mini(int(k), TICK.size() - 2); var a: Array = TICK[i]; var b: Array = TICK[i + 1]; var f := k - i; var c := _box(spread * 2 + side); return _spot(c.x + lerpf(a[0], b[0], f) * .0122, c.y + lerpf(a[1], b[1], f) * .0098, side)
const LIE := Vector3(1.150, .205, .0165); const LIE_WAY := Vector3(-.10, -.995, 0) ## on the table, right of the book, its point away from the reader
const HOLD := Vector3(.56, -.46, .69) ## as a right hand would lean it
func _rest(_t: float) -> void: tip = LIE; axis = LIE_WAY.normalized(); _pose()
func _pose() -> void:
	var y := axis.normalized(); var x := y.cross(Vector3(0, 0, 1)).normalized() if absf(y.z) < .99 else Vector3.RIGHT; var z := x.cross(y); pencil.transform = Transform3D(Basis(x, y, z) * Basis(Vector3.UP, PI / 6 - PI / 2), tip); var end := tip + y * .54
	var m: ShaderMaterial = shade.material_override; m.set_shader_parameter("a_", Vector4(tip.x, tip.y, maxf(0, tip.z - .010), .003)); m.set_shader_parameter("b_", Vector4(end.x, end.y, maxf(0, end.z - .010), .0145))

func _ink(k: float) -> void: (right if side else left).material_override.set_shader_parameter("drawn_front" if side else "drawn_back", k)
## Pencil up, over, the tick, and back again; the picture leans in to watch.
func _sign(dt: float) -> void:
	const COME := .95; const DRAW := .50; const STAY := .34; const BACK := .95; var was := sign_; sign_ += dt; var t := sign_; var from := _mark(0)
	near = smoothstep(0, 1.05, t) * (1 - smoothstep(COME + DRAW + STAY + .2, COME + DRAW + STAY + 1.5, t))
	if t < COME:
		var k := smoothstep(0, 1, t / COME); var lift := sin(PI * minf(1, k * 1.02)) * .30; tip = LIE.lerp(from, k) + Vector3(0, lift * .15, lift + .02 * sin(PI * k)); axis = LIE_WAY.slerp(HOLD.normalized(), smoothstep(.0, .85, k))
	elif t < COME + DRAW: # down firmly, then a flick
		var u := (t - COME) / DRAW; var k := 4.0 * smoothstep(0, 1, u / .34) if u < .34 else 4.0 + 11.0 * (1 - pow(1 - (u - .34) / .66, 1.7)); tip = _mark(k); axis = (HOLD + Vector3(.05 * sin(k * .5), .04 * k / 15, 0)).normalized(); _ink(k)
		if was < COME: game.sound.ui("pencil", .9)
	else:
		if was < COME + DRAW:
			_ink(15.0); game.freight.money -= int(Cars.of(want).get("price", 0)); game.camp.hangar.own(want); purse.text = Freight.lira(game.freight.money); game.sound.cheer(); if game.kick.amount > 0: Input.vibrate_handheld(24, .4)
		var k := smoothstep(0, 1, (t - COME - DRAW - STAY) / BACK); var up := smoothstep(0, STAY, t - COME - DRAW) * .05; var lift := sin(PI * k) * .26; tip = (_mark(15) + Vector3(.02, .01, 1) * up).lerp(LIE, k) + Vector3(0, 0, lift); axis = HOLD.normalized().slerp(LIE_WAY.normalized(), smoothstep(.15, 1, k))
		var put := COME + DRAW + STAY + BACK; if was < put and t >= put: game.sound.ui("pencil_down", .7)
		if t > put + .75: sign_ = 1e6; close(func() -> void: ordered.emit(want)); set_process(true)
	_pose()

## The bend of page.gdshader at one point: how far out its edge is, and how high.
func _edge() -> Vector2:
	var air := sin(PI * turn); var lead := air * (lerpf(.72, -.34, smoothstep(.3, .92, turn)) if way > 0 else lerpf(.34, -.72, smoothstep(.08, .7, turn))); var p := Vector2.ZERO
	for i in 24: var a := PI * smoothstep(0, 1, clampf(turn + lead * ((i + .5) / 24 - .46), 0, 1)); p += Vector2(cos(a), sin(a)) / 24
	return p

func _process(dt: float) -> void:
	dt = minf(dt, .05); idle += dt; var peek := 0.0
	if way != 0:
		var was := turn
		if held: turn = lerpf(turn, goal if goal >= 0 else turn, 1 - exp(-dt * 16))
		else:
			clock += dt; var k := clampf(clock / WHEN, 0, 1); var x := clampf(k, 0, 1); var e := x * x * x * (x * (x * 6 - 15) + 10); var g := lerpf(e, 1 - pow(1 - x, 2.2) * (1 + 1.2 * x), .25); turn = lerpf(pace, goal, g)
			if k >= 1: turn = goal; _land(); was = turn
		rush = lerpf(rush, absf(turn - was) / maxf(dt, .001), 1 - exp(-dt * 12))
	elif sign_ < 0 and spread == 0 and idle > 2.6: # the corner stirs now and then, for whoever has not turned a page yet
		var u := fmod(idle - 2.6, 5.2) / 1.5; if u < 1: peek = sin(PI * u) * (.6 + .4 * sin(PI * u)) * .085
	var m: ShaderMaterial = sheet.material_override
	if way != 0 or peek > 0:
		if way == 0 and not sheet.visible: _face(sheet, "front", 1); _face(sheet, "back", 2); _face(right, "front", 3); sheet.visible = true
		var keep := way; if way == 0: way = 1; turn = peek
		m.set_shader_parameter("turn", turn); m.set_shader_parameter("way", float(way)); m.set_shader_parameter("haste", minf(1.1, rush * .75)); var p := _edge(); way = keep; var air := sin(PI * turn)
		right.material_override.set_shader_parameter("cast_", Vector4(p.x + p.y * .55, .04 + p.y * .42, .50 * sqrt(maxf(0, air)) + .10 * float(turn < .5), 1)); left.material_override.set_shader_parameter("cast_", Vector4(-p.x + .04, .05 + p.y * .5, .46 * smoothstep(.5, .95, turn) * (1 - .3 * p.y), 0))
	elif sheet.visible: _lay()
	if way == 0 and peek == 0: for s: MeshInstance3D in [left, right]: s.material_override.set_shader_parameter("cast_", Vector4(2, .1, 0, 0))
	if sign_ >= 0 and sign_ < 1e5: _sign(dt)
	_look()

## Straight down, breathing a little; closer over the box while it is ticked. Narrow screens stand further back.
func _look() -> void:
	var s := Vector2(view.size); var tall := maxf(HIGH, 2.16 / maxf(.2, s.x / maxf(1, s.y))); var c := Time.get_ticks_msec() * .001; var drift := Vector2(sin(c * .31), cos(c * .23)) * .006; var at := _box(spread * 2 + side); var box := _spot(at.x, at.y, side); var k := maxf(0, near)
	var h := lerpf(tall, .56, k) * (1 - minf(0, near) * .9); var to := Vector3(drift.x, drift.y, 0).lerp(Vector3(box.x + (.02 if side else .10), box.y + .06, 0), k); eye.position = to + Vector3(0, 0, h * .5 / tan(deg_to_rad(FOV * .5))); eye.rotation = Vector3(drift.y * .4, -drift.x * .4, 0)

## Fingers: a tap on a page turns it, a drag takes the sheet along.
func _side(x: float) -> int: return 1 if x > size.x * .5 else -1
func _gui_input(e: InputEvent) -> void:
	accept_event(); if busy or sign_ >= 0: return
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed: drag = e.position; last = e.position.x
		elif drag != Vector2.INF:
			if held:
				var far := turn if way > 0 else 1 - turn; var fast := rush > .9; var on := far > .42 or fast and far > .06; held = false; pace = turn; clock = 0; goal = (1.0 if way > 0 else 0.0) if on else (0.0 if way > 0 else 1.0); clock = WHEN * .22; pace = _back(turn, goal, clock / WHEN); game.sound.ui("page%d" % (randi() % 3), .7, 1.15)
			elif e.position.distance_to(drag) < 22: _tap(e.position)
			drag = Vector2.INF
	elif e is InputEventMouseMotion and drag != Vector2.INF:
		var d: float = e.position.x - drag.x
		if way == 0 and absf(d) > 18: _start(-1 if d > 0 else 1, true)
		if held: var wide := size.x * .5; goal = clampf(-d / wide, 0, 1) if way > 0 else 1 - clampf(d / wide, 0, 1)
	elif e is InputEventMouseButton and e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_DOWN, MOUSE_BUTTON_WHEEL_UP]: _go(1 if e.button_index == MOUSE_BUTTON_WHEEL_DOWN else -1)
func _back(now: float, to: float, x: float) -> float: # the start that has the running curve pass through `now` at x
	var e := x * x * x * (x * (x * 6 - 15) + 10); var g := lerpf(e, 1 - pow(1 - x, 2.2) * (1 + 1.2 * x), .25); return (now - to * g) / (1 - g)
func _go(d: int) -> void: _start(d)
func _tap(p: Vector2) -> void:
	var at := _here(p); var i := spread * 2 + int(at.z)
	if who(i) != "" and not _has(who(i)) and Vector2(at.x - _box(i).x + .02, (at.y - _box(i).y) * 1.25).length() < .085: take(int(at.z)); return
	for r in BOOK.index: # a name in the contents
		if int(r[0]) == i and at.x > r[1] and at.x < r[3] and at.y > r[2] and at.y < r[4]: _open_at(int(r[5]) / 2); return
	_go(_side(p.x))
func _unhandled_key_input(e: InputEvent) -> void:
	if not visible or not e.is_pressed() or e.is_echo(): return
	if e.is_action("ui_cancel"): close()
	elif e.is_action("ui_right"): _go(1)
	elif e.is_action("ui_left"): _go(-1)
	elif e.is_action("ui_home"): _open_at(CONTENTS)
	elif e.is_action("ui_up") or e.is_action("ui_down"): other()
	elif e.is_action("ui_accept"): take()
	else: return
	get_viewport().set_input_as_handled()
func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close()
