class_name Report extends Node
## The performance report: what the phone did since the game was opened, as one JSON file for tuning the game without
## touching the picture. Every ten seconds a row, for every setting a summary, and the worst single frames. The rows
## also go line by line in a file of their own, so a session that ended in a crash can still be read the next time.
const LINES := "user://report.jsonl"; const BEFORE := "user://report-before.jsonl"
const EVERY := 10.0; const ROWS := 1440; const JOLTS := 150; const BUCKETS := 400 ## half milliseconds
var game: Game; var on := false; var clock := 0.0; var last := 0; var opening := {}; var rows := []; var jolts := []; var sets := {}; var news := []
var frames := PackedFloat32Array(); var gpu := 0.0; var cpu := 0.0; var timed := 0; var line: FileAccess; var pipes := 0; var calm := 0.0; var status := 0; var headroom := -1.0
var began := 0; var passed := 0; var steps := 0; var turns := 0 ## microseconds
var worked := Vector2i.ZERO ## all of both since the start: scripts of the frames, physics steps (meter.gd)
var layers := [] ## what each layer of the picture costs (tour.gd)
var touring := false ## tour.gd holds the world still; its frames belong to no setting
var bodies := 0; var spent := 0 ## scripts and physics of the last frame, microseconds
var pace: Pace; var peek := 0.0; var tele: Telemetry ## the test mode reads every frame too (telemetry.gd)
var tail := 0; var phys := 0 ## since the last look, microseconds: scripts after it until the picture was handed over, all physics
var why := ""; var why_at := -99.0; var causes := {} ## the last late frame in words, and every cause so far: name -> [frames, ms too long, worst ms]
var _heat_at := -10000; var _heat_cache := {}
var app: Object; var power: Object; var battery: Object; var sdk := 0

func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; process_physics_priority = -4096; get_tree().process_frame.connect(_stepped); RenderingServer.frame_pre_draw.connect(_drawn)
	if Engine.has_singleton("AndroidRuntime"):
		app = Engine.get_singleton("AndroidRuntime").getActivity(); sdk = JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT; battery = app.getSystemService("batterymanager")
		if sdk >= 30: power = app.getSystemService("power")
	opening = {saat = Time.get_datetime_string_from_system(), motor_hazir_sn = _r(Time.get_ticks_msec() / 1000.0, 2)}; opening.merge(heat())
	Quality.changed.connect(func() -> void: note("ayar: " + setting())); set_on(Prefs.read("report") and not Bot.on)

## Time spent in another app is no slow frame.
func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_RESUMED: last = 0; calm = 0; note("uygulamaya dönüldü")
	elif what == NOTIFICATION_APPLICATION_PAUSED: note("arka plana alındı")

func set_on(v: bool) -> void:
	if v == on: return
	on = v; last = 0; measure()
	if on:
		if FileAccess.file_exists(LINES): DirAccess.rename_absolute(LINES, BEFORE)
		line = FileAccess.open(LINES, FileAccess.WRITE); _put({cihaz = device(), acilis = opening}); note("ayar: " + setting())
	elif line: line.close(); line = null

## The graphics chip is timed only while somebody reads it.
func measure(also := false) -> void: Lap.on = on or also or tele != null; Lap.clear(); last = 0; RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), on or also or tele != null or pace != null and pace.session != null)

static func _r(v: float, n := 1) -> float: return snappedf(v, pow(10, -n))
func setting() -> String:
	var res := "" if Quality.active_lines() == 0 else " · " + Quality.resolution_label()
	return "%s · %d fps · gölge %s%s" % [Quality.current().label, Quality.fps, Quality.PRESETS[Quality.ORDER[Quality.shade()]].label, res]
func note(what: String) -> void: if on: news.append({sn = _r(clock), ne = what}); _put(news.back())
func _put(d: Dictionary) -> void: if line: line.store_line(JSON.stringify(d)); line.flush()

func device() -> Dictionary:
	var win := DisplayServer.window_get_size()
	var profile: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://world/benchmark-build.json")) if FileAccess.file_exists("res://world/benchmark-build.json") else {}
	return {test_yapisi = profile, model = OS.get_model_name(), sistem = OS.get_name() + " " + OS.get_version(), sdk = sdk, islemci = OS.get_processor_name() if sdk < 31 else str(JavaClassWrapper.wrap("android.os.Build").SOC_MODEL), cekirdek = OS.get_processor_count(), bellek_mb = told("/proc/meminfo", "MemTotal:") / 1024, ekran_karti = RenderingServer.get_video_adapter_name(), surucu = RenderingServer.get_video_adapter_api_version(), cizim_yolu = RenderingServer.get_current_rendering_method(), ekran = [win.x, win.y], oyun = ProjectSettings.get_setting("application/config/version", ""), motor = Engine.get_version_info().string}

## A line of a text file the system writes as it is read, such as /proc/self/status.
static func told(path: String, what: String) -> int:
	var f := FileAccess.open(path, FileAccess.READ); if not f: return 0
	for i in 80:
		var l := f.get_line(); if l.begins_with(what): return int(l.trim_prefix(what))
	return 0

## Battery warmth in degrees, its charge and current, and how near the phone is to slowing itself down.
func heat() -> Dictionary:
	var tick := Time.get_ticks_msec()
	if app and tick - _heat_at < 10000 and not _heat_cache.is_empty(): return _heat_cache.duplicate()
	var hz := DisplayServer.screen_get_refresh_rate()
	var d := {ekran_hz = _r(hz) if is_finite(hz) and hz > 0 else null, bellek_mb = told("/proc/self/status", "VmRSS:") / 1024}; if not app: return d
	var b: Object = app.registerReceiver(null, JavaClassWrapper.wrap("android.content.IntentFilter").IntentFilter("android.intent.action.BATTERY_CHANGED"))
	if b: d.pil_c = b.getIntExtra("temperature", -10) / 10.0; d.pil_yuzde = b.getIntExtra("level", -1); d.sarjda = b.getIntExtra("plugged", 0) != 0
	if battery: d.akim_ma = roundi(battery.getIntProperty(2) / 1000.0)
	if power:
		var was := status; headroom = power.getThermalHeadroom(10); status = power.getCurrentThermalStatus(); d.isi_payi = _r(headroom, 2) if is_finite(headroom) else -1.0; d.isi_durumu = status
		if status != was: note("ısı durumu %d → %d" % [was, status])
	_heat_at = tick; _heat_cache = d.duplicate()
	return d

## The first script of every physics step and the end of all of them; then the scripts of the frame until it is drawn.
func _physics_process(_dt: float) -> void: if began == 0: began = Time.get_ticks_usec()
func _stepped() -> void:
	passed = Time.get_ticks_usec(); if began: steps += passed - began; worked.y += passed - began; phys += passed - began; bodies += passed - began; began = 0
func _drawn() -> void:
	if not passed: return
	var now := Time.get_ticks_usec(); var t := now - passed; turns += t; worked.x += t; tail = now - last; spent = t + bodies; bodies = 0; passed = 0

func _process(_dt: float) -> void:
	if not Lap.on or not game: return
	var t := Time.get_ticks_usec(); var ms := (t - last) / 1000.0; var first := last == 0; last = t; var did := [(tail + t - passed) / 1000.0, phys / 1000.0]; phys = 0
	if first: Lap.clear(); return
	if tele: tele.frame(ms, did[0], did[1])
	if calm > 1 and not game.frozen and ms > 1250.0 / Quality.fps: _late(ms, did)
	did.append_array([Lap.most(Lap.frame), Lap.most(Lap.step)]); parts = did; Lap.clear()
	if not on: calm = 0.0 if game.frozen else calm + ms / 1000; pipes = _pipes(); return
	clock += ms / 1000; frames.append(ms); var id := get_viewport().get_viewport_rid(); var rs := RenderingServer; var g := rs.viewport_get_measured_render_time_gpu(id); var c := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu(); gpu += g; cpu += c; timed += 1
	# Menus stand still at thirty frames: they are in the rows, not in the summary of a setting.
	if game.frozen: calm = 0
	else:
		calm += ms / 1000; var k := setting(); if not sets.has(k): var h := PackedInt32Array(); h.resize(BUCKETS + 1); sets[k] = {h = h, n = 0, ms = 0.0, gpu = 0.0, cpu = 0.0, late = 0, jolts = 0, worst = 0.0, from = clock}
		var s: Dictionary = sets[k]; var goal := 1000.0 / Quality.fps
		if calm > 1:
			s.h[mini(BUCKETS, int(ms * 2))] += 1; s.n += 1; s.ms += ms; s.gpu += g; s.cpu += c; s.worst = maxf(s.worst, ms); if ms > goal * 1.25: s.late += 1
			if ms > maxf(50, goal * 2.5): s.jolts += 1; _jolt(ms, g, c)
	pipes = _pipes(); peek += ms / 1000; if peek >= 1: peek = 0; Pace.look()
	if _sum >= EVERY: _row()
	_sum += ms / 1000
var _sum := 0.0

var parts := [] ## of the last frame: scripts ms, physics ms, the dearest of each

## Why the frame just past was late: whichever of the things it had to wait for took longest, and what in it.
func _late(ms: float, did: Array) -> void:
	var id := get_viewport().get_viewport_rid(); var rs := RenderingServer; var g := rs.viewport_get_measured_render_time_gpu(id); var c := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu()
	var r := reason(ms, did[0], did[1], c, g, _pipes() - pipes, 1000.0 / Quality.fps, status); why = "%d ms · %s" % [roundi(ms), r[1]]; why_at = clock if on else Time.get_ticks_msec() / 1000.0
	var l: Array = causes.get_or_add(r[0], [0, 0.0, 0.0]); l[0] += 1; l[1] += ms - 1000.0 / Quality.fps; l[2] = maxf(l[2], ms)

## [cause, the same with its figures]. What is left of a frame after scripts, physics and the handing over of the picture was spent waiting.
static func reason(ms: float, script: float, phys_: float, draw: float, gpu_: float, fresh: int, goal: float, hot: int) -> Array:
	var a := Lap.most(Lap.frame, 1); var b := Lap.most(Lap.step, 1); var named := 0.0
	for v in Lap.step.values(): named += v / 1000.0
	var one: Array = a[0] if a and a[0][1] > script * .3 else ["oyun kodu", script]; var two: Array = b[0] if b and b[0][1] > (phys_ - named) else ["çarpışma motoru", phys_ - named]
	var wait := ms - script - phys_ - draw; var top := maxf(maxf(script, phys_), maxf(draw, wait))
	if fresh > 0 and (top == draw or top == wait) and gpu_ < ms * .8: return ["yeni gölgelendirici derlendi", "%d yeni gölgelendirici derlendi" % fresh]
	if top == script: return ["oyun: " + one[0], "oyun %.1f ms, en çok %s %.1f ms" % [script, one[0], one[1]]]
	if top == phys_: return ["fizik: " + two[0], "fizik %.1f ms, en çok %s %.1f ms" % [phys_, two[0], two[1]]]
	if top == draw: return ["çizim komutları", "çizim komutları %.1f ms" % draw]
	if gpu_ > goal * .9: return ["ekran kartı yetişemedi" + (" (telefon sıcak)" if hot >= 2 else ""), "ekran kartı %.1f ms%s" % [gpu_, ", telefon sıcak" if hot >= 2 else ""]]
	return ["sistem ya da ekran bekletti", "sistem ya da ekran bekletti %.1f ms" % wait]

func _pipes() -> int:
	var n := 0.0
	for m in [Performance.PIPELINE_COMPILATIONS_MESH, Performance.PIPELINE_COMPILATIONS_SURFACE, Performance.PIPELINE_COMPILATIONS_DRAW, Performance.PIPELINE_COMPILATIONS_SPECIALIZATION]: n += Performance.get_monitor(m)
	return int(n)
func _where() -> Dictionary:
	var p := game.walker.global_position if game.walker else game.truck.global_position
	return {nerede = "ölçüm" if touring else "menü" if game.frozen else "yaya" if game.walker else "araç", x = roundi(p.x), z = roundi(p.z), kmh = roundi(absf(game.truck.speed) * 3.6), saat = "%02d:%02d" % [int(game.day.minutes) / 60 % 24, int(game.day.minutes) % 60]}

func _jolt(ms: float, g: float, c: float) -> void:
	var d := {sn = _r(clock), ms = _r(ms), neden = why, oyun_ms = _r(parts[0]), fizik_ms = _r(parts[1]), en_uzun_isler = (parts[2] + parts[3]).map(func(q: Array) -> String: return "%s %.1f" % q), gpu_ms = _r(g), cizim_ms = _r(c), oyun_tepe_ms = _r(Performance.get_monitor(Performance.TIME_PROCESS) * 1000), fizik_tepe_ms = _r(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000), yeni_golgelendirici = _pipes() - pipes}; d.merge(_where()); jolts.append(d)
	if jolts.size() > JOLTS: jolts.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.ms > b.ms); jolts.resize(JOLTS - 30)

func _row() -> void:
	frames.sort(); var n := frames.size(); var rs := RenderingServer; var mb := func(m: int) -> int: return roundi(Performance.get_monitor(m) / 1048576)
	var d := {sn = _r(clock), ayar = setting(), fps = _r(n / _sum), fps_dusuk1 = _r(1000 / frames[int(n * .99)]), en_kotu_ms = _r(frames[n - 1]), gpu_ms = _r(gpu / timed, 2), cizim_ms = _r(cpu / timed, 2), oyun_ms = _r(turns / 1000.0 / timed, 2), fizik_ms = _r(steps / 1000.0 / timed, 2), oyun_tepe_ms = _r(Performance.get_monitor(Performance.TIME_PROCESS) * 1000, 2), fizik_tepe_ms = _r(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000, 2), cizim = rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), ucgen = rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), goruntu_mb = mb.call(Performance.RENDER_VIDEO_MEM_USED), golgelendirici = pipes}
	d.merge(_where()); d.merge(heat()); d.merge(Pace.seen()); rows.append(d); _put(d); frames.clear(); _sum = 0; gpu = 0; cpu = 0; timed = 0; steps = 0; turns = 0; last = Time.get_ticks_usec()
	# A very long session keeps every second row of its older half.
	if rows.size() > ROWS: var old := rows.slice(0, ROWS / 2); rows = range(0, old.size(), 2).map(func(i: int) -> Dictionary: return old[i]) + rows.slice(ROWS / 2)

## Every cause of a late frame since the start, the one that cost most time first.
func blame() -> Array:
	var l := causes.keys().map(func(k: String) -> Dictionary: return {neden = k, kare = causes[k][0], kaybedilen_ms = roundi(causes[k][1]), en_uzun_ms = _r(causes[k][2])}); l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.kaybedilen_ms > b.kaybedilen_ms); return l

func summary() -> Array:
	var l := []
	for k in sets:
		var s: Dictionary = sets[k]; if s.n < 30: continue
		var at := func(p: float) -> float: # how long the slowest frames took
			var left := int(s.n * p); for i in range(BUCKETS, -1, -1): left -= s.h[i]; if left < 0: return (i + 1) / 2.0
			return .5
		var warm := rows.filter(func(r: Dictionary) -> bool: return r.ayar == k and r.has("pil_c")).map(func(r: Dictionary) -> float: return r.pil_c)
		var d := {ayar = k, sure_sn = _r(s.ms / 1000), fps_ortalama = _r(s.n * 1000 / s.ms), fps_dusuk1 = _r(1000 / at.call(.01)), fps_dusuk01 = _r(1000 / at.call(.001)), en_kotu_ms = _r(s.worst), hedefi_kacan_kare_yuzde = _r(100.0 * s.late / s.n, 2), takilma = s.jolts, gpu_ms = _r(s.gpu / s.n, 2), cizim_ms = _r(s.cpu / s.n, 2)}
		if warm: d.pil_c = {ilk = warm[0], son = warm.back(), en_yuksek = warm.max()}
		l.append(d)
	return l

## Why Android closed the game the last times: out of memory, not answering, a crash.
func ends() -> Array:
	if sdk < 30: return []
	var l := []; var got: Object = app.getSystemService("activity").getHistoricalProcessExitReasons(app.getPackageName(), 0, 5); if not got: return l
	for i in int(got.size()): var e: Object = got.call("get", i); l.append({zaman = Time.get_datetime_string_from_unix_time(int(e.getTimestamp() / 1000)), sebep = e.getReason(), aciklama = str(e.getDescription()), bellek_mb = int(e.getPss() / 1024)})
	return l

func whole() -> Dictionary:
	var before := []
	if FileAccess.file_exists(BEFORE):
		for s in FileAccess.get_file_as_string(BEFORE).split("\n", false).slice(-400): var d: Variant = JSON.parse_string(s); if d: before.append(d)
	return {rapor = 4, nufus = game.residents.town.stats() if game and game.residents else {}, camligol = game.freight.chapter_report() if game and game.freight else {}, hiz_ipucu = "açık" if pace and pace.session else pace.fault if pace and pace.fault else "kapalı", cihaz = device(), acilis = opening, simdi = heat(), sure_sn = _r(clock), ayarlar = summary(), dusme_nedenleri = blame(), katmanlar = layers, takilmalar = jolts, olaylar = news, satirlar = rows, kapanmalar = ends(), onceki_oturum = before}

## Writes the file where the phone keeps its downloads; returns where it went, or nothing.
func save() -> String:
	var body := JSON.stringify(whole(), " "); var name_ := "wildter-rapor-%s.json" % Time.get_datetime_string_from_system().replace(":", "").replace("T", "-")
	for dir in [OS.get_system_dir(OS.SYSTEM_DIR_DOWNLOADS), "user://"]:
		if not dir: continue
		var f := FileAccess.open(dir.path_join(name_), FileAccess.WRITE); if not f: continue
		f.store_string(body); var fine := f.get_error() == OK; f.close(); if not fine: continue
		if dir != "user://": return "İndirilenler: " + name_
	# No way into the downloads: the text itself goes along.
	DisplayServer.clipboard_set(body); return "Rapor panoya kopyalandı"
