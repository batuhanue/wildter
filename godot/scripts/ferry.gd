extends RefCounted
## A paid round trip. Only the last safe shore is persisted.
const Z := 110.0
const TRIP := 18.0
const PRICES := [90, 115, 140]
var east := stop("east", "Gölbaşı İskelesi", 1065, 8)
var west := stop("west", "Gölhisar İskelesi", 906, 8)
var market := stop("fish", "Gölhisar Pazarı", 880, 10)
var shop := {}
var built := false
var supplied := false
var rounds := 0
var crossed := false
var price := 0
var sailing := false
var seconds := 0.0

func _init() -> void:
	for s in World.t.shops:
		if s.id == "shop-gölbaşı": shop = s

static func stop(id: String, title: String, x: float, radius: int) -> Dictionary:
	return {id=id, name=title, x=x, y=World.height(x,Z), z=Z, radius=radius}

func leg() -> String:
	return "timber" if not built else "back" if supplied else "out"

func rate(day: int) -> int:
	return price if price else PRICES[(day - 1) % PRICES.size()]

func pier(arrival := false) -> Dictionary:
	return west if supplied != arrival else east

func deck() -> Vector3:
	var t := smoothstep(0, TRIP, seconds) if sailing else float(crossed)
	return Vector3(lerpf(1042,928,1-t if supplied else t),13.72,Z)

func delivered(day: int) -> String:
	crossed = false
	if not built:
		built = true
		return "İskele açıldı · Gölbaşı’ndan dört kasa erzak al"
	if not supplied:
		supplied = true
		price = rate(day)
		return "Pazar açıldı · Üç kasa balık dönüş için hazır"
	supplied = false
	price = 0
	rounds += 1
	return "Balıklar markette · Yeni tur İskele sekmesinde"

func snapshot() -> Dictionary:
	return {built=built, supplied=supplied, price=price, rounds=rounds, crossed=crossed}

func restore(data: Variant) -> void:
	var d: Dictionary = data if data is Dictionary else {}
	built = d.get("built") == true
	supplied = built and d.get("supplied") == true
	price = int(d.price) if supplied and Things.number(d.get("price")) and int(d.price) in PRICES else PRICES[0] if supplied else 0
	rounds = clampi(int(d.rounds),0,1000000) if built and Things.number(d.get("rounds")) else 0
	crossed = false
	sailing = false
	seconds = 0
