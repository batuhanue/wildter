class_name Meter extends Label
## Measurement line: frame rate, frame costs, heat. Every ten seconds goes in a log the player can copy.
var frames := PackedFloat32Array(); var log := PackedStringArray(); var clock := 0.0; var line := 0.0; var total := 0.0
var power: Object
var heat := -1.0; var status := 0

func _ready() -> void:
	add_theme_font_size_override("font_size", 20); add_theme_color_override("font_outline_color", Color(0, 0, 0, .7)); add_theme_constant_override("outline_size", 7); mouse_filter = MOUSE_FILTER_IGNORE
	if Engine.has_singleton("AndroidRuntime") and JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT >= 30: power = Engine.get_singleton("AndroidRuntime").getActivity().getSystemService("power")
	show_it(false)

func show_it(on: bool) -> void:
	visible = on; RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), on)
	if on: log.clear(); frames.clear(); total = 0; clock = 0

func warmth() -> void:
	if power: heat = power.getThermalHeadroom(10); status = power.getCurrentThermalStatus()

func _process(dt: float) -> void:
	if not visible: return
	var real := dt / Engine.time_scale; frames.append(real); clock += real; line += real; total += real
	if line < .5: return
	line = 0; var rs := RenderingServer; var id := get_viewport().get_viewport_rid(); var s := frames.duplicate(); s.sort(); var sum := 0.0
	for f in s: sum += f
	var avg := s.size() / sum; var low := 1.0 / s[int(s.size() * .99)]
	var gpu := rs.viewport_get_measured_render_time_gpu(id); var cpu := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu()
	var row := "%s  %.0f fps  %%1: %.0f  gpu %.1f  cpu %.1f  oyun %.1f  fizik %.1f ms\n%d cizim  %.2f M ucgen  olcek %.2f  isi %.2f/%d" % [Quality.current().label, avg, low, gpu, cpu, Performance.get_monitor(Performance.TIME_PROCESS) * 1000, Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000, rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), rs.get_rendering_info(rs.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1e6, get_viewport().scaling_3d_scale, heat, status]
	text = row
	if clock >= 10: log.append("%d sn  %s" % [total, row.replace("\n", "  ")]); clock = 0; frames.clear(); warmth()

func copy() -> void:
	var win := DisplayServer.window_get_size()
	DisplayServer.clipboard_set("Wildter ölçüm\n%s, %s, %dx%d, %.0f Hz\n" % [OS.get_model_name(), RenderingServer.get_video_adapter_name(), win.x, win.y, DisplayServer.screen_get_refresh_rate()] + "\n".join(log))
