extends RefCounted
## Construction deliveries are permanent. Each supply run finances one outbound load.
enum { DORMANT, TIMBER, PARTS, SUPPLY, EXPORT }
var phase := DORMANT
var cycles := 0
var bridge := {}
var mill := {}
var market := {}
var site := {}
var camp := {}
var node := -1
var distances := {}

func _init() -> void:
	for b in World.t.bridges:
		if b.road == "yy-kopru": bridge = b
	for d in World.t.depots:
		if d.id == "depot-camligol": mill = d
	for s in World.t.shops:
		if s.id == "shop-kuzey yayla": market = s
	if bridge:
		node = Route.net().nearest(Vector2(bridge.x, bridge.z))
		site = _stop("kd-site", "Karadere Şantiyesi", -22, 490.9)
		camp = _stop("kd-camp", "Karadere Kampı", -10.2, 506.5)

func _stop(id: String, title: String, x: float, z: float) -> Dictionary:
	return {id=id, name=title, x=x, z=z, y=World.height(x,z), radius=6.0}

func available() -> bool: return node >= 0 and not mill.is_empty() and not market.is_empty()
func blocked() -> int: return node if phase in [TIMBER, PARTS] else -1
func open() -> bool: return phase >= SUPPLY
func supplied() -> bool: return phase == EXPORT or cycles > 0

func order() -> Dictionary:
	match phase:
		PARTS: return {origin=market, end=site, cargo="parts", count=2, pay=180}
		SUPPLY: return {origin=market, end=camp, cargo="crate", count=4, pay=220}
		EXPORT: return {origin=camp, end=mill, cargo="log", count=4, pay=410}
	return {origin=mill, end=site, cargo="log", count=4, pay=360}

func distance(order_: Dictionary) -> float:
	var a: Dictionary = order_.origin
	var b: Dictionary = order_.end
	var key: String = a.id + "|" + b.id
	if not distances.has(key):
		distances[key] = Route.net().route(Vector3(a.x,a.y,a.z), Vector3(b.x,b.y,b.z), blocked()).length
	return distances[key]

func deliver() -> String:
	match phase:
		TIMBER:
			phase = PARTS
			return "Kirişler hazır. Kuzey Yayla’dan iki sandık bağlantı parçası getir."
		PARTS:
			phase = SUPPLY
			return "Karadere köprüsü açıldı. Kampta dört kasa erzak bekleniyor."
		SUPPLY:
			phase = EXPORT
			return "Ekip iş başında. Çamlıgöl’e dönüş tomrukları panoda."
		EXPORT:
			cycles += 1
			phase = SUPPLY
			return "Kereste fabrikaya ulaştı. Yeni vardiya için erzak işi açıldı."
	return ""

func snapshot() -> Dictionary:
	return {phase=phase, cycles=cycles}

func restore(data: Variant) -> void:
	phase = DORMANT
	cycles = 0
	if not available() or not data is Dictionary or not Things.number(data.get("phase")): return
	if data.phase < TIMBER or data.phase > EXPORT or int(data.phase) != data.phase: return
	phase = int(data.phase)
	if open() and Things.number(data.get("cycles")): cycles = maxi(0, int(data.cycles))
