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
var lines := 0
var auto := true
var own_shade := -1 ## the player's own choice, or the preset's
static var peak_hz := 0.0 ## highest refresh rate seen or reported by the display
const SHADE := [[1024, 0], [2048, 1], [2048, 2], [4096, 3]]

func current() -> Dictionary: return PRESETS[name_]
func shade() -> int: return own_shade if own_shade >= 0 else ORDER.find(name_)

func _ready() -> void:
	top_rate()
	lines = int(Prefs._open().get_value("video", "lines", 0))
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

func choose(k: String, f := fps, dark := -1, ln := lines) -> void:
	name_ = k; fps = f; lines = ln; auto = false; own_shade = dark; Engine.max_fps = f
	for p in [["preset", k], ["fps", f], ["shadow", dark], ["lines", ln]]: Prefs.write(p[0], p[1], "video")
	changed.emit()

## Short side of the window in pixels.
static func native_lines() -> int:
	var w := DisplayServer.window_get_size()
	return mini(w.x, w.y)

## Resolution tiers offered below the screen's own size, ending with 0 (full native resolution, the default).
static func resolutions(full := native_lines()) -> Array:
	var out := []
	for r in [[720, "720p"], [1080, "1080p"], [1440, "2K"]]:
		if int(r[0]) <= full - 60: out.append(r)
	var tag := "2K" if full >= 1380 and full <= 1500 else "1080p" if full >= 1020 and full <= 1140 else "720p" if full >= 680 and full <= 780 else "Tam"
	out.append([0, tag])
	return out

## Effective tier on this screen: 0 means full native resolution.
func active_lines(full := native_lines()) -> int:
	return lines if lines > 0 and lines <= full - 60 else 0

## 3D render scale: 1.0 by default, lower only when the player chose a tier below the screen's own size.
func scale_3d(full := native_lines()) -> float:
	var h := active_lines(full)
	return 1.0 if h <= 0 or full <= 0 else clampf(float(h) / float(full), .25, 1.0)

func resolution_label(full := native_lines()) -> String:
	var h := active_lines(full)
	return "Tam" if h <= 0 else "2K" if h == 1440 else "%dp" % h

## The fastest the screen can go. What it does right now says little: with a menu open it idles at thirty.
static func top_rate() -> float:
	peak_hz = maxf(peak_hz, DisplayServer.screen_get_refresh_rate())
	if peak_hz < 115.0 and Engine.has_singleton("AndroidRuntime"):
		var disp: Object = Engine.get_singleton("AndroidRuntime").getActivity().getWindowManager().getDefaultDisplay()
		if disp and disp.has_java_method("getSupportedRefreshRates"):
			var rates: Variant = disp.getSupportedRefreshRates()
			if rates: for r in rates: peak_hz = maxf(peak_hz, float(r))
	return peak_hz
