class_name Outfit
## Camp gear set out by hand (docs/gameplay/KAMPCILIK.md, K2): bought at the market, kept in the trunk, carried one
## piece at a time and stood where the eye rests on the ground. Every piece is a placed thing (things.gd), so the
## camp one has laid out is saved as it stands.
## model -> [item in a bag, name, width, height, depth, how far the ground may fall away under it]
const KIT := {camp_chair = ["chair", "Sandalye", .68, .94, .62, .3], oil_lantern = ["lantern", "Gaz lambası", .2, .38, .18, .4], fold_table = ["table", "Katlanır masa", 1.1, .72, .62, .16],
	camp_stove = ["stove", "Kamp ocağı", .46, .28, .32, .12], camp_chest = ["chest", "Kamp sandığı", .9, .44, .46, .2], camp_rug = ["rug", "Kilim", 2.05, .03, 1.3, .16], hammock = ["hammock", "Hamak", 3.1, 1.25, .9, .3],
	water_keg = ["keg", "Su deposu", .36, .46, .32, .2], cooler = ["cooler", "Buzluk", .7, .4, .4, .2]}
const TOP := {fold_table = .72, camp_chest = .41} ## a lamp or a stove may stand on these, this high
const SMALL := ["oil_lantern", "camp_stove", "water_keg"]
const SOLID := ["fold_table", "camp_chest", "cooler"] ## nobody walks or drives through these
const NEAR := .95; const FAR := 3.4; const TURN := PI / 6
const BURNER := Vector3(0, .115, -.01) ## the ring of the stove, in its own measure
const LIE := .78; const SIT := 1.12; const HEAD := .45 ## the eye of whoever lies or sits in the hammock, over its feet

static func model(item: String) -> String:
	for id in KIT: if KIT[id][0] == item: return id
	return ""
## One piece, as the hand holds it.
static func one(id: String, lit := false) -> Dictionary: var k: Array = KIT[id]; return {id = id, w = k[2], h = k[3], d = k[4], yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = lit, turn = 0.0}
## A point of the world in a thing's own measure: along its width, along its depth.
static func local(t: Dictionary, x: float, z: float) -> Vector2: var c := cos(t.yaw); var n := sin(t.yaw); return Vector2((x - t.x) * c - (z - t.z) * n, (x - t.x) * n + (z - t.z) * c)
static func world(t: Dictionary, p: Vector3) -> Vector3: var c := cos(t.yaw); var n := sin(t.yaw); return Vector3(t.x + p.x * c + p.z * n, t.y + p.y, t.z - p.x * n + p.z * c)

## Where the piece in the hand would stand: where the look meets the ground, or the top of a table for what is small.
## Looking level sets it down as far as an arm and a step reach.
static func aim(c: Camp, eye: Vector3, yaw: float, pitch: float) -> Dictionary:
	var h := c.hand; var r: float = maxf(h.w, h.d) / 2; var f := Vector3(sin(yaw), 0, cos(yaw)); var fall := tan(clampf(-pitch, .02, 1.45)); var least := NEAR + r * .55
	var q := {x = 0.0, y = 0.0, z = 0.0, yaw = wrapf(yaw + h.get("turn", 0.0), -PI, PI), on = {}, why = ""}
	if h.id in SMALL: for t in c.kit:
		if not TOP.has(t.id): continue
		var top: float = t.y + TOP[t.id]; if eye.y - top < .15: continue
		var p := eye + f * clampf((eye.y - top) / fall, .4, FAR); var l := local(t, p.x, p.z)
		if absf(l.x) < t.w / 2 - .1 and absf(l.y) < t.d / 2 - .08: q.x = p.x; q.y = top; q.z = p.z; q.on = t; return q
	var d := least
	for i in 3: var p := eye + f * d; d = clampf((eye.y - World.height(p.x, p.z)) / fall, least, FAR) # the ground is not level: thrice is near enough
	var at := eye + f * d; q.x = at.x; q.z = at.z; q.y = World.height(at.x, at.z); return q

## Why it may not stand there, or "".
static func why(c: Camp, q: Dictionary) -> String:
	var h := c.hand
	if maxf(absf(q.x), absf(q.z)) > World.HALF - 4: return "Buraya bırakılmaz"
	if q.on: return "Burada yer yok" if c.kit.any(func(t: Dictionary) -> bool: return t.id in SMALL and absf(t.y - q.y) < .05 and Vector2(t.x - q.x, t.z - q.z).length() < .34) else ""
	if World.kind(q.x, q.z) == 6: return "Suya konmaz"
	var cs := cos(q.yaw); var sn := sin(q.yaw); var lo: float = q.y; var hi: float = q.y
	for e in [[-1, -1], [1, -1], [1, 1], [-1, 1]]: var u: float = e[0] * h.w * .45; var v: float = e[1] * h.d * .45; var y := World.height(q.x + u * cs + v * sn, q.z - u * sn + v * cs); lo = minf(lo, y); hi = maxf(hi, y)
	if hi - lo > KIT[h.id][5]: return "Zemin eğimli"
	# A rug lies under whatever one likes; the rest keep clear of each other.
	if h.id != "camp_rug": for t in c.kit: if t.id != "camp_rug" and Vector2(t.x - q.x, t.z - q.z).length() < (minf(h.w, h.d) + minf(t.w, t.d)) * .5: return "Burada yer yok"
	return "Burada yer yok" if c.blocked(q.x, q.z, minf(maxf(h.w, h.d) * .35, .8)) else ""
