class_name BigMap extends Control
## The whole valley, north up (src/client/map.ts): drag and pinch to look round, tap to put a mark down and the
## drive to it is drawn along the roads. Ground, roads and signs share one transform, so nothing can slide.
const PINK := Color("ff4fa3")
const FILL := {pin = "e8503f", truck = "3d4a3a", camp = "5d7a48", tent = "7f9a68", fire = "e2762f", water = "3f82b5", wood = "8a6340", job = "ff4fa3", offer = "f2a24a", depot = "8f7a55", shop = "8a5fb0", fuel = "b5452f", sale = "cfae5a", home = "4f8d4a", goal = "f2a24a"}
const PIC := {truck = "truck", camp = "camp", tent = "tent", fire = "warmth", water = "water", wood = "wood", job = "log", offer = "log", depot = "log", shop = "shop", fuel = "fuel", sale = "coin", home = "home"}
const FROM := {water = .8, wood = 1.3, tent = .4, fire = .4, depot = .6, shop = .6, sale = .4}
const MOST := 5.0
var game: Game; var hud: Hud; var ground := Control.new(); var signs := Control.new(); var tools: Array[Button] = []; var foot := Label.new(); var clear: Button
var tex: Texture2D = load("res://textures/ui/ground.webp"); var at := Vector2.ZERO; var zoom := 1.0; var goal := 1.0; var fingers := {}; var moved := 0.0; var since := 0; var way := {}; var roads := []; var held_mouse := false

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; clip_contents = true; mouse_filter = MOUSE_FILTER_STOP
	for r in World.t.roads:
		var l := PackedVector2Array(); for i in range(0, r.x.size(), 2): l.append(Vector2(-r.x[i], -r.z[i]))
		l.append(Vector2(-r.x[-1], -r.z[-1])); roads.append([l, 8.0 if r.kind == "asphalt" else 6.0 if r.kind == "cobble" else 4.5, Color("e39a3c") if r.kind == "asphalt" else Color("d8cba6") if r.kind == "cobble" else Color("c9b88c"), 2.6 if r.kind == "asphalt" else 1.7])
	for c in [ground, signs]: c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	ground.draw.connect(_ground); signs.draw.connect(_signs)
	for t in [["close", close], ["plus", _step.bind(1.7)], ["minus", _step.bind(1 / 1.7)], ["centre", func() -> void: at = _me(); goal = maxf(1.4, goal); _hold()]]: var b := Ui.button("", t[1], false, t[0], 30, Vector2(64, 60), true); b.add_theme_stylebox_override("normal", Ui.box(Color("20251ae0"), 14)); b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; tools.append(b); add_child(b)
	foot = Ui.label("", 23); foot.add_theme_stylebox_override("normal", _pad()); add_child(foot); clear = Ui.button("İşareti kaldır", _mark.bind(Vector3.INF), false, "", 22, Vector2(200, 56)); add_child(clear); resized.connect(_place)

func _pad() -> StyleBoxFlat: var b := Ui.box(Color("20251ae0"), 12, Ui.EDGE, 0); b.content_margin_left = 20; b.content_margin_right = 20; b.content_margin_top = 11; b.content_margin_bottom = 11; return b
func _place() -> void:
	var l := maxf(20, hud.map.position.x); var r: float = hud.pads.pause.position.x + hud.pads.pause.size.x; tools[0].position = Vector2(r - 64, 18)
	for i in 3: tools[i + 1].position = Vector2(r - 64, size.y * .5 - 100 + i * 70)
	foot.reset_size(); foot.position = Vector2(l, size.y - 76); clear.reset_size(); clear.position = Vector2(l + foot.size.x + 14, size.y - 77)

func _me() -> Vector2: return Vector2(-game.focus.x, -game.focus.z)
func _least() -> float: return minf(size.x, size.y) / (World.HALF * 2) * .98
func on_screen(p: Vector2) -> Vector2: return size * .5 + (p - at) * zoom
func on_map(s: Vector2) -> Vector2: return at + (s - size * .5) / zoom
func _hold() -> void:
	var a := (Vector2(World.HALF, World.HALF) - size * .5 / zoom * .6).max(Vector2.ZERO); at = at.clamp(-a, a); ground.queue_redraw(); signs.queue_redraw()
func _zoom(k: float, about: Vector2) -> void: var was := on_map(about); zoom = clampf(k, _least(), MOST); at += was - on_map(about); _hold()
func _step(k: float) -> void: goal = clampf(goal * k, _least(), MOST)

func open() -> void:
	if visible or game.frozen: return
	since = Time.get_ticks_msec(); visible = true; hud.visible = false; game.frozen = true; get_viewport().disable_3d = true; fingers.clear(); at = _me(); zoom = maxf(_least(), 1.1); goal = zoom; _guide(); _hold()
func close() -> void: visible = false; hud.visible = true; hud.let_go(); game.frozen = false; get_viewport().disable_3d = false
func _guide() -> void:
	var to := game.goal(); var own := game.mark != Vector3.INF; way = Route.net().route(game.focus, to) if to != Vector3.INF else {}; foot.text = "%s %s yol" % ["İşaretin" if own else game.freight.target().get("name", "Göreve"), Route.metres(way.length)] if way else "Bir yere dokun, yol çizilsin"; clear.visible = own; _place()
func _mark(p: Vector3) -> void: game.mark = p; _guide(); signs.queue_redraw(); ground.queue_redraw()

func _process(_dt: float) -> void:
	if visible and absf(goal / zoom - 1) > .002: _zoom(zoom * pow(goal / zoom, .28), size * .5)

func list() -> Array:
	var c := game.camp; var out := []
	for f in c.taps: out.append(["water", f.x, f.z])
	for f in c.racks: out.append(["wood", f.x, f.z])
	for f in c.tents: if not f.fixed: out.append(["tent", f.x, f.z])
	for f in c.fires: if f.lit: out.append(["fire", f.x, f.z])
	if game.camp.campsite.at: var own_ := game.camp.campsite.at; out.append(["camp", own_.x, own_.z])
	for q in hud.camp_list(): out.append(["camp", q.x, q.y])
	for f in c.shops: out.append(["shop", f.x, f.z])
	for f in c.fuel.pumps: out.append(["fuel", f.at.x, f.at.z])
	for p in game.plots.list: out.append(["home" if p.owned else "sale", p.x, p.z])
	var j := game.freight.target(); for d in World.t.depots: if d != j: out.append(["depot", d.x, d.z])
	if j: out.append(["job", j.x, j.z])
	else: for y in game.freight.offers.map(func(o: Dictionary) -> Dictionary: return o.from): if not out.any(func(m: Array) -> bool: return m[0] == "offer" and m[1] == y.x): out.append(["offer", y.x, y.z])
	if game.walker: var p := game.truck.global_position; out.append(["truck", p.x, p.z])
	if game.guide != Vector3.INF: out.append(["goal", game.guide.x, game.guide.z])
	if game.mark != Vector3.INF: out.append(["pin", game.mark.x, game.mark.z])
	return out

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN] and e.pressed: _zoom(zoom * (1.16 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 1 / 1.16), e.position); goal = zoom; return
	if e is InputEventScreenTouch:
		accept_event()
		if e.pressed:
			if Time.get_ticks_msec() - since < 150: return # the touch that opened it
			fingers[e.index] = e.position; moved = 0.0 if fingers.size() == 1 else 99.0; goal = zoom
		elif fingers.erase(e.index) and fingers.is_empty() and moved <= 9 and not e.canceled: _tap(e.position)
	elif e is InputEventScreenDrag and fingers.has(e.index):
		accept_event(); var was: Vector2 = fingers[e.index]; fingers[e.index] = e.position
		if fingers.size() == 1:
			moved += was.distance_to(e.position)
			if moved > 9: at -= (e.position - was) / zoom; _hold()
		else:
			var o: Vector2 = fingers.values().filter(func(p: Vector2) -> bool: return p != e.position)[0] if fingers.values().any(func(p: Vector2) -> bool: return p != e.position) else e.position; var mid := on_map((was + o) * .5)
			zoom = clampf(zoom * maxf(1, e.position.distance_to(o)) / maxf(1, was.distance_to(o)), _least(), MOST); goal = zoom; at += mid - on_map((e.position + o) * .5); _hold()

func _tap(p: Vector2) -> void:
	if game.mark != Vector3.INF and on_screen(Vector2(-game.mark.x, -game.mark.z)).distance_to(p + Vector2(0, 16)) < 34: _mark(Vector3.INF); return
	var q := -on_map(p); var near := 30.0 # a tap on a sign means that place
	for m in list(): if zoom > .5 and zoom >= FROM.get(m[0], 0.0) and not m[0] in ["pin", "truck"]: var d := on_screen(Vector2(-m[1], -m[2])).distance_to(p); if d < near: near = d; q = Vector2(m[1], m[2])
	q = q.clamp(Vector2.ONE * (6 - World.HALF), Vector2.ONE * (World.HALF - 6)); _mark(Vector3(q.x, World.height(q.x, q.y), q.y))

func _unhandled_key_input(e: InputEvent) -> void:
	if visible and e.is_pressed() and (e.is_action_pressed("ui_cancel") or e.physical_keycode == KEY_M): close(); get_viewport().set_input_as_handled()
func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close.call_deferred()

func _ground() -> void:
	ground.draw_rect(Rect2(Vector2.ZERO, size), Color("46503a")); ground.draw_set_transform(size * .5 - at * zoom, 0, Vector2(zoom, zoom)); var h := World.HALF; ground.draw_texture_rect(tex, Rect2(-h, -h, h * 2, h * 2), false)
	var seen := Rect2(on_map(Vector2.ZERO), size / zoom).grow(20)
	for pass_ in 2: for r in roads: if seen.intersects(_bounds(r)): var w: float = maxf(r[1], r[3] / zoom); ground.draw_polyline(r[0], r[2] if pass_ else Color("33392a"), w if pass_ else w + minf(3, 2 / zoom), true)
	if way: var l := PackedVector2Array(Array(way.points).map(func(p: Vector2) -> Vector2: return -p)); ground.draw_polyline(l, Color("7a1f4a"), 9 / zoom, true); ground.draw_polyline(l, PINK, 5.5 / zoom, true)

func _bounds(r: Array) -> Rect2:
	if r.size() < 5:
		var b := Rect2(r[0][0], Vector2.ZERO)
		for p in r[0]: b = b.expand(p)
		r.append(b)
	return r[4]

## The mark of the mission, on the maps and in the world.
static func lozenge(on: CanvasItem, p: Vector2, r: float, a := 1.0) -> void:
	for k in [[1.3, Color("2a2115")], [1.0, Color("f2a24a")], [.36, Color("2a2115")]]: var u: float = r * k[0]; on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -u), p + Vector2(u, 0), p + Vector2(0, u), p - Vector2(u, 0)]), Color(k[1], a))

static func sign_(on: CanvasItem, kind: String, p: Vector2, r: float) -> void:
	if kind == "pin":
		var c := p - Vector2(0, r * 1.5); var l := PackedVector2Array(); for i in 17: l.append(c + Vector2.from_angle(PI * .85 + i / 16.0 * PI * 1.3) * r * .95)
		l.append(p); on.draw_colored_polygon(l, Color("e8503f")); l.append(l[0]); on.draw_polyline(l, Color.WHITE, r * .2, true); on.draw_circle(c, r * .34, Color.WHITE, true, -1, true); return
	if kind == "goal": lozenge(on, p, r); return
	on.draw_circle(p, r, Color(FILL[kind]), true, -1, true); on.draw_arc(p, r, 0, TAU, 32, Color("f6f1e2"), r * .18, true); on.draw_texture_rect(Ui.icon(PIC[kind], 44, 2.4), Rect2(p - Vector2(r, r) * .66, Vector2(r, r) * 1.32), false, Color("f6f1e2"))

func _signs() -> void:
	for t in World.t.towns: _name(t.name, Vector2(-t.x, -t.z), 25 if zoom > .6 else 20, -22)
	for m in list():
		if zoom < FROM.get(m[0], 0.0): continue
		var p := on_screen(Vector2(-m[1], -m[2])); if Rect2(Vector2.ZERO, size).grow(30).has_point(p): sign_(signs, m[0], p, 12.0 if m[0] in ["water", "wood", "tent"] else 15.0)
	var c := on_screen(_me()); var h := game.yaw if game.walker else game.truck.global_basis.get_euler().y; signs.draw_set_transform(c, -h, Vector2(1.35, 1.35)); var a := PackedVector2Array([Vector2(0, -11), Vector2(8, 8.5), Vector2(0, 4.5), Vector2(-8, 8.5)]); signs.draw_colored_polygon(a, Color.WHITE); a.append(a[0]); signs.draw_polyline(a, Color("1c2219"), 2, true); signs.draw_set_transform(Vector2.ZERO)

func _name(s: String, p: Vector2, px: int, up: float) -> void:
	var q := on_screen(p); if Rect2(Vector2.ZERO, size).grow(80).has_point(q): Ui.write(signs, q + Vector2(0, up), s, px, Color.WHITE, 7)
