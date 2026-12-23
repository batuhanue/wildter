class_name Weather
## The valley's weather, a pure function of the game clock (weather.ts): the same day and hour bring the same sky.
## Vector4: closed sky, how hard it rains, how wet the ground is, thunder about; each 0 to 1.
const BLOCK := 720; const CHANCE := .52; const GATHER := 80.0; const PART := 75.0; const DRY := 170.0

## The same dice on both platforms.
static func dice(n: int, k: int) -> float:
	var h := (n * 1103515 + k * 7919 + 12345) % 2147483647
	for i in 3: h = (h * 48271 + k) % 2147483647
	return h / 2147483647.0

## The shower of half-day n: from, to, how hard. Empty: it stays dry.
static func spell(n: int) -> Array:
	if n < 1: return []
	if n == 1: return [14.5 * 60, 17.6 * 60, .72]
	if dice(n, 0) > CHANCE: return []
	var long := 130 + dice(n, 2) * 130; var from := n * BLOCK + 40 + dice(n, 1) * (BLOCK - 80 - long)
	return [from, from + long, .42 + .58 * dice(n, 3)]

static func ease_(t: float) -> float: t = clampf(t, 0, 1); return t * t * (3 - 2 * t)

static func at(day: int, minutes: float) -> Vector4:
	var t := (day - 1) * 1440 + minutes; var n := floori(t / BLOCK); var w := Vector4.ZERO
	for i in range(n - 1, n + 2):
		var s := spell(i); if s.is_empty(): continue
		w.x = maxf(w.x, ease_((t - s[0] + GATHER) / GATHER) * (1 - ease_((t - s[1]) / PART)))
		# It comes in waves, and thins out before it stops.
		var fall: float = ease_((t - s[0]) / 22) * (1 - ease_((t - s[1] + 34) / 34)) * s[2] * (.8 + .2 * sin(t * .13 + i))
		w.y = maxf(w.y, fall); w.z = maxf(w.z, 0.0 if t < s[0] else minf(1, (t - s[0]) / 26) * minf(1, 1 - (t - s[1]) / DRY))
		if s[2] > .8: w.w = maxf(w.w, fall)
	return w

## What the tyres feel of it: 0 dry, .5 damp, 1 wet (terrain.ts scenarios).
static func ground(w: Vector4) -> float: return 1.0 if w.z > .62 else .5 if w.z > .2 else 0.0

## Hours until the next drop falls (0: it rains now); INF: not within two days.
static func next_rain(day: int, minutes: float, within := 48.0) -> float:
	var t := (day - 1) * 1440 + minutes
	for i in range(floori(t / BLOCK) - 1, floori((t + within * 60) / BLOCK) + 1):
		var s := spell(i); if s and s[1] - 20 > t: return maxf(0, (s[0] - t) / 60)
	return INF

## What the truck's radio says when the engine starts: the next day of sky in a few words.
static func forecast(day: int, minutes: float) -> String:
	var t := (day - 1) * 1440 + minutes; var clock := func(m: float) -> String: var h := roundi(m / 30) * 30 % 1440; return "%02d:%s" % [h / 60, "30" if h % 60 else "00"]
	for i in range(floori(t / BLOCK) - 1, floori((t + 1440) / BLOCK) + 1):
		var s := spell(i)
		if s.is_empty() or s[1] - 20 <= t: continue
		if s[0] <= t: return "yağmur %s gibi diner" % clock.call(s[1])
		if s[0] > t + 1440: break
		return "%s%s sularında %s" % ["yarın " if floori(s[0] / 1440) > day - 1 else "", clock.call(s[0]), "fırtına" if s[2] > .8 else "hafif yağmur" if s[2] < .55 else "yağmur"]
	return "yarına kadar yağmur yok"
