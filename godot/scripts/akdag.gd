extends RefCounted
## The mountain pass (docs/gameplay/YOL-HARITASI.md, Adım 2). What lies on the road is what the sky left there: snow
## for a while after any fall, rock for longer after a downpour. The road is shut whether a job is open or not; a
## loaded manifest follows the road as it is and pays for the hardest way it met.
enum { CLEAR, SNOW, ROCK }
const TITLES := ["Geçit açık", "Kar geçidi kapattı", "Virajda kaya düşmesi"]
const ROUTES := ["Doğu sırtı", "Batı orman yolu", "Taşlık yan yol"]
const PAY := [480, 920, 570]
const VIA := [Vector2(130,736), Vector2(-695,777), Vector2(233,1054)]
const SLIDES := [Vector2.ZERO, Vector2(130,736), Vector2(262,1059)]
const LAG := 25.0; const SNOWED := 480.0; const ROCKED := 600.0; const HARD := .9 ## minutes: a fall shuts the road this long after it begins; snow lies this long after it ends, a rockfall until it is cleared; a spell this hard is a downpour
var now := CLEAR ## what lies on the road at this hour
var met := CLEAR ## the hardest way the loaded manifest has met: it is paid for that one
var day := 0
var last := 0
var passed := false
var interrupted := 0
var trips := [0,0,0]
var market := {}
var markers: Array[Dictionary] = []
var blocks := [-1,-1,-1]
var lengths := [0.0,0.0,0.0]

func _init() -> void:
	for s in World.t.shops:
		if s.id == "shop-yukarıyayla": market = s
	var net := Route.net()
	for i in 3:
		if i: blocks[i] = net.nearest(SLIDES[i])
		var p: Vector2 = net.p[net.nearest(VIA[i])]
		markers.append({id="akdag-%d" % i, name=ROUTES[i], x=p.x, z=p.y, y=World.road_height(p.x,p.y), radius=13.0})

## What lies on the pass at an hour: a pure function of the clock, as the weather is. A downpour's rock outlasts the snow.
static func left(day_: int, minutes: float) -> int:
	var t := (day_ - 1) * 1440 + minutes; var n := floori(t / Weather.BLOCK); var snow := false
	for i in range(n, n - 4, -1):
		var s := Weather.spell(i); if s.is_empty() or t < s[0] + LAG: continue
		if s[2] > HARD and t < s[1] + ROCKED: return ROCK
		if t < s[1] + SNOWED: snow = true
	return SNOW if snow else CLEAR
## When the road next changes and to what: [state, minutes from now]; empty: not within two days.
static func turn(day_: int, minutes: float) -> Array:
	var s := left(day_, minutes)
	for i in range(1, 289):
		var n := left(day_, minutes + i * 10.0); if n != s: return [n, i * 10.0]
	return []
## What the board says of the hours ahead.
static func outlook(day_: int, minutes: float) -> String:
	var s := left(day_, minutes); var t := turn(day_, minutes)
	if t.is_empty(): return "İki gün yağış beklenmiyor · geçit açık kalır" if s == CLEAR else "Yol iki gün daha kapalı görünüyor"
	var m: float = minutes + t[1]; var h := roundi(m / 30) * 30; var when := "%s%02d:%s" % [["", "yarın ", "öbür gün "][mini(2, h / 1440)], h % 1440 / 60, "30" if h % 60 else "00"]
	if t[0] == ROCK: return "%s sularında sağanak bekleniyor · viraja kaya düşebilir" % when
	if t[0] == SNOW: return "%s sularında kar bekleniyor" % when if s == CLEAR else "Kayalar %s gibi kalkar · sırtta kar kalır" % when
	return "Kar %s gibi kalkar" % when if s == SNOW else "Yol %s gibi temizlenir" % when
## Looks at the road again; true: it changed.
func look(day_: int, minutes: float) -> bool:
	var was := now; now = left(day_, minutes)
	if day and PAY[now] > PAY[met]: met = now
	return now != was

func blocked() -> int: return blocks[now]

func distance(camp: Dictionary, i: int) -> float:
	if lengths[i] == 0:
		var a := Vector3(camp.x, camp.y, camp.z)
		var b := Vector3(market.x, market.y, market.z)
		var path := Route.net().route(a,b,-1,blocks[i])
		if path.get("cut",false): return INF
		lengths[i] = path.length
	return lengths[i]

func complete(today: int) -> void:
	trips[met] += 1
	last = maxi(day, today)
	cancel()

func cancel() -> void:
	day = 0
	passed = false
	met = CLEAR

func snapshot() -> Dictionary:
	return {day=day, last=last, passed=passed, trips=trips.duplicate(), interrupted=interrupted, met=met}

func restore(data: Variant) -> void:
	cancel()
	last = 0
	interrupted = 0
	trips.fill(0)
	if not data is Dictionary or market.is_empty(): return
	if Things.number(data.get("interrupted")): interrupted = maxi(0, int(data.interrupted))
	if Things.number(data.get("last")): last = maxi(0,int(data.last))
	if data.get("trips") is Array and data.trips.size() == 3 and data.trips.all(Things.number):
		for i in 3: trips[i] = maxi(0,int(data.trips[i]))
	if Things.number(data.get("day")) and int(data.day) > last:
		day = int(data.day)
		passed = data.get("passed") == true
		if Things.number(data.get("met")): met = clampi(int(data.met), CLEAR, ROCK)
