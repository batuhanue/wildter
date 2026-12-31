class_name Bot extends Control
## An opt-in, local endurance driver. Normal saves are never used by this mode.
## Missions use the game's actions and simulation. A timed-out step is explicitly
## marked assisted, never reported as a successful gameplay assertion.
const FLAG := "user://test-active.json"
const STATE := "user://test-bot.json"
const ACTIONS := ["tunnel_start", "tunnel_open", "tunnel_pass", "tunnel_done", "port_start", "port_built", "port_supply", "port_done", "peak_start", "peak_loaded", "peak_pass", "peak_done", "north_start", "north_timber", "north_open", "north_supply", "north_export", "timber_accept", "timber_load", "timber_deliver", "wood_choice", "pass_plan", "pass_crates", "camp_story", "catalogue", "own", "start", "camphome", "tyres", "jackdown", "metal", "brush", "tarp", "plant", "tie", "light", "stoke", "boil", "pour", "cook", "scoop", "axe", "fell", "limb", "split", "stack", "fish", "eatfish", "sleep", "fuel", "board", "accept", "load", "deliver", "goods", "money", "tentmoney", "sell", "sellsmoked", "soft", "hard", "summit", "sights", "tentkit", "roofkit", "camp", "hearth", "tent", "rack", "table", "lamp", "smoke", "deck", "barrel", "awning", "gear", "plot", "stock", "built", "sleephome", "level"]
const CODES := {
 "OY-01": "Uygulama arka plana alındı", "OY-02": "Uygulamaya dönüldü", "OY-03": "Android ısıl kısıtlama bildirdi",
 "BT-01": "Test başladı", "BT-02": "Test kullanıcı tarafından durduruldu", "BT-03": "Kesilen test sürdürüldü",
 "NV-01": "İlerleme yok; geri manevra", "NV-02": "Yol kurtarması; konum müdahalesi", "NV-03": "Hedefe ulaşılamadı",
 "AR-01": "Araç devrildi", "AR-02": "Araç suya gömüldü", "AR-03": "Geçersiz fizik konumu",
 "AR-04": "Araçtan inildi ve yedek araç getirildi", "AR-05": "Test yakıt ikmali", "AR-06": "Lastik servis müdahalesi",
 "GR-01": "Görev başladı", "GR-02": "Görev bitti", "GR-03": "Adım zaman aşımı; destekli geçiş",
 "GR-07": "Görev adımı için sürücü tanımlı değil", "GR-04": "Test malzemesi sağlandı", "GR-05": "Görev adımı gerçek eylemle tamamlandı", "GR-06": "Görev akışı tamamlandı; serbest dolaşım",
 "BN-01": "Kayık denemesi başladı", "BN-02": "Kayık denemesi tamamlandı", "BN-03": "Kıyıya çıkışta test kurtarması",
 "TS-01": "Test kaydı yazılamadı", "TS-02": "Araç değiştirildi", "TS-03": "Rapor dışa aktarıldı", "TS-04": "Kayıt geri yüklendi"
}
static var on := false
static var again := false
var main: Node; var menu: Menu; var report: Report; var sheet: Sheet; var book: Catalogue; var chart: BigMap; var tour: Tour
var game: Game; var tele: Telemetry; var foot_shape := CapsuleShape3D.new()
var stage := "görevler"; var doing := "Hazırlanıyor"; var view := ""; var results: Array = []
var keep_on_before := false
var active := false; var ending := false; var paused := false; var elapsed := 0.0; var save_at := 0.0
var destination := Vector3.INF; var path := PackedVector2Array(); var cursor := 0; var walking := false; var radius := 3.0
var nav_progress_at := 0.0; var funding_goal := 0; var progress_state := ""
var best_distance := INF; var progress_clock := 0.0; var ai_us := 0; var ai_ticks := 0
var stuck := 0.0; var back_up := 0.0; var last_place := Vector3.INF; var failures := 0; var rescue_clock := 0.0
var visited := {}; var reached := {}; var targets: Array[Vector3] = []; var target_i := 0; var lap := 0; var changes := 0
var unsupported := {}
var current := {}; var current_step := ""; var step_at := 0.0; var step_count := 0.0; var next_action := 0.0
var label := Label.new(); var panel := VBoxContainer.new(); var end_panel: PanelContainer; var last_report := {}; var last_path := ""
var fish_power := .6
var limit_frames := 0; var frames_seen := 0
var limit := 0.0; var resume_save := false; var diagnostic := false; var last_rotation := 0.0

static func hours(s: float) -> String: return "%02d:%02d:%02d" % [int(s) / 3600, int(s) / 60 % 60, int(s) % 60]
static func wake() -> void:
	if on: return
	var args := OS.get_cmdline_user_args()
	if "--bot" in args: on = true; again = "--bot-resume" in args
	elif FileAccess.file_exists(FLAG): on = true; again = true
static func begin(tree: SceneTree) -> void:
	if on: return
	on = true; again = false
	var f := FileAccess.open(FLAG, FileAccess.WRITE)
	if f: f.store_string("{\"active\":true}"); f.close()
	DirAccess.remove_absolute("user://save-test.json"); DirAccess.remove_absolute(STATE)
	tree.reload_current_scene()

func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; process_physics_priority = -100; set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	foot_shape.radius = .3; foot_shape.height = 1.7
	game = main.game; game.story.roam = false; active = true; resume_save = again and not game.fresh
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--bot-seconds="): limit = maxf(1, float(a.trim_prefix("--bot-seconds="))); diagnostic = true
		if a.begins_with("--bot-frames="): limit_frames = maxi(1, int(a.trim_prefix("--bot-frames="))); diagnostic = true
		if a == "--bot-roam": stage = "dolaşım"; diagnostic = true
	menu.close(); game.fresh = false; Freight.demo = false
	if not resume_save and stage == "görevler": Prologue.begin(game)
	elif stage == "dolaşım": game.camp.hangar.own(Cars.FIRST); game.reset(Vector3(NAN, 0, 0)); game.phase = "RUNNING"
	if resume_save: _restore()
	report.set_on(false)
	tele = Telemetry.new(); tele.main = main; tele.game = game; tele.report = report; tele.bot = self; add_child(tele); report.measure(true)
	position = Vector2.ZERO; panel.position = Vector2(24, 12); panel.mouse_filter = MOUSE_FILTER_IGNORE; add_child(panel)
	label.add_theme_font_size_override("font_size", 22); label.add_theme_constant_override("outline_size", 5); label.add_theme_color_override("font_outline_color", Color.BLACK); panel.add_child(label)
	var controls := HBoxContainer.new(); panel.add_child(controls)
	controls.add_child(Ui.button("Durdur ve rapor", stop, true, "", 22, Vector2(250, 56)))
	controls.add_child(Ui.button("Ara raporu kaydet", export_report, false, "", 22, Vector2(250, 56)))
	keep_on_before = DisplayServer.screen_is_kept_on(); DisplayServer.screen_set_keep_on(true); tele.event("BT-03" if resume_save else "BT-01")
	if stage == "dolaşım": _tour_targets()
	if "--bot-manual" not in OS.get_cmdline_user_args(): _run.call_deferred()

func _run() -> void:
	while active:
		if paused: await _wait(.2); continue
		if game.freight.travelling(): doing = "Tünel" if game.freight.tunnel.moving else "Feribot"; await _wait(.5); continue
		if game.cinema.on: doing = "Sinematik"; await _wait(.5); continue
		if stage == "görevler": await _mission()
		else: await _roam()
		await _wait(.2)
func _wait(seconds: float) -> void:
	var until := Time.get_ticks_msec() + int(seconds * 1000)
	while active and Time.get_ticks_msec() < until: await get_tree().process_frame
func _process(_dt: float) -> void:
	if not active: return
	frames_seen += 1
	if diagnostic and limit_frames > 0 and frames_seen >= limit_frames: stop()
func _physics_process(dt: float) -> void:
	if not active or paused or report.touring: return
	var own_start := Time.get_ticks_usec()
	elapsed += dt; save_at += dt; rescue_clock = maxf(0, rescue_clock - dt)
	if diagnostic and limit > 0 and elapsed >= limit: stop(); return
	if game.frozen: game.frozen = false
	if game.cinema.on or game.freight.travelling(): return
	var p := game.place()
	if not p.is_finite() or p.y < -100 or maxf(absf(p.x), absf(p.z)) > World.HALF - 2: tele.event("AR-03"); _recover(true); return
	visited[Vector2i(floori(p.x / Telemetry.CELL), floori(p.z / Telemetry.CELL))] = true
	if rescue_clock <= 0 and not Prologue.on(game):
		if game.fallen > 3: tele.event("AR-01"); _recover(true)
		elif game.drowned(): tele.event("AR-02"); _recover(true)
		elif game.camp.fuel.tank < 2: game.camp.fuel.tank = Fuel.size; tele.event("AR-05")
		elif game.truck.kit.spare.torn.has(true): game.truck.kit.renew(); tele.event("AR-06")
	if destination != Vector3.INF: _steer(dt)
	var w := game.camp.work
	if w:
		if w is Saw:
			if _saw_input(w, game.held.has("hold")): game.held.hold = 1.0
			else: game.held.erase("hold")
		elif w is Chop and not w.stroke and absf(w.needle() - w.at) < w.wide * .25: game.camp.strike()
	var fish := game.camp.line
	if fish:
		if _fish_input(fish): game.held.hold = 1.0
		else: game.held.erase("hold")
	if save_at >= 60: save_at = 0; _save()
	ai_us += Time.get_ticks_usec() - own_start; ai_ticks += 1
	label.text = "TEST · %s · %s\n%s · %.1f FPS · %d hücre · %d hata" % [hours(elapsed), stage, doing.left(65), Engine.get_frames_per_second(), visited.size(), tele.ear.total]

func _steer(dt: float) -> void:
	var p := game.place(); var goal := Vector2(destination.x, destination.z); var here := Vector2(p.x, p.z)
	var remaining := here.distance_to(goal)
	if remaining < best_distance - .75: best_distance = remaining; progress_clock = 0; nav_progress_at = elapsed
	else: progress_clock += dt
	if progress_clock > 20 and rescue_clock <= 0:
		tele.event("NV-01", "hedefe yaklaşılmıyor · " + doing); _recover(false); progress_clock = 0; best_distance = INF; return
	if here.distance_to(goal) < radius:
		game.held.erase("gas"); game.held.brake = 1.0; game.stick = Vector2.ZERO; return
	if last_place == Vector3.INF: last_place = p
	if p.distance_to(last_place) > 1.5: last_place = p; stuck = 0
	else: stuck += dt
	if stuck > 12 and rescue_clock <= 0:
		failures += 1; stuck = 0; rescue_clock = 4; back_up = 3; tele.event("NV-01", doing)
		if failures >= 3: _recover(false)
	if game.walker:
		var d := goal - here; var desired := atan2(d.x, d.y); var space := game.get_world_3d().direct_space_state
		game.yaw = desired
		for offset in [0.0, .45, -.45, .9, -.9, 1.5, -1.5, 2.2, -2.2]:
			var angle: float = desired + offset; var q := p + Vector3(sin(angle), 0, cos(angle)) * 1.5; q.y = World.height(q.x, q.z) + .1
			if World.kind(destination.x, destination.z) != 6 and World.kind(q.x, q.z) == 6: continue
			if absf(q.y - p.y) > 1.0 and not game.walker.swim: continue
			if _clear_foot(space, q): game.yaw = angle; break
		game.stick = Vector2(0, -1); game.sprint = true; return
	while cursor < path.size() - 1 and here.distance_to(path[cursor]) < 7: cursor += 1; nav_progress_at = elapsed
	var q := path[cursor] if cursor < path.size() else goal
	var d := q - here; var heading := game.truck.global_basis.z; var angle := wrapf(atan2(d.x, d.y) - atan2(heading.x, heading.z), -PI, PI)
	game.wheel = clampf(angle * 1.8, -1, 1); game.truck.handbrake = false; game.truck.box.auto = true
	var speed := absf(game.truck.speed); var desired := 3.0 if absf(angle) > .8 else 6.0 if absf(angle) > .35 else 12.0
	if here.distance_to(goal) < 20: desired = minf(desired, maxf(1.2, here.distance_to(goal) * .24))
	game.reverse = back_up > 0; if back_up > 0: back_up -= dt; game.wheel = -game.wheel; desired = 2.5
	game.held.erase("brake"); game.held.erase("gas")
	if speed > desired + .8: game.held.brake = .65
	else: game.held.gas = clampf((desired - speed) * .25, .18, .85)
	if game.phase == "OFF": game.press("ignition")

func _travel(to: Vector3, foot := true, reach := 2.5) -> bool:
	if not active or not to.is_finite(): return false
	if foot and not game.walker:
		if absf(game.truck.speed) > .8:
			game.held = {brake = 1.0}; await _wait(2)
		game.toggle_seat()
	elif not foot and game.walker:
		var car := game.truck.global_position
		if Vector2(game.place().x - car.x, game.place().z - car.z).length() > 4:
			await _travel(car, true, 2.5)
		if not active: return false
		if game.camp.hands_full(): game.camp.put_down(game.place(), game.yaw)
		game.toggle_seat()
		if game.walker: return false
	destination = to; walking = foot; radius = reach; stuck = 0; progress_clock = 0; best_distance = Vector2(game.place().x - to.x, game.place().z - to.z).length(); failures = 0; last_place = Vector3.INF; cursor = 1
	path = PackedVector2Array([Vector2(game.place().x, game.place().z), Vector2(to.x, to.z)]) if foot else Route.net().route(game.place(), to, game.blocked_road(), game.freight.northern_block()).points
	var start := elapsed
	while active and elapsed - start < (120.0 if foot else 240.0):
		var p := game.place()
		if Vector2(p.x - to.x, p.z - to.z).length() < reach: destination = Vector3.INF; game.stick = Vector2.ZERO; game.held = {brake = 1.0}; game.wheel = 0; return true
		if game.cinema.on: destination = Vector3.INF; return true
		await _wait(.2)
	destination = Vector3.INF; game.stick = Vector2.ZERO; game.held.clear()
	if active: tele.event("NV-03", doing)
	return false
func _recover(replace: bool) -> void:
	if rescue_clock > 0 and replace: return
	rescue_clock = 8; game.held.clear(); game.stick = Vector2.ZERO
	var p := game.place(); if not p.is_finite(): p = Vector3(Game.HOME.x, 0, Game.HOME.z)
	var pos := Vector2(p.x, p.z); var net := Route.net(); var i := net.nearest(pos)
	if i >= 0: pos = net.p[i]
	if destination.is_finite() and cursor < path.size():
		var next_point := path[cursor]; var from := Vector2(p.x, p.z); var distance := from.distance_to(next_point)
		pos = from.lerp(next_point, minf(1, 30.0 / maxf(.01, distance)))
		if distance < 30: cursor = mini(cursor + 1, maxi(0, path.size() - 1))
	var clear := SaveGame.clear_of(pos.x, pos.y, 4); var at := Vector3(clear.x, 0, clear.y)
	if replace:
		# Exercise leaving the failed car before loading the replacement model.
		if not game.walker: game.stand(p + Vector3(3, 0, 0), 0)
		var ids := [Cars.FIRST] + Cars.all.keys(); var id: String = ids[changes % ids.size()]; changes += 1
		game.drive(id); game.camp.hangar.own(id); tele.event("AR-04", id)
	game.reset(at, atan2(destination.x - at.x, destination.z - at.z) if destination.is_finite() else 0.0)
	game.camp.fuel.tank = Fuel.size; game.phase = "RUNNING"; game.truck.handbrake = false
	if walking: game.stand(at + Vector3(2, World.height(at.x, at.z) + .1, 0), 0)
	game.needs.hunger = 100; game.needs.thirst = 100; game.needs.energy = 100; game.needs.warmth = 100
	stuck = 0; failures = 0; last_place = Vector3.INF; tele._at = Vector3.INF; tele.event("NV-02", "yaya" if walking else "araç")
	if stage == "görevler" and current: current.zorla += 1

func _sync_missions() -> void:
	for chapter in Story.book:
		for mission in chapter.missions:
			if not game.story.done.has(mission.id) or results.any(func(r: Dictionary) -> bool: return r.id == mission.id): continue
			results.append({id = mission.id, ad = mission.name, durum = "eşzamanlı bitti", baslangic_sn = null, bitis_sn = roundi(elapsed), sure_sn = null, zorla = 0, adimlar = [], dogrulama = "Görev defterinden doğrulandı; ayrı adım ölçümü yok"})
			tele.event("GR-02", mission.id + " · eşzamanlı")
func _mission() -> void:
	var s := game.story; var m := s.now()
	_sync_missions()
	for r in results:
		if r.durum == "sürüyor" and s.done.has(r.id):
			for step in r.adimlar:
				if step.sonuc == "sürüyor": step.sonuc = "eylemle tamamlandı"; step.sure_sn = roundi(elapsed - step.baslangic_sn)
			r.durum = "destekli" if r.zorla > 0 else "bitti"; r.sure_sn = roundi(elapsed - r.baslangic_sn); tele.event("GR-02", r.id)
	if m.is_empty(): stage = "dolaşım"; doing = "Harita turu"; tele.event("GR-06"); _tour_targets(); return
	if current.get("id", "") != m.id:
		current = {}; for r in results: if r.id == m.id: current = r
		if current.is_empty(): current = {id = m.id, ad = m.name, durum = "sürüyor", baslangic_sn = roundi(elapsed), sure_sn = 0, zorla = 0, adimlar = []}; results.append(current)
		tele.event("GR-01", m.id)
	var step := s.step(); var key := "%s:%d" % [m.id, s.turn()]
	if key != current_step:
		game.camp.line = null; game.camp.work = null; game.held.erase("hold")
		if current_step and current.adimlar and current.adimlar.back().sonuc == "sürüyor":
			current.adimlar.back().sonuc = "eylemle tamamlandı"; current.adimlar.back().sure_sn = roundi(elapsed - current.adimlar.back().baslangic_sn)
		current_step = key; step_at = elapsed; step_count = s.count[s.turn()]
		if current.adimlar and int(current.adimlar.back().adim) == s.turn() and current.adimlar.back().sonuc == "sürüyor":
			step_at = current.adimlar.back().baslangic_sn
		else:
			current.adimlar.append({adim = s.turn(), metin = step.text, baslangic_sn = roundi(elapsed), sonuc = "sürüyor"})
	doing = "%s · %s" % [m.name, step.text]
	var i := s.turn(); await _perform(step)
	if not active: return
	if s.done.has(m.id) or s.now().get("id", "") != m.id or s.turn() != i:
		current.adimlar.back().sonuc = "eylemle tamamlandı"; current.adimlar.back().sure_sn = roundi(elapsed - step_at); tele.event("GR-05", key); return
	if s.count[i] > step_count: step_count = s.count[i]; step_at = elapsed
	if nav_progress_at > step_at: step_at = nav_progress_at
	var economy := "%d:%d:%d" % [game.freight.till, game.freight.deliveries, game.freight.logs]
	if economy != progress_state: progress_state = economy; step_at = elapsed
	if step.get("on", "") == "smoke" and game.camp.campsite.fish > 0 and game.camp.clock - game.camp.campsite.hung < Campsite.CURE: step_at = elapsed
	if elapsed - step_at > 240:
		# Keep the endurance run alive, but do not pass this as a gameplay test.
		tele.event("GR-03", key + " · " + step.text); current.zorla += 1; current.adimlar.back().sonuc = "zaman aşımı; destekli geçiş"; current.adimlar.back().gercek_sayac = s.count[i]; current.adimlar.back().sure_sn = roundi(elapsed - step_at)
		var c: PackedFloat64Array = s.counts[m.id]; c[i] = Story.need(step); s.counts[m.id] = c; s.look(); current_step = ""

func _clear_foot(space: PhysicsDirectSpaceState3D, feet: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); q.shape = foot_shape; q.transform.origin = feet + Vector3(0, .97, 0)
	if game.walker: q.exclude = [game.walker.get_rid()]
	return space.intersect_shape(q, 1).is_empty()
func _face(p: Vector3, off := 1.4) -> bool:
	if not p.is_finite() or not active: return false
	var d := Vector2(game.place().x - p.x, game.place().z - p.z).normalized(); if d == Vector2.ZERO: d = Vector2(0, 1)
	var at := Vector3(p.x + d.x * off, 0, p.z + d.y * off); at.y = World.height(at.x, at.z) + .1
	var base := atan2(d.x, d.y); var space := game.get_world_3d().direct_space_state
	for i in 8:
		var angle: float = base + i * PI / 4; var candidate := Vector3(p.x + sin(angle) * off, 0, p.z + cos(angle) * off); candidate.y = World.height(candidate.x, candidate.z) + .1
		if World.kind(candidate.x, candidate.z) != 6 and _clear_foot(space, candidate): at = candidate; break
	if not await _travel(at, true, .65): return false
	if not active or not game.walker: return false
	var eye := game.walker.eye(); var v := p - eye; game.yaw = atan2(v.x, v.z); game.pitch = atan2(v.y, Vector2(v.x, v.z).length()); game.eye_next = eye; game._aim(); return true
func _near(l: Array) -> Dictionary: return Guide.near(l, game.place())
func _point(d: Dictionary, up := .3) -> Vector3: return Vector3(d.x, World.height(d.x, d.z) + up, d.z) if d else Vector3.INF
func _pack(id: String, n := 1) -> bool:
	var c := game.camp
	if c.bag.count(id) >= n: return true
	for i in c.trunk.slots.size():
		if c.trunk.slots[i] and c.trunk.slots[i][0] == id: c.trunk.move(i, c.bag); c.took(id)
	return c.bag.count(id) >= n
func _obtain(id: String, n := 1) -> void:
	var c := game.camp
	if _pack(id, n): return
	if id in ["metal", "brush", "wood"]:
		for attempt in 12:
			if not active or c.bag.count(id) >= n: return
			var finds := c.finds.filter(func(f: Dictionary) -> bool: return f.kind == id or id == "wood" and f.kind == "pallet")
			var item := _near(finds)
			if item.is_empty() or c.bag.room(id) == 0: break
			if await _face(_point(item, .15)): c.use({kind = "find", find = item})
			else: break
	_supply(id, n)
func _supply(id: String, n := 1) -> void:
	if _pack(id, n): return
	# Test-only material fixture. Counted explicitly, never applied to the player's save.
	var got := game.camp.bag.add(id, maxi(0, n - game.camp.bag.count(id)))
	if got: tele.event("GR-04", "%s × %d" % [id, got]); current.zorla = current.get("zorla", 0) + 1
func _work() -> void:
	game.held.hold = 1.0; await _wait(2); game.held.erase("hold")
func _perform(s: Dictionary) -> void:
	var c := game.camp; var what: String = s.get("on", s.get("has", "")); var at := Guide.find(game)
	if what not in ACTIONS:
		if not unsupported.has(what): unsupported[what] = true; tele.event("GR-07", what)
		await _wait(1); return
	match what:
		"catalogue", "own":
			var desk := c.hangar.at(Hangar.DESK.x, 1.2, Hangar.DESK.z)
			if await _face(desk):
				if what == "catalogue": Prologue.step(game)
				else: Prologue.ordered(game, Cars.FIRST)
		"start":
			if game.walker: await _travel(game.truck.global_position, false, 3)
			if game.phase == "OFF": game.press("ignition")
			await _wait(3)
		"camphome": await _travel(Vector3(Game.HOME.truck[0], 0, Game.HOME.truck[1]), false, 10)
		"tyres", "jackdown":
			var k := game.truck.kit.spare; var wheel: int = int(k.job.get("wheel", Prologue.WHEEL)); var h := Gear.HUBS[wheel]; var p := c.beside(h.x * 1.8, h.y)
			if await _face(p + Vector3(0, .35, 0), .7):
				if k.job.is_empty() or k.job.get("wait", false): c.use({kind = "wheel", wheel = wheel, side = 1})
				await _wait(2)
		"metal", "brush":
			var item := _near(c.finds.filter(func(f: Dictionary) -> bool: return f.kind == what))
			if item and await _face(_point(item, .15)): c.use({kind = "find", find = item})
		"tarp": _pack("tarp")
		"plant", "tie":
			var roof := c.shelter
			if roof.at.is_empty():
				_supply("metal", 4)
				for r in range(5, 24, 3):
					var spot := {x = Game.HOME.x + r, z = Game.HOME.z + 4, yaw = 0.0}
					if roof.level(spot) and c._site(spot.x, spot.z, 1.35).is_empty(): roof.ghost = spot.merged({ok = true}); break
				var plan := roof.ghost.duplicate()
				if plan.get("ok", false) and await _face(_point(plan), 1.6): roof.ghost = plan; c._use_roof("site", 0); await _work()
			else:
				var i := roof.planted.find(false) if what == "plant" else roof.tied.find(false)
				if i >= 0 and await _face(roof.foot(i) + Vector3(0, .2, 0) if what == "plant" else roof.top(i), .9): c._use_roof("post" if what == "plant" else "tie", i); await _work()
		"light", "stoke", "boil", "pour", "cook":
			if what == "cook" and c.bag.count("fish") < 2: await _fish_stock(2); return
			var f := _near(c.fires)
			if not f or not await _face(_point(f, .35)): return
			_supply("matches"); _supply("can"); var t := {kind = "fire", fire = f}
			if what == "stoke": _supply("wood"); c.alt(t)
			elif what == "light": _supply("brush", 3); for i in 3: c.alt(t)
			if what == "cook":
				await _fish_stock(2)
				if f.fuel <= 0:
					await _obtain("brush")
					if not await _face(_point(f, .35)): return
					c.alt(t)
				if not f.lit: c.use(t)
			if what == "boil":
				if c.hand.get("id", "") == "pot": c.use(t)
				if f.fuel < 10: _supply("brush", 3); c.alt(t)
				if not f.lit: c.use(t)
				await _wait(2)
			else: c.use(t)
		"scoop":
			_supply("pot"); var shore := LifeSound.shore_of(game.place().x, game.place().z)
			if await _face(shore, 1.5): c.use({kind = "water"})
		"axe", "fell", "limb", "split":
			var types: Array = ["block"] if what == "axe" else ["tree"] if what == "fell" else ["bough"] if what == "limb" else ["timber"]
			var sites := c.things.all(types[0])
			if what == "axe": sites = sites.filter(func(q: Dictionary) -> bool: return q.id == "chop_block")
			elif what == "fell": sites = sites.filter(func(q: Dictionary) -> bool: return not c._is_fruit(q))
			var site := _near(sites)
			if site and await _face(_point(site, 1.1 if what == "fell" else .5), 1.9):
				c.use({kind = "axe" if what == "axe" else "chop", site = site}); await _wait(3)
		"stack":
			var rack := _near(c.racks.filter(func(r: Dictionary) -> bool: return r.own))
			if rack and await _face(_point(rack, .8)): await _obtain("wood", 6); if await _face(_point(rack, .8)): c.use({kind = "rack", rack = rack})
		"fish": await _fish_stock(0, true)
		"eatfish":
			if c.bag.count("cookedFish") == 0: await _perform({on = "cook"})
			else: c.eat()
		"sleep":
			var tent := _near(c.tents)
			if tent and await _face(_point(tent, .8), 2): c.sleep(game.day, tent, 7)
		"fuel":
			if not await _fund(20): return
			if not c.fuel.pumps.is_empty():
				var p: Vector3 = c.fuel.pumps[0].at
				if await _travel(p + Vector3(2, 0, 0), false, 5):
					await _face(p + Vector3(0, 1, 0)); c.use({kind = "fuel", what = "pump", pump = 0}); c.use({kind = "fuel", what = "filler", pump = 0}); game.held.hold = 1.0; await _wait(8); game.held.erase("hold")
		"board":
			var b := _near(c.boards)
			if b and await _face(_point(b, 1.4)): game.story.tell("board")
		"timber_accept", "timber_load", "timber_deliver":
			await _haul(false, true)
		"wood_choice", "pass_plan", "pass_crates":
			var work := game.freight
			if work.active or (what == "wood_choice" and work.wood_share.is_empty()):
				await _haul(false, true)
				return
			var board := _near(c.boards)
			if board and await _face(_point(board, 1.4)):
				if what == "wood_choice": c.assign_wood_share("camp")
				else: work.start_crossing(work.crossing.plan if work.crossing.plan else "repair")
		"tunnel_start", "tunnel_open", "tunnel_pass", "tunnel_done":
			if game.freight.active:
				await _haul(false)
			else:
				var board := _near(c.boards)
				if board and await _face(_point(board, 1.4)): game.freight.start_tunnel()
		"port_start", "port_built", "port_supply", "port_done":
			if game.freight.active:
				await _haul(false)
			else:
				var board := _near(c.boards)
				if board and await _face(_point(board, 1.4)): game.freight.start_ferry()
		"peak_start", "peak_loaded", "peak_pass", "peak_done":
			if game.freight.active:
				await _haul(false)
			else:
				var board := _near(c.boards)
				if board and await _face(_point(board, 1.4)): game.freight.start_peak()
		"north_start", "north_timber", "north_open", "north_supply", "north_export":
			if game.freight.active:
				await _haul(false)
			else:
				var board := _near(c.boards)
				if board and await _face(_point(board, 1.4)): game.freight.start_north()
		"camp_story":
			if not await _travel(at, false, 10): return
			if game.day.minutes < 1140 or game.day.minutes >= 1320:
				var shelter := _near(c.tents)
				if game.day.minutes >= 1125 and game.day.minutes < 1140:
					await _wait(2)
					return
				if shelter and await _face(_point(shelter, .8), 2): c.sleep(game.day, shelter, 19)
				await _wait(.4)
			if game.residents.stations[0] == "camp" and not game.residents.walking[0]:
				if await _face(game.residents.actors[0].position + Vector3.UP * 1.35):
					if game.aim.get("resident", -1) == 0:
						game.press("act")
						if sheet.visible: sheet.close()
		"accept", "load", "deliver", "goods", "money", "tentmoney": await _haul(what == "goods")
		"sell", "sellsmoked":
			var shop := _near(c.shops)
			if shop and await _face(_point(shop, 1.3)): c.sell(game.freight, "smokedFish" if what == "sellsmoked" else "fish")
		"soft", "hard":
			if await _face(game.truck.global_position + Vector3(2, .3, 0)):
				for i in 4:
					var t := {kind = "wheel", wheel = i, side = 1}
					if what == "soft": c.use(t)
					else: c.alt(t)
				await _wait(2)
		"summit": await _travel(at, false, 20)
		"sights":
			if await _travel(at, false, 6): await _wait(2.5)
		"tentkit", "roofkit":
			var wanted: Array = ["canvas", "nails"] if what == "tentkit" else ["canvas"]
			var missing := wanted.filter(func(id: String) -> bool: return c.bag.count(id) + c.trunk.count(id) == 0)
			var price: int = missing.reduce(func(n: int, id: String) -> int: return n + Freight.SHOP[id], 0)
			if not await _fund(price): return
			var shop := _near(c.shops)
			if shop and await _face(_point(shop, 1.3)):
				for id in missing: game.freight.buy(id, c.bag, c.trunk)
		"camp", "hearth", "tent", "rack", "table", "lamp", "smoke", "deck", "barrel", "awning":
			await _build(what)
		"gear":
			if not await _fund(Freight.GEAR.rack[2]): return
			var shop := _near(c.shops)
			if shop and await _face(_point(shop, 1.3)): game.freight.upgrade("rack")
		"plot", "stock", "built", "sleephome":
			var p := _near(game.plots.list.filter(func(q: Dictionary) -> bool: return q.owned))
			if p.is_empty(): p = _near(game.plots.list)
			if p and not p.owned and not await _fund(int(p.price)): return
			if p and what in ["built", "sleephome"] and p.stage == 0 and not await _fund(Plots.FEE): return
			if p and await _travel(_point(p), true, 5):
				if what == "stock":
					await _obtain("wood", 6); await _obtain("metal", 6)
					if not await _travel(_point(p), true, 5): return
				if what == "sleephome" and p.stage >= Plots.DONE: c.sleep(game.day, p, 7)
				else: game.plots.use(p, c.bag)
		"level": await _haul(false)
		_: await _wait(1)
	game.story.look()

func _saw_input(saw: Saw, down: bool) -> bool:
	if not saw.running(): return true
	if down: return saw.rev > .5
	return saw.rev > .72
func _fish_input(fish: Angling) -> bool:
	match fish.phase:
		"ready": return true
		"load": return fish.power < fish_power
		"wait": return fish.biting()
		"fight": return fish.tension + fish._speed * .22 < fish.at
	return false
func state() -> Dictionary:
	var p := game.place(); var c := game.camp; var fish := c.line
	return {para = game.freight.till, para_hedefi = funding_goal, gorev_sayaci = Array(game.story.count), hedef = [destination.x, destination.z] if destination.is_finite() else [], hedef_mesafe = Vector2(p.x - destination.x, p.z - destination.z).length() if destination.is_finite() else null, yol_noktasi = cursor, yol_noktalari = path.size(), takilma_sn = stuck, geri_manevra_sn = back_up, gaz = game.held.get("gas", 0), fren = game.held.get("brake", 0), direksiyon = game.wheel if is_finite(game.wheel) else null, yakit_l = c.fuel.tank, lastik_psi = Array(game.truck.kit.cold), arac_diklik = game.truck.global_basis.y.y, yuk = game.freight.logs, yuk_sagligi = game.freight.condition, olta = {evre = fish.phase, mesafe = fish.dist, gerilim = fish.tension, hedef_gerilim = fish.at, atis = fish.power} if fish else {}, acik_is = c.work.job if c.work else "", ihtiyaclar = {aclik = game.needs.hunger, susuzluk = game.needs.thirst, enerji = game.needs.energy, sicaklik = game.needs.warmth}}
func _fish_stock(n: int, catch_more := false) -> void:
	var c := game.camp
	if c.bag.count("fish") >= n and not catch_more: c.line = null; game.held.erase("hold"); return
	_supply("rod"); var shore := LifeSound.shore_of(game.place().x, game.place().z)
	if not c.line and await _face(shore, 1.5): c.alt({kind = "water"})
	if c.line and c.line.phase in ["ready", "load"]:
		var p := game.place(); var best := INF; var yaw := game.yaw
		for j in 24:
			var a := j * TAU / 24
			for distance in [6.0, 9.0, 12.0, 16.0]:
				if World.kind(p.x + sin(a) * distance, p.z + cos(a) * distance) != 6: continue
				var score := absf(wrapf(a - yaw, -PI, PI)) + absf(distance - 9) * .05
				if score < best: best = score; game.yaw = a; fish_power = (distance - Angling.LINE.near) / (Angling.LINE.far - Angling.LINE.near)
	await _wait(2)
func _fund(amount: int) -> bool:
	if game.freight.money >= amount: funding_goal = 0; return true
	funding_goal = amount
	await _haul(false)
	return false
func _haul(goods: bool, timber := false) -> void:
	var f := game.freight
	if f.active.is_empty():
		var offers := f.offers.filter(func(j: Dictionary) -> bool: return j.load != "log") if goods else f.offers
		if timber: offers = offers.filter(func(j: Dictionary) -> bool: return j.load == "log")
		if offers.is_empty(): f.refresh(); return
		f.accept(offers[0])
	var goal := f.goal()
	if await _travel(goal, false, 5):
		game.held = {brake = 1.0}; game.truck.handbrake = true; await _wait(8); game.truck.handbrake = false
func _build(what: String) -> void:
	var c := game.camp; var camp := c.campsite
	if camp.at.is_empty():
		if await _face(Vector3(Game.HOME.x + 35, World.height(Game.HOME.x + 35, Game.HOME.z + 15), Game.HOME.z + 15)):
			c.campsite.ghost = {x = game.place().x + 3, z = game.place().z, yaw = 0.0, ok = true}; c._use_camp({})
		return
	var id := what
	if what == "smoke" and camp.done.has("smoke"):
		var site: Dictionary = camp.sites.get("smoke", {})
		if c.bag.count("fish") < 4 and camp.fish == 0: await _fish_stock(4); return
		if site and await _face(_point(site, 1.1)): await _obtain("brush"); c.use({kind = "smoker", site = site}); await _wait(2)
		return
	if not Campsite.PART.has(id): return
	var part: Dictionary = Campsite.PART[id]
	if await _face(_point(Campsite.place(part, camp.at), minf(part.h * .75, 1.1)), 1.8):
		for e in camp.lack(part):
			if e[0] == "stone" and c._has("stone") == 0:
				var stones := c.things.all("stone").filter(func(t: Dictionary) -> bool: return Things.kg(t) < Things.LIFT.hand)
				var stone := _near(stones)
				if stone and await _face(_point(stone)): c.use({kind = "stone", site = stone})
			elif Bag.ITEMS.has(e[0]): await _obtain(e[0], mini(6, e[1]))
		if not await _face(_point(Campsite.place(part, camp.at), minf(part.h * .75, 1.1)), 1.8): return
		c._use_camp(part); await _work()

func _tour_targets() -> void:
	targets.clear(); var net := Route.net()
	# A deterministic sweep, including the edge and off-road cells, repeats indefinitely.
	for z in range(-int(World.HALF) + 60, int(World.HALF), 120):
		var row: Array[Vector3] = []
		for x in range(-int(World.HALF) + 60, int(World.HALF), 120):
			if World.kind(x, z) != 6: row.append(Vector3(x, World.height(x, z), z))
		if (z + int(World.HALF)) / 120 % 2: row.reverse()
		targets.append_array(row)
	for t in World.t.towns + World.t.sights: targets.push_front(Vector3(t.x, World.height(t.x, t.z), t.z))
	for i in range(0, net.p.size(), 30): targets.append(Vector3(net.p[i].x, World.height(net.p[i].x, net.p[i].y), net.p[i].y))
func _roam() -> void:
	if targets.is_empty(): _tour_targets()
	if targets.is_empty(): return
	if target_i >= targets.size():
		target_i = 0; lap += 1
		targets.sort_custom(func(a: Vector3, b: Vector3) -> bool:
			var ca := Vector2i(floori(a.x / Telemetry.CELL), floori(a.z / Telemetry.CELL)); var cb := Vector2i(floori(b.x / Telemetry.CELL), floori(b.z / Telemetry.CELL))
			return not visited.has(ca) and visited.has(cb))
	var p := targets[target_i]; doing = "Harita %d/%d · tur %d" % [target_i + 1, targets.size(), lap + 1]
	var foot := target_i % 8 == 7
	if await _travel(p, foot, 6 if foot else 12): reached["%.2f,%.2f" % [p.x, p.z]] = true
	target_i += 1; game.camp.line = null; game.camp.work = null; game.held.clear()
	if elapsed - last_rotation > 180:
		last_rotation = elapsed; var ids := Cars.all.keys()
		if ids:
			var id: String = ids[changes % ids.size()]; changes += 1; game.camp.hangar.own(id); game.change(id); game.camp.fuel.tank = Fuel.size; tele.event("TS-02", id)
	game.mode = (target_i / 2) % 4
	if target_i % 8 == 0: await _water()
	if not active: return
	if target_i % 24 == 0 and DisplayServer.get_name() != "headless":
		view = "GPU katman testi"; await tour.start(); view = ""
	if not active: return
	if game.needs.weak(): _recover(false)
func _water() -> void:
	var boats := game.camp.things.all("boat").filter(func(s: Dictionary) -> bool: return Vector2(s.x - game.place().x, s.z - game.place().z).length() < 180)
	var site := _near(boats)
	if site.is_empty() or not await _face(_point(site, .5), 1.8): return
	if not active: return
	tele.event("BN-01"); doing = "Kayık ve su yüzeyi"; view = "kayık"
	game.boat.sail(site); await _wait(5)
	if not active: return
	if not game.boat.hull:
		site = _near(game.camp.things.all("boat"))
		if site: game.boat.sail(site)
	await _wait(2)
	if not active: return
	if game.boat.aboard:
		game.held.gas = .65; game.stick.x = .2; await _wait(12)
		game.held.clear(); game.stick = Vector2.ZERO
		if not active: return
		game.boat.sail({}); await _wait(1)
		if not active: return
		if game.boat.aboard: tele.event("BN-03"); walking = false; rescue_clock = 0; _recover(false)
	tele.event("BN-02"); view = ""
func covered() -> Dictionary:
	return {hucre_m = Telemetry.CELL, gezilen_hucre = visited.size(), hucreler = visited.keys().map(func(k: Vector2i) -> Array: return [k.x, k.y]), hedef = targets.size(), ulasilan_hedef = reached.size(), tur = lap, arac_degisim = changes, aktif_evre = stage, aktif_adim = doing, devam_ediyor = active}
func _save() -> void:
	SaveGame.store(game)
	var f := FileAccess.open(STATE + ".new", FileAccess.WRITE)
	if not f: tele.event("TS-01"); return
	f.store_string(JSON.stringify({stage = stage, elapsed = elapsed, results = results, target_i = target_i, lap = lap, changes = changes, reached = reached, visited = visited.keys().map(func(k: Vector2i) -> Array: return [k.x, k.y])})); f.close(); DirAccess.rename_absolute(STATE + ".new", STATE)
func _restore() -> void:
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(STATE)) if FileAccess.file_exists(STATE) else null
	if not d is Dictionary: return
	stage = d.get("stage", "görevler"); elapsed = d.get("elapsed", 0.0); results = d.get("results", []); target_i = int(d.get("target_i", 0)); lap = int(d.get("lap", 0)); changes = int(d.get("changes", 0)); reached = d.get("reached", {})
	for p in d.get("visited", []): if p is Array and p.size() == 2: visited[Vector2i(p[0], p[1])] = true
func export_report() -> void:
	if not active: return
	tele.keep(); _save(); game.say("Ara rapor oyunun test klasörüne kaydedildi", 4)
func stop() -> void:
	if ending: return
	ending = true; active = false
	if tour.busy:
		tour.cancelled = true; label.text = "Ölçüm durduruluyor…"
		while tour.busy: await get_tree().process_frame
	_save(); tele.event("BT-02"); game.held.clear(); game.wheel = NAN; game.stick = Vector2.ZERO; destination = Vector3.INF; game.frozen = true
	var got := tele.finish(); last_path = got[0]; last_report = got[1]; DirAccess.remove_absolute(FLAG); DisplayServer.screen_set_keep_on(keep_on_before); panel.hide(); get_viewport().disable_3d = true; Engine.max_fps = 30
	if diagnostic:
		print("BOT_RESULT ", JSON.stringify(last_report.ozet)); get_tree().quit(); return
	end_panel = PanelContainer.new(); end_panel.position = Vector2(70, 80); end_panel.size = get_viewport_rect().size - Vector2(140, 160); add_child(end_panel)
	var box := VBoxContainer.new(); end_panel.add_child(box); var info := Label.new(); info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; info.custom_minimum_size.x = end_panel.size.x - 30
	var s: Dictionary = last_report.ozet
	info.text = "TEST DURDURULDU\n%s · %.1f FPS · %d hata\nGörev: %s · destekli görev: %d\n%s\nEksik Android algılayıcıları raporda boş bırakılır. Destekli geçilen adımlar başarı testi sayılmaz." % [hours(elapsed), s.fps, tele.ear.total, s.gorev, s.elle_tamamlanan_adim, last_path]
	box.add_child(info); box.add_child(Ui.button("Raporu panoya kopyala", func() -> void: DisplayServer.clipboard_set(JSON.stringify(last_report)), true, "", 26, Vector2(400, 64)))
	box.add_child(Ui.button("Normal oyuna dön", func() -> void: on = false; again = false; get_tree().reload_current_scene(), false, "", 26, Vector2(400, 64)))
func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED and active: paused = true; game.held.clear(); _save(); tele.keep()
	elif what == NOTIFICATION_APPLICATION_RESUMED: paused = false
	elif what == NOTIFICATION_WM_GO_BACK_REQUEST and active: stop()
func _unhandled_key_input(e: InputEvent) -> void:
	if active and e.is_action_pressed("ui_cancel"): stop(); get_viewport().set_input_as_handled()
