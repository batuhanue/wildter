class_name Telemetry extends Node
## What the test mode (bot.gd) measures: every frame into piles by what was going on, a row every ten seconds, the worst
## frames one by one with what they waited for, every fault the engine or a script reports under a code of its own, and
## the bot's own mishaps. `whole` is the report; it is also put by every few minutes, so nothing is lost if the phone
## closes the game.
##
## Its own work is kept out of the figures: a frame that follows a reading of the sensors is set aside (`excuse`), and
## what the sensors cost stands in the report under `olcumun_bedeli`.
const EVERY := 10.0; const ROWS := 2880; const JOLTS := 400; const NEWS := 3000; const KEEP := 300.0; const LINES := "user://test-satir.jsonl"; const SO_FAR := "user://test-ara.json"
const CELL := 120.0 ## metres of a square of the map

## Frame times of one circumstance. Quarters of a millisecond up to 40, then whole ones up to 200.
class Pile:
	const FINE := 160; const ALL := 2121
	var n := 0; var gpu_n := 0; var draw_n := 0; var ms := 0.0; var gpu := 0.0; var draw := 0.0; var script_ := 0.0; var phys := 0.0; var worst := 0.0; var late := 0; var jolts := 0; var cost := 0.0; var h := PackedInt32Array(); var rows := 0; var calls := 0.0; var tris := 0.0; var ma := 0.0; var amps := 0
	func _init() -> void: h.resize(ALL)
	func take(w: Array[PackedFloat32Array], goal: float) -> void:
		for i in w[0].size():
			var t := w[0][i]; h[mini(FINE - 1, int(t * 4)) if t < 40 else mini(ALL - 1, FINE - 40 + int(t))] += 1; n += 1; ms += t; if w[1][i] >= 0: gpu += w[1][i]; gpu_n += 1
			if w[2][i] >= 0: draw += w[2][i]; draw_n += 1
			script_ += w[3][i]; phys += w[4][i]; worst = maxf(worst, t)
			if t > goal * 1.25: late += 1; cost += t - goal
			if t > maxf(50, goal * 2.5): jolts += 1
	static func edge(i: int) -> float: return (i + 1) / 4.0 if i < FINE else float(i - FINE + 41)
	## The time the slowest part p of the frames took at least.
	func slow(p: float) -> float:
		var left := int(n * p)
		for i in range(ALL - 1, -1, -1): left -= h[i]; if left < 0: return minf(worst, edge(i))
		return 0.0
	func tell() -> Dictionary:
		var k := maxi(1, n); var r := Report._r
		var d := {kare = n, sure_sn = r.call(ms / 1000), fps = r.call(n * 1000 / maxf(ms, .001)), fps_dusuk1 = r.call(1000 / maxf(slow(.01), .25)), fps_dusuk01 = r.call(1000 / maxf(slow(.001), .25)), p50_ms = r.call(slow(.5), 2), p95_ms = r.call(slow(.05), 2), p99_ms = r.call(slow(.01), 2), en_kotu_ms = r.call(worst), geciken_yuzde = r.call(100.0 * late / k, 2), kaybedilen_ms = roundi(cost), takilma = jolts,
			gpu_ms = r.call(gpu / gpu_n, 2) if gpu_n else null, gpu_ornek = gpu_n, cizim_ms = r.call(draw / draw_n, 2) if draw_n else null, oyun_ms = r.call(script_ / k, 2), fizik_ms = r.call(phys / k, 2)}
		if n == 0: d.fps_dusuk1 = 0.0; d.fps_dusuk01 = 0.0
		if rows: d.merge({cizim_cagrisi = roundi(calls / rows), ucgen = roundi(tris / rows)})
		if amps: d.akim_ma = roundi(ma / amps)
		return d

## Hears what the engine and the scripts complain about, from whatever thread. The same complaint is counted, not repeated.
class Ear extends Logger:
	const KIND := ["MH", "UY", "GH", "GL"]; const WORD := ["motor hatası", "uyarı", "oyun kodu hatası", "gölgelendirici hatası"]
	var lock := Mutex.new(); var found := {}; var total := 0; var lost := 0; var fresh: Array[String] = []; var now := ""; var since := 0
	func _log_error(function: String, file: String, line: int, code: String, rationale: String, _notify: bool, type: int, backs: Array[ScriptBacktrace]) -> void:
		var key := "%s:%d %s %s" % [file, line, function, code.left(100)]; lock.lock(); total += 1
		if not found.has(key):
			if found.size() >= 400: lost += 1; lock.unlock(); return
			var way := []; for b in backs: for i in mini(8, b.get_frame_count()): way.append("%s:%d %s" % [b.get_frame_file(i), b.get_frame_line(i), b.get_frame_function(i)])
			found[key] = {kod = "%s-%08X" % [KIND[clampi(type, 0, 3)], key.hash() & 0xffffffff], tur = WORD[clampi(type, 0, 3)], yer = key, ileti = (rationale if rationale else code).left(400), ifade = code.left(200), yigin = way, kez = 0, ilk_sn = (Time.get_ticks_msec() - since) / 1000, ilk_durum = now, durumlar = {}}; fresh.append(key)
		var f: Dictionary = found[key]; f.kez += 1; f.son_sn = (Time.get_ticks_msec() - since) / 1000; f.son_durum = now; var m := now.get_slice(" · ", 0)
		if f.durumlar.has(m) or f.durumlar.size() < 20: f.durumlar[m] = f.durumlar.get(m, 0) + 1
		lock.unlock()
	func _log_message(message: String, error: bool) -> void: if error and not message.strip_edges().is_empty(): _log_error("yazı", message.left(60).strip_edges(), 0, message.strip_edges(), "", false, 1, [])
	func all() -> Array: lock.lock(); var l := found.values().duplicate(true); lock.unlock(); l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.kez > b.kez); return l

var sampled_frames := 0; var sampled_ms := 0.0; var excluded_frames := 0
var main: Node; var game: Game; var report: Report; var bot: Bot; var ear := Ear.new()
var piles := {} ## circumstance -> {value -> Pile}
var total := Pile.new(); var minutes := []; var minute := Pile.new(); var busy := false; var excuse := 2; var closed := false
var rows := []; var heads := []; var jolts := []; var news := []; var counts := {}; var parts := {}; var steps := {}; var seen := {}; var before := []
var cells := {} ## square of the map -> Pile
var clock := 0.0; var away := 0.0; var _row := 0.0; var _peek := 0.0; var _keep := 0.0; var _mark := 0.0; var began := Time.get_datetime_string_from_system(); var line: FileAccess
var _w: Array[PackedFloat32Array] = [PackedFloat32Array(), PackedFloat32Array(), PackedFloat32Array(), PackedFloat32Array(), PackedFloat32Array()]; var _for := 0.0 ## the frames since the last look, not yet put anywhere
var invalid_gpu := 0; var invalid_cpu := 0
var _r := Pile.new(); var _pipes := 0; var _first := {}; var _now := {}; var tour_ := false
var heat := {first = {}, last = {}, hot = 0.0, by = {}, ma = 0.0, mw = 0.0, n = 0, most = 0.0, room = INF, free = 0.0, used = 0.0, plugged = 0.0, level = -1.0, charge = 0.0, last_sn = 0.0}; var own := {n = 0, us = 0, worst = 0, put = 0, frame = 0.0}
var trip := {arac_m = 0.0, yaya_m = 0.0, kayik_m = 0.0, en_hizli_kmh = 0.0, araclar = {}, zemin_m = {}}; var _at := Vector3.INF
var job := -1; var told := {}; var _cpu := {}; var _lock := Mutex.new()

func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; ear.since = Time.get_ticks_msec(); OS.add_logger(ear); report.tele = self; _pipes = report._pipes(); _resume(); line = FileAccess.open(LINES, FileAccess.WRITE)
	_first = _sensors(); heat.first = _first; heat.hot = _first.get("pil_c", 0.0); excuse = 3; _files()
func _exit_tree() -> void: _end(); OS.remove_logger(ear)
func _end() -> void:
	if report and is_instance_valid(report):
		report.tele = null
		if report.is_inside_tree(): report.measure()
	if job >= 0: WorkerThreadPool.wait_for_task_completion(job); job = -1
	if line: line.close(); line = null

## What an earlier session left that was cut off: its last report, and the rows since.
func _resume() -> void:
	if not Bot.again: return
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string(SO_FAR)) if FileAccess.file_exists(SO_FAR) else null
	var tail := []
	for file in [LINES + ".previous", LINES]:
		if FileAccess.file_exists(file):
			for s in FileAccess.get_file_as_string(file).split("\n", false).slice(-200):
				var q: Variant = JSON.parse_string(s)
				if q: tail.append(q)
	if d is Dictionary: before = d.get("onceki_oturumlar", []); d.erase("onceki_oturumlar"); before.append({ara_rapor = d, son_satirlar = tail}); before = before.slice(-4)
	elif tail: before.append({son_satirlar = tail})

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED: event("OY-01"); _mark = Time.get_ticks_msec()
	elif what == NOTIFICATION_APPLICATION_RESUMED and _mark > 0: away += (Time.get_ticks_msec() - _mark) / 1000; _mark = 0; excuse = 5; event("OY-02")

## Something the bot met, by its code (Bot.CODES).
func event(code: String, more := "") -> void:
	if bot.diagnostic: print("TEST_EVENT ", code, " ", more)
	counts[code] = counts.get(code, 0) + 1; var d := {sn = roundi(clock), kod = code, ne = Bot.CODES.get(code, "")}; if more: d.ayrinti = more
	d.merge(place()); news.append(d); _put(d); if news.size() > NEWS: news = news.slice(0, 500) + news.slice(-(NEWS - 700))
func _put(d: Variant) -> void: if line: line.store_line(JSON.stringify(d)); line.flush()
func place() -> Dictionary: var p := game.place(); return {x = roundi(p.x), z = roundi(p.z), saat = "%02d:%02d" % [int(game.day.minutes) / 60, int(game.day.minutes) % 60]}

## Every frame of the game, from report.gd: what it took, and how much of that were the scripts and the physics.
func frame(ms: float, did: float, phys: float) -> void:
	if closed: return
	var t := Time.get_ticks_usec(); clock += ms / 1000
	var id := get_viewport().get_viewport_rid(); var rs := RenderingServer; var g := rs.viewport_get_measured_render_time_gpu(id); var c := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu(); var pipes := report._pipes()
	if not is_finite(g) or g < 0: g = -1; invalid_gpu += 1
	if not is_finite(c) or c < 0: c = -1; invalid_cpu += 1
	sampled_frames += 1; sampled_ms += ms
	if excuse > 0: excuse -= 1; excluded_frames += 1
	elif report.touring: excluded_frames += 1
	else:
		_w[0].append(ms); _w[1].append(g); _w[2].append(c); _w[3].append(did); _w[4].append(phys); _for += ms
		for l: Array in [[Lap.frame, parts], [Lap.step, steps]]: for k: String in l[0]:
			var us: float = l[0][k]; var q: Variant = l[1].get(k)
			if q: q[0] += us; q[1] += 1; q[2] = maxf(q[2], us); q[3] += int(us > 2000) # no one-line `if` here: the `else` below would be its own, and no row was ever begun
			else: l[1][k] = [us, 1, us, int(us > 2000)]
		var goal := 1000.0 / maxi(1, Quality.fps); if ms > maxf(33.4, goal * 2): _jolt(ms, did, phys, g, c, pipes - _pipes, goal)
	_pipes = pipes; if _for >= 500: _sort()
	var s := ms / 1000; _peek += s; _row += s; _keep += s
	if _peek >= 1: _peek = 0; Pace.look()
	if _row >= EVERY: _line()
	if _keep >= KEEP: _keep = 0; keep()
	own.put += Time.get_ticks_usec() - t; own.frame += 1

func _jolt(ms: float, did: float, phys: float, g: float, c: float, fresh: int, goal: float) -> void:
	var r := Report._r; var why := Report.reason(ms, did, phys, maxf(0, c), maxf(0, g), fresh, goal, report.status); var name_ := func(q: Array) -> String: return "%s %.1f" % q
	var d := {sn = r.call(clock), ms = r.call(ms), neden = why[0], ayrinti = why[1], oyun_ms = r.call(did), fizik_ms = r.call(phys), cizim_ms = r.call(c) if c >= 0 else null, gpu_ms = r.call(g) if g >= 0 else null, bekleme_ms = r.call(maxf(0, ms - did - phys - c)), yeni_golgelendirici = fresh, oyun_isleri = Lap.most(Lap.frame, 5).map(name_), fizik_isleri = Lap.most(Lap.step, 5).map(name_), cizim_cagrisi = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), dugum = int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))}
	d.merge(place()); d.merge(_now); d.son_olay = news.back().kod if news else ""; jolts.append(d)
	if jolts.size() > JOLTS + 100: jolts.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.ms > b.ms); jolts.resize(JOLTS)

## Half a second's frames go to everything that was true of them.
func _sort() -> void:
	var goal := 1000.0 / maxi(1, Quality.fps); _now = around(); total.take(_w, goal); _r.take(_w, goal); minute.take(_w, goal)
	for k: String in _now: _pile(k, str(_now[k])).take(_w, goal)
	var p := game.place(); var q := Vector2i(floori(p.x / CELL), floori(p.z / CELL)); var cell: Pile = cells.get(q); if not cell: cell = Pile.new(); cells[q] = cell
	cell.take(_w, goal); if minute.ms >= 60000: minutes.append(minute); minute = Pile.new()
	if minutes.size() > 1440: minutes = minutes.slice(-1200)
	if _at != Vector3.INF and _at.distance_to(p) < 40:
		var m := Vector2(p.x - _at.x, p.z - _at.z).length(); var how := "yaya_m" if game.walker and not game.boat.aboard else "kayik_m" if game.walker else "arac_m"; trip[how] += m
		if how == "arac_m": var kind := ground(p); trip.araclar[game.truck.id] = trip.araclar.get(game.truck.id, 0.0) + m; trip.zemin_m[kind] = trip.zemin_m.get(kind, 0.0) + m; trip.en_hizli_kmh = maxf(trip.en_hizli_kmh, absf(game.truck.speed) * 3.6)
	_at = p; for a in _w: a.clear()
	_for = 0; ear.lock.lock(); ear.now = "%s · %s · x %d z %d · %s" % [_now.gorev, _now.hareket, p.x, p.z, _now.arac]; var new_ := ear.fresh.duplicate(); ear.fresh.clear(); ear.lock.unlock()
	for k in new_:
		ear.lock.lock(); var fault: Dictionary = ear.found[k].duplicate(true); ear.lock.unlock(); _put({hata = fault})
func _pile(k: String, v: String) -> Pile:
	var d: Dictionary = piles.get_or_add(k, {}); if not d.has(v): d[v] = Pile.new()
	return d[v]
const GROUND := ["asfalt", "çakıl", "toprak", "çamur", "kaya", "çimen", "su", "kum", "kar"]
func ground(p: Vector3) -> String: return GROUND[clampi(World.kind(p.x, p.z), 0, 8)]
## Everything that may make a frame dear, in words.
func around() -> Dictionary:
	var p := game.place(); var h := game.day.minutes / 60; var v := absf(game.truck.speed) * 3.6; var w := game.day.weather; var town := "kır"
	for t in World.t.towns: if Vector2(p.x - t.x, p.z - t.z).length() < t.span + 30: town = t.name; break
	var how := "film" if game.cinema.on else "kayık" if game.boat.aboard else "yaya" if game.walker else "araç"; if bot.view: how = bot.view
	return {evre = bot.stage, gorev = bot.doing if bot.stage == "görevler" else "serbest dolaşım", hareket = how, hiz = "-" if game.walker else "0-1" if v < 1 else "1-20" if v < 20 else "20-40" if v < 40 else "40-60" if v < 60 else "60-80" if v < 80 else "80+", arac = Cars.title(game.truck.id), zemin = ground(p), yer = town, saat_dilimi = "gece" if h < 5 or h >= 21 else "şafak" if h < 7.5 else "gündüz" if h < 17.5 else "akşam", hava = "sağanak" if w.y > .5 else "yağmur" if w.y > .05 else "ıslak zemin" if Weather.ground(w) > .3 else "kuru", kamera = "göz" if game.walker else ["takip", "iç", "uzak", "yakın"][game.mode], isi_durumu = str(report.status), ayar = report.setting()}

## Battery, warmth, memory: asked from Android on the main thread, every ten seconds.
func _sensors() -> Dictionary:
	var t := Time.get_ticks_usec(); var d := report.heat(); var b: Object = null
	if report.app: b = report.app.registerReceiver(null, JavaClassWrapper.wrap("android.content.IntentFilter").IntentFilter("android.intent.action.BATTERY_CHANGED"))
	if b: var scale := maxf(1, b.getIntExtra("scale", 100)); d.pil_yuzde = 100.0 * b.getIntExtra("level", 0) / scale; d.pil_mv = b.getIntExtra("voltage", 0); d.pil_sagligi = b.getIntExtra("health", 0); d.pil_durumu = b.getIntExtra("status", 0)
	if report.battery:
		for spec in [[1, "pil_mah"], [2, "akim_ma"], [3, "akim_ort_ma"]]:
			var value: int = report.battery.getIntProperty(spec[0])
			if value == -2147483648: d.erase(spec[1])
			else: d[spec[1]] = value / 1000.0
	if report.app:
		var heap: Object = JavaClassWrapper.wrap("android.os.Debug"); d.yerel_yigin_mb = int(heap.getNativeHeapAllocatedSize() / 1048576); if d.get("bellek_mb", 0) == 0 and rows.size() % 6 == 0: seen.pss = int(heap.getPss() / 1024)
		if d.get("bellek_mb", 0) == 0: d.bellek_mb = seen.get("pss", 0)
	_lock.lock(); d.merge(told, true); _lock.unlock(); var us := Time.get_ticks_usec() - t; own.n += 1; own.us += us; own.worst = maxi(own.worst, us); excuse = maxi(excuse, 1); return d

## What the system keeps in files of its own is read beside the game, off the main thread.
func _files() -> void:
	if job >= 0:
		if not WorkerThreadPool.is_task_completed(job): return
		WorkerThreadPool.wait_for_task_completion(job); job = -1
	job = WorkerThreadPool.add_task(_read, false, "test: sistem dosyaları")
static func _text(path: String) -> String: var f := FileAccess.open(path, FileAccess.READ); return f.get_buffer(4096).get_string_from_utf8() if f else ""
func _read() -> void:
	var d := {}; var hz := []; for i in OS.get_processor_count(): var s := _text("/sys/devices/system/cpu/cpu%d/cpufreq/scaling_cur_freq" % i); if s: hz.append(roundi(int(s) / 1000.0))
	if hz: d.islemci_mhz = hz
	# Time on the processor since the last look, of the whole game and of its busiest threads.
	var now := Time.get_ticks_msec(); var alive := {}; var dir := DirAccess.open("/proc/self/task"); var l := []; var sum := 0.0
	if dir:
		for id in dir.get_directories():
			alive[id] = true
			var s := _text("/proc/self/task/%s/stat" % id); var e := s.rfind(")"); if e < 0: continue
			var q := s.substr(e + 2).split(" "); if q.size() < 13: continue
			var used := int(q[11]) + int(q[12]); var was: Array = _cpu.get(id, []); _cpu[id] = [used, now]
			if was and now > was[1]: var part: float = (used - was[0]) * 1000.0 / (now - was[1]); sum += part; if part >= 1: l.append([s.substr(s.find("(") + 1, e - s.find("(") - 1), roundi(part)])
		l.sort_custom(func(a: Array, b: Array) -> bool: return a[1] > b[1]); if sum > 0: d.islemci_yuzde = roundi(sum); d.is_parcaciklari = l.slice(0, 8)
	for id in _cpu.keys():
		if not alive.has(id): _cpu.erase(id)
	var roll := _text("/proc/self/smaps_rollup"); var at := roll.find("\nPss:"); if at >= 0: d.pss_mb = int(roll.substr(at + 5, 24)) / 1024
	var free_ := _text("/proc/meminfo"); at = free_.find("MemAvailable:"); if at >= 0: d.bos_bellek_mb = int(free_.substr(at + 13, 24)) / 1024
	_lock.lock(); told = d; _lock.unlock()

func _line() -> void:
	if _for > 0: _sort()
	var s := _sensors()
	_files()
	var mon := func(m: int) -> int: return int(Performance.get_monitor(m))
	var mb := func(m: int) -> int: return roundi(Performance.get_monitor(m) / 1048576)
	var rs := RenderingServer
	var id := get_viewport().get_viewport_rid()
	var info := func(type: int, what: int) -> int: return RenderingServer.viewport_get_render_info(id, type, what)
	var d := {sn = roundi(clock)}; var q := _r.tell(); for k in ["kare", "fps", "fps_dusuk1", "p50_ms", "p95_ms", "p99_ms", "en_kotu_ms", "geciken_yuzde", "takilma", "gpu_ms", "cizim_ms", "oyun_ms", "fizik_ms"]: d[k] = q[k]
	var calls: int = rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME); var tris: int = rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
	d.merge({cizim_cagrisi = calls, ucgen = tris, nesne = rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_OBJECTS_IN_FRAME), golge_cagrisi = info.call(1, 2), golge_ucgen = info.call(1, 1), arayuz_cagrisi = info.call(2, 2), golgelendirici = _pipes,
		goruntu_mb = mb.call(Performance.RENDER_VIDEO_MEM_USED), doku_mb = mb.call(Performance.RENDER_TEXTURE_MEM_USED), tampon_mb = mb.call(Performance.RENDER_BUFFER_MEM_USED), oyun_bellegi_mb = mb.call(Performance.MEMORY_STATIC), nesne_sayisi = mon.call(Performance.OBJECT_COUNT), kaynak_sayisi = mon.call(Performance.OBJECT_RESOURCE_COUNT), dugum = mon.call(Performance.OBJECT_NODE_COUNT), sahipsiz_dugum = mon.call(Performance.OBJECT_ORPHAN_NODE_COUNT), fizik_cismi = mon.call(Performance.PHYSICS_3D_ACTIVE_OBJECTS), fizik_cifti = mon.call(Performance.PHYSICS_3D_COLLISION_PAIRS), ses_gecikme_ms = roundi(Performance.get_monitor(Performance.AUDIO_OUTPUT_LATENCY) * 1000)})
	for k in ["ekran_hz", "bellek_mb", "pss_mb", "bos_bellek_mb", "yerel_yigin_mb", "pil_yuzde", "pil_c", "pil_mv", "pil_mah", "akim_ma", "akim_ort_ma", "sarjda", "isi_payi", "isi_durumu", "islemci_yuzde", "islemci_mhz"]: d[k] = s.get(k)
	d.merge({ekran_karti_mhz = null, ekran_karti_dolu_yuzde = null, yapay_zeka = bot.state()}); d.merge(Pace.seen(), true)
	if d.get("ekran_karti_mhz", -1) == null or d.get("ekran_karti_mhz", -1) < 0: d.ekran_karti_mhz = null
	d.merge(_now); var p := game.place(); d.merge({x = roundi(p.x), z = roundi(p.z), kmh = roundi(absf(game.truck.speed) * 3.6), oyun_saati = "%d. gün %02d:%02d" % [game.day.day, int(game.day.minutes) / 60, int(game.day.minutes) % 60], hatalar = ear.total})
	if heads.is_empty(): heads = d.keys(); _put({basliklar = heads})
	var v := heads.map(func(k: String) -> Variant: return d.get(k)); rows.append(v); _put(v); _warm(s)
	for l: Dictionary in [{a = total}, {a = minute}]: _more(l.a, calls, tris, s)
	for k: String in _now: _more(_pile(k, str(_now[k])), calls, tris, s)
	var cell: Pile = cells.get(Vector2i(floori(p.x / CELL), floori(p.z / CELL))); if cell: _more(cell, calls, tris, s)
	for k in ["cizim_cagrisi", "ucgen", "golge_cagrisi", "golge_ucgen", "goruntu_mb", "doku_mb", "tampon_mb", "oyun_bellegi_mb", "bellek_mb", "pss_mb", "dugum", "sahipsiz_dugum", "nesne_sayisi", "kaynak_sayisi", "fizik_cismi", "fizik_cifti", "golgelendirici", "islemci_yuzde", "ekran_karti_mhz", "ekran_karti_dolu_yuzde", "ses_gecikme_ms", "bos_bellek_mb"]: if d.get(k) != null and d[k] >= 0: _range(k, d[k])
	if s.has("is_parcaciklari"): for t in s.is_parcaciklari: _range("islemci_parcacigi: " + t[0], t[1])
	_r = Pile.new(); _row = 0
	if rows.size() > ROWS: var old := rows.slice(0, ROWS / 2); rows = range(0, old.size(), 2).map(func(i: int) -> Array: return old[i]) + rows.slice(ROWS / 2)
func _more(p: Pile, calls: int, tris: int, s: Dictionary) -> void: p.rows += 1; p.calls += calls; p.tris += tris; if s.has("akim_ma"): p.ma += s.akim_ma; p.amps += 1
var ranges := {} ## figure -> [least, most, sum, count, first, last]
func _range(k: String, v: float) -> void:
	var a: Array = ranges.get_or_add(k, [v, v, 0.0, 0, v, v]); a[0] = minf(a[0], v); a[1] = maxf(a[1], v); a[2] += v; a[3] += 1; a[5] = v

## The battery and the warmth over the whole time. What was used is counted only while nothing charges it.
func _warm(s: Dictionary) -> void:
	var h := heat; var span: float = maxf(0, clock - h.last_sn); h.last_sn = clock
	var was: Dictionary = h.last if h.last else h.first; h.last = s; var state := str(s.get("isi_durumu", 0)); h.by[state] = h.by.get(state, 0.0) + span
	if s.has("pil_c"): h.hot = maxf(h.hot, s.pil_c); if s.pil_c >= 40 and not h.has("at40"): h.at40 = clock
	if float(s.get("isi_payi", -1)) > 0: h.room = minf(h.room, s.isi_payi); h.near = maxf(h.get("near", 0.0), s.isi_payi)
	if int(s.get("isi_durumu", 0)) >= 2 and not h.has("slowed"): h.slowed = clock; event("OY-03", "durum %s" % state)
	if s.get("sarjda", false) or was.get("sarjda", false): h.plugged += span; return
	h.free += span; if s.has("akim_ma"): h.ma += absf(s.akim_ma) * span; h.mw += absf(s.akim_ma) * s.get("pil_mv", 0) / 1000.0 * span; h.n += span; h.most = maxf(h.most, absf(s.akim_ma))
	if s.has("pil_yuzde") and was.has("pil_yuzde"): h.used += maxf(0, was.pil_yuzde - s.pil_yuzde)
	if s.has("pil_mah") and was.has("pil_mah"): h.charge += maxf(0, was.pil_mah - s.pil_mah)

func battery() -> Dictionary:
	var h := heat; var hours: float = h.free / 3600; var r := Report._r; if not h.first.has("pil_yuzde"): return {not_ = "Bu aygıt pil bilgisi vermiyor"}
	var d := {ilk = h.first.pil_yuzde, son = h.last.get("pil_yuzde", h.first.pil_yuzde), sarjsiz_sure_dk = roundi(hours * 60), sarjda_sure_dk = roundi(h.plugged / 60), dusen_yuzde = r.call(h.used), ilk_c = h.first.get("pil_c"), son_c = h.last.get("pil_c"), en_sicak_c = h.hot, kirk_dereceye_varis_dk = r.call(h.at40 / 60) if h.has("at40") else null, isi_durumlari_sn = h.by, yavaslatma_baslangici_dk = r.call(h.slowed / 60) if h.has("slowed") else null, isi_payi_en_yuksek = r.call(h.near, 2) if h.has("near") else null}
	if h.n: d.merge({ortalama_akim_ma = roundi(h.ma / h.n), en_yuksek_akim_ma = roundi(h.most), ortalama_guc_w = r.call(h.mw / h.n / 1000, 2)})
	if hours > .05: # both ways of counting: whole percents of the screen, and the counter in the battery
		d.saatte_yuzde = r.call(h.used / hours); if h.charge > 0: d.harcanan_mah = roundi(h.charge); d.saatte_mah = roundi(h.charge / hours)
		if h.used >= 1: d.tam_pille_tahmini_saat = r.call(100 / (h.used / hours))
		else: d.not_ = "Pil daha yüzde 1 düşmedi; süre tahmini için daha uzun test gerek"
	return d

func whole() -> Dictionary:
	var by := {}; var r := Report._r
	for k in piles:
		var l := []
		for v in piles[k]:
			var d: Dictionary = {ad = v}; d.merge(piles[k][v].tell()); l.append(d)
		l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.kaybedilen_ms > b.kaybedilen_ms)
		by[k] = l
	var places := []; for q: Vector2i in cells: var d := {x = (q.x + .5) * CELL, z = (q.y + .5) * CELL}; d.merge(cells[q].tell()); places.append(d)
	places.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.kaybedilen_ms > b.kaybedilen_ms)
	var works := func(l: Dictionary) -> Array:
		var o := []
		for k in l:
			o.append({is_ = k, kare_basina_ms = r.call(l[k][0] / 1000.0 / maxi(1, total.n), 3), cagrisinda_ms = r.call(l[k][0] / 1000.0 / l[k][1], 3), en_uzun_ms = r.call(l[k][2] / 1000.0, 2), iki_ms_ustu = l[k][3]})
		o.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.kare_basina_ms > b.kare_basina_ms)
		return o
	var why := {}; for j in jolts: var a: Array = why.get_or_add(j.neden, [0, 0.0, 0.0]); a[0] += 1; a[1] += j.ms; a[2] = maxf(a[2], j.ms)
	var nums := {}; for k in ranges: var a: Array = ranges[k]; nums[k] = {en_az = a[0], ortalama = r.call(a[2] / a[3]), en_cok = a[1], ilk = a[4], son = a[5]}
	var h := []; for i in Pile.ALL: if total.h[i]: h.append([Pile.edge(i), total.h[i]])
	var worst := jolts.duplicate(); worst.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.ms > b.ms)
	var set_ := {}; for k in Prefs.DEFAULTS: set_[k] = Prefs.read(k)
	return {test_raporu = 2, nufus = game.residents.town.stats() if game and game.residents else {}, camligol = game.freight.chapter_report() if game and game.freight else {}, olcum_aciklamasi = {gecersiz_gpu_kare = invalid_gpu, gecersiz_cpu_kare = invalid_cpu, hata_yigini_izleme = ProjectSettings.get_setting("debug/settings/gdscript/always_track_call_stacks", false), cpu_yuzde = "Linux task stat farkı, USER_HZ=100 varsayımı; çok çekirdekte %100 üstü olabilir", gpu_zamani = "Godot viewport GPU timer; desteklenmiyorsa 0, gerçek sıfır maliyet anlamına gelmez", histogram = "0.25 ms çözünürlük 40 ms altı, sonra 1 ms; 2000 ms üstü son kova", kayit = "Yerel cihazda saklanır; ağ üzerinden gönderilmez"}, ozet = summary(), notlar = notes(), cihaz = report.device(), ayarlar = {goruntu = report.setting(), hedef_fps = Quality.fps, kalite = Quality.name_, olcek = Quality.scale_3d(), cozunurluk = Quality.resolution_label(), pencere = [get_viewport().size.x, get_viewport().size.y], hiz_ipucu = "açık" if report.pace and report.pace.session else "kapalı", oyuncu = set_}, basladi = began, bitti = Time.get_datetime_string_from_system(),
		pil_ve_isi = battery(), gorevler = bot.results, kapsama = bot.covered(), hata_kodlari = ear.all(), hata_toplam = ear.total, kaydedilmeyen_hata_turu = ear.lost, bot_kodlari = counts.keys().map(func(k: String) -> Dictionary: return {kod = k, anlami = Bot.CODES.get(k, ""), kez = counts[k]}), kod_sozlugu = Bot.CODES,
		dusme_nedenleri = report.blame(), takilma_nedenleri = why.keys().map(func(k: String) -> Dictionary: return {neden = k, kez = why[k][0], toplam_ms = roundi(why[k][1]), en_uzun_ms = why[k][2]}), oyun_isleri = works.call(parts), fizik_isleri = works.call(steps), kirilimlar = by, en_pahali_yerler = places.slice(0, 200), kare_dagilimi_ms = h, dakikalar = minutes.map(func(p: Pile) -> Dictionary: return p.tell()), sayilar = nums, yol = trip, ekran_karti_katmanlari = report.layers,
		en_uzun_kareler = worst.slice(0, JOLTS), olaylar = news, satir_basliklari = heads, satirlar = rows, kapanmalar = report.ends(), sistem_gunlugu = system_log() if closed else [], olcumun_bedeli = {bot_fizik_tick_ms = r.call(bot.ai_us / 1000.0 / maxi(1, bot.ai_ticks), 3), algilayici_okuma = own.n, okuma_ort_ms = r.call(own.us / 1000.0 / maxi(1, own.n), 2), okuma_en_uzun_ms = r.call(own.worst / 1000.0, 2), kare_basina_ms = r.call(own.put / 1000.0 / maxf(1, own.frame), 3), aciklama = "Algılayıcı okunan karenin süresi ortalamalara katılmadı"}, onceki_oturumlar = before}

## The figures the player reads first.
func summary() -> Dictionary:
	var d := total.tell(); var done := bot.results.filter(func(m: Dictionary) -> bool: return m.durum in ["bitti", "destekli", "eşzamanlı bitti"]); d.merge({fps_olcum_haric = d.fps, fps = Report._r(sampled_frames * 1000.0 / maxf(.001, sampled_ms)), toplam_kare = sampled_frames, olcum_icin_ayrilan_kare = excluded_frames, es_zamanli_gorev = done.filter(func(m: Dictionary) -> bool: return m.durum == "eşzamanlı bitti").size(), desteksiz_gorev = done.filter(func(m: Dictionary) -> bool: return m.durum == "bitti").size(), simulasyon_sn = Report._r(bot.elapsed), test_suresi = Bot.hours(clock), arka_planda_sn = roundi(away), gorev = "%d / %d" % [done.size(), Story.book.reduce(func(n: int, c: Dictionary) -> int: return n + c.missions.size(), 0)], elle_tamamlanan_adim = done.filter(func(m: Dictionary) -> bool: return m.zorla > 0).size(), hata_turu = ear.found.size(), hata_sayisi = ear.total, bot_olayi = counts.values().reduce(func(a: int, b: int) -> int: return a + b, 0), gezilen_km = Report._r((trip.arac_m + trip.yaya_m + trip.kayik_m) / 1000), zorla_gecilen_adim = bot.results.reduce(func(n: int, m: Dictionary) -> int: return n + m.adimlar.filter(func(st: Dictionary) -> bool: return str(st.sonuc).begins_with("zaman aşımı")).size(), 0), pil = battery()}, true)
	return d
## What stands out, in words: where to look first when tuning the game.
func notes() -> Array:
	var l := ["Ana FPS algılayıcı ve rapor maliyetini içerir. Yüzdelikler algılayıcı okunan kareler hariç histogramdan hesaplanır; 2000 ms üstü son kovada toplanır.", "GPU yükü/frekansı gibi erişilemeyen Android algılayıcıları null olur. Masaüstü sayıları telefon performansı değildir.", "Destekli geçilen görevler oyun doğrulama başarısı sayılmaz. Harita kapsaması yalnız gerçekten gidilen hücreleri sayar."]; var t := total.tell(); var goal := 1000.0 / maxi(1, Quality.fps); l.append("Algılayıcı kareleri dışında %.1f fps, karelerin yüzde %.1f kadarı hedefi kaçırdı." % [t.fps, t.geciken_yuzde])
	if invalid_gpu > 0: l.append("%d karede GPU zamanlayıcısı geçersizdi; bu değerler GPU ortalamasına katılmadı." % invalid_gpu)
	var most := {"ekran kartı": t.gpu_ms if t.gpu_ms != null else 0.0, "oyun kodu ve fizik": t.oyun_ms + t.fizik_ms, "çizim komutları": t.cizim_ms if t.cizim_ms != null else 0.0}; var top: String = most.keys().reduce(func(a: String, b: String) -> String: return a if most[a] >= most[b] else b); l.append("Bir karede en çok zamanı %s alıyor: %.1f ms (bütçe %.1f ms)." % [top, most[top], goal])
	for k in ["yer", "arac", "hava", "saat_dilimi", "hareket", "evre"]:
		var a := []; for v in piles.get(k, {}): var p: Pile = piles[k][v]; if p.n > 600: a.append([1000.0 * p.n / p.ms, v])
		a.sort(); if a.size() > 1 and a[-1][0] - a[0][0] > 1.5: l.append("En düşük fps (%s): %s %.1f, en yüksek: %s %.1f." % [k, a[0][1], a[0][0], a[-1][1], a[-1][0]])
	if minutes.size() >= 20:
		var f := func(m: Array) -> float: return m.reduce(func(s: float, p: Pile) -> float: return s + 1000.0 * p.n / p.ms, 0.0) / m.size()
		l.append("İlk 10 dakika %.1f fps, son 10 dakika %.1f fps." % [f.call(minutes.slice(0, 10)), f.call(minutes.slice(-10))])
	for k in ["oyun_bellegi_mb", "bellek_mb", "goruntu_mb", "dugum", "sahipsiz_dugum"]: if ranges.has(k) and ranges[k][3] > 60 and ranges[k][5] > ranges[k][4] * 1.25 + 20: l.append("%s test boyunca büyüdü: %d → %d. Sızıntı olabilir." % [k, ranges[k][4], ranges[k][5]])
	if ear.total: l.append("%d tür hata, toplam %d kez." % [ear.found.size(), ear.total])
	return l

## The last lines the system wrote about this game: drivers and Android complain there, not to the engine.
func system_log() -> Array:
	if not OS.has_feature("android"): return []
	var out := []; OS.execute("logcat", ["-d", "-t", "400", "--pid", str(OS.get_process_id()), "*:W"], out); return out[0].split("\n", false).slice(-400) if out else []

## Puts the report by, beside the game.
func keep() -> void:
	if job >= 0 and not WorkerThreadPool.is_task_completed(job): _keep = KEEP - 5; return
	if job >= 0: WorkerThreadPool.wait_for_task_completion(job); job = -1
	var d := whole().duplicate(true); excuse = maxi(excuse, 2)
	job = WorkerThreadPool.add_task(func() -> void:
		var s := JSON.stringify(d); var f := FileAccess.open(SO_FAR + ".new", FileAccess.WRITE); if not f: return
		f.store_string(s); f.close(); DirAccess.rename_absolute(SO_FAR + ".new", SO_FAR), false, "test: ara rapor")
	if line:
		line.close()
		DirAccess.rename_absolute(LINES, LINES + ".previous")
		line = FileAccess.open(LINES, FileAccess.WRITE)
		_put({basliklar = heads})

## The end: the file where the phone keeps its downloads. Returns [where it went, the whole of it].
func finish() -> Array:
	if _for > 0: _sort()
	if _r.n > 0: _line()
	closed = true; if minute.n: minutes.append(minute)
	var d := whole(); var body := JSON.stringify(d); var name_ := "wildter-test-%s.json" % Time.get_datetime_string_from_system().replace(":", "").replace("T", "-"); _end(); var where := save_document(name_, body)
	if where: return [where, d]
	for dir in [OS.get_system_dir(OS.SYSTEM_DIR_DOWNLOADS), "user://"]:
		if not dir: continue
		var f := FileAccess.open(dir.path_join(name_), FileAccess.WRITE); if not f: continue
		f.store_string(body); var fine := f.get_error() == OK; f.close(); if not fine: continue
		where = "İndirilenler: " + name_ if dir != "user://" else "Oyunun kendi klasörü: " + name_; break
	return [where, d]

## Android 10+ scoped storage: use MediaStore instead of guessing a writable Downloads path.
## No network or storage permission is needed for a document this application creates.
static func save_document(name_: String, body: String) -> String:
	if not OS.has_feature("android") or not Engine.has_singleton("AndroidRuntime"): return ""
	var sdk: int = JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT
	if sdk < 29: return ""
	var activity: Object = Engine.get_singleton("AndroidRuntime").getActivity()
	var values: Object = JavaClassWrapper.wrap("android.content.ContentValues").ContentValues()
	values.put("_display_name", name_); values.put("mime_type", "application/json"); values.put("relative_path", "Download/Wildter"); values.put("is_pending", 1)
	var resolver: Object = activity.getContentResolver()
	var uri: Object = resolver.insert(JavaClassWrapper.wrap("android.provider.MediaStore$Downloads").EXTERNAL_CONTENT_URI, values)
	if not uri: return ""
	var stream: Object = resolver.openOutputStream(uri, "w")
	if not stream: resolver.delete(uri, null, null); return ""
	stream.write(body.to_utf8_buffer()); stream.flush(); stream.close()
	values.clear(); values.put("is_pending", 0); resolver.update(uri, values, null, null)
	return "İndirilenler/Wildter: " + name_
