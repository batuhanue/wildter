extends Node
## Graphics presets. Ultra is the web game's Ultra, value for value; the rest trade distance
## for heat. Every preset draws at the screen's own resolution and nothing lowers it by itself; `auto` only
## picks a start from the GPU.
signal changed

## split: how near the light model of a thing takes over, 1 being the web game's distance. shade: how deep the sun shadow
## reaches. lean: the ground takes one copy of its picture instead of two woven together.
const PRESETS := {
	low = {label = "Düşük", shadow = 1024, soft = 0, fog = .0042, far = 620.0, reach = .6, msaa = 1, grass = .35, cover = .4, parallax = false, aniso = 1, split = .5, shade = 34.0, lean = true},
	medium = {label = "Orta", shadow = 2048, soft = 1, fog = .003, far = 820.0, reach = .85, msaa = 1, grass = .6, cover = .65, parallax = false, aniso = 2, split = .7, shade = 46.0, lean = false},
	high = {label = "Yüksek", shadow = 2048, soft = 2, fog = .0022, far = 1050.0, reach = 1.1, msaa = 1, grass = .8, cover = .9, parallax = false, aniso = 3, split = .85, shade = 58.0, lean = false},
	ultra = {label = "Ultra", shadow = 4096, soft = 3, fog = .0016, far = 1350.0, reach = 1.55, msaa = 2, grass = 2.0, cover = 1.0, parallax = true, aniso = 4, split = 1.0, shade = 58.0, lean = false},
}
const ORDER := ["low", "medium", "high", "ultra"]
var name_: String = "ultra"
var fps := 60
var auto := true
var own_shade := -1 ## the player's own choice, or the preset's
const SHADE := [[1024, 0], [2048, 1], [2048, 2], [4096, 3]]

func current() -> Dictionary: return PRESETS[name_]
func shade() -> int: return own_shade if own_shade >= 0 else ORDER.find(name_)

func _ready() -> void:
	if Prefs.read("preset", "video"):
		name_ = Prefs.read("preset", "video"); fps = Prefs.read("fps", "video"); auto = false; own_shade = Prefs._open().get_value("video", "shadow", -1)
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

func choose(k: String, f := fps, dark := -1) -> void:
	name_ = k; fps = f; auto = false; own_shade = dark; Engine.max_fps = f
	for p in [["preset", k], ["fps", f], ["shadow", dark]]: Prefs.write(p[0], p[1], "video")
	changed.emit()

## The fastest the screen can go. What it does right now says little: with a menu open it idles at thirty.
static func top_rate() -> float:
	var best := DisplayServer.screen_get_refresh_rate()
	if Engine.has_singleton("AndroidRuntime"):
		var app: Object = Engine.get_singleton("AndroidRuntime").getActivity(); var modes: Variant = app.getWindowManager().getDefaultDisplay().getSupportedModes()
		if modes: for m in modes: best = maxf(best, m.getRefreshRate())
	return best
