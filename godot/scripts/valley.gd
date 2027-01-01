extends RefCounted
## One clock for unloaded settlements as well as nearby ones. Times are game
## minutes from midnight on day one. No wall clock, threads or per-NPC timers.
const PLACES := ["Çamlıgöl","Nehirköy","Karadere","Akdağ","Gölhisar"]
const LIMIT := 12
const KEEP := 48
const LINKS := ["","","north","peak","port"]
const HOURS := [360,720,1080]
const TOWNS := ["Çamlıgöl","Nehirköy","Karadere","Yukarıyayla","Gölhisar"] ## where the people of each place live (footpaths.json)
const EMPTY := 1.3; const SHORT := 1.5 ## what a crate run pays to a place whose depot is empty, and to one that also went two evenings without (Adım 2)
const MILESTONES := {
	camp="Cem Usta odun payını kampa ayırdı.",
	village="Cem Usta odun payını köylere ayırdı.",
	repair="Nehirköy köprüsü onarıldı.",
	light="Nehirköy hafif araçlara açıldı.",
	forest="Nehirköy için orman yolu seçildi.",
	crew="Nehirköy ekibi erzağını aldı.",
	north="Karadere köprüsü açıldı.",
	shift="Karadere’de ilk vardiya tamamlandı.",
	peak="Yukarıyayla ilk erzağını aldı.",
	port="Gölhisar feribotu işlemeye başladı.",
	fish="İlk balık seferi Gölbaşı’na ulaştı.",
	tunnel="Akdağ tüneli yeniden açıldı.",
	convoy="İlk konvoy Gölhisar’a ulaştı."
}
var minute := -1
var stock := [5,3,0,0,0]
var first := {}
var recent: Array[Dictionary] = []
var runs := 0
var sent := 0
var unmet := 0
var short := [0,0,0,0,0] ## evenings in a row a place went without enough, counted to two
var arrived: Array = [] ## what the player brought where, for whoever keeps count of good turns: [place, crates, was the depot short]
var revision := 0

static func stamp(at: int) -> String:
	if at < 0: return "Önceki kayıt"
	return "Gün %d · %02d:%02d" % [at/1440+1,(at%1440)/60,at%60]

func _log(at: int, text: String) -> void:
	recent.push_front({at=at,text=text})
	if recent.size() > KEEP: recent.pop_back()
	revision += 1

func _remember(key: String, at: int) -> void:
	if first.has(key) or not MILESTONES.has(key): return
	first[key] = at
	if at >= 0: _log(at,MILESTONES[key])

func observe(f: Freight, legacy := false) -> void:
	var at := -1 if legacy else minute
	_remember(f.wood_share,at)
	if f.crossing.built or f.crossing.plan == "forest": _remember(f.crossing.plan,at)
	if f.crossing.complete(): _remember("crew",at)
	if f.north.open(): _remember("north",at)
	if f.north.cycles: _remember("shift",at)
	if f.peak.last: _remember("peak",at)
	if f.ferry.built: _remember("port",at)
	if f.ferry.rounds: _remember("fish",at)
	if f.tunnel.opened: _remember("tunnel",at)
	if f.tunnel.trips: _remember("convoy",at)

func connected(i: int) -> bool:
	return i < 2 or first.has(LINKS[i])

func _add(i: int, count: int) -> int:
	var accepted := mini(LIMIT - stock[i],count)
	stock[i] += accepted
	return accepted

## The place a load of crates is for: 1 to 4; -1: none of them.
static func place(job: Dictionary) -> int:
	if job.get("load") != "crate": return -1
	if job.get("crossing",false): return 1
	match job.to.id:
		"kd-camp": return 2
		"shop-yukarıyayla": return 3
		"fish": return 4
		"shop-nehirköy": return 1
	return -1
## Crates a place eats of an evening.
static func ration(i: int) -> int: return 2 if i == 2 else 1
## How much more a crate run pays where it is wanted: a place on the road whose depot is empty, more so after two evenings without.
func premium(job: Dictionary) -> float:
	var i := place(job); if i < 1 or minute < 0 or not connected(i) or stock[i] > 0: return 1.0
	return SHORT if short[i] >= 2 else EMPTY
## Two evenings without, and tonight's share still not in the depot: the people of the place talk of it.
func hungry(i: int) -> bool: return i > 0 and connected(i) and short[i] >= 2 and stock[i] < ration(i)
func hungry_towns() -> Array:
	var out := []
	for i in range(1, PLACES.size()): if hungry(i): out.append(TOWNS[i])
	return out

func receive(job: Dictionary, count: int) -> void:
	if minute < 0: return
	var i := place(job)
	if i < 0: return
	arrived.append([i, count, stock[i] < ration(i)])
	var accepted := _add(i,count)
	var note := "%s · Depoya %d kasa bıraktın." % [PLACES[i],accepted] if accepted else "%s · Depo dolu." % PLACES[i]
	if accepted < count: note += " %d kasa halka dağıtıldı." % (count-accepted)
	_log(minute,note)

func capacity() -> int:
	var amount := 1
	if first.has("crew"):
		amount = 4 if first.has("repair") else 3 if first.has("light") else 2
	return amount + int(first.has("tunnel"))

func _shift(at: int, hour: int) -> void:
	runs += 1
	match hour:
		360:
			var made := _add(0,5)
			_log(at,"Çamlıgöl · %d kasa erzak hazırlandı. Depo %d/%d." % [made,stock[0],LIMIT])
		720:
			# Supply the least stocked connected stop first. Keep one for dinner.
			var loads := [0,0,0,0,0]
			for unit in capacity():
				if stock[0] <= 1: break
				var dest := -1
				# Rotate ties across days so distant villages also receive supplies.
				for j in 4:
					var i := 1 + (j + at/1440) % 4
					if connected(i) and stock[i] < 5 and (dest < 0 or stock[i] < stock[dest]): dest = i
				if dest < 0: break
				stock[0] -= 1
				stock[dest] += 1
				loads[dest] += 1
				sent += 1
			var stops := PackedStringArray()
			for i in PLACES.size():
				if loads[i]: stops.append("%s +%d" % [PLACES[i],loads[i]])
			_log(at,"Çamlıgöl sevkiyatı · " + ", ".join(stops) if stops.size() else "Öğle sevkiyatı yapılmadı.")
		1080:
			var missing := PackedStringArray()
			var used := 0
			for i in PLACES.size():
				if not connected(i): continue
				var need := ration(i)
				var amount := mini(stock[i],need)
				used += amount
				stock[i] -= amount
				unmet += need-amount
				short[i] = mini(2, short[i] + 1) if amount < need else 0
				if amount < need: missing.append(PLACES[i])
			_log(at,"Akşam · %d kasa tüketildi." % used if missing.is_empty() else "Akşam · Erzak yetmedi: " + ", ".join(missing))

func sync(day: int, minutes: float, f: Freight) -> void:
	var now := (day-1)*1440 + floori(minutes)
	if now < minute: return
	if minute < 0: minute = now
	if now > minute:
		var d := minute/1440
		var last := now/1440
		var seen := {}
		while d <= last:
			# A long time jump may repeat a complete stock/rotation cycle.
			# Skip whole cycles only, leaving enough days to rebuild the log.
			if d > minute/1440 and last-d > KEEP:
				var key := str(d%4,stock,short)
				if seen.has(key):
					var prev: Array = seen[key]
					var period: int = d - prev[0]
					var repeats := (last-d-KEEP)/period
					runs += repeats * period * HOURS.size()
					sent += repeats * (sent - prev[1])
					unmet += repeats * (unmet - prev[2])
					d += repeats * period
				else: seen[key] = [d,sent,unmet]
			for hour in HOURS:
				var at: int = d * 1440 + hour
				if minute < at and at <= now: _shift(at,hour)
			d += 1
		minute = now
	observe(f)

func snapshot() -> Dictionary:
	return {version=1,minute=minute,stock=stock.duplicate(),first=first.duplicate(),recent=recent.duplicate(true),runs=runs,sent=sent,unmet=unmet,short=short.duplicate()}

func restore(data: Variant, day: int, minutes: float, f: Freight) -> void:
	minute = (day-1)*1440 + floori(minutes)
	stock = [5,3,0,0,0]
	first.clear()
	recent.clear()
	runs = 0
	sent = 0
	unmet = 0
	short.fill(0)
	revision += 1
	# Progress belongs to the mission save. Never unlock a route from a stale journal.
	observe(f,true)
	if not data is Dictionary or data.get("version") != 1: return
	if data.get("minute") != minute: return
	if data.get("stock") is Array and data.stock.size() == stock.size():
		for i in stock.size():
			if Things.number(data.stock[i]): stock[i] = clampi(int(data.stock[i]),0,LIMIT)
	if data.get("first") is Dictionary:
		for key in first:
			var value: Variant = data.first.get(key)
			if Things.number(value) and value >= 0 and value <= minute: first[key] = int(value)
	if data.get("recent") is Array:
		var latest := minute
		for row in data.recent.slice(0,KEEP):
			if not row is Dictionary or not Things.number(row.get("at")) or not row.get("text") is String: continue
			if row.at < 0 or row.at > latest: continue
			latest = int(row.at)
			recent.append({at=latest,text=row.text.left(128)})
	if Things.number(data.get("runs")): runs = maxi(0,int(data.runs))
	if Things.number(data.get("sent")): sent = maxi(0,int(data.sent))
	if Things.number(data.get("unmet")): unmet = maxi(0,int(data.unmet))
	if data.get("short") is Array and data.short.size() == short.size() and data.short.all(Things.number):
		for i in short.size(): short[i] = clampi(int(data.short[i]),0,2)
