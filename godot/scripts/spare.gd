class_name Spare
## A torn sidewall, the fifth wheel on the tailgate, and the farm jack that lifts the truck to change them
## (src/simulation/spare.ts). Four pieces of work, each asked for with one press.
const CHANGE := [
	{s = 3.0, now = "Bijonlar gevşetiliyor…", next = "Kaldır"},
	{s = 5.4, now = "Kriko kaldırıyor…", next = "Stepneyi tak"},
	{s = 6.0, now = "Tekerlek değişiyor…", next = "İndir"},
	{s = 5.0, now = "İniyor, bijonlar sıkılıyor…", next = ""}]
static var JACK := {x = .56, y = -.36, z = 1.98, yb = -.36, zb = 1.98, lift = .55, strokes = 9.0, k = 150000.0, c = 14000.0, max = 16000.0, slide = .22, tilt = .93, price = 140, rip = 6.0}
static var HOME := Vector3(-.245, .300, -2.25) ## the middle of the fifth wheel in the truck's frame
static var OUT := Vector3(0, 0, -1) ## which way its face looks there
## Where the jack takes hold for the wheel at h.
static func nose(h: Vector2) -> Vector3: return Vector3(signf(h.x) * JACK.x, JACK.y if h.y > 0 else JACK.yb, JACK.z if h.y > 0 else -JACK.zb)
static func rest() -> Basis: return Basis() if absf(OUT.y) < .5 else Basis.looking_at(OUT, Vector3.BACK)
var torn: Array[bool] = [false, false, false, false]; var good := true ## tyres with a torn side; whether the one on the tailgate is sound
var job := {} ## {wheel, stage, t, wait}
var heard: Array[String] = []; var foot := Vector3.INF

func reset() -> void: torn.fill(false); good = true; job = {}; foot = Vector3.INF; heard.clear()
## Strokes of the handle made so far while lifting.
func stroke() -> float: return job.t / CHANGE[1].s * JACK.strokes if job and job.stage == 1 and not job.wait else 0.0
## How far up the jack stands, 0..1. It climbs a hole at every stroke.
func lift() -> float:
	if job.is_empty() or job.stage == 0: return 0.0
	if job.stage == 1 and not job.wait: var n := stroke(); var k := floorf(n); return minf(1, (k + smoothstep(0, 1, (n - k) * 1.7)) / JACK.strokes)
	return 1 - smoothstep(0, 1, job.t / 3.2) if job.stage == 3 else 1.0

## One press at wheel i. `up`: how upright the truck stands.
func press(i: int, up: float, speed: float) -> String:
	if job.is_empty():
		if not torn[i]: return ""
		if not good: return "Stepne de yırtık · kurtarma çağır"
		if absf(speed) > .3: return "Önce araç dursun"
		if up < .978: return "Zemin eğimli · aracı düz bir yere çek"
		job = {wheel = i, stage = 0, t = 0.0, wait = false}; return ""
	if job.wheel == i and job.wait: job.stage += 1; job.t = 0.0; job.wait = false
	return ""

## Moves the work on. True at the moment the sound wheel sits on the hub.
func step(dt: float) -> bool:
	if job.is_empty() or job.wait: return false
	var was: float = job.t; var s: float = CHANGE[job.stage].s; job.t += dt; var now: float = job.t; var past := func(at: float) -> bool: return was < at and now >= at
	if job.stage == 0 or job.stage == 3: for k in 5: if past.call(3.3 + k * .32 if job.stage else .25 + k * .55): heard.append("nut")
	if job.stage == 1 and floorf(was / s * JACK.strokes + .42) < floorf(now / s * JACK.strokes + .42): heard.append("clack")
	if job.stage == 2 and (past.call(s * .3) or past.call(s * .72) or past.call(s * .98)) or job.stage == 3 and past.call(s * .7): heard.append("thud")
	if now < s: return false
	job.wait = true
	if job.stage == 3: job = {}; return false
	if job.stage != 2: return false
	torn[job.wheel] = false; good = false; return true

## The jack under the bumper: the push for this tick, and where. Empty when there is none; {off = true} when the truck slid off it.
func hold(b: RigidBody3D, dt: float) -> Dictionary:
	var l := lift()
	if l <= 0: foot = Vector3.INF; return {}
	var h := Gear.HUBS[job.wheel]; var r := b.global_basis * nose(h); var at := b.global_position + r; var v := b.linear_velocity + b.angular_velocity.cross(r)
	if foot == Vector3.INF: foot = at
	var d := at - foot
	if Vector2(d.x, d.z).length() > JACK.slide or b.global_basis.y.y < JACK.tilt: job = {}; foot = Vector3.INF; return {off = true}
	var n := clampf(JACK.k * (l * JACK.lift - d.y) - JACK.c * v.y, 0, JACK.max)
	return {push = Vector3(clampf(-60000 * d.x - 6000 * v.x, -.5 * n, .5 * n), n, clampf(-60000 * d.z - 6000 * v.z, -.5 * n, .5 * n)) * dt, at = r}
