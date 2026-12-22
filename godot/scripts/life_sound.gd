class_name LifeSound extends Node3D
## Voices of the valley where they come from: cattle, crows, the church clock, workshops, water (audioLife.ts).
var game: Game; var pool: Array[AudioStreamPlayer3D] = []; var turn := 0; var brook := AudioStreamPlayer3D.new(); var churches := PackedVector3Array(); var shops := PackedVector3Array()
var call_ := 6.0; var hour := -1; var strikes := 0; var next := 0.0; var wait := 4.0; var look := 0.0; var wet := 0.0

func _ready() -> void:
	for i in 7: var p := AudioStreamPlayer3D.new(); p.bus = "Bed"; p.attenuation_filter_cutoff_hz = 20500; add_child(p); pool.append(p)
	brook.bus = "Bed"; brook.unit_size = 5; brook.attenuation_filter_cutoff_hz = 20500; brook.stream = game.sound.clips.brook; add_child(brook)
	for s in World.t.sites:
		if not s.id in ["church", "workshop", "repair_shop", "lumber_mill"]: continue
		var b: PackedFloat32Array = s.buffer
		for i in b.size() / 16: (churches if s.id == "church" else shops).append(Vector3(b[i * 16 + 3], b[i * 16 + 7] + (8.0 if s.id == "church" else 1.5), b[i * 16 + 11]))

func at(id: String, p: Vector3, gain: float, rate := 1.0, ref := 6.0) -> void:
	var o := pool[turn]; turn = (turn + 1) % pool.size(); o.stream = game.sound.clips[id]; o.position = p; o.volume_db = linear_to_db(gain); o.pitch_scale = rate; o.unit_size = ref; o.play()

func closest(l: PackedVector3Array, eye: Vector3, r: float) -> Vector3:
	for p in l: if Vector2(p.x - eye.x, p.z - eye.z).length() < r: return p
	return Vector3.INF

func _process(dt: float) -> void:
	if game.frozen: brook.stream_paused = true; return
	brook.stream_paused = false; var eye := game.cam.global_position; var q := str(randi() % 3); var h: float = game.day.state.hours
	if game.crows.flown != Vector3.INF: at("flap", game.crows.flown, .7, 1, 8); at("caw" + q, game.crows.flown, .4, randf_range(.95, 1.05), 9); game.crows.flown = Vector3.INF
	call_ -= dt
	if call_ <= 0:
		var l := game.herds.near.filter(func(b: Herds.Beast) -> bool: return b.at.distance_squared_to(Vector2(eye.x, eye.z)) < 5625); call_ = 3.0
		if l:
			var b: Herds.Beast = l.pick_random(); var p := Vector3(b.at.x, eye.y, b.at.y); call_ = 1.2 + randf() * 3
			if b.kind == "cow" and (b.speed > .2 or randf() < .35): at("cowbell%d" % int(b.seed_ * 3), p, .3, 1, 4)
			if b.kind != "reindeer" and (b.fear > 0 or game.day.state.daylight > .3 and randf() < .22): at(("moo" if b.kind == "cow" else "baa") + q, p, .42, (1.35 if b.size < .8 else 1.0) * randf_range(.94, 1.04), 6)
	# The church clock: one stroke for each hour, by day.
	if hour >= 0 and int(h) != hour and h >= 7 and h < 22: strikes = (int(h) + 11) % 12 + 1; next = 0
	hour = int(h); next -= dt
	if strikes > 0 and next <= 0: strikes -= 1; next = 1.9; var c := closest(churches, eye, 420); if c != Vector3.INF: at("bell", c, .8, 1, 30)
	wait -= dt
	if wait <= 0:
		var s := closest(shops, eye, 70) if h > 8 and h < 17.5 and not (h > 12 and h < 13) else Vector3.INF; wait = 4.0
		if s != Vector3.INF: wait = randf_range(.42, .52) if randf() < .7 else randf_range(3, 9); at("work" + q, s, .24)
	# Running water where a stream or the river is close.
	look -= dt
	if look <= 0: look = .8; _water(eye)
	brook.volume_db = linear_to_db(maxf(1e-4, lerpf(db_to_linear(brook.volume_db), wet, 1 - exp(-dt * 2))))
	if wet > 0 and not brook.playing: brook.play(randf() * 4)
	elif wet == 0 and brook.playing and brook.volume_db < -55: brook.stop()

func _water(eye: Vector3) -> void:
	wet = 0
	for r in [3, 7, 12, 18, 26]: for i in 12:
		var p := Vector3(eye.x + cos(i * TAU / 12) * r, eye.y - 1.5, eye.z + sin(i * TAU / 12) * r)
		if World.kind(p.x, p.z) == 6: brook.position = p; wet = .34; return
