class_name Tour extends Label
## What each layer of the picture costs the graphics card, on this very phone. A measuring tool of the report: for under
## a minute the layers go out one after the other and come back, and the time without each is set against the time
## with all of them just before and just after. It belongs to no setting and leaves everything as it was.
## The frame cap is off meanwhile: a chip that waits between frames slows its clock, and a layer less then looks dearer. The world
## stands still too, or every take would see another view.
const ROUNDS := 4
var rest := 8; var take := 16 ## frames to settle, frames to measure
var cancelled := false
var main: Node; var report: Report; var pace: Pace; var meter: Meter; var busy := false

func _ready() -> void:
	visible = false; mouse_filter = MOUSE_FILTER_IGNORE; add_theme_font_size_override("font_size", 24); add_theme_color_override("font_outline_color", Color(0, 0, 0, .7)); add_theme_constant_override("outline_size", 7)

## [name, nodes] of every layer.
func layers() -> Array:
	var land: Land = main.land; var s: Scenery = main.scenery; var day: Day = main.day; var g: Game = main.game; var kinds := {"ağaçlar": [], "çalı ve çiçekler": [], "binalar ve eşyalar": []}; var pools := []; var casts := []
	for b in s.batches: (casts if b.shadow else kinds["ağaçlar"] if b.id in Scenery.TREES else kinds["çalı ve çiçekler"] if b.id in s.cover.all else kinds["binalar ve eşyalar"]).append(b.node)
	for o in land.get_children(): if o is MeshInstance3D and o.material_override == land.mats.sea: pools.append(o)
	var l := [["çim", land.grass_chunks.values()], ["yakın zemin", [land.patch]], ["uzak zemin", land.chunks], ["yollar", land.ribbons.map(func(r: Dictionary) -> Node: return r.node)], ["su", pools]]
	for k in kinds: l.append([k, kinds[k]])
	l += [["uzak orman kartları", [s.cards]], ["gölge haritası", casts], ["gökyüzü ve dağlar", [day.dome] + day.clouds], ["araç", [g.view]], ["duman, toz, izler", [g.fx]], ["arayüz", [main.hud]]]
	# All of it at once: what is left is the price of the empty picture at full size, whatever stands in it.
	return l + [["hepsi birden", l.reduce(func(a: Array, k: Array) -> Array: return a + k[1], [])]]

func start() -> void:
	if busy: return
	if main.game.frozen: return
	busy = true; cancelled = false; visible = true; main.game.frozen = true; report.touring = true; report.measure(true); var found := {}; var all := []; var paces := []; var order := layers()
	Engine.max_fps = 0; for i in rest * 6: await get_tree().process_frame # until the clock has settled
	var before := await _take()
	for r in ROUNDS:
		for i in order.size():
			if cancelled: break
			text = "Ekran kartı ölçülüyor %d/%d" % [r * order.size() + i + 1, ROUNDS * order.size()]
			var off: Array = order[i][1].filter(func(n: Variant) -> bool: return is_instance_valid(n) and n.visible)
			for n in off: n.visible = false
			var without := await _take()
			for n in off: if is_instance_valid(n): n.visible = true
			if not found.has(order[i][0]): found[order[i][0]] = []
			var after := await _take(); found[order[i][0]].append((before + after) * .5 - without); all.append(before); paces.append(took); before = after
	Engine.max_fps = Quality.fps
	var rows := []
	for k in found: var v: Array = found[k]; rows.append({katman = k, gpu_ms = Report._r(_mid(v), 2), olcumler = v.map(func(x: float) -> float: return Report._r(x, 2))})
	rows.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.gpu_ms > b.gpu_ms)
	var panel := []
	if not cancelled: panel = await _panel()
	var d := {iptal = cancelled, panel = panel, tumu_gpu_ms = Report._r(_mid(all), 2), kare_ms = Report._r(_mid(paces), 2), ayar = report.setting(), katmanlar = rows}; d.merge(report._where()); d.merge(report.heat()); report.layers.append(d); report._put({tur = d}); report.measure(meter.visible); report.touring = false; main.game.frozen = cancelled
	main.land.update(main.cam, main.focus) # what changed meanwhile has its place again
	text = "Ekran kartı ölçüldü; raporu indirebilirsin"; busy = false; await get_tree().create_timer(4).timeout; if not busy: visible = false

## The same view for some seconds in three ways, in turns: under the player's own frame cap, the same with the phone told
## how long each frame takes (pace.gd), and without any cap. If the chip is quicker without a cap at the same warmth, it was
## not the heat that held it back but Android's thrift.
func _panel() -> Array:
	var l := []; var cap := mini(Quality.fps, 60); var goal := 1000.0 / cap; var keep := pace.hinting
	for r in ROUNDS * 3:
		if cancelled: break
		text = "Hız ölçülüyor %d/%d" % [r + 1, ROUNDS * 3]; var way: String = ["sınırlı", "sınırlı, telefona söylenir", "sınırsız"][r % 3]
		Engine.max_fps = 0 if r % 3 == 2 else cap; pace.hinting = r % 3 == 1; Pace.seen()
		for i in rest * 6: await get_tree().process_frame
		var times := []; var amps := 0.0; var was := Time.get_ticks_usec(); var gpu := []; var id := get_viewport().get_viewport_rid()
		while times.size() < take * 9 and not cancelled:
			await get_tree().process_frame
			var now := Time.get_ticks_usec(); times.append((now - was) / 1000.0); was = now; gpu.append(RenderingServer.viewport_get_measured_render_time_gpu(id))
			if times.size() % 16 == 0: Pace.look(); if report.battery: amps += report.battery.getIntProperty(2) / 1000.0
		if times.is_empty(): break
		var n := times.size(); var sum: float = times.reduce(func(a: float, b: float) -> float: return a + b, 0.0); var late := times.filter(func(t: float) -> bool: return t > goal * 1.25).size(); times.sort()
		var d := {yol = way, ekran_hz = Report._r(DisplayServer.screen_get_refresh_rate()), kare_ms = Report._r(sum / n, 2), p99_ms = Report._r(times[int(n * .99)]), en_uzun_ms = Report._r(times[-1]), geciken_yuzde = Report._r(100.0 * late / n), gpu_ms = Report._r(_mid(gpu), 2), akim_ma = roundi(amps / maxi(1, n / 16)), isi_durumu = report.status}; d.merge(Pace.seen()); l.append(d)
	pace.hinting = keep; pace_screen(true); Engine.max_fps = Quality.fps; return l

## At 60 fps on a 120 Hz LTPO screen, running the panel on 8.3 ms ticks lets a 17 ms frame land at 25 ms instead of 33 ms; menus idle at 30 Hz.
static func pace_screen(playing := true) -> void:
	if not playing: screen_rate(30.0); return
	screen_rate(panel_hz(Quality.fps, Quality.top_rate()))
static func panel_hz(fps: int, top: float) -> float: return 120.0 if fps == 60 and top >= 115.0 else float(fps)

## Asks Android for a rate of the screen behind the game's surface (Surface.setFrameRate, Android 11 and up). Only a wish.
static func screen_rate(hz: float) -> bool:
	if not Engine.has_singleton("AndroidRuntime") or JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT < 30: return false
	var open: Array = [Engine.get_singleton("AndroidRuntime").getActivity().getWindow().getDecorView()]
	while open:
		var v: Object = open.pop_back(); if not v: continue
		if v.has_java_method("getHolder"):
			var face: Object = v.getHolder().getSurface(); if not face or not face.isValid(): return false
			face.setFrameRate(hz, 0); return true
		if v.has_java_method("getChildCount"): for i in int(v.getChildCount()): open.append(v.getChildAt(i))
	return false

var took := 0.0 ## how long a frame of the last take was
func _take() -> float:
	for i in rest:
		if cancelled: return 0.0
		await get_tree().process_frame
	var l := []; var id := get_viewport().get_viewport_rid(); var from := Time.get_ticks_usec()
	for i in take:
		if cancelled: return 0.0
		await get_tree().process_frame; l.append(RenderingServer.viewport_get_measured_render_time_gpu(id))
	took = (Time.get_ticks_usec() - from) / 1000.0 / take; return _mid(l)

## The middle one: a single jolt does not count.
static func _mid(l: Array) -> float:
	if l.is_empty(): return 0.0
	var s := l.duplicate(); s.sort(); return (s[(s.size() - 1) / 2] + s[s.size() / 2]) * .5
