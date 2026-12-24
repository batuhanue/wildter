class_name Pace extends Node
## The rhythm of the frames on a phone. Nothing here changes the picture, only when it is shown and how fast the chips
## run meanwhile:
## - the screen refreshes at twice the frame rate the player chose, so a frame that is a millisecond late waits 8 ms
##   instead of 17. Measured on an S26 Ultra (3.0.1): 99% of the frames within 17.3 ms instead of 21, same current.
## - Android is told how long each frame really took and how long it may take (PerformanceHintManager, Android 12 and up).
##   Its governor otherwise sees only an average load, and clocks the graphics chip down until a frame just fits.
var report: Report; var asked := 0; var again := 0.0; var session: Object; var work: Object; var goal := 0; var hinting := true; var fault := ""
static var mhz := 0.0; static var busy := 0.0; static var looks := 0 ## of the graphics chip, summed since the last row
const CHIP := "/sys/class/kgsl/kgsl-3d0/"

func _ready() -> void: process_mode = PROCESS_MODE_ALWAYS; process_priority = 4096; set_process(OS.has_feature("android"))
func _notification(what: int) -> void: if what == NOTIFICATION_APPLICATION_RESUMED: again = 1.0 # a new surface knows nothing of the old wish

## The rate to ask the screen for at a frame rate: the double, where the screen can.
static func wish(fps: int, top: float) -> int: return fps * 2 if fps > 0 and top > fps * 1.9 else fps

func _process(dt: float) -> void:
	var fps := Engine.max_fps; if again > 0: again -= dt; if again <= 0: asked = -1
	if fps != asked and not report.touring: asked = fps; screen_rate(wish(fps, Quality.top_rate())); _aim(fps)
	if session and hinting: _tell()

func _aim(fps: int) -> void:
	if fps <= 0 or report.sdk < 31: return
	goal = int(1e9 / fps * .95)
	if not session:
		var m: Object = report.app.getSystemService("performance_hint"); if not m: fault = "yok"; return
		session = m.createHintSession(PackedInt32Array([JavaClassWrapper.wrap("android.os.Process").myTid()]), goal)
		if not session: fault = "telefon vermedi"; return
		if report.sdk >= 35: work = JavaClassWrapper.wrap("android.os.WorkDuration").WorkDuration()
		report.measure() # the chip's own time is part of what is told
	session.updateTargetWorkDuration(goal)

## What the frame just past took. The game prepares the next picture while the chip draws this one: the longer of the two counts.
func _tell() -> void:
	var rs := RenderingServer; var id := get_viewport().get_viewport_rid(); var g := int(rs.viewport_get_measured_render_time_gpu(id) * 1e6)
	var c := int((rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu()) * 1e6) + report.spent * 1000; if c <= 0 or g <= 0: return
	if work:
		work.setWorkPeriodStartTimestampNanos(maxi(1, Time.get_ticks_usec() * 1000 - maxi(c, g))); work.setActualTotalDurationNanos(maxi(c, g)); work.setActualCpuDurationNanos(c); work.setActualGpuDurationNanos(g); session.reportActualWorkDuration(work)
	else: session.reportActualWorkDuration(maxi(c, g))

## Clock and load of an Adreno as its driver writes them down, where the phone lets an app read that.
static func look() -> void:
	var f := FileAccess.open(CHIP + "gpuclk", FileAccess.READ); var b := FileAccess.open(CHIP + "gpu_busy_percentage", FileAccess.READ); if not f or not b: return
	mhz += int(f.get_line()) / 1e6; busy += int(b.get_line()); looks += 1
static func seen() -> Dictionary:
	if not looks: return {ekran_karti_mhz = -1}
	var d := {ekran_karti_mhz = roundi(mhz / looks), ekran_karti_dolu_yuzde = roundi(busy / looks)}; mhz = 0; busy = 0; looks = 0; return d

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
