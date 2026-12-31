extends RefCounted
## Daily mountain dispatch. A loaded manifest keeps the same pass even across midnight.
enum { CLEAR, SNOW, ROCK }
const TITLES := ["Geçit açık", "Kar geçidi kapattı", "Virajda kaya düşmesi"]
const ROUTES := ["Doğu sırtı", "Batı orman yolu", "Taşlık yan yol"]
const PAY := [480, 920, 570]
const VIA := [Vector2(130,736), Vector2(-695,777), Vector2(233,1054)]
const SLIDES := [Vector2.ZERO, Vector2(130,736), Vector2(262,1059)]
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

func mode(today: int) -> int:
	return (day if day else today) % 3

func blocked() -> int:
	return blocks[mode(day)] if day else -1

func distance(camp: Dictionary, i: int) -> float:
	if lengths[i] == 0:
		var a := Vector3(camp.x, camp.y, camp.z)
		var b := Vector3(market.x, market.y, market.z)
		var path := Route.net().route(a,b,-1,blocks[i])
		if path.get("cut",false): return INF
		lengths[i] = path.length
	return lengths[i]

func complete(today: int) -> void:
	trips[mode(day)] += 1
	last = maxi(day, today)
	cancel()

func cancel() -> void:
	day = 0
	passed = false

func snapshot() -> Dictionary:
	return {day=day, last=last, passed=passed, trips=trips.duplicate(), interrupted=interrupted}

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
