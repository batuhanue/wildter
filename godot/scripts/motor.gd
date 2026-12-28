class_name Motor extends Node
## The engine that is running: recordings of one engine at eight speeds, off and on the throttle, each a loop of whole
## turns of its cycle that starts at the same crank angle (tools/godot/sounds/engine.py). The two speeds next to the
## engine's own sound together, locked to one crank, so that a rising engine is one engine and not four.
var clips := {}; var rows := []; var periods := []; var players := {} ## recording -> [player, row, gain, quiet, how far its crank is ahead]
var turn := 0.0; var last := 0.0

func wear(id: String) -> void:
	for v in players.values(): v[0].queue_free()
	players.clear(); var d: Dictionary = (load("res://world/voices/%s.res" % id) as Pack).data; clips = d.clips; rows = d.anchors; periods = d.period; last = 0

## How loud each recording is at this speed and load.
func mix(rpm: float, load_: float) -> Dictionary:
	var out := {}; var i := 0; var r := clampf(rpm, rows[0], rows[-1])
	while i < rows.size() - 2 and r > rows[i + 1]: i += 1
	var x := log(r / rows[i]) / log(rows[i + 1] / rows[i])
	for k in 2:
		var g := pow(sin((x if k else 1 - x) * PI / 2), 1.4); if g < .004: continue
		var a := sin(load_ * PI / 2); var b := cos(load_ * PI / 2)
		if a > .02: out["on_%04d" % int(rows[i + k])] = [i + k, g * a]
		if b > .02: out["off_%04d" % int(rows[i + k])] = [i + k, g * b]
	return out

func frame(rpm: float, load_: float, gain: float, dt: float) -> void:
	var want := mix(rpm, load_) if gain > .002 else {}; var head: Array = []
	for v in players.values(): if v[0].playing and (head.is_empty() or v[2] > head[2]): head = v
	turn = _angle(head) if head else fposmod(turn + rpm / 120 * dt, 1)
	for id in want:
		if players.has(id): continue
		var p := AudioStreamPlayer.new(); p.bus = "Engine"; p.stream = clips[id]; p.volume_db = -80; var row: int = want[id][0]; p.pitch_scale = maxf(.05, rpm / rows[row]); add_child(p)
		var whole := int(p.stream.loop_end / periods[row]); p.play((turn + randi() % whole) * periods[row] / 44100.0); players[id] = [p, row, 0.0, 0.0, 0.0]
	for id in players.keys():
		var v: Array = players[id]; var p: AudioStreamPlayer = v[0]; var to: float = want[id][1] * gain if want.has(id) else 0.0; v[2] = to + (v[2] - to) * exp(-dt / .018); p.volume_db = linear_to_db(maxf(1e-4, v[2]))
		# One crank for all of them: whoever has drifted is hurried or held by a hair. The engine tells where a recording is only
		# in steps of 128 samples, so what counts is the drift over a while.
		if v == head or head.is_empty(): v[4] = 0.0
		else: v[4] = lerpf(v[4], wrapf(_angle(v) - turn, -.5, .5), 1 - exp(-dt / .15))
		p.pitch_scale = maxf(.05, rpm / rows[v[1]] * (1 - clampf(v[4] * 3 * 120 / rpm, -.01, .01)))
		v[3] = v[3] + dt if to == 0 else 0.0
		if v[3] > .12 and v[2] < .002: p.queue_free(); players.erase(id)
	last = rpm

func _angle(v: Array) -> float: return fposmod((v[0].get_playback_position() * 44100.0 - 64) / periods[v[1]], 1)
## The widest gap between the cranks of the recordings now sounding, in turns of the cycle.
func spread() -> float:
	var w := 0.0; var all := players.values().filter(func(v: Array) -> bool: return v[2] > .02)
	for v in all: w = maxf(w, absf(v[4]))
	return w
