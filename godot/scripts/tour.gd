class_name Tour extends Label
## What each layer of the picture costs the graphics card, on this very phone. A measuring tool of the report: for under
## a minute the layers go out one after the other and come back, and the time without each is set against the time
## with all of them just before and just after. It belongs to no setting and leaves everything as it was.
## The frame cap is off meanwhile: a chip that waits between frames slows its clock, and a layer less then looks dearer.
const ROUNDS := 4
var rest := 8; var take := 16 ## frames to settle, frames to measure
var main: Node; var report: Report; var meter: Meter; var busy := false

func _ready() -> void:
	visible = false; mouse_filter = MOUSE_FILTER_IGNORE; add_theme_font_size_override("font_size", 24); add_theme_color_override("font_outline_color", Color(0, 0, 0, .7)); add_theme_constant_override("outline_size", 7)

## [name, nodes] of every layer.
func layers() -> Array:
	var land: Land = main.land; var s: Scenery = main.scenery; var day: Day = main.day; var g: Game = main.game; var kinds := {"ağaçlar": [], "çalı ve çiçekler": [], "binalar ve eşyalar": []}; var pools := []; var casts := []
	for b in s.batches: (casts if b.shadow else kinds["ağaçlar"] if b.id in Scenery.TREES else kinds["çalı ve çiçekler"] if b.id in s.cover.ids else kinds["binalar ve eşyalar"]).append(b.node)
	for o in land.get_children(): if o is MeshInstance3D and o.material_override == land.mats.sea: pools.append(o)
	var l := [["çim", land.grass_chunks.values()], ["yakın zemin", [land.patch]], ["uzak zemin", land.chunks], ["yollar", land.ribbons.map(func(r: Dictionary) -> Node: return r.node)], ["su", pools]]
	for k in kinds: l.append([k, kinds[k]])
	return l + [["uzak orman kartları", [s.cards]], ["gölge haritası", casts], ["gökyüzü ve dağlar", [day.dome] + day.clouds], ["araç", [g.view]], ["duman, toz, izler", [g.fx]], ["arayüz", [main.hud]]]

func start() -> void:
	if busy: return
	busy = true; visible = true; report.measure(true); var found := {}; var all := []; var pace := []; var order := layers()
	Engine.max_fps = 0; for i in rest * 6: await get_tree().process_frame # until the clock has settled
	var before := await _take()
	for r in ROUNDS:
		for i in order.size():
			text = "Ekran kartı ölçülüyor %d/%d" % [r * order.size() + i + 1, ROUNDS * order.size()]
			var off: Array = order[i][1].filter(func(n: Variant) -> bool: return is_instance_valid(n) and n.visible)
			for n in off: n.visible = false
			var without := await _take()
			for n in off: if is_instance_valid(n): n.visible = true
			if not found.has(order[i][0]): found[order[i][0]] = []
			var after := await _take(); found[order[i][0]].append((before + after) * .5 - without); all.append(before); pace.append(took); before = after
	Engine.max_fps = 30 if main.game.frozen else Quality.fps
	var rows := []
	for k in found: var v: Array = found[k]; rows.append({katman = k, gpu_ms = Report._r(_mid(v), 2), olcumler = v.map(func(x: float) -> float: return Report._r(x, 2))})
	rows.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.gpu_ms > b.gpu_ms)
	var hints := await _hints()
	var d := {hiz_ipucu = hints, tumu_gpu_ms = Report._r(_mid(all), 2), kare_ms = Report._r(_mid(pace), 2), ayar = report.setting(), katmanlar = rows}; d.merge(report._where()); d.merge(report.heat()); report.layers.append(d); report._put({tur = d}); report.measure(meter.visible)
	main.land.update(main.cam, main.focus) # what changed meanwhile has its place again
	text = "Ekran kartı ölçüldü; raporu indirebilirsin"; busy = false; await get_tree().create_timer(4).timeout; if not busy: visible = false

## The same view for some seconds without and with the system's performance hints, twice: frame time, work and current.
func _hints() -> Array:
	var hint := PaceHint.new(); add_child(hint); var l := []
	for r in ROUNDS * 2:
		text = "İşlemci ölçülüyor %d/%d" % [r + 1, ROUNDS * 2]; var with := r % 2 == 1
		if with and not hint.start(): l.append({yok = true}); break
		for i in rest: await get_tree().process_frame
		var n := 0; var work := 0.0; var most := 0.0; var amps := 0.0; var from := Time.get_ticks_usec(); var was := from; var id := get_viewport().get_viewport_rid()
		while n < take * 9:
			await get_tree().process_frame
			var now := Time.get_ticks_usec(); most = maxf(most, (now - was) / 1000.0); was = now; n += 1; work += RenderingServer.viewport_get_measured_render_time_cpu(id) + RenderingServer.get_frame_setup_time_cpu() + Performance.get_monitor(Performance.TIME_PROCESS) * 1000
			if n % 30 == 0 and report.battery: amps += report.battery.getIntProperty(2) / 1000.0
		l.append({ipucu = with, kare_ms = Report._r((was - from) / 1000.0 / n, 2), en_uzun_ms = Report._r(most), islemci_ms = Report._r(work / n, 2), akim_ma = roundi(amps / maxi(1, n / 30))}); hint.stop()
	hint.queue_free(); return l

var took := 0.0 ## how long a frame of the last take was
func _take() -> float:
	for i in rest: await get_tree().process_frame
	var l := []; var id := get_viewport().get_viewport_rid(); var from := Time.get_ticks_usec()
	for i in take: await get_tree().process_frame; l.append(RenderingServer.viewport_get_measured_render_time_gpu(id))
	took = (Time.get_ticks_usec() - from) / 1000.0 / take; return _mid(l)

## The middle one: a single jolt does not count.
static func _mid(l: Array) -> float:
	var s := l.duplicate(); s.sort(); return (s[(s.size() - 1) / 2] + s[s.size() / 2]) * .5
