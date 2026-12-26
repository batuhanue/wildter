class_name Chop extends RefCounted
## The axe work as a game of timing (chop.ts): a needle swings along an arc; the stroke falls when the player says so
## and bites only if the needle is over the painted part. One arc fells, clears a trunk of its boughs and makes firewood.
const SWING := {time = .72, hit = .2, held = .38, fall = 2.1}
const ARC := {reach = 74.0, fell = 32.0, limb = 36.0, split = 28.0, nail = 30.0, core = .34, spread = 46.0, period = 3.1}
var site: Dictionary; var job: String; var need := 1; var done := 0; var streak := 0 ## clean strokes in a row: the needle goes a little faster with each
var stroke := {} ## t, clean, best, landed
var phase := 0.0; var at := 0.0; var wide := 30.0; var tired := false; var time := 0.0; var still := false; var seed_ := 1

## Pieces of the player's camp are nailed with the mallet on the same arc.
static func job_of(s: Dictionary) -> String: return "nail" if s.has("own") else {"tree": "fell", "bough": "limb"}.get(Things.kind(s), "split")
## Clean strokes a tree takes: a thick one more.
static func strokes(s: Dictionary) -> int: return clampi(roundi(s.h * .5), 4, 8)

func _init(s: Dictionary, from := 1.0) -> void:
	seed_ = (absi(roundi(from)) + 1) & 0xffffffff; site = s; job = job_of(s); need = strokes(s) if job == "fell" else 1; phase = 0.0 if _random() < .5 else PI; _move()
func _random() -> float: seed_ = (seed_ * 1664525 + 1013904223) & 0xffffffff; return seed_ / 4294967296.0
## The next piece of the same kind of work: the next bough, what is left of the log.
func next(s: Dictionary) -> void: site = s; job = job_of(s); done = 0; need = strokes(s) if job == "fell" else 1; time = 0
## Where the needle points, degrees from straight down.
func needle() -> float: return sin(phase) * ARC.reach
func _move() -> void:
	wide = ARC[job] * (.8 if tired else 1.0); var to: float = (_random() * 2 - 1) * ARC.spread
	if absf(to - at) < 18: to += -36 if to > 0 else 36 # never twice in the same place
	at = to
## The player says now. False while the last stroke is still in the air.
func hit() -> bool:
	if stroke or time < .25 or done >= need: return false
	var off := absf(needle() - at); var clean := off <= wide / 2; stroke = {t = 0.0, clean = clean, best = clean and off <= wide * ARC.core / 2, landed = false}; return true
## One tick. Returns the stroke in the tick its bit lands.
func step(dt: float) -> Dictionary:
	time += dt
	if not stroke: phase = fmod(phase + dt * TAU / ARC.period * (1 + mini(4, streak) * .05) * (1.12 if tired else 1.0), TAU); return {}
	stroke.t += dt
	if not stroke.landed and stroke.t >= SWING.hit:
		stroke.landed = true
		if stroke.clean: streak += 1; done = mini(need, done + (2 if stroke.best and job == "fell" else 1))
		else: streak = 0
		return stroke
	if stroke.t >= SWING.time + (0.0 if stroke.clean else .3): stroke = {}; _move() # one that slid off takes longer to gather
	return {}

## Where the bit lands, and the direction the wood runs there.
static func cut_at(s: Dictionary, from: Vector3) -> Array:
	var c := cos(s.yaw); var n := -sin(s.yaw); var of := job_of(s); var tilt := tan(s.get("tilt", 0.0))
	if of == "fell": return [Vector3(s.x, s.y + 1.22, s.z), Vector3.UP]
	if of == "nail": # the side of the piece the carpenter stands at
		var q := clampf((from.x - s.x) * c + (from.z - s.z) * n, -s.w * .42, s.w * .42); var r := clampf(-(from.x - s.x) * n + (from.z - s.z) * c, -s.d * .42, s.d * .42); return [Vector3(s.x + c * q - n * r, s.y + minf(s.h * .75, 1.15), s.z + n * q + c * r), Vector3.UP]
	if of == "limb": return [Vector3(s.x - c * s.w * .42, s.y + s.h * .24, s.z - n * s.w * .42), Vector3(c * .9, .42, n * .9)] # where it meets the trunk
	var u: float = (from.x - s.x) * c + (from.z - s.z) * n; var log_: bool = (s.id as String).begins_with("fallen_log")
	var k: float = (0.0 if s.w < .975 else (1.0 if u > 0 else -1.0) * (s.w / 2 - .65)) if log_ else clampf(u, -s.w * .35, s.w * .35)
	return [Vector3(s.x + c * k, s.y + s.h * (.5 if log_ else .8) + k * tilt, s.z + n * k), Vector3(c, tilt, n)]
