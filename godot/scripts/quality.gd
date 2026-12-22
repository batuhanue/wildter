extends Node
## Graphics presets. Ultra is the web game's Ultra, value for value; the rest trade distance and
## pixels for heat. `auto` picks a start from the GPU and lowers the scale only when frames run late.
signal changed

const PRESETS := {
	low = {label = "Düşük", scale = .7, shadow = 1024, soft = 0, fog = .0042, far = 620.0, reach = .85, msaa = 0, grass = .5, cover = .6, parallax = false, aniso = 1},
	medium = {label = "Orta", scale = .85, shadow = 2048, soft = 1, fog = .003, far = 820.0, reach = 1.0, msaa = 1, grass = .8, cover = .8, parallax = false, aniso = 2},
	high = {label = "Yüksek", scale = 1.0, shadow = 2048, soft = 2, fog = .0022, far = 1050.0, reach = 1.25, msaa = 1, grass = 1.0, cover = 1.0, parallax = false, aniso = 3},
	ultra = {label = "Ultra", scale = 1.0, shadow = 4096, soft = 3, fog = .0016, far = 1350.0, reach = 1.55, msaa = 2, grass = 1.0, cover = 1.0, parallax = true, aniso = 4},
}
const ORDER := ["low", "medium", "high", "ultra"]
var name_: String = "ultra"
var fps := 60
var auto := true

func current() -> Dictionary: return PRESETS[name_]

func _ready() -> void:
	var c := ConfigFile.new()
	if c.load("user://settings.cfg") == OK and c.has_section_key("video", "preset"):
		name_ = c.get_value("video", "preset"); fps = c.get_value("video", "fps", 60); auto = false
	elif OS.has_feature("mobile"): name_ = guess(RenderingServer.get_video_adapter_name())
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--quality="): name_ = a.trim_prefix("--quality=")
	Engine.max_fps = fps

## Adreno 7xx/8xx and their peers start high; older parts start where they stay cool.
func guess(gpu: String) -> String:
	var g := gpu.to_lower(); var n := 0
	var r := RegEx.create_from_string("\\d{3,4}").search(g)
	if r: n = int(r.get_string())
	if g.contains("adreno"): return "ultra" if n >= 830 else "high" if n >= 730 else "medium" if n >= 640 else "low"
	if g.contains("immortalis"): return "high"
	if g.contains("xclipse"): return "high" if n >= 940 else "medium"
	if g.contains("mali"): return "medium" if n >= 610 or (n >= 76 and n < 100) else "low"
	return "medium"

func choose(k: String, f := fps) -> void:
	name_ = k; fps = f; auto = false; Engine.max_fps = f
	var c := ConfigFile.new(); c.set_value("video", "preset", k); c.set_value("video", "fps", f); c.save("user://settings.cfg")
	changed.emit()
