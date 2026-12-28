class_name Sound extends Node
## The web game's sound (audioMix, audioVoice, audioLocal, worldMix, audioWorld): engine recordings pitched
## between fixed rpm anchors, tyres by surface and speed, wheel spin, birds and crickets; and the noises of
## leaves, stones, bumps, doors and steps.
const COVER := ["asphalt", "gravel", "dirt", "mud", "rock", "grass", "water", "sand", "snow"] ## by World.KINDS
const SOFT := {asphalt = 0.0, gravel = .6, dirt = .75, mud = 1.0, rock = .25, grass = .65, snow = .6, water = .8, sand = .9, wood = 0.0}
const SPIN := {mud = "spin_mud", grass = "spin_mud", water = "spin_mud", snow = "spin_snow"} ## a wheel that turns on the spot; anything else throws grit
const FIRM := [0, 4]
const ENGINE := 1.25 ## how the engine stands to the tyres
const BOOST := 2.2 ## phone speakers are small; the limiter on the master holds the peaks
var game: Game
var clips := {}; var tires := {}
var live := {} ## id -> [player, gain now, gain wanted, rate wanted, quiet, time constant]
var event: AudioStreamPlayer; var shots: Array[AudioStreamPlayer] = []; var turn := 0
var rpm := 0.0; var load_ := 0.0; var warm := 1.0; var settling := 0.0; var phase := "RUNNING"
var share := {}; var slip := 0.0; var skid_hard := 0.0; var skid_loose := 0.0; var leaves := 0.0
## The engine of the vehicle in use, how its own speed is told to the recordings, and what hangs on it.
var motor := Motor.new(); var car := false; var family := ""; var tune := 1.0; var idle := 850.0; var full := 265.0; var turbo := 0.0; var diesel := false; var boost := 0.0; var pops := 0.0; var was_gear := 0; var turning := false; var slack := 0.0
var volume := .8; var level := {}; var tone := {}; var pans := {}; var door := 0.0; var fire := 0.0; var heavy := 0.0

func _ready() -> void:
	var d: Dictionary = (load("res://world/audio.res") as Pack).data; clips = d.clips; clips.merge((load("res://world/voices/drive.res") as Pack).data.clips); clips.mesh_low = clips.mesh; add_child(motor)
	for t in d.tires: if not tires.has(t[1]): tires[t[1]] = []
	for t in d.tires: tires[t[1]].append([t[0], float(t[2])])
	for k in tires: tires[k].sort_custom(func(a: Array, b: Array) -> bool: return a[1] < b[1])
	if AudioServer.get_bus_index("Ui") < 0: AudioServer.add_bus(AudioServer.bus_count); AudioServer.set_bus_name(AudioServer.bus_count - 1, "Ui")
	for b in ["Engine", "Tyres", "Bed"]:
		if AudioServer.get_bus_index(b) >= 0: continue
		var i := AudioServer.bus_count; AudioServer.add_bus(i); AudioServer.set_bus_name(i, b); AudioServer.set_bus_send(i, "Master")
		AudioServer.add_bus_effect(i, AudioEffectLowPassFilter.new()); if b != "Bed": AudioServer.add_bus_effect(i, AudioEffectPanner.new())
	if AudioServer.get_bus_effect_count(0) == 0: var l := AudioEffectHardLimiter.new(); l.ceiling_db = -1; AudioServer.add_bus_effect(0, l)
	event = _player("Engine"); for i in 6: shots.append(_player("Tyres"))
	recall(); wear(Cars.id)

func recall() -> void: volume = Prefs.read("volume"); var w: float = Prefs.read("volume_world"); level = {Engine = Prefs.read("volume_engine"), Tyres = w, Bed = w}
func _player(bus: String) -> AudioStreamPlayer: var p := AudioStreamPlayer.new(); p.bus = bus; add_child(p); return p
static func _near(now: float, goal: float, dt: float, t: float) -> float: return goal + (now - goal) * exp(-dt / t)

func _want(id: String, gain: float, rate: float, bus: String, t := .04) -> void:
	if gain < .001 or not clips.has(id): return
	if not live.has(id):
		var p := _player(bus); p.stream = clips[id]; p.pitch_scale = maxf(.01, rate); p.volume_db = -80; p.play(randf() * p.stream.get_length()); live[id] = [p, 0.0, 0.0, rate, 0.0, t]
	var v: Array = live[id]; v[2] = gain; v[3] = rate; v[4] = 0.0; v[5] = t

## Another vehicle, another engine (tools/godot/sounds/engine.py). The big V8s share the Wildter's.
func wear(id: String) -> void:
	var c := Cars.of(id); car = not c.is_empty(); family = c.voice[0] if c else ""; tune = c.voice[1] if c else 1.0; diesel = "d" in c.sound[2] if c else false; turbo = float("t" in c.sound[2]) if c else 0.0; boost = 0; idle = c.idle if c else 850.0; full = c.peak if c else 265.0
	motor.wear(family if family else "v8"); rpm = 0; was_gear = 0; event.stop()

## One short noise. The tyres' bus places it at the truck.
func shot(id: String, gain: float, rate := 1.0, bus := "Tyres") -> void:
	if gain < .02 or game.frozen: return
	var p := shots[turn]; turn = (turn + 1) % shots.size(); p.bus = bus; p.stream = clips.get(id, motor.clips.get(id)); p.pitch_scale = rate; p.volume_db = linear_to_db(minf(gain, 1.2)); p.play()

## A noise of the screen itself: it is heard while the world stands still.
func ui(id: String, gain: float, rate := 1.0) -> AudioStreamPlayer:
	if not clips.has(id): return null
	var p := AudioStreamPlayer.new(); p.bus = "Ui"; p.stream = clips[id]; p.pitch_scale = rate; p.volume_db = linear_to_db(maxf(.001, gain)); add_child(p); p.finished.connect(p.queue_free); p.play(); return p
## One of the tunes of an order, never the same twice running.
var cheered := -1
func cheer() -> void:
	var n := 0
	while clips.has("cheer%d" % n): n += 1
	if n == 0: return
	var i := randi() % n; if n > 1 and i == cheered: i = (i + 1 + randi() % (n - 1)) % n
	cheered = i; ui("cheer%d" % i, .9)

func _bus(name_: String, gain: float, cut: float, pan: float, dt: float) -> void:
	var i := AudioServer.get_bus_index(name_); tone[name_] = _near(tone.get(name_, cut), cut, dt, .16); (AudioServer.get_bus_effect(i, 0) as AudioEffectLowPassFilter).cutoff_hz = tone[name_]; AudioServer.set_bus_volume_db(i, linear_to_db(maxf(1e-4, gain * float(level.get(name_, 1.0)))))
	if name_ != "Bed": pans[name_] = _near(pans.get(name_, pan), pan, dt, .08); (AudioServer.get_bus_effect(i, 1) as AudioEffectPanner).pan = pans[name_]

func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("sesler")
func _frame(dt: float) -> void:
	dt = minf(dt, .1); var quiet := game.frozen or volume <= .001; var t := game.truck
	var master := AudioServer.get_bus_volume_linear(0); AudioServer.set_bus_volume_linear(0, _near(master, 0.0 if quiet and not (game.aloud and volume > .001) else volume * BOOST, dt, .06))
	for v in live.values(): v[2] = 0.0
	if not quiet:
		var cabin := not game.walker and game.mode == 1; var d := t.global_position - game.cam.global_position; var far := 5 / maxf(5, d.length()); var pan := clampf(d.normalized().dot(game.cam.global_basis.x), -1, 1) * .7 * (1 - far * .6) if d.length() > .1 else 0.0
		_bus("Engine", far * (.85 if cabin else 1.0), 2800 if cabin else 19000, pan, dt); _bus("Tyres", far * (.8 if cabin else 1.0), 2200 if cabin else 16000, pan, dt); _bus("Bed", .4 if cabin else 1.0, 1400 if cabin else 16000, 0, dt)
		_engine(t, dt); _tyres(t, dt); _place(t, cabin, dt)
	for id in live.keys():
		var v: Array = live[id]; var p: AudioStreamPlayer = v[0]; v[1] = _near(v[1], v[2], dt, v[5]); p.volume_db = linear_to_db(maxf(1e-4, v[1])); p.pitch_scale = maxf(.01, _near(p.pitch_scale, v[3], dt, .03))
		if v[2] == 0: v[4] += dt; if v[4] > .8 and v[1] < .004: p.queue_free(); live.erase(id)

func _engine(t: Truck, dt: float) -> void:
	var gas := absf(t.throttle); var v := absf(t.speed)
	if game.phase != phase:
		# One recording runs from the solenoid through the catch into idle; the loops take over from it.
		if game.phase == "CRANKING" or game.phase == "STOPPING": event.stream = motor.clips["start" if game.phase == "CRANKING" else "shutdown"]; event.pitch_scale = tune; event.volume_db = 0; event.play()
		if game.phase == "RUNNING": settling = 1.5 if phase == "CATCHING" else 0.0
		phase = game.phase
	if phase != "RUNNING": warm = 0; rpm = 0; motor.frame(idle, 0, 0, dt); return
	if settling > 0: settling = 0.0 if gas > 0 else maxf(0, settling - dt)
	else:
		warm = minf(1, warm + dt / (.25 if gas > 0 else .5))
		if event.playing: event.volume_db = linear_to_db(maxf(1e-4, 1 - warm)); if warm >= 1: event.stop()
	# The very speed of the crank. Between two gears the engine pulls nothing, and is heard to.
	var shifting := t.box.shift_clock > 0; var pull := 0.0 if shifting else gas * clampf(.35 + .65 * absf(t.lab.et) / full, 0, 1); var goal := maxf(t.rpm, idle * .7) * tune
	rpm = goal if rpm == 0 else _near(rpm, goal, dt, .03); var before := load_; load_ = _near(load_, pull, dt, .045 if pull > load_ else .07)
	motor.frame(rpm * (1 + .006 * sin(Time.get_ticks_msec() * .0031) * clampf(2 - rpm / idle, 0, 1)), load_, warm * ENGINE, dt)
	# A gear going home, and the slack of shafts and joints when the pull comes on or turns round.
	if t.box.gear != was_gear: shot("shift%d" % (randi() % 4), .30 if t.box.auto else .45, randf_range(.92, 1.08), "Engine"); was_gear = t.box.gear
	slack = maxf(0, slack - dt)
	if t.box.gear != 0 and before < .25 and load_ >= .25 and slack == 0: slack = .8; shot("lash%d" % (randi() % 3), clampf(.42 - v * .02, .08, .42), randf_range(.9, 1.1), "Engine")
	# A shut throttle at speed: unburnt fuel goes off in the pipe. Diesels have none.
	if not diesel and before > .5 and load_ <= .5 and t.rpm > idle * 3.2: pops = .9
	if pops > 0:
		pops -= dt
		if randf() < dt * 7 * pops: shot("pop%d" % (randi() % 3), randf_range(.25, .7) * clampf(rpm / 5000, .3, 1), randf_range(.85, 1.2), "Engine")
	if turbo:
		var held := boost; boost = _near(boost, load_ * clampf((t.rpm - idle * 1.5) / (idle * 2.6), 0, 1), dt, .5 if load_ > boost else .2); _want("whistle", boost * boost * warm * (.30 if diesel else .42), .55 + 1.15 * boost, "Engine", .06)
		if not diesel and held > .45 and load_ < .15 and slack == 0: slack = .8; boost *= .4; shot("psst%d" % (randi() % 2), held * .8, randf_range(.95, 1.05), "Engine")
	# Teeth: the axles' at every speed, louder under load; the box's own in low range and in reverse, which is cut straight.
	var low: bool = t.box.mode == "4L"; if v > .4: _want("mesh", clampf(v / 9, 0, 1) * (.05 + .16 * load_) * warm, clampf(v / t.radius / TAU * 41 / 500, .1, 2.6), "Engine", .1)
	if v > .15 and (low or t.box.gear < 0): _want("mesh_low", clampf(v / 2, .2, 1) * (.14 + .34 * load_) * (1.0 if t.box.gear < 0 else .7) * warm, clampf(rpm / 60 * 17 / 500, .2, 3), "Engine", .08)

func _tyres(t: Truck, dt: float) -> void:
	var here := {}; var spin := 0.0; var on := "dirt"; var v := absf(t.speed); var want_hard := 0.0; var want_loose := 0.0
	for i in 4:
		if not t.touch[i]: continue
		var k := i ^ 1; var s := deck(t.point[i]) if t.point[i].distance_squared_to(game.cam.global_position) < 1e4 else ""; if s == "" or t.on_board[i]: s = COVER[t.under[i]]
		here[s] = here.get(s, 0.0) + .25; var more := absf(t.lab.w[k]) * t.radius - v
		if more > spin: spin = more; on = s
		var lat := absf(t.lab.dv[k]); var scrub := absf(t.lab.w[k] * t.radius - t.lab.du[k]); var slide := sqrt(lat * lat + scrub * scrub * .55)
		if t.under[i] in FIRM: want_hard = maxf(want_hard, clampf((slide - 1.7) / 6.5, 0.0, 1.0) * (1.0 - .5 * t.wetness) * (.75 if t.under[i] == 4 else 1.0))
		elif t.under[i] != 6: want_loose = maxf(want_loose, clampf((maxf(lat, scrub * .75) - 1.3) / 5.8, 0.0, 1.0))
	for s in here: if not share.has(s): share[s] = 0.0
	for s in share.keys():
		share[s] = _near(share[s], here.get(s, 0.0), dt, .12)
		if share[s] < 1e-3 and not here.has(s): share.erase(s)
	slip = _near(slip, spin, dt, .06 if spin > slip else .25)
	for s in share:
		if v < .15 or not tires.has(s): continue
		var row: Array = tires[s]; var w := .55 * sqrt(share[s]); var a: Array = row[0]; var z: Array = row[-1]
		if v <= a[1]: var g := clampf((v - .15) / (a[1] * .9), 0, 1); _want(a[0], g * (2 - g) * w, .78 + .22 * v / a[1], "Tyres", .08)
		elif v >= z[1]: _want(z[0], clampf(pow(v / z[1], .45), 1, 1.7) * w, clampf(pow(v / z[1], .28), 1, 1.3), "Tyres", .08)
		else:
			var i := 0
			while v > row[i + 1][1]: i += 1
			var x := clampf(log(v / row[i][1]) / log(row[i + 1][1] / row[i][1]), 0, 1); _want(row[i][0], cos(x * PI / 2) * w, clampf(pow(v / row[i][1], .2), 1, 1.2), "Tyres", .08); _want(row[i + 1][0], sin(x * PI / 2) * w, clampf(pow(v / row[i + 1][1], .2), .85, 1), "Tyres", .08)
	_want(SPIN.get(on, "spin_loose"), clampf((slip - .7) / 4, 0, 1) * SOFT[on] * .5, .9 + .3 * clampf(slip / 22, 0, 1), "Tyres", .08)
	_want("tire_wet", t.wetness * sqrt(share.get("asphalt", 0.0) + .6 * share.get("rock", 0.0)) * clampf((v - 1.5) / 14, 0, 1) * .6, clampf(.8 + v * .014, .8, 1.25), "Tyres", .1) # the film of rain a tread throws up
	skid_hard = _near(skid_hard, want_hard, dt, .05 if want_hard > skid_hard else .18)
	skid_loose = _near(skid_loose, want_loose, dt, .06 if want_loose > skid_loose else .22)
	_want("skid_asphalt", skid_hard * .46, .86 + .28 * skid_hard + minf(.12, v * .006), "Tyres", .05)
	_want("skid_gravel", skid_loose * .54, .88 + .24 * skid_loose + minf(.10, v * .005), "Tyres", .06)
	leaves = _near(leaves, 0, dt, .22); _want("rustle", minf(.6, leaves), .85 + minf(.4, v * .02), "Tyres", .03)
	heavy = _near(heavy, 0, dt, .12); var hit := t.jolt; t.jolt = 0
	if hit > 5200 and hit > heavy * 1.3: heavy = hit; shot("thump", clampf((hit - 5200) / 12000, .06, .8), randf_range(.88, 1.1))
	if t.stone > 0: shot("knock", clampf(t.stone * .07, .08, .55), randf_range(.8, 1.2)); t.stone = 0

func _place(t: Truck, cabin: bool, dt: float) -> void:
	var s: Dictionary = game.day.state; var x := clampf(1 - s.daylight + s.get("twilight", 0.0) * .6, 0, 1); _want("amb_meadow_day", cos(x * PI / 2) * .55, 1, "Bed", .6); _want("amb_dusk_meadow", sin(x * PI / 2) * .55, 1, "Bed", .6)
	var v := 0.0 if game.walker else absf(t.speed); _want("wind", .05 + minf(.5, v * v / 900), .8 + minf(.6, v * .018), "Bed", .3)
	var e := game.cam.global_position; var gust := Day.wind(e.x, e.z, Day.clock()); _want("breeze", (.05 + .2 * gust) * (.2 if cabin else 1.0), .9 + .16 * gust, "Bed", .5) # the gust that runs through the grass around the ear
	_want("fire", fire * 1.6, 1, "Bed", .2)
	if game.door > door: shot("door", .5, randf_range(.95, 1.05), "Tyres")
	door = game.door

## The deck of a bridge under a point: planks or stone; "" on open ground.
static func deck(p: Vector3) -> String:
	for b in World.t.bridges:
		var x: float = p.x - b.x; var z: float = p.z - b.z; if x * x + z * z > 400: continue
		var c := cos(b.yaw); var s := sin(b.yaw)
		if absf(x * c - z * s) < b.w / 2 and absf(x * s + z * c) < b.length / 2: return "wood" if b.style == "wood" else "rock"
	return ""
## Whether a point lies under the trees, where leaves and twigs cover the ground.
func wooded(x: float, z: float) -> bool:
	var b: PackedFloat32Array = game.scenery.forest.get(Vector2i(floori(x / 128), floori(z / 128)), PackedFloat32Array())
	for i in range(0, b.size(), 16): if b[i] > 0 and absf(b[i + 3] - x) < 3.4 and absf(b[i + 11] - z) < 3.4: return true
	return false
## What a foot stands on: piers, porches and planks lie above the ground that World knows.
func sole(p: Vector3) -> String:
	var on := deck(p); if on: return on
	if p.y > World.height(p.x, p.z) + .14 and World.kind(p.x, p.z) != 4: return "asphalt" if game.camp.hangar.roofed(p.x, p.z) else "wood"
	on = COVER[World.kind(p.x, p.z)]; return "forest" if on in ["grass", "dirt"] and wooded(p.x, p.z) else on
var stood := -1
## A foot on whatever is under it, never the same take twice running.
func foot(w: Walker) -> void:
	var run := minf(1, w.speed / 5.5); stood = (stood + 1 + randi() % 4) % 5
	shot("step_%s%d" % ["water" if w.depth > .04 else sole(w.global_position), stood], .3 + .4 * run, randf_range(.95, 1.04) + run * .05, "Bed")

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_RESUMED: AudioServer.set_bus_mute(0, what == NOTIFICATION_APPLICATION_PAUSED)
