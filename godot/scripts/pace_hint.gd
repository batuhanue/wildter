class_name PaceHint extends Node
## Tells Android how long the game's thread worked in a frame and how long it may work (ADPF performance hints, Android
## 12 and up), so the system can pick the clock that just fits: no higher when there is time to spare, higher before a
## frame is missed. It changes nothing in the picture. Off until a phone has shown what it gives: the report's
## measurement runs once without and once with it (tour.gd).
var session: Object; var began := 0; var goal := 0

func _ready() -> void: process_physics_priority = -4097; process_priority = -4097

## Whether the phone takes hints from this thread.
func start() -> bool:
	if session: return true
	if not Engine.has_singleton("AndroidRuntime") or JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT < 31: return false
	var desk: Object = Engine.get_singleton("AndroidRuntime").getActivity().getSystemService("performance_hint"); if not desk: return false
	goal = 1000000000 / maxi(30, Quality.fps); session = desk.createHintSession(PackedInt32Array([JavaClassWrapper.wrap("android.os.Process").myTid()]), goal)
	if session: RenderingServer.frame_pre_draw.connect(_drawn)
	return session != null

func stop() -> void:
	if session: RenderingServer.frame_pre_draw.disconnect(_drawn); session.close(); session = null

func _physics_process(_dt: float) -> void: _from()
func _process(_dt: float) -> void: _from()
func _from() -> void: if session and began == 0: began = Time.get_ticks_usec()
## The scripts and physics until now, and what handing the picture over took the last time.
func _drawn() -> void:
	if began == 0: return
	var id := get_viewport().get_viewport_rid(); var rs := RenderingServer; var ms := rs.viewport_get_measured_render_time_cpu(id) + rs.get_frame_setup_time_cpu()
	session.reportActualWorkDuration(maxi(1, (Time.get_ticks_usec() - began) * 1000 + int(ms * 1000000))); began = 0
func _exit_tree() -> void: stop()
