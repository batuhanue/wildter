class_name LifeSound extends Node3D
## Voices of the valley where they come from: cattle, crows, the church clock, workshops, water (audioLife.ts).
var game: Game; var pool: Array[AudioStreamPlayer3D] = []; var turn := 0; var brook := AudioStreamPlayer3D.new(); var churches := PackedVector3Array(); var shops := PackedVector3Array()
var call_ := 6.0; var hour := -1; var strikes := 0; var next := 0.0; var wait := 4.0; var look := 0.0; var wet := 0.0
var waves := AudioStreamPlayer3D.new(); var wing := 9.0; var rain := AudioStreamPlayer.new(); var drum := AudioStreamPlayer.new(); var roll := 8.0

func _ready() -> void:
	for i in 7: var p := AudioStreamPlayer3D.new(); p.bus = "Bed"; p.attenuation_filter_cutoff_hz = 20500; add_child(p); pool.append(p)
	brook.bus = "Bed"; brook.unit_size = 5; brook.attenuation_filter_cutoff_hz = 20500; brook.stream = game.sound.clips.brook; add_child(brook)
	waves.bus = "Bed"; waves.attenuation_model = AudioStreamPlayer3D.ATTENUATION_DISABLED; waves.attenuation_filter_cutoff_hz = 20500; waves.stream = game.sound.clips.shore; waves.volume_db = -80; add_child(waves)
	for o in [[rain, "rain"], [drum, "drum"]]: o[0].bus = "Bed"; o[0].stream = game.sound.clips[o[1]]; o[0].volume_db = -80; add_child(o[0])
	for s in World.t.sites:
		if not s.id in ["church", "workshop", "repair_shop", "lumber_mill"]: continue
		var b: PackedFloat32Array = s.buffer
		for i in b.size() / 16: (churches if s.id == "church" else shops).append(Vector3(b[i * 16 + 3], b[i * 16 + 7] + (8.0 if s.id == "church" else 1.5), b[i * 16 + 11]))

func at(id: String, p: Vector3, gain: float, rate := 1.0, ref := 6.0) -> void:
	var o := pool[turn]; turn = (turn + 1) % pool.size(); o.stream = game.sound.clips[id]; o.position = p; o.volume_db = linear_to_db(gain); o.pitch_scale = rate; o.unit_size = ref; o.play()

func closest(l: PackedVector3Array, eye: Vector3, r: float) -> Vector3:
	for p in l: if Vector2(p.x - eye.x, p.z - eye.z).length() < r: return p
	return Vector3.INF

func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("doğa sesleri")
func _frame(dt: float) -> void:
	brook.stream_paused = game.frozen; rain.stream_paused = game.frozen; drum.stream_paused = game.frozen; waves.stream_paused = game.frozen
	if game.frozen: return
	_shore(dt); _rain(dt); var eye := game.cam.global_position; var hand := game.cam.global_transform * Vector3(.1, -.4, -1)
	for id in game.camp.shelter.heard: at(id, hand, .5 if id == "peg" else .34, randf_range(.94, 1.06), 3)
	for id in game.heard: at(id, hand, .6, 1, 3)
	for g in game.camp.barns.heard + game.camp.hangar.heard: at(g.id, g.p, .6 if g.id == "gate" else .75, randf_range(.96, 1.04), 5)
	game.camp.barns.heard.clear(); game.camp.hangar.heard.clear(); game.camp.shelter.heard.clear(); game.heard.clear(); var q := str(randi() % 3); var h: float = game.day.state.hours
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

## Nearest point of a lake's edge (x, z) and how far it is (y); below zero out on the water.
static func shore_of(x: float, z: float) -> Vector3:
	var best := Vector3(0, INF, 0)
	for l in World.t.lakes:
		if l.name == "Bataklık" or l.rx < 20: continue
		var to := Vector2(x - l.x, z - l.z); var n := maxf(1e-6, Vector2(to.x / l.rx, to.y / l.rz).length()); var d := to.length() * (1 - 1 / n)
		if d < best.y: best = Vector3(l.x + to.x / n, d, l.z + to.y / n)
	return best
## Waves grow louder all the way from 110 m to the edge.
static func surf(d: float) -> float: var k := clampf(1 - (d - 3) / 107, 0, 1); return k * k * (.6 + .4 * k)

## Rain outside, on the roof of the cab or of the camper one sits in, and on the canvas a walker stands under. Thunder follows a storm now and then.
func _rain(dt: float) -> void:
	var w := game.day.weather; var cabin: bool = game.walker == null and game.mode == 1 or game.walker != null and game.camp.den.get("id", "") == "berth"; var eye := game.cam.global_position; var under := cabin or game.walker != null and game.camp.roofed(eye.x, eye.z)
	var roof: AudioStream = game.sound.clips.drum if cabin or game.camp.den.is_empty() and not game.camp.shelter.done() else game.sound.clips.drum_tent # tin, or canvas
	if drum.stream != roof and not (drum.playing and drum.volume_db > -50): drum.stop(); drum.stream = roof
	var hush := 1.0 if not cabin else .7 if game.walker != null and game.camp.trunk_open else .45 # shut in, the rain outside is far off; with the tailgate up it comes in
	var soft := 1 - game.day.snowy # snow falls without a sound: over the snow line the rain's voice dies away
	for o in [[rain, .42 * sqrt(w.y) * hush * soft], [drum, .4 * w.y * soft if under else 0.0]]:
		var p: AudioStreamPlayer = o[0]; if o[1] < .002 and not p.playing: continue
		p.volume_db = linear_to_db(maxf(1e-4, lerpf(db_to_linear(p.volume_db), o[1], 1 - exp(-dt * 2)))); if not p.playing: p.play(randf() * 4)
		elif o[1] < .002 and p.volume_db < -55: p.stop()
	if w.w <= .25: return
	roll -= dt; if roll > 0: return
	roll = randf_range(18, 63); var a := randf() * TAU; at("thunder%d" % (randi() % 4), eye + Vector3(sin(a) * 60, 25, cos(a) * 60), randf_range(.3, .7) * hush, randf_range(.85, 1.05), 60)

func _shore(dt: float) -> void:
	var eye := game.cam.global_position; var s := shore_of(eye.x, eye.z); var loud := surf(s.y); var gust := Day.wind(eye.x, eye.z, Day.clock()); var cabin := game.walker == null and game.mode == 1
	var to := loud * (.4 + .35 * gust) * (.2 if cabin else 1.0)
	waves.volume_db = linear_to_db(maxf(1e-4, lerpf(db_to_linear(waves.volume_db), to, 1 - exp(-dt * 2.5)))); waves.pitch_scale = .84 + .22 * gust
	if s.y > 2: waves.position = Vector3(s.x, eye.y - 1, s.z)
	else: waves.position = eye + Vector3(0, -1, .1)
	if to > .002 and not waves.playing: waves.play(randf() * 5)
	elif to <= .002 and waves.playing and waves.volume_db < -55: waves.stop()
	# Now and then, on a still warm day, a fly or a bee goes past. Rarely: it is a guest, not a loop.
	wing -= dt
	if wing > 0: return
	wing = randf_range(22, 62)
	if game.walker and not game.day.weather.y and game.day.state.daylight > .55 and gust < .55 and World.kind(eye.x, eye.z) == 5: at(["fly0", "bee", "fly1"].pick_random(), eye + Vector3.RIGHT.rotated(Vector3.UP, randf() * TAU) * 1.4 + Vector3(0, .2 - randf() * .7, 0), .085, randf_range(.94, 1.06), 1.4)

func _water(eye: Vector3) -> void:
	wet = 0
	for r in [3, 7, 12, 18, 26]: for i in 12:
		var p := Vector3(eye.x + cos(i * TAU / 12) * r, eye.y - 1.5, eye.z + sin(i * TAU / 12) * r)
		if World.kind(p.x, p.z) == 6:
			brook.position = p; wet = .34; var run: AudioStream = game.sound.clips.river if World.flow(p.x, p.z) != Vector2.ZERO else game.sound.clips.brook
			if brook.stream != run: brook.stop(); brook.stream = run # the river rolls, a brook chatters
			return
