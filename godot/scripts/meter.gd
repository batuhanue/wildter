class_name Meter extends Label
## Measurement lines under the small map: frame rate, frame costs, heat. The numbers themselves are kept by the report (report.gd).
var report: Report; var frames := PackedFloat32Array(); var line := 0.0; var warm := 0.0; var was := Vector2i.ZERO; var drawn := 0

func _ready() -> void:
	add_theme_font_size_override("font_size", 19); add_theme_color_override("font_outline_color", Color(0, 0, 0, .7)); add_theme_constant_override("outline_size", 7); mouse_filter = MOUSE_FILTER_IGNORE

func show_it(on: bool) -> void: visible = on; report.measure(on); frames.clear(); warm = 9

func _process(dt: float) -> void:
	if not visible: return
	var real := dt / Engine.time_scale; frames.append(real); line += real; warm += real
	if line < .5: return
	# What the scripts and the physics really worked, for each frame. The engine's own figures are the worst of a second and count the wait for the graphics card in.
	var k := maxi(1, Engine.get_frames_drawn() - drawn); var did := Vector2(report.worked - was) / 1000.0 / k; was = report.worked; drawn = Engine.get_frames_drawn()
	line = 0; var rs := RenderingServer; var id := get_viewport().get_viewport_rid(); var s := frames.duplicate(); s.sort(); var sum := 0.0
	for f in s: sum += f
	var avg := s.size() / sum; var low := 1.0 / s[int(s.size() * .99)]
	var gpu := rs.viewport_get_measured_render_time_gpu(id); var cpu := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu()
	text = "%s  %.0f fps  %%1: %.0f\ngpu %.1f  çizim %.1f ms\noyun %.1f  fizik %.1f ms\n%d çizim  %.2f M üçgen\nısı %.2f/%d" % [Quality.current().label, avg, low, gpu, cpu, did.x, did.y, rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1e6, report.headroom, report.status]
	if report.why and (report.clock if report.on else Time.get_ticks_msec() / 1000.0) - report.why_at < 4: text += "\n" + report.why # the last late frame, in words
	if warm >= 10: warm = 0; frames.clear(); report.heat()
