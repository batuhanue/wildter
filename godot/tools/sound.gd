extends SceneTree
## Packs the web game's recordings (public/audio) and a few synthesised noises into world/audio.res.
## godot --headless --path godot --script res://tools/sound.gd
const RATE := 22050
func _init() -> void:
	var root := ProjectSettings.globalize_path("res://").path_join("../public/audio"); var out := {}
	var bank: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root + "/../../src/client/engine.json")); var world: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root + "/../../src/client/world.json"))
	for c in bank.clips: out[c.id] = clip(root + "/engine/" + c.path, c.kind == "loop")
	for c in world.clips: out[c.id] = clip(root + "/world/" + c.path, true)
	var rng := RandomNumberGenerator.new(); rng.seed = 91
	# Leaves brushing the body: thin noise in short gusts. Wind: the same noise, dull and slow.
	out.rustle = synth(2.0, true, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .55); m.b = lerpf(m.get("b", 0.0), n, .16); return (m.a - m.b) * (.45 + .3 * sin(t * TAU * 5.5) + .25 * sin(t * TAU * 8.5 + 1.3)) * .7, rng)
	out.wind = synth(4.0, true, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .06); m.b = lerpf(m.get("b", 0.0), m.a, .12); return m.b * (2.6 + .9 * sin(t * TAU * .5) + .5 * sin(t * TAU * .75 + 2.0)), rng)
	# Suspension and body thump, stone under a tyre, door latch, a step.
	out.thump = synth(.3, false, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .1); return sin(TAU * (52.0 * t + 1.1 * (1 - exp(-t * 28)))) * exp(-t * 17) * .75 + m.a * exp(-t * 32) * .9, rng)
	out.knock = synth(.16, false, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .35); return m.a * exp(-t * 62) * .9 + sin(TAU * 310 * t) * exp(-t * 85) * .28 + sin(TAU * 118 * t) * exp(-t * 40) * .4, rng)
	out.door = synth(.42, false, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .22); var u := maxf(0, t - .07); return m.a * exp(-t * 130) * .6 + (sin(TAU * 74 * u) * exp(-u * 20) * .7 + m.a * exp(-u * 38) * .8 if t > .07 else 0.0), rng)
	out.step = synth(.15, false, func(t: float, n: float, m: Dictionary) -> float: m.a = lerpf(m.get("a", 0.0), n, .3); m.b = lerpf(m.get("b", 0.0), n, .05); return (m.a - m.b) * sin(PI * minf(1, t / .15)) * exp(-t * 14) * .8, rng)
	# Straight-cut reverse idler: one triangle wave, pitched by engine speed.
	var tri := PackedByteArray(); tri.resize(208)
	for i in 104: tri.encode_s16(i * 2, int((absf(fmod(i, 100) / 25.0 - 2) - 1) * 24000))
	var w := AudioStreamWAV.new(); w.format = AudioStreamWAV.FORMAT_16_BITS; w.mix_rate = 44100; w.data = tri; w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = 100; out.whine = w
	var p := Pack.new(); p.data = {clips = out, anchors = bank.anchors, tires = world.clips.filter(func(c: Dictionary) -> bool: return c.family == "tire").map(func(c: Dictionary) -> Array: return [c.id, c.surface, c.speed])}
	var e := ResourceSaver.save(p, "res://world/audio.res", ResourceSaver.FLAG_COMPRESS); print("sound ", out.size(), " clips, error ", e); quit(e)

func clip(path: String, loop: bool) -> AudioStreamWAV:
	var s := AudioStreamWAV.load_from_file(path, {"compress/mode": 2, "edit/loop_mode": 2 if loop else 1}); assert(s != null and s.get_length() > .1, path)
	# The loop's end has to be given: left out it is stored as 0, and the mixer then runs on past the recording
	# and out of its memory. One sample short, because the mixer also reads the sample after the current one.
	if loop: s.loop_begin = 0; s.loop_end = int(s.get_length() * s.mix_rate) - 2
	return s

func synth(seconds: float, loop: bool, f: Callable, rng: RandomNumberGenerator) -> AudioStreamWAV:
	var n := int(seconds * RATE); var over := RATE / 5 if loop else 0; var x := PackedFloat32Array(); var mem := {}
	for i in n + over: x.append(f.call(float(i) / RATE, rng.randf_range(-1, 1), mem))
	for i in over: var k := float(i) / over; x[i] = x[i] * sqrt(k) + x[n + i] * sqrt(1 - k) # the end runs into the start
	var b := PackedByteArray(); b.resize(n * 2 + 8) # a few samples past the loop, for the mixer's interpolation
	for i in n + 4: b.encode_s16(i * 2, int(clampf(x[i % n] if loop else x[mini(i, n - 1)], -1, 1) * 32000))
	var w := AudioStreamWAV.new(); w.format = AudioStreamWAV.FORMAT_16_BITS; w.mix_rate = RATE; w.data = b
	if loop: w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = n
	return w
