extends SceneTree
## Packs the recordings of public/audio, the valley's noises (tools/godot/sounds) and the stage's into world/audio.res.
## godot --headless --path godot --script res://tools/sound.gd
const RATE := 22050
func _init() -> void:
	var root := ProjectSettings.globalize_path("res://").path_join("../public/audio"); var out := {}
	var bank: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root + "/../../src/client/engine.json")); var world: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root + "/../../src/client/world.json"))
	for c in bank.clips: out[c.id] = clip(root + "/engine/" + c.path, c.kind == "loop")
	for c in world.clips: out[c.id] = clip(root + "/world/" + c.path, true)
	# A line that parts, the radio's murmur, a job done: src/client/audioLife.ts, written out by tools/godot/life.mjs.
	var life := root + "/../../.cache/godot-bake/life/"
	for id in ["twang", "radio", "done"]:
		var v := AudioStreamWAV.new(); v.format = AudioStreamWAV.FORMAT_16_BITS; v.mix_rate = RATE; v.data = FileAccess.get_file_as_bytes(life + id + ".s16"); assert(v.data.size() > 0, "run tools/godot/life.mjs first"); out[id] = v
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
	# Feet, tyres, water, weather, wood, animals and gear: tools/godot/sounds/make.py, packed by nature.gd.
	var nature: Dictionary = (ResourceLoader.load(root + "/../../tools/godot/sounds/nature.res") as Pack).data; out.merge(nature.clips, true)
	# Straight-cut reverse idler: one triangle wave, pitched by engine speed.
	var tri := PackedByteArray(); tri.resize(208)
	for i in 104: tri.encode_s16(i * 2, int((absf(fmod(i, 100) / 25.0 - 2) - 1) * 24000))
	var w := AudioStreamWAV.new(); w.format = AudioStreamWAV.FORMAT_16_BITS; w.mix_rate = 44100; w.data = tri; w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = 100; out.whine = w
	var p := Pack.new(); p.data = {clips = out, anchors = bank.anchors, tires = world.clips.filter(func(c: Dictionary) -> bool: return c.family == "tire").map(func(c: Dictionary) -> Array: return [c.id, c.surface, c.speed]) + nature.tires}
	var e := ResourceSaver.save(p, "res://world/audio.res", ResourceSaver.FLAG_COMPRESS); print("sound ", out.size(), " clips, error ", e); quit(e)

func clip(path: String, loop: bool) -> AudioStreamWAV:
	var s := AudioStreamWAV.load_from_file(path, {"compress/mode": 2, "edit/loop_mode": 2 if loop else 1}); assert(s != null and s.get_length() > .1, path)
	# The loop's end has to be given: left out it is stored as 0, and the mixer then runs on past the recording
	# and out of its memory. One sample short, because the mixer also reads the sample after the current one.
	if loop: s.loop_begin = 0; s.loop_end = int(s.get_length() * s.mix_rate) - 2
	return s
