class_name StoryHud extends Control
## What the screen says about the story and the bag (storyHud.ts): the step at hand under the clock, a tick where
## the clock is when a mission is done, the list on the right and the strip of things at the bottom.
const ORDER := ["can", "cookedFish", "smokedFish", "fruit", "flashlight", "matches", "brush", "wood", "metal", "nails", "canvas", "tarp", "pot", "axe", "saw", "mix", "rod", "fish", "chair", "lantern", "table", "stove", "chest", "rug", "hammock", "keg", "cooler", "battery"]
const NOTE := Color("f2c98f"); const DONE := Color("86c95f"); const OPEN := Color("d8574a"); const NIGHT := Color("0b110e")
var game: Game; var hud: Hud
var goal := Layer.new(); var toast := Layer.new(); var strip := Layer.new(); var list := Layer.new(); var mark := Layer.new()
var text := ""; var num := ""; var was := ""; var bumped := -9.0; var since := 0.0; var queue: Array[Dictionary] = []; var told := {}; var told_at := 0.0; var strip_at := 0.0; var list_at := 0.0; var clock := 0.0; var ids: Array = []; var key := ""; var scroll := 0.0; var seen := 0.0
static var shade := {}

## A sheet that something else paints.
class Layer extends Control:
	var paint: Callable
	func _draw() -> void: paint.call(self)

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	for l: Array in [[mark, _mark], [goal, _goal], [toast, _toast], [strip, _strip], [list, _list]]: var c: Layer = l[0]; c.paint = l[1]; c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; (hud if c == mark else self).add_child.call_deferred(c)
	hud.move_child.call_deferred(mark, 0); strip.visible = false; list.visible = false; toast.visible = false

## Dark that fades to nothing on one side; one stretched picture.
static func fade(on: CanvasItem, r: Rect2, up: bool) -> void:
	if not shade.has(up):
		var g := Gradient.new(); g.offsets = PackedFloat32Array([0, .45, 1]); g.colors = PackedColorArray([Color(NIGHT, 0), Color(NIGHT, .74), Color(NIGHT, .9)]); var t := GradientTexture2D.new(); t.gradient = g; t.width = 4 if up else 128; t.height = 128 if up else 4; t.fill_to = Vector2(0, 1) if up else Vector2(1, 0); shade[up] = t
	on.draw_texture_rect(shade[up], r, false)
static func left(on: CanvasItem, p: Vector2, s: String, px: int, color := Ui.INK, wide := -1.0, halo := 0) -> float:
	var f := Ui.font(); p.y += (f.get_ascent(px) - f.get_descent(px)) * .5
	if halo: on.draw_string_outline(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, wide, px, halo, Color(0, 0, 0, .5))
	on.draw_string(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, wide, px, color); return f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x

# --- The step at hand, a line under the clock ---
func goal_box() -> Rect2: var w := _wide() + 50; return Rect2(size.x * .5 - w * .5, 48, w, 40)
func _wide() -> float: return Ui.font().get_string_size(text + (" " + num if num else ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x
func _goal(on: Layer) -> void:
	if not text: return
	# A step done is ticked and rises away; the next one comes up from below.
	var t := clock - since; var go := clampf((t - .45) / .3, 0, 1) if was else 1.0; var x := size.x * .5
	if was and go < 1:
		var f := Ui.font().get_string_size(was, HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x; var a := 1 - go; var l := x - f * .5 - 14; var y := 67 - 22 * go * go; var d := clampf(t / .2, 0, 1); var c := Vector2(l + 12, y); var e := Color(DONE, a)
		var q := [c + Vector2(-9, 1), c + Vector2(-2.5, 7.5), c + Vector2(10, -7.5)]; on.draw_line(q[0], q[0].lerp(q[1], minf(1, d * 3)), e, 4.5, true); if d > .33: on.draw_line(q[1], q[1].lerp(q[2], (d - .33) / .67), e, 4.5, true)
		left(on, Vector2(l + 34, y), was, 21, Color(Ui.INK, a), -1, 6)
	var k := clampf((t - (.5 if was else 0.0)) / .45, 0, 1); var back := 1 + 2.2 * pow(k - 1, 3) + 1.2 * pow(k - 1, 2)
	if k > 0:
		x -= _wide() * .5 + 14; var y := 67 + 20 * (1 - back); on.draw_texture_rect(Ui.icon("list", 40, 2.3, "#fff", true), Rect2(x, y - 12, 24, 24), false, Color(Ui.AMBER, k)); x += 34; x += left(on, Vector2(x, y), text, 21, Color(Ui.INK, k), -1, 6)
		if num: var z := 1 + .5 * exp(-(clock - bumped) * 7) * cos((clock - bumped) * 16); on.draw_set_transform(Vector2(x + 8, y), 0, Vector2(z, z)); left(on, Vector2.ZERO, num, 21, Color(NOTE.lerp(DONE, clampf(1 - (clock - bumped) * 1.4, 0, 1)), k), -1, 6); on.draw_set_transform(Vector2.ZERO)
	var w := game.camp.shelter.work if game.camp.shelter.work else game.camp.campsite.work
	if w: var o := Vector2(size.x * .5 - 130, 92); on.draw_style_box(Ui.box(Color("00000078"), 3, Ui.EDGE, 0), Rect2(o, Vector2(260, 6))); if w.t > .02: on.draw_style_box(Ui.box(Ui.AMBER, 3, Ui.EDGE, 0), Rect2(o, Vector2(260 * minf(1, w.t), 6)))

# --- Done: the tick draws itself, crumbs fly off ---
func _toast(on: Layer) -> void:
	if not told: return
	var t := clock - told_at; var k := clampf(t / .3, 0, 1); var grow := 1 + (.86 - 1) * (1 - k) + .05 * sin(k * PI); var a := minf(k, clampf((told.long - t) / .25, 0, 1)); var f := Ui.font()
	var name_: String = ("Yeni bölüm: " if told.kind == "chapter" else "") + told.text; var wide := maxf(f.get_string_size(name_, HORIZONTAL_ALIGNMENT_LEFT, -1, 27).x, f.get_string_size(told.note, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x)
	on.draw_set_transform(Vector2(size.x * .5, 36), 0, Vector2(grow, grow)); var o := Vector2(-wide * .5 - 8, 0); var c := o - Vector2(26, 0); var green := Color("8fd06a", a)
	# The tick alone: drawn in one stroke past its end, then it settles; crumbs fly off its corner.
	var news_: bool = told.kind in ["offer", "start"]; if news_: BigMap.lozenge(on, c, 11 * (1 + .25 * exp(-t * 6)), a) # a mission that waits or begins: its mark, no tick
	var d := 0.0 if news_ else clampf((t - .1) / .24, 0, 1) * 3; var hop := 1 + .5 * exp(-maxf(0, t - .3) * 9) * cos(maxf(0, t - .3) * 26) * float(t > .3); var p := [c + Vector2(-13, 1) * hop, c + Vector2(-3.5, 10.5) * hop, c + Vector2(15, -11) * hop]
	for i in 2: if d > i * 1.0: var q0: Vector2 = p[i]; on.draw_line(q0, q0.lerp(p[i + 1], minf(1, d if i == 0 else (d - 1) / 2)), Color(0, 0, 0, a * .4), 10, true)
	if d > 0: on.draw_line(p[0], p[0].lerp(p[1], minf(1, d)), green, 6, true)
	if d > .9: on.draw_circle(p[1], 3, green, true, -1, true)
	if d > 1: on.draw_line(p[1], p[1].lerp(p[2], (d - 1) / 2), green, 6, true)
	for i in 18:
		var q := (t - .22 - (i % 4) * .028) / .72; if q <= 0 or q >= 1: continue
		var e := 1 - pow(1 - q, 3); var w := 3.0 + i % 3 * 1.5; var at := c + Vector2.from_angle(i * 2.4) * (26 + (i * 7 % 5) * 8) * e + Vector2(0, 12 * e); on.draw_rect(Rect2(at - Vector2(w, w) * .5, Vector2(w, w)), Color(Ui.AMBER if i % 3 == 0 else Color("d9efb4"), 1 - q))
	left(on, o + Vector2(12, -11 if told.note else 0), name_, 27, Color(Ui.INK, a), -1, 6); if told.note: left(on, o + Vector2(12, 17), told.note, 19, Color(NOTE, a), -1, 5)
	on.draw_set_transform(Vector2.ZERO)

# --- The strip ---
func show_strip(on: bool) -> void:
	if on == strip.visible: return
	strip.visible = on; strip_at = clock; hud.show_set(); if on: list.visible = false; hud.let_go()
	strip.queue_redraw()
func _cell() -> float: return minf(118, (size.x - 60) / maxf(1, ids.size()))
func _strip(on: Layer) -> void:
	var t := clock - strip_at; var k := clampf(t / .18, 0, 1); on.draw_set_transform(Vector2(0, size.y)); on.modulate.a = k; fade(on, Rect2(0, -230, size.x, 230), true); var w := _cell(); var x := size.x * .5 - w * ids.size() * .5; var c := game.camp
	if ids.is_empty(): Ui.write(on, Vector2(size.x * .5, -80), "Çantan boş", 23, Ui.FADED)
	for i in ids.size():
		var id: String = ids[i]; var q := clampf((t - i * .022) / .26, 0, 1); q = 1 - pow(1 - q, 3); var here := hud.pad_on and i == mini(sel, ids.size() - 1); var a := Color(Ui.AMBER if here else Ui.INK, q); var m := Vector2(x + w * (i + .5), -118 + 26 * (1 - q)); var z := 32.0 if here else 27.0; on.draw_texture_rect(Ui.icon(Bag.ITEMS[id][2], 80, 1.6), Rect2(m - Vector2(z, z), Vector2(z, z) * 2), false, a)
		var name_: String = Bag.ITEMS[id][0]; Ui.write(on, m + Vector2(0, 46), name_, mini(18, int(18 * (w - 6) / maxf(1, Ui.font().get_string_size(name_, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x))), a); var s := note(id); if s: Ui.write(on, m + Vector2(0, 70), s, 17, Color(NOTE, q))
	on.draw_set_transform(Vector2.ZERO)
func note(id: String) -> String:
	var c := game.camp; var n := c.bag.count(id)
	return "%s / %d L" % [Camp.litres(c.can), Camp.WATER.can] if id == "can" else ("açık · %%%d" if c.torch_on else "%%%d") % ceili(c.charge) if id == "flashlight" else "depo %%%d" % ceili(c.tank * 100) if id == "saw" else "×%d" % n if n > 1 else ""
## A tap on the strip: true when it was for it.
func tap(p: Vector2) -> bool:
	if list.visible: # another open mission takes the lead; anywhere else closes
		for id in spots: if spots[id].has_point(p):
			if game.story.now().get("id", "") != id: choose(id)
			elif not game.story.guided(): game.story.release(); list_at = clock - .2; list.queue_redraw(); game.guide = Guide.find(game); game.waits = Guide.waits(game)
			return true
		show_list(false); return true
	if not strip.visible: return false
	if p.y < size.y - 200: show_strip(false); return true
	var i := floori((p.x - (size.x * .5 - _cell() * ids.size() * .5)) / _cell()); if i >= 0 and i < ids.size(): use(ids[i])
	return true
## Which one a controller is on.
var sel := 0
func pick(way: int) -> void: sel = posmod(sel + way, maxi(1, ids.size())); strip.queue_redraw()
func use(id: String) -> void:
	var c := game.camp; var fire: bool = id in ["brush", "wood"] and game.walker != null and c.bag.count(id) >= Camp.COST and not c.fires.any(func(f: Dictionary) -> bool: return Vector2(f.x - c.feet.x, f.z - c.feet.z).length() < 6)
	match id:
		"can": game.say(c.drink())
		"fruit", "cookedFish", "smokedFish": game.say(c.eat())
		"flashlight" when game.walker: game.press("torch")
		"binoculars" when game.walker: game.raise("glass"); show_strip(false)
		"camera" when game.walker: game.raise("camera"); show_strip(false)
		"metal", "brush", "wood" when not fire and game.walker and c.arm_room(id) > 0: c._arm(id, c.bag.remove(id, c.arm_room(id))); show_strip(false)
		_: game.say(c.build(game.place(), game.yaw) if fire else Bag.ITEMS[id][3], 2.8); if fire: show_strip(false)
	key = ""

# --- The list ---
var spots := {} ## where each open mission is on the screen
func choose(id: String) -> void: game.story.choose(id); list_at = clock - .2; list.queue_redraw(); game.guide = Guide.find(game)
## A controller goes from one open mission to the next.
func lead(way: int) -> void: var l := game.story.open(); if l: choose(l[posmod(l.find(game.story.now()) + way, l.size())].id)
func show_list(on: bool) -> void:
	if on == list.visible: return
	list.visible = on; list_at = clock; if on: show_strip(false); hud.let_go()
	scroll = 0; hud.show_set(); list.queue_redraw()
func rows() -> Array:
	var s := game.story; var out := []; var now := s.now()
	for m in s.missions():
		var at: bool = now and m.id == now.id; var free := not s.guided(); out.append(["now" if at else "done" if s.done.has(m.id) else "open" if s.ready(m) else "wait", m.name, ("bırak" if at else "haritada" if s.ready(m) and not s.done.has(m.id) and Story.WAITS.get(m.id, "x") != "" else "") if free else "", m.id])
		if at: for i in m.steps.size(): var need := Story.need(m.steps[i]); out.append(["step done" if s.full(i) else "step", m.steps[i].text, "%d/%d" % [int(s.count[i]), int(need)] if need > 1 else ""])
	if not now and s.chapter + 1 < Story.book.size(): out.append(["wait", Story.book[s.chapter + 1].name + " · hazırlanıyor", ""])
	return out
func _list(on: Layer) -> void:
	var k := clampf((clock - list_at) / .2, 0, 1); on.modulate.a = k; var s := game.story; var slide := 34 * (1 - k); fade(on, Rect2(size.x - 700 + slide, 0, 700, size.y), false); var right := size.x - 44 - hud.inset + slide; var x := right - 430; var all := rows(); var high := all.size() * 36.0
	left(on, Vector2(x, 44), Story.book[s.chapter].name, 29); var m := "Seviye %d · %s" % [s.level(), Freight.lira(game.freight.money)]; left(on, Vector2(right - 34 - Ui.font().get_string_size(m, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x, 46), m, 19, NOTE)
	on.draw_rect(Rect2(x, 72, 396, 4), Color(1, 1, 1, .15)); on.draw_rect(Rect2(x, 72, 396 * s.part(), 4), Ui.AMBER); var top := 92.0; var step := minf(36, (size.y - top - 14) / all.size()); var y := top + maxf(0, (size.y - top - high) * .35) + step * .5
	on.draw_line(Vector2(right, y - step * .5), Vector2(right, y + step * (all.size() - .5)), Color(Ui.INK, .35), 2)
	spots.clear()
	for r in all:
		if r[0] in ["open", "now"]: spots[r[3]] = Rect2(x - 20, y - step * .5, right - x + 30, step)
		var kind: String = r[0]; var sub := kind.begins_with("step"); var ok := kind.ends_with("done"); var here := kind == "now"; var a := .64 if kind == "wait" else .72 if ok else 1.0; var px := 19 if sub else 22; var o := x + (34 if sub else 0); var w := 18.0 if sub else 24.0
		on.draw_texture_rect(Ui.icon("tick" if ok else "cross", 40, 3), Rect2(o, y - w * .5, w, w), false, Color(DONE if ok else OPEN, 1.0 if kind != "wait" else .64)); left(on, Vector2(o + w + 11, y), r[1], px, Color(Ui.AMBER if here else Ui.INK, a), 330 - (34 if sub else 0))
		if r[2]: left(on, Vector2(right - 40 - Ui.font().get_string_size(r[2], HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x, y), r[2], 19, NOTE)
		if not sub: on.draw_line(Vector2(right - (34 if here else 22), y), Vector2(right, y), Ui.AMBER if here else Color(Ui.INK, .35), 2)
		y += step

# --- The mark in the world: it steps back when the player is there ---
const NEAR := 70.0 ## how far a waiting mission shows in the world
var near_was := false
func _mark(on: Layer) -> void:
	# What waits near by shows in the world too, small and hollow: the axe on its block is found without a list.
	if game.walker and not hud.edit and not strip.visible and not list.visible: for w in game.waits:
		var d: float = w.at.distance_to(game.cam.global_position); if d < 3.0 or d > NEAR or game.cam.is_position_behind(w.at): continue
		var q := game.cam.unproject_position(w.at + Vector3(0, .35 + sin(clock * 2 + w.at.x) * .04, 0)); if Rect2(Vector2.ZERO, size).grow(20).has_point(q): BigMap.lozenge(on, q, lerpf(15, 10, smoothstep(8.0, 40.0, d)), .85 * smoothstep(NEAR, NEAR - 12.0, d) * smoothstep(3.0, 5.0, d), true)
	var g := game.guide; if g == Vector3.INF or seen < .02: return
	var p := g + Vector3(0, .35 + sin(clock * 2) * .04, 0); if game.cam.is_position_behind(p): return
	var at := game.cam.unproject_position(p); if Rect2(Vector2.ZERO, size).grow(20).has_point(at): BigMap.lozenge(on, at, 13, seen * .92)

func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("görev işareti")
func _pass_hint() -> String:
	var f := game.freight
	var crossing := f.crossing
	if f.active.is_empty(): return "İş panosu → Geçit → Sürdür"
	if not f.active.get("crossing", false): return "Önce açık işi bitir ya da bırak"
	if crossing.needs_timber():
		return "Tomrukları köprü şantiyesine getir" if f.logs else "Marketten %d tomruk yükle" % crossing.count()
	if not f.logs: return "Nehirköy Marketi’nden %d kasa yükle" % crossing.count()
	if crossing.plan == "forest" and not crossing.passed_fork: return "Batı virajından geç"
	return "Erzağı karşı kıyıdaki kereste deposuna bırak"

func _frame(dt: float) -> void:
	clock += dt; if not hud.visible: return
	for n in game.story.news:
		if n.kind == "step": since = clock
		else: queue.append(n)
	game.story.news.clear()
	if told and clock - told_at > told.long: told = {}; toast.visible = false; hud.clock.visible = true; goal.visible = true
	if queue and not told:
		told = queue.pop_front(); var l := []; if told.pay: l.append("+" + Freight.lira(told.pay))
		while told.kind == "mission" and queue and queue[0].kind == "level": l.append(queue.pop_front().text)
		told.note = told.note if told.has("note") else " · ".join(l) if l else "Görev tamamlandı" if told.kind == "mission" else ""; told.long = 2.3 if told.kind == "level" else 3.6; told_at = clock; toast.visible = true; hud.clock.visible = false; goal.visible = false; if not told.kind in ["offer", "start"]: game.heard.append("done")
	if told: toast.queue_redraw()
	var i := game.story.turn(); var need := 0.0; var t := ""; var c := ""
	if i >= 0: var st: Dictionary = game.story.step(); need = Story.need(st); t = st.text; c = "%d/%d" % [int(game.story.count[i]), int(need)] if need > 1 else ""
	elif game.freight.active.is_empty() and game.story.open().is_empty(): t = "Panodan yeni iş al" # the chapter is over, the valley is not
	elif game.freight.active and game.freight.target().get("name", ""): t = "%s · %s" % [game.freight.target().name, "Yükü indir" if game.freight.logs else "Yükle"] # a job of one's own, no mission leading
	if (i >= 0 and game.story.step().get("has") == "pass_crates") or (i < 0 and game.freight.active.get("crossing", false)):
		t = _pass_hint()
		c = "Erzak %d/4" % game.freight.crossing.crates
	if (i >= 0 and game.story.now().id == "karadere") or (i < 0 and game.freight.active.has("north")):
		var job := game.freight.active
		if job.has("north"):
			t = job.to.name + " · Yükü indir" if game.freight.logs else "%s · %d %s yükle" % [job.from.name, job.logs, Freight.spec(job).name]
		elif job: t = "Önce açık işi bitir ya da bırak"
		elif game.freight.north.phase: t = "İş panosu → Geçit → Karadere’yi sürdür"
	if (i >= 0 and game.story.now().id == "akdag") or (i < 0 and game.freight.active.has("peak")):
		var f := game.freight
		if not f.active: t = "İş panosu → Akdağ seferini al"
		elif not f.active.has("peak"): t = "Önce açık işi bitir ya da bırak"
		elif not f.logs: t = "Karadere Kampı’nda dört kasa yükle"
		elif not f.peak.passed: t = f.target().name + " işaretinden geç"
		else: t = "Yukarıyayla Marketi’nde yükü indir"
	if (i >= 0 and game.story.now().id == "golhisar") or (i < 0 and game.freight.active.has("ferry")):
		var f := game.freight
		if not f.active: t = "İş panosu → İskele → Seferi al"
		elif not f.active.has("ferry"): t = "Önce açık işi bitir ya da bırak"
		elif f.ferry.sailing: t = "Feribot · " + f.target().name
		elif f.boarding(): t = f.target().name + " · Araçla 3 saniye dur"
		elif not f.logs: t = "%s · %d %s yükle" % [f.target().name, f.active.logs, Freight.spec(f.active).name]
		else: t = f.target().name + " · Yükü indir"
	if (i >= 0 and game.story.now().id == "tunel") or (i < 0 and game.freight.active.has("tunnel")):
		var f := game.freight
		if not f.active: t = "İş panosu → Tünel"
		elif not f.active.has("tunnel"): t = "Önce açık işi bitir ya da bırak"
		elif f.tunnel.moving: t = "Konvoy · Gazla hızlan, frenle yavaşla"
		elif f.at_pass(): t = f.target().name + " · Araçla dur"
		elif not f.logs: t = "%s · %d %s yükle" % [f.target().name,f.active.logs,Freight.spec(f.active).name]
		else: t = f.target().name + " · Yükü indir"
	var moving := clock - since < 1.1 or clock - bumped < .9 or not game.camp.shelter.work.is_empty() or not game.camp.campsite.work.is_empty()
	if t != text or c != num or moving or _worked: 
		if t != text: was = text if clock - since < .2 and not told else ""; num = ""; since = clock
		if c != num and num: bumped = clock
		text = t; num = c; goal.queue_redraw()
	_worked = moving; goal.visible = not told and not hud.edit and text != ""
	if strip.visible:
		ids = ORDER.filter(func(id: String) -> bool: return game.camp.bag.count(id) > 0); var k := ",".join(ids.map(func(id: String) -> String: return id + note(id))); if k != key or clock - strip_at < .8: key = k; strip.queue_redraw()
	if list.visible and (clock - list_at < .4 or Engine.get_process_frames() % 15 == 0): list.queue_redraw()
	var d := game.guide.distance_to(game.cam.global_position) if game.guide != Vector3.INF else 0.0; var want := 1.0 if d > 2.4 and not hud.edit and not strip.visible and not list.visible else 0.0; var was := seen; seen = lerpf(seen, want, 1 - exp(-dt * 8)); var near_ := game.walker != null and game.waits.any(func(w: Dictionary) -> bool: return w.at.distance_to(game.cam.global_position) < NEAR); if seen > .02 or was > .02 or near_ or near_was: mark.queue_redraw()
	near_was = near_
var _worked := false
