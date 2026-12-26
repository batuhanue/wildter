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
	# A foot on each kind of ground, the axe in wood, a tree coming down (src/client/audioBody.ts).
	const STEP := {grass = [.2, .13, .5], dirt = [.3, .1, .7], mud = [.12, .17, .8], gravel = [.75, .14, .45], rock = [.5, .06, .8], asphalt = [.42, .06, .75], snow = [.62, .2, .3], water = [.4, .24, .3]}
	for k in STEP: for q in 3:
		var bright: float = STEP[k][0]; var long: float = STEP[k][1]; var thud: float = STEP[k][2]
		var step := func(t: float, n: float, m: Dictionary) -> float:
			var a: float = m.get("a", 0.0); var b: float = m.get("b", 0.0); a += (n - a) * minf(1, .12 + bright * .75); b += (n - b) * .05; m.a = a; m.b = b
			var grit := exp(-t / (long * .28)) + .55 * exp(-pow((t - long * .62) / (long * .24), 2)); var crack := .55 + .45 * signf(sin(t * (900 + q * 130) + n * 2)) if bright > .5 else 1.0
			return (a - b) * grit * crack * .5 + sin(TAU * (58 + q * 3) * t) * exp(-t / .035) * thud * .5
		out["step_%s%d" % [k, q]] = synth(long + .12, false, step, rng)
	for q in 3:
		var chop := func(t: float, n: float, m: Dictionary) -> float:
			m.a = lerpf(m.get("a", 0.0), n, .5)
			return m.a * exp(-t / .012) * .9 + sin(TAU * (212 + q * 9) * t) * exp(-t / .05) * .42 + sin(TAU * (468 + q * 21) * t) * exp(-t / .026) * .3 + sin(TAU * 88 * t) * exp(-t / .07) * .4
		out["chop%d" % q] = synth(.34, false, chop, rng)
	var glance := func(t: float, n: float, m: Dictionary) -> float: # the bit slides off: a slap on bark, the steel rings
		m.a = lerpf(m.get("a", 0.0), n, .35); return m.a * exp(-t / .018) * .8 + (sin(TAU * 1730 * t) + .6 * sin(TAU * 2610 * t)) * exp(-t / .06) * .09 + sin(TAU * 150 * t) * exp(-t / .03) * .3
	out.glance = synth(.3, false, glance, rng)
	var crack := func(t: float, n: float, m: Dictionary) -> float: # wood that splits right through
		m.a = lerpf(m.get("a", 0.0), n, .6); var g := 0.0
		for k: float in [.004, .019, .031, .058, .083]: if t >= k: g += exp(-(t - k) / .0045) * (1 - k * 7)
		return m.a * g * .8 + sin(TAU * 330 * t) * exp(-t / .03) * .18
	out.crack = synth(.26, false, crack, rng)
	var creaking := func(t: float, n: float, m: Dictionary) -> float: # a trunk about to go: slow, dry, a few fibres at a time
		m.a = lerpf(m.get("a", 0.0), n, .3); return (m.a * .9 + sin(TAU * 410 * t) * .18) * pow(maxf(0, sin(TAU * (26 * t - 9 * t * t) + sin(t * 21))), 10) * pow(sin(PI * minf(1, t / 1.05)), .7) if t < 1.05 else 0.0
	out.creak = synth(1.1, false, creaking, rng)
	var timber := func(t: float, n: float, m: Dictionary) -> float:
		m.a = lerpf(m.get("a", 0.0), n, .3); m.b = lerpf(m.get("b", 0.0), n, .03); var d := t - 1.84
		var creak := pow(maxf(0, sin(t * t * 34 + sin(t * 9) * 2)), 14) * maxf(0, 1 - t / 1.3); var air := pow(minf(1, t / 1.7), 2) * (1.0 if t < 1.85 else exp(-(t - 1.85) / .3))
		return m.a * creak * .9 + (m.a - m.b) * air * .35 + ((m.b * 3.2 + sin(TAU * 46 * d)) * exp(-d / .2) * .6 if d > 0 else 0.0)
	out.timber = synth(2.9, false, timber, rng)
	# The truck coming down, or into something (audioBody.ts, slam).
	for hard in [false, true]:
		var slam := func(t: float, n: float, m: Dictionary) -> float:
			m.a = lerpf(m.get("a", 0.0), n, .42); m.b = lerpf(m.get("b", 0.0), n, .06); var c: float = m.a - m.b
			var loose := c * (exp(-pow((t - .07) / .03, 2)) * .5 + exp(-pow((t - .19) / .045, 2)) * .28 + exp(-pow((t - .33) / .05, 2)) * .12)
			var metal := c * exp(-t / .11) * 1.1 + (sin(TAU * 311 * t) + sin(TAU * 523 * t + n * .6) * .7) * exp(-t / .09) * .16 if hard else 0.0
			return sin(TAU * (38 * t + 1.9 * (1 - exp(-t / .05)))) * exp(-t / .13) * .95 + m.b * exp(-t / .05) * 1.6 + loose + metal
		out["crash" if hard else "slam"] = synth(.95 if hard else .7, false, slam, rng)
	var blaze := func(_t: float, n: float, m: Dictionary) -> float:
		m.a = lerpf(m.get("a", 0.0), n, .05)
		if absf(n) > .9993: m.c = 1.0
		m.c = m.get("c", 0.0) * .985
		return m.a * (.5 + .15 * sin(_t * TAU * 1.25)) + n * m.c * .5
	out.fire = synth(4.0, true, blaze, rng)
	# Lateral drift tyre audio: tarmac stick-slip rubber scrub/squeal, and loose gravel/soil plowing crunch.
	var tarmac_skid := func(t: float, n: float, m: Dictionary) -> float:
		var ma := lerpf(float(m.get("a", 0.0)), n, .34); var mb := lerpf(float(m.get("b", 0.0)), ma, .09); m.a = ma; m.b = mb; var rub: float = ma - mb
		var fm := sin(t * TAU * 3.5) * .018 + sin(t * TAU * 6.0 + 1.1) * .011 + rub * .014
		var squeal := sin(TAU * 715.0 * (t + fm * .04)) * .34 + sin(TAU * 1075.0 * (t + fm * .03) + .7) * .20 + sin(TAU * 1430.0 * t + rub * 1.4) * .08
		return clampf(rub * .58 + squeal * (.72 + .28 * sin(t * TAU * 2.5 + .4)), -1.0, 1.0) * .72
	out.skid_asphalt = synth(2.4, true, tarmac_skid, rng)
	var gravel_skid := func(t: float, n: float, m: Dictionary) -> float:
		var ma := lerpf(float(m.get("a", 0.0)), n, .58); var mb := lerpf(float(m.get("b", 0.0)), n, .14); var mc := lerpf(float(m.get("c", 0.0)), n, .035); m.a = ma; m.b = mb; m.c = mc
		var grit: float = (ma - mb) * (.65 + .35 * sin(t * TAU * 4.5) * sin(t * TAU * 7.5 + 1.2))
		var pebbles := n * .42 if absf(n) > .965 else 0.0
		return clampf(grit * .68 + mc * 1.35 + pebbles, -1.0, 1.0) * .78
	out.skid_gravel = synth(2.4, true, gravel_skid, rng)
	# Animals, the church clock, workshops and running water: src/client/audioLife.ts, written out by tools/godot/life.mjs.
	var life := root + "/../../.cache/godot-bake/life/"
	for f in DirAccess.get_files_at(life):
		var raw := FileAccess.get_file_as_bytes(life + f); var v := AudioStreamWAV.new(); v.format = AudioStreamWAV.FORMAT_16_BITS; v.mix_rate = RATE; var len_ := raw.size() / 2
		if f in ["brook.s16", "breeze.s16", "shore.s16", "pump.s16", "hiss.s16", "flow.s16", "glug.s16", "rain.s16", "drum.s16", "saw.s16"]: v.loop_mode = AudioStreamWAV.LOOP_FORWARD; v.loop_end = len_ - 4
		v.data = raw; out[f.get_basename()] = v
	assert(out.has("moo0"), "run tools/godot/life.mjs first")
	# Paper, pencil, the hangar, a tyre letting go, and the tunes of an order: tools/godot/stage.mjs. The player's own tunes come first.
	var stage := root + "/../../.cache/godot-bake/stage/"; var own := root + "/../../tools/godot/cheers/"; var tunes := []
	if DirAccess.dir_exists_absolute(own):
		for f in DirAccess.get_files_at(own):
			var end := f.get_extension().to_lower(); var a: AudioStream = AudioStreamMP3.load_from_file(own + f) if end == "mp3" else AudioStreamOggVorbis.load_from_file(own + f) if end == "ogg" else AudioStreamWAV.load_from_file(own + f, {"compress/mode": 2}) if end == "wav" else null
			if a: tunes.append(a)
	for f in DirAccess.get_files_at(stage):
		if tunes and f.begins_with("cheer"): continue
		out[f.get_basename()] = clip(stage + f, false)
	for i in tunes.size(): out["cheer%d" % i] = tunes[i]
	assert(out.has("cheer0"), "run tools/godot/stage.mjs first")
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
