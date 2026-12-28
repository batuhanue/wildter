class_name Prologue
## How the story starts: on foot at the camp with no car, down to the hangar of WILDTER for the first one, and back with
## it as far as the camp, where a tyre lets go. Three filmed moments (cinema.gd) and what they leave behind.
const WHEEL := 1 ## front left, the side the camp is on
const NEAR := 15.0 ## metres from its place at the camp where the tyre goes
static func fact(g: Game, what: String) -> float:
	match what:
		"own": return float(not g.camp.hangar.owned.is_empty())
		"tyres": return float(not g.truck.kit.spare.torn.has(true))
		"jackdown": return float(g.truck.kit.spare.job.is_empty())
	return -1.0
static func ease_(k: float) -> float: return k * k * (3 - 2 * k)
static func on(g: Game) -> bool: return Story.book[g.story.chapter].id == "prolog"

## A new game.
static func begin(g: Game) -> void:
	var h := g.camp.hangar; h.owned.clear(); g.garage.clear(); if g.truck.id != Cars.FIRST: g.drive(Cars.FIRST)
	h.put(0); bay(g); g.go_home(); g.story.start("prolog"); morning(g)
## How far the nose of the vehicle in use reaches beyond the Wildter's, and how much taller it stands.
static func more(g: Game) -> Vector2: var c := Cars.of(g.truck.id); return Vector2(c.spots.ends[0] - 2.06, maxf(0, c.spots.high - 1.2)) if c else Vector2.ZERO
## Puts the truck into the hall, looking out, its nose always at the same line. Whoever is on foot stays where they are.
static func bay(g: Game) -> void:
	var h := g.camp.hangar; var on_foot := g.walker != null; var p := g.place(); var y := g.yaw; var look := g.pitch; var b := h.at(Hangar.BAY.x, 0, Hangar.BAY.y - more(g).x); g.reset(Vector3(b.x, 0, b.z), h.site.yaw); g.phase = "OFF"; g.truck.running = false; g.truck.handbrake = true; g.truck.kit.spare.job = {}; g.door = 0
	if on_foot: g.stand(p, y); g.pitch = look
static func step(g: Game) -> void:
	if g.cinema.on or not on(g): return
	var p := g.place(); var h := g.camp.hangar; var desk := h.at(Hangar.DESK.x, 0, Hangar.DESK.z); if Vector2(p.x - desk.x, p.z - desk.z).length() < 5.0: g.story.tell("catalogue")
	if g.story.step().get("on", "") == "camphome" and not g.walker and g.story.turn() == 3 and Vector2(p.x - Game.HOME.truck[0], p.z - Game.HOME.truck[1]).length() < NEAR: arrive(g)

## Ordered from the book: it is theirs, and it is waiting behind the doors.
static func ordered(g: Game, id: String) -> void:
	g.camp.hangar.own(id); g.change(id); g.camp.hangar.put(0); bay(g); g.story.look(); reveal(g)
static func fetched(g: Game, id: String) -> void: g.change(id); g.camp.hangar.put(0); bay(g); reveal(g)

static func morning(g: Game) -> void:
	var w := g.walker; var e := w.eye(); var y := g.yaw; var way := Vector3(sin(y), 0, cos(y)); var side := Vector3(cos(y), 0, -sin(y)); var c := g.cinema
	c.play([ # in over the lake to the camp with nobody and no car in it, then up from the grass by the fire
		{s = 6.2, at = func(k: float, _t: float) -> Array: var q := 1 - pow(1 - k, 1.8); return [e + way * lerpf(41, 21, q) + side * lerpf(-11, 4, q) + Vector3(0, lerpf(9.5, 2.6, q), 0), e + way * lerpf(2, 4, q) + Vector3(0, lerpf(2.6, .1, q), 0), lerpf(50, 42, q)]},
		{s = 3.4, dip = true, cut = true, at = func(k: float, _t: float) -> Array: var q := ease_(k); return [e + side * .5 * (1 - q) - Vector3(0, .75 * (1 - q), 0), e + way * 6 + Vector3(0, lerpf(-.5, 0, q), 0), lerpf(62, 70, q)]}],
		[[1.0, func() -> void: c.say("PROLOG", "Araçsız bir sabah", 4.2)]], func() -> void: g.yaw = y; g.pitch = 0)

## From the ground before the doors: they roll apart, the lamps strike, and there it stands.
static func reveal(g: Game) -> void:
	var h := g.camp.hangar; var v := g.hall; var c := g.cinema; var o := Hangar.OUT; var was := g.lamps; g.lamps = 0; v.burn = 0; v.spot = Vector3(1.7, 3.2, 2.7); var up := more(g).y; var car := Cars.of(g.truck.id); var words := [str(car.brand).to_upper(), str(car.name)] if car else ["WILDTER", "Alp Temel Modeli"]
	var lit := func(t: float) -> void:
		var u := t - 3.35; v.burn = 0.0 if u < 0 else 1.5 if u < .07 else .15 if u < .19 else 1.1 if u < .25 else .3 if u < .36 else lerpf(.4, 1.25, smoothstep(.36, 1.3, u))
	c.play([
		{s = 6.9, at = func(k: float, _t: float) -> Array: var q := ease_(k); return [h.at(lerpf(2.7, 1.25, q), .24, o + lerpf(8.6, 1.5, q)), h.at(lerpf(.5, -.05, q), lerpf(2.75, 1.12 + up * .4, ease_(minf(1, k * 1.25))), lerpf(o, .6, q)), lerpf(50, 38, q) + up * 5 * q]},
		{s = 2.9, at = func(k: float, _t: float) -> Array: return [h.at(lerpf(-1.55, -.75, k), .40, lerpf(3.35, 3.15, k)), h.at(lerpf(.10, .30, k), .78, 1.1), 40.0]},
		{s = 4.0, at = func(k: float, _t: float) -> Array: var q := ease_(k); return [h.at(lerpf(1.9, 2.5, q), lerpf(.5, .95, q), lerpf(4.7, 6.1, q)), h.at(-.1, .98 + up * .45, -.3), lerpf(46, 44, q) + up * 7]}],
		[[0.0, func() -> void: c.music("score_reveal", .75)], [.9, func() -> void: h.slide(1)], [3.33, func() -> void: g.sound.ui("lamp", .8)], [5.0, func() -> void: g.lamps = 1; g.sound.ui("lamp", .3, 1.5)], [10.1, func() -> void: c.say(words[0], words[1], 3.4)]],
		func() -> void: # the player stands before the open doors
			h.put(1); v.burn = 1; v.spot = Vector3(0, 3.4, 1.2); g.lamps = was; var p := h.at(1.7, 0, o + 2.4); p.y = World.height(p.x, p.z) + .05; g.leave_walk(); var d := g.truck.global_position - p; g.stand(p, atan2(d.x, d.z)), lit)

## Almost home. A sound wheel rolls beside the eye, bursts before it and folds up on its rim; the truck goes down on that
## corner, and the film goes on when the jack is already under the bumper.
static func arrive(g: Game) -> void:
	var c := g.cinema; var kit := g.truck.kit; var home := {}; var done := [false]
	var tear := func() -> void: kit.spare.reset(); kit.spare.torn[WHEEL] = true; kit.hole[WHEEL] = true; kit.cold[WHEEL] = 0.0
	var set_ := func() -> void:
		done[0] = true; g.reset(Vector3(NAN, 0, 0)); g.phase = "OFF"; g.truck.running = false; g.truck.handbrake = true; tear.call(); g.story.tell("camphome"); var t := g.truck.global_transform; home.t = t; var h := hub(g); var p := t * Vector3(h.x + 1.64, 0, h.z + .8); p.y = World.height(p.x, p.z) + .05; var d := t * h - p; g.stand(p, atan2(d.x, d.z)); g.pitch = -.42
	var local := func(v: Vector3) -> Vector3: # as it stands, until the jack takes it
		if kit.spare.job.is_empty(): home.t = g.drawn[0]
		return (home.t as Transform3D) * v
	var by := hub(g); var near := by + Vector3(1.0, 0, .55) # always the same look at the wheel, whatever stands on it
	c.play([
		{s = 2.7, clear = true, at = func(k: float, _t: float) -> Array: var t := g.drawn[0]; var q := ease_(k); return [t * (by + Vector3(lerpf(2.5, 1.55, q), lerpf(.12, -.10, q), lerpf(1.7, .95, q))), t * (by + Vector3(0, -.04, 0)), lerpf(38, 34, q)]},
		{s = 2.3, clear = true, at = func(k: float, _t: float) -> Array: var t := g.drawn[0]; return [t * Vector3(lerpf(1.35, 1.10, k), by.y + .14, by.z + lerpf(3.9, 3.5, k)), t * Vector3(.18, by.y + .10, by.z), 40.0]},
		{s = 2.6, dip = true, hold = .3, clear = true, at = func(k: float, _t: float) -> Array: return [local.call(by + (near - by) * lerpf(1.55, 1.25, k) + Vector3(0, lerpf(.20, .02, k), 0)), local.call(by + Vector3(-.05, -.08, 0)), lerpf(46, 42, k)]},
		{s = 3.6, clear = true, at = func(k: float, _t: float) -> Array: return [local.call(Vector3(lerpf(2.35, 2.0, k), by.y - .20, by.z + lerpf(2.3, 2.0, k))), local.call(Vector3(by.x - .16, lerpf(-.42, -.16, k), by.z + .35)), lerpf(46, 42, k)]},
		{s = 2.6, clear = true, at = func(k: float, _t: float) -> Array: var q := ease_(k); return [local.call(Vector3(lerpf(3.7, 4.2, q), lerpf(-.35, .10, q), by.z + lerpf(1.9, 2.4, q))), local.call(Vector3(.1, .2, .5)), 46.0]}],
		[[0.0, func() -> void: c.brake = .10], [.85, func() -> void: tear.call(); g.sound.ui("tyre_burst", 1.0); kit.pops.append(WHEEL); g.fx.rip(g, WHEEL); c.shake = 1.0; if g.kick.amount > 0: Input.vibrate_handheld(160, .8)], [1.5, func() -> void: c.brake = .42; c.say("LASTİK PATLADI", "Sol ön lastik", 3.4)], [2.7, func() -> void: c.brake = .8],
			[5.0, set_], [5.35, func() -> void: c.music("score_jack", .7)], [7.7, func() -> void: kit.spare.job = {wheel = WHEEL, stage = 1, t = 0.0, wait = false}]],
		func() -> void:
			if not done[0]: set_.call()
			kit.spare.job = {wheel = WHEEL, stage = 1, t = Spare.CHANGE[1].s, wait = true}, Callable(), false)
## The middle of the wheel that goes, in the truck's frame.
static func hub(g: Game) -> Vector3: var h := Gear.HUBS[WHEEL]; return Vector3(h.x, g.view.data.rig["hub%d" % WHEEL].at.y, h.y)
