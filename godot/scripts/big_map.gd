class_name BigMap extends Control
## The big map (src/client/bigMap.ts): the valley itself from above (overview.gd) under cream pins, the road to the goal
## and the player's arrow. One finger drags, two zoom and turn, a tap puts a mark down and the drive to it is drawn.
const PINK := Color("ff4fa3")
const FILL := {wait = "5b6b8c", stranger = "8a5fa8", pin = "e8503f", truck = "3d4a3a", mate = "b8862e", camp = "5d7a48", tent = "7f9a68", fire = "e2762f", water = "3f82b5", wood = "8a6340", job = "ff4fa3", offer = "f2a24a", depot = "8f7a55", shop = "8a5fb0", fuel = "b5452f", sale = "cfae5a", home = "4f8d4a", goal = "f2a24a", view = "3f8f86", town = "7a5638", lake = "3f82b5"}
const PIC := {stranger = "hand", truck = "truck", mate = "truck", camp = "camp", tent = "tent", fire = "warmth", water = "water", wood = "wood", job = "log", offer = "log", depot = "log", shop = "shop", fuel = "fuel", sale = "coin", home = "home", town = "home", lake = "water", view = "view"}
const CSS := Overview.CSS
## What is called by its name, in the order it gets room on the screen, and from how near.
const NAMED := {goal = ["Görev", 0.0], wait = ["Görev", 0.0], stranger = ["", 0.0], job = ["Teslimat", 0.0], pin = ["", 0.0], truck = ["Araç", 0.0], mate = ["Arkadaşın", 0.0], camp = ["Kamp", 0.0], home = ["Arsam", 0.0], town = ["", 0.0], lake = ["", .3], view = ["", .45], fuel = ["Yakıt", .9], shop = ["Market", 1.4], offer = ["İş", 1.4], depot = ["Kereste", 2.2]}
## Everyday things: a small round sign, only when close enough to walk there.
const NEAR := {sale = .55, fire = 1.1, tent = 1.1, water = 1.6, wood = 4.5}
const R := 23.0
const CREAM := Color("f6eed9")
var game: Game; var hud: Hud; var above: Overview; var signs := Control.new(); var tools: Array[Button] = []; var foot := Label.new(); var clear: Button
var at := Vector2.ZERO; var zoom := 1.0; var turn := 0.0; var goal := 1.0; var goal_turn := NAN; var fly := Vector2.INF; var about := Vector2.INF
var fingers := {}; var moved := 0.0; var since := 0; var stirred := 0; var way := {}; var line := PackedVector3Array(); var spin := false
var pill := StyleBoxFlat.new(); var boxes: Array[Rect2] = []; var body := PackedVector2Array(); var places := []; var shown := []

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); visible = false; clip_contents = true; mouse_filter = MOUSE_FILTER_STOP
	signs.set_anchors_and_offsets_preset(PRESET_FULL_RECT); signs.mouse_filter = MOUSE_FILTER_IGNORE; add_child(signs); signs.draw.connect(_signs)
	for t in [["close", close], ["north", func() -> void: goal_turn = 0.0; _stir()], ["plus", _step.bind(1.7)], ["minus", _step.bind(1 / 1.7)], ["centre", func() -> void: fly = _me(); goal = maxf(_fit(2.6 * CSS), goal); about = Vector2.INF; _stir()]]:
		var b := Ui.button("", t[1], false, t[0], 30, Vector2(64, 60), true); b.add_theme_stylebox_override("normal", Ui.box(Color("20251ae0"), 14)); b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; tools.append(b); add_child(b)
	foot = Ui.label("", 23); foot.add_theme_stylebox_override("normal", _pad()); add_child(foot); clear = Ui.button("İşareti kaldır", _mark.bind(Vector3.INF), false, "", 22, Vector2(200, 56)); add_child(clear); resized.connect(_place)
	pill.bg_color = Color("1f2519e6"); pill.set_corner_radius_all(12); pill.anti_aliasing_size = .8
	# The pin: a round head running down to a point.
	for i in 25: body.append(Vector2.from_angle(PI * .83 + i / 24.0 * PI * 1.34) * R + Vector2(0, -R * 2.4))
	var a := body[-1]; for i in range(1, 7): body.append(a.lerp(Vector2(R * .3, -R * .7), i / 6.0).lerp(Vector2(R * .3, -R * .7).lerp(Vector2.ZERO, i / 6.0), i / 6.0))
	var b := body[0]; for i in range(1, 6): body.append(Vector2.ZERO.lerp(Vector2(-R * .3, -R * .7), i / 6.0).lerp(Vector2(-R * .3, -R * .7).lerp(b, i / 6.0), i / 6.0))
	places.append(["town", -10.2, 506.5, "Karadere"])
	for t in World.t.towns: places.append(["town", t.x, t.z, t.name])
	var had := {}
	for l in World.t.lakes: if not had.has(l.name): had[l.name] = true; places.append(["lake", l.x, l.z, "Göl" if World.t.towns.any(func(t: Dictionary) -> bool: return t.name == l.name) else l.name])

func _pad() -> StyleBoxFlat: var b := Ui.box(Color("20251ae0"), 12, Ui.EDGE, 0); b.content_margin_left = 20; b.content_margin_right = 20; b.content_margin_top = 11; b.content_margin_bottom = 11; return b
func _place() -> void:
	var l := maxf(20, hud.map.position.x); var r: float = hud.pads.pause.position.x + hud.pads.pause.size.x; tools[0].position = Vector2(r - 64, 18)
	for i in 4: tools[i + 1].position = Vector2(r - 64, size.y - 18 - (4 - i) * 66)
	foot.reset_size(); foot.position = Vector2(l, size.y - 76); clear.reset_size(); clear.position = Vector2(l + foot.size.x + 14, size.y - 77)

func heading() -> float: return wrapf(game.yaw if game.walker else game.truck.global_basis.get_euler().y, -PI, PI)
## A controller: the ground slides under the cross in the middle, turns and comes nearer.
var cross := false
func glide(move: Vector2, spin_: float, near_: float) -> void:
	if move == Vector2.ZERO and spin_ == 0 and near_ == 0: return
	fly = Vector2.INF; about = Vector2.INF; if spin_: goal_turn = NAN; turn += spin_ * 1.8
	if near_: zoom = _fit(zoom * exp(near_ * 1.6)); goal = zoom
	var d := Vector2(-move.x, -move.y).rotated(-turn) * 620 / zoom; at += d; _hold()
func _me() -> Vector2: return Vector2(game.focus.x, game.focus.z)
func _gaze() -> Vector4: return Vector4(at.x, at.y, zoom, turn)
func _least() -> float: return minf(size.x / (World.HALF * 2), size.y / (World.HALF * 2) / .8) * .98
func _fit(k: float) -> float: return clampf(k, _least(), 10 * CSS)
func on_screen(p: Vector2) -> Vector2: return above.project(p.x, p.y)
func on_map(s: Vector2, flat := false) -> Vector2: return above.pick(s, flat)
func _stir() -> void: stirred = Time.get_ticks_msec()
func _hold() -> void: var a := (Vector2(World.HALF, World.HALF) - size * .5 / zoom * .6).max(Vector2.ZERO); at = at.clamp(-a, a); _stir()
## Changes the eye while the ground under one point of the screen stays where it is.
func _keep(p: Vector2, change: Callable, q := Vector2.INF) -> void:
	var was := on_map(p, true); change.call(); above.aim(_gaze()); at += was - on_map(p if q == Vector2.INF else q, true); _hold(); above.aim(_gaze())
func _step(k: float) -> void: goal = _fit(goal * k); about = Vector2.INF; _stir()

func open() -> void:
	if visible or game.frozen: return
	since = Time.get_ticks_msec(); visible = true; hud.visible = false; game.frozen = true; fingers.clear(); fly = Vector2.INF; about = Vector2.INF; goal_turn = NAN; turn = heading(); at = _me() # the way the player faces is up, like on the small map: right is right
	goal = _fit(minf(size.x / 420, size.y / 250)); zoom = _fit(goal * 2.6); above.open(_gaze()); _hold(); _guide(); _place() # the eye lifts off from the player
func close() -> void:
	if not visible: return
	visible = false; above.close(); hud.visible = true; hud.let_go(); game.frozen = false; Engine.max_fps = Quality.fps; Tour.pace_screen(true)
## Straight to where it was heading, for tests and pictures.
func settle() -> void:
	zoom = goal; if not is_nan(goal_turn): turn = goal_turn
	above.aim(_gaze()); _hold()
func _guide() -> void:
	var to := game.goal(); var own := game.mark != Vector3.INF; way = Route.net().route(game.focus, to, game.blocked_road(), game.freight.northern_block()) if to != Vector3.INF else {}; foot.text = "%s %s yol" % ["İşaretin" if own else game.freight.target().get("name", "Göreve"), Route.metres(way.length)] if way and not way.has("cut") else "Oraya yol yok · yön çizgisi" if way else "Bir yere dokun, yol çizilsin"; clear.visible = own; _place()
	line.clear(); shown = list() + places
	if way: for p in way.points: line.append(Vector3(p.x, World.height(p.x, p.y) + .4, p.y))
func _mark(p: Vector3) -> void: game.mark = p; _guide(); _stir()

func _process(dt: float) -> void:
	if not visible: return
	# A map nobody touches needs no more than the drift of its water and trees.
	Engine.max_fps = mini(30, Quality.fps) if Time.get_ticks_msec() - stirred > 900 else Quality.fps
	dt = minf(dt, .1); var ease_ := 1 - exp(-dt * 9)
	if fly != Vector2.INF:
		at = at.lerp(fly, ease_); if at.distance_to(fly) < .5: fly = Vector2.INF
		_stir()
	if not is_nan(goal_turn):
		turn += angle_difference(turn, goal_turn) * ease_; if absf(angle_difference(turn, goal_turn)) < .004: turn = goal_turn; goal_turn = NAN
		_stir()
	if absf(goal / zoom - 1) > .002:
		var k := zoom * pow(goal / zoom, ease_)
		if fly != Vector2.INF: zoom = k; _hold()
		else: _keep(size * .5 if about == Vector2.INF else about, func() -> void: zoom = _fit(k))
	above.draw(_gaze(), dt); signs.queue_redraw(); tools[1].visible = absf(turn) > .01

func list() -> Array:
	var c := game.camp; var res := []
	if game.freight.ferry.rounds:
		var bore := game.freight.tunnel
		for gate in [bore.south,bore.north]:
			res.append(["town",gate.x,gate.z,gate.name + (" · Açık" if bore.opened else " · Kapalı")])
	if game.freight.peak.last:
		var line := game.freight.ferry
		for dock in [line.east, line.market]: res.append(["town",dock.x,dock.z,dock.name])
	var peak := game.freight.peak
	if peak.blocked() >= 0 and game.freight.north.open(): # the road is shut whoever hears of it; the map shows it once the north is reached
		var q := Route.net().p[peak.blocked()]
		res.append(["town",q.x,q.y,"Akdağ · " + peak.TITLES[peak.now]])
	for f in c.taps: res.append(["water", f.x, f.z])
	for f in c.racks: res.append(["wood", f.x, f.z])
	for f in c.tents: if not f.fixed: res.append(["tent", f.x, f.z])
	for m: Dictionary in game.together.near(): var s := game.together.pose(m); var p: Vector3 = s.foot if s.flags & Together.FOOT else s.at.origin; res.append(["mate", p.x, p.z]) # friends camping along (K8)
	for f in c.fires: if f.lit: res.append(["fire", f.x, f.z])
	if game.camp.campsite.at: var own_ := game.camp.campsite.at; res.append(["camp", own_.x, own_.z])
	for s in game.sights.list(): if game.sights.found.has(s.id): res.append(["view", s.x, s.z, s.name])
	for q in World.t.campgrounds: res.append(["camp", q[1], q[2], q[0]])
	for q in Retreat.list(): if game.retreats.found.has(q.id): res.append(["camp", q.x, q.z, q.name])
	for f in c.shops: res.append(["shop", f.x, f.z])
	for f in c.fuel.pumps: res.append(["fuel", f.at.x, f.at.z])
	for p in game.plots.list: res.append(["home" if p.owned else "sale", p.x, p.z])
	var j := game.freight.target(); for d in World.t.depots: if d != j: res.append(["depot", d.x, d.z])
	if j: res.append(["job", j.x, j.z])
	else: for y in game.freight.offers.map(func(o: Dictionary) -> Dictionary: return o.from): if not res.any(func(m: Array) -> bool: return m[0] == "offer" and m[1] == y.x): res.append(["offer", y.x, y.z])
	if game.walker and game.camp.hangar.owned: var p := game.truck.global_position; res.append(["truck", p.x, p.z])
	if game.director.now.get("seen", false) and not game.director.now.get("done", false): res.append(["stranger", game.director.now.x, game.director.now.z, game.director.title()])
	res.append_array(game.troubles.marks()) # the two who have a trouble, and where it lies (Adım 3)
	var held: Array = [] # missions that wait at one place share one mark
	for w in game.waits:
		var same := held.filter(func(o: Array) -> bool: return Vector2(o[1] - w.at.x, o[2] - w.at.z).length() < 14)
		if same: same[0][4] += 1; same[0][3] = "%s +%d" % [same[0][5], same[0][4]]
		else: held.append(["wait", w.at.x, w.at.z, w.name, 0, w.name])
	res.append_array(held)
	if game.guide != Vector3.INF: res.append(["goal", game.guide.x, game.guide.z])
	if game.mark != Vector3.INF: res.append(["pin", game.mark.x, game.mark.z])
	return res

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN] and e.pressed: about = e.position; goal = _fit(goal * (1.2 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 1 / 1.2)); _stir(); return
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT: spin = e.pressed; return
	if e is InputEventMouseMotion and spin: _keep(size * .5, func() -> void: turn += e.relative.x * .004); return
	if e is InputEventScreenTouch:
		accept_event(); _stir()
		if e.pressed:
			if Time.get_ticks_msec() - since < 150: return # the touch that opened it
			fingers[e.index] = e.position; moved = 0.0 if fingers.size() == 1 else 99.0; goal = zoom; goal_turn = NAN; fly = Vector2.INF; about = Vector2.INF
		elif fingers.erase(e.index) and fingers.is_empty() and moved <= 9 and not e.canceled: _tap(e.position)
	elif e is InputEventScreenDrag and fingers.has(e.index):
		accept_event(); var was: Vector2 = fingers[e.index]; fingers[e.index] = e.position
		if fingers.size() == 1:
			moved += was.distance_to(e.position)
			if moved > 9: _keep(was, func() -> void: pass, e.position)
		else:
			var o: Vector2; for k in fingers: if k != e.index: o = fingers[k]; break
			var a := was - o; var b: Vector2 = e.position - o; var grow := maxf(1, b.length()) / maxf(1, a.length())
			_keep((was + o) * .5, func() -> void: zoom = _fit(zoom * grow); goal = zoom; turn += a.angle_to(b), (e.position + o) * .5)

func _tap(p: Vector2) -> void:
	if game.mark != Vector3.INF and on_screen(Vector2(game.mark.x, game.mark.z)).distance_to(p + Vector2(0, R * 1.9)) < 44: _mark(Vector3.INF); return
	var q := Vector2.INF; var near := 40.0 # a tap on a sign means that place, not the grass beside it
	for m in shown:
		if m[0] in ["pin", "truck"] or zoom < _from(m[0]): continue
		var d := (on_screen(Vector2(m[1], m[2])) - Vector2(0, R * 2 if NAMED.has(m[0]) else 0.0)).distance_to(p); if d < near: near = d; q = Vector2(m[1], m[2])
	if q == Vector2.INF: q = on_map(p)
	q = q.clamp(Vector2.ONE * (6 - World.HALF), Vector2.ONE * (World.HALF - 6)); _mark(Vector3(q.x, World.height(q.x, q.y), q.y))

func _unhandled_key_input(e: InputEvent) -> void:
	if visible and e.is_pressed() and (e.is_action_pressed("ui_cancel") or e.physical_keycode == KEY_M): close(); get_viewport().set_input_as_handled()
func _notification(what: int) -> void: if what == NOTIFICATION_WM_GO_BACK_REQUEST and visible: close.call_deferred()

## The mark of the mission, on the small map and in the world.
static func lozenge(on: CanvasItem, p: Vector2, r: float, a := 1.0, hollow := false) -> void:
	for k in [[1.15, Color("2a2115")], [.86, Color("f6f1e2")], [.5, Color("2a2115")]] if hollow else [[1.3, Color("2a2115")], [1.0, Color("f2a24a")], [.36, Color("2a2115")]]: var u: float = r * k[0]; on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -u), p + Vector2(u, 0), p + Vector2(0, u), p - Vector2(u, 0)]), Color(k[1], a))

static func sign_(on: CanvasItem, kind: String, p: Vector2, r: float) -> void:
	if kind == "pin":
		var c := p - Vector2(0, r * 1.5); var l := PackedVector2Array(); for i in 17: l.append(c + Vector2.from_angle(PI * .85 + i / 16.0 * PI * 1.3) * r * .95)
		l.append(p); on.draw_colored_polygon(l, Color("e8503f")); l.append(l[0]); on.draw_polyline(l, Color.WHITE, r * .2, true); on.draw_circle(c, r * .34, Color.WHITE, true, -1, true); return
	if kind == "goal": lozenge(on, p, r); return
	if kind == "wait": # a mission nobody leads yet: the same mark, hollow
		for k in [[1.15, Color("2a2115")], [.86, Color("f6f1e2")], [.5, Color("2a2115")]]: var u: float = r * k[0]; on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -u), p + Vector2(u, 0), p + Vector2(0, u), p - Vector2(u, 0)]), k[1])
		return
	on.draw_circle(p, r, Color(FILL[kind]), true, -1, true); on.draw_arc(p, r, 0, TAU, 32, Color("f6f1e2"), r * .18, true); on.draw_texture_rect(Ui.icon(PIC[kind], 44, 2.4), Rect2(p - Vector2(r, r) * .66, Vector2(r, r) * 1.32), false, Color("f6f1e2"))

func _from(kind: String) -> float: return (NAMED[kind][1] if NAMED.has(kind) else NEAR.get(kind, .8)) * CSS
func _free(r: Rect2) -> bool:
	for b in boxes: if b.intersects(r): return false
	return true

## A cream pin standing on its place with the name beside it: on the left where the right has no room.
func _pin(kind: String, s: String, p: Vector2) -> void:
	var f := Ui.font(); var wide := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, 25).x + R * 1.7 if s else 0.0; var top := p.y - R * 2.4
	if p.x < R * .5 or p.x > size.x - R * .5: return # its name without the pin would say nothing
	var here := Rect2(p.x - R, top - R, R * 2 + wide, R * 3.3); var left := Rect2(here.position - Vector2(wide, 0), here.size); var flip := false
	if s and not (here.end.x < size.x - 6 and _free(here)): flip = left.position.x > 6 and _free(left)
	if not flip and not _free(here) and not kind in ["pin", "goal"]: return
	boxes.append(left if flip else here)
	if s:
		signs.draw_style_box(pill, Rect2(left.position.x if flip else p.x + 6, top - 25, wide + R - 6, 50))
		signs.draw_string(f, Vector2(left.position.x + 16 if flip else p.x + R + 12, top + (f.get_ascent(25) - f.get_descent(25)) * .5), s, HORIZONTAL_ALIGNMENT_LEFT, -1, 25, CREAM)
	signs.draw_set_transform(p, 0, Vector2(1, .43)); signs.draw_circle(Vector2.ZERO, 11, Color("1c221659"), true, -1, true); signs.draw_set_transform(p)
	signs.draw_colored_polygon(body, CREAM); signs.draw_polyline(body + PackedVector2Array([body[0]]), Color("2a2f22"), 2.6, true); var c := Vector2(0, -R * 2.4)
	signs.draw_circle(c, R * (.44 if kind == "pin" else .72), Color(FILL[kind]), true, -1, true)
	if kind in ["goal", "wait"]: signs.draw_line(c + Vector2(0, -8), c + Vector2(0, 2), CREAM, 4.6, true); signs.draw_circle(c + Vector2(0, 8), 2.5, CREAM, true, -1, true)
	elif kind != "pin": signs.draw_texture_rect(Ui.icon(PIC[kind], 44, 2.4), Rect2(c - Vector2(R, R) * .5, Vector2(R, R)), false, CREAM)
	signs.draw_set_transform(Vector2.ZERO)

func _signs() -> void:
	if cross: var o := size * .5; for q: Array in [[Color("1c2216a0"), 6.0], [CREAM, 2.6]]: for i in 4: var u := Vector2.from_angle(i * PI / 2); signs.draw_line(o + u * 7, o + u * 19, q[0], q[1], true)
	_road(); _arrow(); boxes.assign([Rect2(0, size.y - 90, clear.position.x + (clear.size.x if clear.visible else 0.0) + 10, 90), Rect2(tools[0].position - Vector2(10, 18), Vector2(90, 90)), Rect2(tools[1].position - Vector2(10, 10), Vector2(90, 290)), Rect2(on_screen(_me()) - Vector2(18, 18), Vector2(36, 36))])
	var rows := []; var order := NAMED.keys(); var screen := Rect2(-120, -10, size.x + 180, size.y + 90)
	for m in shown: if zoom >= _from(m[0]): var p := on_screen(Vector2(m[1], m[2])); if screen.has_point(p): var o := order.find(m[0]); rows.append([o if o >= 0 else 99, rows.size(), m, p])
	rows.sort(); var small := []
	for r in rows:
		var m: Array = r[2]; var p: Vector2 = r[3]
		if NAMED.has(m[0]): _pin(m[0], m[3] if m.size() > 3 else NAMED[m[0]][0], p)
		elif _free(Rect2(p - Vector2(16, 16), Vector2(32, 32))): boxes.append(Rect2(p - Vector2(16, 16), Vector2(32, 32))); small.append([m[0], p])
	for s in small: sign_(signs, s[0], s[1], 15)

## The road to the goal: dashes that creep towards it, lying on the ground.
func _road() -> void:
	if line.size() < 2: return
	var l := PackedVector2Array(); for p in line: var q := above.project(p.x, p.z, p.y); if q.x > -9e3: l.append(q)
	var on := 26.0; var gap := 17.0; var from := fmod(Time.get_ticks_msec() * .025, on + gap) - on - gap; var run := 0.0; var bits: Array[PackedVector2Array] = []; var bit := PackedVector2Array(); var view := Rect2(Vector2.ZERO, size).grow(60)
	for i in l.size() - 1: # cut where a dash begins or ends
		var a := l[i]; var b := l[i + 1]; var d := a.distance_to(b)
		if d < .01: continue
		if not view.intersects(Rect2(a, Vector2.ZERO).expand(b).grow(1)):
			run += d; if bit.size() > 1: bits.append(bit)
			bit = PackedVector2Array(); continue
		var s := 0.0
		while s < d:
			var phase := fposmod(run + s - from, on + gap); var lit := phase < on; var e := minf(d, s + (on if lit else on + gap) - phase + .001)
			if lit:
				if bit.is_empty(): bit.append(a.lerp(b, s / d))
				bit.append(a.lerp(b, e / d))
			elif bit.size() > 1: bits.append(bit); bit = PackedVector2Array()
			s = e
		run += d
	if bit.size() > 1: bits.append(bit)
	for k in [[Color("6d3d0ecc"), 14.0], [Color("f8b13f"), 9.0]]: for q in bits: signs.draw_polyline(q, k[0], k[1], true)

## An arrow lying on the ground, pointing the way the player faces.
func _arrow() -> void:
	var p := _me(); var o := on_screen(p); var n := (on_screen(p + Vector2(0, 4 / zoom)) - o) / 4; var e := (on_screen(p - Vector2(4 / zoom, 0)) - o) / 4
	var h := heading(); var s := -sin(h); var k := cos(h); var a := PackedVector2Array()
	for q in [Vector2(0, 27), Vector2(20, -21), Vector2(0, -11), Vector2(-20, -21)]: a.append(o + e * (q.x * k + q.y * s) + n * (q.y * k - q.x * s))
	var ring := a + PackedVector2Array([a[0], a[1]]); signs.draw_polyline(ring, Color("5b3009"), 12, true); signs.draw_polyline(ring, Color("fff3da"), 6.6, true); signs.draw_colored_polygon(a, Color("f39a2b"))
