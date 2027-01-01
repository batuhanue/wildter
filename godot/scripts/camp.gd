class_name Camp
## Everything a player does by hand (camp.ts): fires, tents, seats, wood, the axe, stones, water, fishing and
## the trunk. Holds the rules only; camp_view.gd shows them.
const RACK := {full = 12, wood = 2, refill = 90.0}
const ROOF := {max = 12, kg = 8.0, reach = 1.9}
const FIRE := {initial = 180.0, wood = 90.0, brush = 40.0, max = 420.0, warm = 7.5}
const REACH := {trunk = 2.55, find = 2.65, fire = 2.75, tent = 3.1}
const COST := 3
const WATER := {can = 5.0, sip = .5, pot = 3.0, boil = 24.0, start = 1.0, keg = 20.0} ## litres, and seconds over the fire; the keg is the big can one buys (K6)
const TORCH_MINUTES := 240.0
var locals: Array[Node3D] = []
var strangers: Array = [] ## whoever waits by the road with a trouble: {at, title, e}
var plots: Plots; var shops := []; var boards := []; var lone := Retreat.new() ## `lone`: counts the houses in sight of a camp being chosen
var fuel := Fuel.new(); var barns: Barns; var hangar: Hangar; var things: Things; var needs: Needs; var truck: Truck
var bag := Bag.new(8); var trunk := Bag.new(12); var trunk_open := false; var hood_open := false; var pitched := false ## the roof of a camper is up (Cars.at.roost)
var fires: Array[Dictionary] = []; var tents: Array[Dictionary] = []; var racks: Array[Dictionary] = []; var finds: Array[Dictionary] = []; var taps := []; var fruit: Array[Dictionary] = []
var hand := {}; var roof := 0; var work: Chop; var struck := []; var falls := []; var rounds := {}; var landed := []; var chips := [] ## what the view still has to show
var clock := 0.0; var line: Angling; var record := []; var _reel := 0.0; var sounds: Array[String] = []; var messages: Array[String] = []
var torch_on := false; var charge := 100.0; var torch_clock := -1.0
var seated := {}; var face := NAN; var feet := Vector3.ZERO; var changed := 0 ## counts what the view has to look at again
var can := WATER.start; var keg := 0.0; var ways := {}; var tank := 1.0; var holding := false; var shelter := Shelter.new(); var stakes: Array[StaticBody3D] = [] ## drinking water; the use button is down; the roof under way and its poles
var campsite := Campsite.new(); var nailing := {}; var handy := false; var armed := 0.0; var stash := 0; var _spotted := {x = INF, z = 0.0, yaw = 0.0, why = ""} ## the own camp; its piece on the arc; the truck stands by; a second press strikes it; logs of a rack taken down
var tell := func(_what: String, _n := 1.0) -> void: pass ## what was done, for the story
var troubles: Troubles ## the two troubles that wait in the valley (Adım 3): the shore lamp is used through it
var fresh := {} ## the finds as the valley first had them
var mates: Array = []; var give := func(_to: String) -> String: return "" ## camping together (K8): the friends about {uid, at, foot, hold, car}; how a thing is handed to one

func _init(t: Things, n: Needs, car: Truck) -> void:
	things = t; needs = n; truck = car; barns = Barns.new(t.ground); hangar = Hangar.new(t.ground); for id in ["matches", "tarp", "pot", "rod"]: trunk.add(id)
	for id in ["can", "flashlight"]: bag.add(id)
	bag.add("battery", 2)
	for s in things.all("fire"): fires.append({id = _id(s), x = s.x, y = s.y, z = s.z, lit = false, fuel = 0.0, fixed = true, site = s})
	for s in things.all("tent"): tents.append({id = _id(s), x = s.x, y = s.y, z = s.z, fixed = true, site = s})
	for q in Retreat.list(): # at each quiet place a ring of stones and a log wait for whoever finds it (K4)
		var s := Retreat.ring(q); things.put(s, true); fires.append({id = "retreat-" + q.id, x = s.x, y = s.y, z = s.z, lit = false, fuel = 0.0, fixed = true, site = s}); things.put(Retreat.seat(q), true)
	var stands := things.all("rack")
	for q in World.t.services:
		if World.kind(q.x, q.z) == 6: continue
		var at := {x = q.x, y = World.height(q.x, q.z), z = q.z}
		match q.kind:
			"water": taps.append(at)
			"market": shops.append(at)
			"board": boards.append(at)
			"fuel": fuel.pumps.append({at = Vector3(q.x, at.y + Fuel.ISLAND, q.z), yaw = float(q.yaw)})
			"fruit": at.ready = 0.0; fruit.append(at)
			"wood": var s := stands.filter(func(s: Dictionary) -> bool: return Vector2(s.x - q.x, s.z - q.z).length() < 2.5); var home: Array = World.t.campgrounds[0]; at.own = Vector2(q.x - home[1], q.z - home[2]).length() < 20; at.left = 0 if at.own else RACK.full; at.at = 0.0; at.site = s[0] if s else {}; racks.append(at); _dress(at)
	for i in World.t.pickups.size(): var p: Array = World.t.pickups[i]; _find(p[0], p[1], p[2], p[3], i)

func _id(s: Dictionary) -> String: return "%s@%d,%d" % [s.id, roundi(s.x), roundi(s.z)]
func _find(kind: String, x: float, z: float, yaw: float, i := -1) -> void:
	var s := {id = "pickup_" + kind, home = "", kind = kind, n = i, x = x, y = World.height(x, z), z = z, yaw = yaw, w = 1.0, h = 1.0, d = 1.0, tint = [1.0, 1.0, 1.0]}; finds.append(s)
	if things.scenery: things.scenery.show_thing(s)
func _unfind(s: Dictionary) -> void:
	finds.erase(s); if s.n >= 0: fresh[s.n] = true
	if things.scenery: things.scenery.hide_thing(s, null)

static func clock_text(s: float) -> String: return "%d:%02d" % [ceili(maxf(0, s)) / 60, ceili(maxf(0, s)) % 60]

# --- An armful: wood, twigs or pipes carried without the bag ---
const ARMS := {wood = 6, brush = 6, metal = 6}
const HUG := {wood = "odun", brush = "çalı", metal = "boru"}
func armful(id := "") -> int: return hand.n if hand.get("id", "") == "armful" and (not id or hand.of == id) else 0
func arm_room(id: String) -> int: return ARMS.get(id, 0) - armful(id) if hand.is_empty() or armful(id) else 0
func _arm(id: String, n: int) -> int:
	var got := mini(n, arm_room(id)); if got <= 0: return 0
	if hand.is_empty(): hand = {id = "armful", of = id, n = got, w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}
	else: hand.n += got
	changed += 1; return got
## What is within reach of the hands: in the arms and in the bag. The arms are emptied first.
func have(id: String) -> int: return armful(id) + bag.count(id)
func spend(id: String, n := 1) -> int:
	var k := mini(n, armful(id))
	if k: hand.n -= k; changed += 1; if hand.n <= 0: hand = {}
	return k + (bag.remove(id, n - k) if n > k else 0)
## One piece off the ground and those of its kind beside it, as many as the arms hold.
func hug(f: Dictionary) -> String:
	var l := finds.filter(func(q: Dictionary) -> bool: return q.kind == f.kind and Vector2(q.x - f.x, q.z - f.z).length() < 1.7); l.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return Vector2(a.x - f.x, a.z - f.z).length_squared() < Vector2(b.x - f.x, b.z - f.z).length_squared())
	for q in l: if _arm(f.kind, 1): _picked(q)
	return "" if armful(f.kind) else "Elin dolu"
## Only what the valley had lying about counts for the story, not what the player put down.
func _picked(f: Dictionary) -> void:
	_unfind(f); if f.n >= 0: tell.call(f.kind)
## Wood in the arms goes to a building site as it would from the bag.
func at_plot(q: Dictionary, look := false) -> Variant:
	var b := bag
	if armful("wood") or armful("metal"): b = Bag.new(1); b.add(hand.of, hand.n)
	if look: return plots.offer(q, b)
	var said: String = plots.use(q, b)
	if b != bag: var id: String = hand.of; hand = {}; _arm(id, b.count(id)); changed += 1
	return said

# --- Inside a tent: sitting or lying, dry whatever falls outside ---
var den := {}; var lying := false; var cabin_lit := false ## the bulb under a camper's roof
var kit: Array[Dictionary] = []; var laid := 0; var setting := {}; var store := Bag.new(8); var chest_open := false; var galley := Bag.new(16); var flask := {}; var sip := {}; var gaze := NAN ## `laid` counts every change of the layout; the gear set out (outfit.gd); where the piece in the hand would stand; what the chest holds
func enter(t: Dictionary, lie := false) -> Vector3:
	if t.id == "hammock": # one lies along it, head to its far end, or sits up across it
		if not is_same(den, t): face = t.yaw + PI / 2
		den = t; lying = lie; return Vector3(t.x, t.y + (Outfit.LIE if lie else Outfit.SIT), t.z) - Vector3(cos(t.yaw), 0, -sin(t.yaw)) * (Outfit.HEAD if lie else 0.0)
	var low: bool = t.id == "shelter"; var y: float = t.get("yaw", t.site.yaw if t.has("site") else 0.0); var f := Vector3(sin(y), 0, cos(y)); var side := Vector3(f.z, 0, -f.x)
	if t.has("car"): # a bed that travels: inside a camper, or up in its roof tent
		# Sitting up in a roof tent is sitting in its doorway over the ladder, the country below; lying is inside.
		var up: bool = t.id == "roost"; var e: float = t.get("side", 1.0); var o := truck.global_basis.x * e; var at: Vector3 = t.car + Vector3(0, .30 if lie else .75 if up else .74, 0)
		if up and not lie: at.x = e * (Cars.at.roost.x + .27) # clear of the porch's cloth
		if not up: # sitting, where one has moved to along the aisle; lying, on the mattress if the model has one, else where a head has room on the floor
			if lie: at.z = Cars.at.rest.x; at.y += Cars.at.rest.y
			else: var o2: Vector2 = t.get("off", Vector2.ZERO); at += Vector3(o2.x, 0, o2.y)
		if not is_same(den, t) or lie != lying: face = atan2(o.x, o.z)
		den = t; lying = lie; return spot(at)
	if not is_same(den, t): face = y
	den = t; lying = lie; var at := Vector3(t.x, World.height(t.x, t.z), t.z) + (f * -.7 + side * -.55 + Vector3(0, .42, 0) if lie else f * (.35 if low else -.4) + Vector3(0, .88 if low else .95, 0))
	return under(at) if low else at
## The bed a vehicle carries: inside it, or up in its roof tent.
func bed(up: bool, side := 1.0) -> Dictionary: var c := truck.global_position; return {id = "roost" if up else "berth", side = side, car = Cars.at.roost * Vector3(0, 1, 1) - Vector3(0, .30, 0) if up else Cars.at.berth, x = c.x, y = c.y, z = c.z, yaw = truck.global_rotation.y}
## Inside a camper one moves along the aisle, sitting: the stick carries the eye between the walls and no further.
func shift(walk: Vector3, dt: float) -> void:
	if den.get("id", "") != "berth" or lying or walk.length() < .2: return
	var l := truck.global_basis.inverse() * walk; var a: Vector3 = Cars.at.aisle; var o: Vector2 = den.get("off", Vector2.ZERO) + Vector2(l.x, l.z) * dt * .9
	den.off = Vector2(clampf(o.x, -a.x, a.x), clampf(o.y, a.y - Cars.at.berth.z, a.z - Cars.at.berth.z))
## What the hand reaches from a bed inside: the bulb overhead, the tailgate behind, the radio in front. Looking
## anywhere else leaves sleep on the button.
func within(yaw: float, pitch: float) -> Dictionary:
	if den.get("id", "") != "berth": return {}
	var b := truck.global_basis.z; var off := absf(angle_difference(atan2(b.x, b.z), yaw))
	if pitch > .55: return {does = "lamp", name = "Tavan lambası", icon = "lantern", e = "Söndür" if cabin_lit else "Yak"}
	if off > 2.3 and Cars.at.shut: return {does = "tail", name = "Arka kapak", icon = "door", e = "Kapat" if trunk_open else "Aç"}
	if off < .6 and pitch > -.5: return {does = "radio", name = "Radyo", icon = "sound", e = "Dinle"}
	return {}
## Under the canvas of the shelter the eye keeps a hand's breadth below the cloth as it hangs now, however the ground
## lies and however the wind fills it; never lower than a head on the ground.
func under(at: Vector3) -> Vector3:
	var top := shelter.head(at.x, at.z); var floor_ := World.height(at.x, at.z)
	return Vector3(at.x, clampf(at.y, floor_ + .30, maxf(floor_ + .30, top - .34)), at.z) if top < INF else at
func hands_full() -> bool: return not hand.is_empty() and hand.id != "oil_lantern"
## A cup or a plate keeps nobody from sitting down or lying in a bed.
func loaded() -> bool: return hands_full() and not Kitchen.SERVE.has(hand.id)
func beside(x: float, z: float) -> Vector3: return truck.global_position + Basis(Vector3.UP, truck.global_basis.get_euler().y) * Vector3(x, 0, z)
## A place on the vehicle in use (Cars.at), as it stands now.
func spot(p: Vector3) -> Vector3: return beside(p.x, p.z) + Vector3(0, p.y, 0)
func near_water(p: Vector3) -> bool:
	for k in 8: if World.kind(p.x + cos(k * PI / 4) * 2.6, p.z + sin(k * PI / 4) * 2.6) == 6: return true
	return World.kind(p.x, p.z) == 6
func burning(p: Vector3, r: float) -> bool: return fires.any(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - p.x, f.z - p.z).length() < r)

var rain := 0.0 ## how hard it rains now, 0 to 1 (Weather)
var leisure := Leisure.new(); var catching := false ## free time (K7): the notebook; whether a keg is filling with rain
var snowy := 0.0; var daylight := 1.0; var dewy := 0.0; var aired := 0.0; var dry_spell := false ## the weather of the place (climate.gd); seconds since the gear was last looked at; whether one has been told that the rain stays outside
var sail: Callable ## a boat on the shore is pushed off, one on the water carries the player, {} steps out of it (boat.gd)
## Under the canvas the player tied, or under the awning of the camp.
func roofed(x: float, z: float) -> bool: return not den.is_empty() and den.id != "hammock" and Vector2(x - den.x, z - den.z).length() < 2 or shelter.done() and not shelter.at.is_empty() and Cover.trodden([shelter.at, false], x, z) or campsite.roofed(x, z) or barns.roofed(x, z) or hangar.roofed(x, z)
## Points on the truck and the player's own place: no gate may shut on them.
func _bodies() -> Array:
	var o := [_eye]
	for u in [-1, 0, 1]: for v in [-2.2, -1.5, -.75, 0, .75, 1.5, 2.2]: o.append(beside(u * (Cars.at.side.x - .02), v * Cars.at.under.y / 4.75))
	return o

## The mill supplies the original camp or the public racks. Portable camps stay independent.
func assign_wood_share(destination: String) -> String:
	if plots.purse.wood_share != "pending" or destination not in ["camp", "village"]:
		return ""
	plots.purse.wood_share = destination
	plots.purse.decision_seconds = plots.purse.chapter_seconds
	for k in racks:
		if k.has("camp") or k.own != (destination == "camp"): continue
		k.at = clock
		k.left = maxi(k.left, 4) if k.own else RACK.full
		_dress(k)
	return "Usta ilk kampın odunluğuna pay ayırdı" if destination == "camp" else "Köy odunlukları doldu · Usta selam söylüyor"

func _refill_racks() -> void:
	var share := plots.purse.wood_share if plots else ""
	for k in racks:
		if k.has("camp"): continue
		if k.own and share != "camp": continue
		var limit := 4 if k.own else RACK.full
		if k.left >= limit: continue
		var interval := 180.0 if k.own else RACK.refill * (.5 if share == "village" else 1.0)
		var count := floori((clock - k.at) / interval)
		if count > 0:
			k.left = mini(limit, k.left + count)
			k.at += count * interval
			_dress(k)

func step(dt: float, now: float, on_foot: bool) -> void:
	clock = now; _torch(on_foot); _axe(dt); _step_camp(dt); barns.step(dt); hangar.step(dt)
	_refill_racks()
	for f in fires: if f.lit:
		if f.get("pot", WATER.boil) < WATER.boil:
			f.pot += dt
			if f.pot >= WATER.boil: messages.append("Su kaynadı · bidona doldur"); tell.call("boil")
		# Rain eats an open fire three times as fast; under a roof it burns as always.
		Kitchen.step(self, f, dt)
		f.fuel = maxf(0, f.fuel - dt * (1 + 2 * rain if rain > .05 and not roofed(f.x, f.z) else 1.0)); if f.fuel <= 0: f.lit = false
	for t in kit: if t.id == "camp_stove" and t.lit:
		Kitchen.step(self, t, dt)
		if t.get("pot", WATER.boil) < WATER.boil:
			t.pot += dt
			if t.pot >= WATER.boil: messages.append("Su kaynadı · bidona doldur"); tell.call("boil")
	Kitchen.sip(self, dt); _air(dt)
	_catch(dt)
	# The barrel stands open to the sky: a shower fills it.
	if rain > .05 and campsite.done.has("barrel"): campsite.water = minf(Campsite.BARREL, campsite.water + rain * dt * .16)
	if line: _line(dt)

## A wet seat wets whoever sits on it, a little: enough to feel, never enough to soak.
func _damp(s: Dictionary) -> void:
	if Climate.level(s.get("wet", 0.0)) == 2 and needs.wet < .45: needs.wet = .45; messages.append("%s ıslak · üstün nemlendi" % Things.NAMES.get(s.id, "Oturak"))

## One tick with the rod: the button is `holding`, the float asks the ground where it fell.
func _line(dt: float) -> void:
	var a := line
	if holding: a.press()
	else: a.release()
	if a.step(dt): a.settle(func(x: float, z: float) -> bool: return World.kind(x, z) == 6, fmod(clock, 1440))
	if a.phase == "fight" and a.down: _reel -= dt; if _reel <= 0: _reel = .14; sounds.append("reel")
	if a.phase == "landed" and a.t > 3.2: a.again()
	for h in a.heard:
		sounds.append(h)
		match h:
			"dry": messages.append("Şamandıra karaya düştü · suya doğru at")
			"early": messages.append("Erken çektin · batmasını bekle")
			"gone": messages.append("Yemi alıp gitti")
			"snap": messages.append("Misina koptu · yeşilde tut")
			"slip": messages.append("Balık kurtuldu · misina boş kaldı")
			"land":
				var f := a.fish; var best: bool = record.is_empty() or f.kg > record[1]; var got := bag.add("fish", Angling.portions(f.kg))
				messages.append(f.name + " · " + Angling.kilo(f.kg) + (" · rekor" if best and record else "") + ("" if got else " · çanta dolu, geri bıraktın")); if best: record = [f.name, f.kg]
				tell.call("fish")
	a.heard.clear()

func _torch(on_foot: bool) -> void:
	var gone := 0.0 if torch_clock < 0 or clock < torch_clock or clock - torch_clock > 60 else clock - torch_clock; torch_clock = clock
	if not torch_on or not on_foot: return
	if not bag.count("flashlight"): torch_on = false; return
	charge = maxf(0, charge - gone * 100 / TORCH_MINUTES)
	if charge > 0: return
	if bag.remove("battery"): charge = 100; messages.append("Fenerin pili bitti · yedek pil takıldı")
	else: torch_on = false; messages.append("Fenerin pili bitti")
func toggle_torch() -> String:
	if hand.get("id", "") == "oil_lantern": hand.lit = not hand.lit; return ""
	if not bag.count("flashlight"): return "Fener çantanda değil"
	if torch_on: torch_on = false; return ""
	if charge <= 0: if bag.remove("battery"): charge = 100 
	if charge <= 0: return "Fenerin pili bitti"
	torch_on = true; return ""

# --- What the eye is on ---
var _eye: Vector3; var _way: Vector3; var _score: float; var _best: Dictionary
func _see(p: Vector3, reach: float, least: float) -> bool:
	var d := p - _eye; var l := d.length()
	if _scan: return l < Prompts.FAR and d.dot(_way) > .25 * l
	if l > reach: return false
	var dot := 1.0 if l < .001 else d.dot(_way) / l
	if dot < (.05 if l < 1.15 else least): return false
	var s := l * (1 + (1 - dot) * 4)
	if s >= _score: return false
	_score = s; return true
func _take(kind: String, p: Vector3, name_: String, icon: String, e: String, x := "", x_icon := "", more := {}) -> void:
	if more.get("site", {}).has("guest"): # a friend's gear (K8): used where it stands, never taken up or switched
		name_ = "Arkadaşının · " + name_
		if e == "Eline al": e = ""
		if x == "Eline al" or kind == "lantern": x = ""
	if _scan: # a tyre can always be let down and every rock lifted: those only when looked at
		if p != Vector3.INF and (e or x) and icon != "minus" and kind != "roof" and not _marks.any(func(m: Dictionary) -> bool: return p.distance_squared_to(m.at) < .3): _marks.append({kind = kind, at = p, icon = icon if e else x_icon, main = false})
		return
	_best = {kind = kind, at = p, name = name_, icon = icon, e = e, x = x, x_icon = x_icon}.merged(more)
	if kind == "wheel" and icon == "jack": _score *= .5
	elif kind == "shelter" or kind == "find": _score *= .45 if kind == "shelter" else .7 # the work in hand goes before what happens to lie beside it

## Everything about that something can be done with, the nearest first.
var _scan := false; var _marks: Array[Dictionary] = []
func nearby(eye: Vector3, yaw: float, pitch: float) -> Array[Dictionary]:
	_marks = []; _scan = true; target(eye, yaw, pitch); _scan = false
	_marks.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return eye.distance_squared_to(a.at) < eye.distance_squared_to(b.at)); return _marks
func target(eye: Vector3, yaw: float, pitch: float) -> Dictionary:
	_eye = eye; _way = Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)); _score = 1e9; _best = {}; var held: String = hand.get("id", ""); var full := hands_full(); var axe := bag.count("axe") + bag.count("saw") > 0; var wood := have("wood"); var busy := loaded(); var cooks := Kitchen.stocked(self)
	var tp := spot(Cars.at.trunk); setting = {}
	if Outfit.KIT.has(held): setting = Outfit.aim(self, eye, yaw, pitch); setting.why = Outfit.why(self, setting)
	if Outfit.KIT.has(held) or held == "armful":
		if _see(tp, REACH.trunk + .3, .2): _take("stow", tp, "Bagaj", "bag", "Bagaja koy")
	elif _see(tp, REACH.trunk, .28): _take("trunk", tp, "Bagaj", "bag", "Bagaja bak")
	if not held and truck.linear_velocity.length() < .3: var hp := spot(Cars.at.hood); if _see(hp, 1.9, .55): _take("hood", hp, "Kaput", "truck", "Kapat" if hood_open else "Aç", "Yıka" if washable() else "", "clean")
	if Cars.at.roost != Vector3.ZERO and truck.linear_velocity.length() < .3 and not busy: for s in [-1, 1]:
		var q := spot(Cars.at.roost * Vector3(s, 1, 1)); if _see(q, 2.7, .5): _take("roost", q, Cars.at.bed, "tent", "Çık" if pitched else "Aç", "Topla" if pitched else "", "tent", {side = float(s)})
	if Cars.at.berth != Vector3.ZERO and truck.linear_velocity.length() < .3 and not busy: for s in [-1, 1]:
		var q := spot(Vector3(s * (Cars.at.side.x + .05), Cars.at.berth.y + .75, Cars.at.berth.z)); if _see(q, 2.4, .5): _take("berth", q, Cars.at.cabin, "bed", "İçeri gir", "", "", {side = float(s)})
	_gear(eye, held); _fuel(eye, held); shelter.ghost = {}
	if held.is_empty() or armful("metal"): if shelter.work: var w := shelter.work; _take("shelter", Vector3.INF, "Direk dikiliyor" if w.what == "plant" else "Köşe bağlanıyor", "metal" if w.what == "plant" else "tarp", "Dik" if w.what == "plant" else "Bağla", "", "", {what = "work", i = w.i}); return _best
	campsite.ghost = {}
	if campsite.work: var p: Dictionary = Campsite.PART[campsite.work.id]; _take("camp", Vector3.INF, p.name + " kuruluyor", "tent", "Ger", "", "", {part = p}); return _best
	_find_camp(eye, yaw, pitch)
	if held.is_empty() or armful("metal"): _roof(eye, yaw, pitch)
	var brush := have("brush")
	if (wood or roof) and (not full or armful("wood")): for s in [-1, 1]:
		var q := spot(Cars.at.rail * Vector3(s, 1, 1))
		if _see(q, ROOF.reach, .35): _take("roof", q, "Tavan · %d/%d odun" % [roof, ROOF.max], "wood", "Odunu bağla" if wood and roof < ROOF.max else "", "İndir" if roof else "", "wood")
	for f in fires:
		var p := Vector3(f.x, f.y + .35, f.z); if absf(p.x - eye.x) > 4 or absf(p.z - eye.z) > 4 or not _see(p, REACH.fire, .25): continue
		var stoke := ("Odun at" if wood else "Çalı at") if wood + brush and f.fuel < FIRE.max - 1 else ""; var s_icon := "wood" if wood else "twig"; var match_ := bag.count("matches") > 0
		if f.has("brew"): var k := Kitchen.prompt(self, f); var out: bool = not f.lit and not Kitchen.ready(f); _take("fire", p, k[0], k[1], ("Yak" if f.fuel > 0 and match_ else "") if out else k[2], k[3] if k[3] else stoke, "flask" if k[3] else s_icon, {fire = f})
		elif f.has("pot"): var hot: bool = f.pot >= WATER.boil; _take("fire", p, "Su kaynadı" if hot else "Su ısınıyor · %%%d" % roundi(100 * f.pot / WATER.boil) if f.lit else "Ateş söndü", "bidon" if hot else "fire", "Bidona doldur" if hot else "Yak" if not f.lit and f.fuel > 0 else "", stoke, s_icon, {fire = f})
		elif held == "pot" and f.lit: _take("fire", p, "Kamp ateşi · " + clock_text(f.fuel), "pot", "Ateşe koy", stoke, s_icon, {fire = f})
		elif f.lit: _take("fire", p, "Kamp ateşi · " + clock_text(f.fuel), "fire", "Pişir" if cooks else "Balık pişir" if bag.count("fish") else "Söndür", stoke, s_icon, {fire = f})
		elif f.fuel <= 0: _take("fire", p, "Ocak boş" if stoke else "Ocak boş · çalı gerek", "fire", "", stoke, s_icon, {fire = f})
		else: _take("fire", p, "Kamp ateşi" if match_ else "Kibrit bagajda", "fire", "Yak" if match_ else "", stoke, s_icon, {fire = f})
	for m: Dictionary in mates: # a friend on foot: what is in the hand can be handed over
		if not m.foot or absf(m.at.x - eye.x) > 4 or absf(m.at.z - eye.z) > 4: continue
		var p: Vector3 = m.at + Vector3(0, 1.15, 0); if _see(p, Together.REACH, .3): _take("mate", p, "Arkadaşın · eli dolu" if m.hold else "Arkadaşın", "hand", "Ver" if hand and not m.hold else "", "", "", {mate = m.uid})
	for t in tents:
		var d := Vector2(eye.x - t.x, eye.z - t.z); var l := maxf(.001, d.length()); if l > 6: continue
		var in_ := minf(l, 1.45) / l if t.fixed else 0.0; var p := Vector3(t.x + d.x * in_, t.y + .65, t.z + d.y * in_)
		if _see(p, REACH.tent - (.6 if t.fixed else 0.0), .24): _take("tent", p, "Barınak" if t.id == "shelter" else "Çadırın" if t.has("own") else "Çadır", "tent", "İçeri gir", "" if t.fixed else "Topla", "metal", {tent = t})
	var barn := barns.near(eye.x, eye.z)
	if barn: var p := barns.grip(barn, eye.x, eye.z); if _see(p, 2.7, .3): _take("gate", p, "Ambar kapısı", "gate", "Kapat" if barn.to else "Aç", "", "", {barn = barn})
	if hangar.near(eye.x, eye.z):
		var p := hangar.grip(eye.x, eye.z); if _see(p, 3.0, .3): _take("hangar", p, "Hangar kapısı" if hangar.owned else "Hangar kapısı · kilitli", "gate", ("Kapat" if hangar.to else "Aç") if hangar.owned else "")
		p = hangar.at(Hangar.DESK.x, Hangar.DESK.y, Hangar.DESK.z); if _see(p, 3.4, .35): _take("catalogue", p, "WILDTER araç kataloğu", "log", "Kataloğa bak")
	for f in taps: var p := Vector3(f.x, f.y + .8, f.z); if absf(p.x - eye.x) < 4 and _see(p, 2.8, .2): _take("tap", p, "Su tankı", "water", "İç, doldur", "Yıkan", "clean")
	for k in racks: var p := Vector3(k.x, k.y + .9, k.z); if absf(p.x - eye.x) < 4 and _see(p, 2.6, .2): _take("rack", p, "Odunluğun · %d/%d" % [k.left, RACK.full] if k.own else "Odunluk · %d odun" % k.left if k.left else "Odunluk boş", "wood", "Diz" if k.own and wood and k.left < RACK.full else "Odun al" if k.left else "", "Kucakla" if k.left and arm_room("wood") > 0 else "", "hand", {rack = k})
	for s in strangers: var chest_: Vector3 = s.at + Vector3.UP * 1.35; if absf(chest_.x - eye.x) < 5 and _see(chest_, 3.4, .6): _take("stranger", chest_, s.title, "hand", s.e)
	for id in locals.size():
		var person := locals[id]
		if person.visible:
			var chest := person.position + Vector3.UP * 1.35
			if _see(chest, 3.1, .60):
				if person.has_meta("citizen"):
					_take("neighbor",chest,person.get_meta("title"),"hand","Konuş","","",{citizen=person.get_meta("citizen")})
				else: _take("resident", chest, person.name, "hand", "Konuş", "", "", {resident = id})
	for s in shops: var p := Vector3(s.x, s.y + 1.1, s.z); if absf(p.x - eye.x) < 4 and _see(p, 3, .2): _take("shop", p, "Market · " + Freight.lira(plots.purse.money), "shop", "Alışveriş", "", "", {shop = Vector2(s.x, s.z)})
	for s in boards: var p := Vector3(s.x, s.y + 1.3, s.z); if absf(p.x - eye.x) < 4 and _see(p, 2.8, .25): _take("board", p, "İlan panosu", "board", "İşlere bak")
	for q in plots.list: if absf(q.x - eye.x) < Plots.REACH + 3.1 and absf(q.z - eye.z) < Plots.REACH + 3.1:
		var home: bool = q.stage >= Plots.DONE; var p := Vector3(q.x, q.y + (1.2 if home else .9), q.z); if _see(p, Plots.REACH, .2 if home else .3): var o: Array = at_plot(q, true); _take("plot", p, o[0], o[2], o[1], "", "", {plot = q})
	for t in fruit: var p := Vector3(t.x, t.y + 1.6, t.z); if absf(p.x - eye.x) < 5 and _see(p, 3.9, .15): _take("fruit", p, "Elma ağacı" if clock >= t.ready else "Elma ağacı · %d saat sonra" % ceili((t.ready - clock) / 60), "food", "Elma topla" if clock >= t.ready else "", "", "", {tree = t})
	for s in things.near(eye.x, eye.z, 5.5):
		if s == seated: continue
		var kind := Things.kind(s); var r := maxf(s.w, s.d) / 2
		match kind:
			"mushroom": if not full: var m: Array = Leisure.MUSHROOMS[s.id]; var known: bool = leisure.found.has(s.id); var p := Vector3(s.x, s.y + s.h * .5, s.z); if _see(p, 2.3, .3): _take("mushroom", p + Vector3(0, s.h * .5 + .18, 0), (m[0] if m[1] else m[0] + " · zehirli") if known else "Mantar", "mushroom", "Topla" if m[1] else "" if known else "Bak", "", "", {site = s})
			"boat": if not full: var p := Vector3(s.x, s.y + .6, s.z); if _see(p, 1.6 + r, .2): _take("boat", p, "Kayık", "boat", "Bin" if World.kind(s.x, s.z) == 6 else "Suya it", "", "", {site = s})
			"tyres": var worn := truck.kit.worn(); var p := Vector3(s.x, s.y + .5, s.z); if worn and not full and _see(p, 2.4, .35): _take("tyres", p, "Lastikçi · %s" % Freight.lira(worn * Spare.JACK.price), "tyre", "Yeni lastik" if worn == 1 else "%d yeni lastik" % worn) # only a truck with a torn tyre has any business here
			"tree": if axe and not full and not _is_fruit(s): var p := Vector3(s.x, s.y + 1.2, s.z); if _see(p, 2.1, .45): _take("chop", p, Things.NAMES[s.id], "axe", "Kes", "", "", {site = s})
			"timber":
				if full: continue
				var c := cos(s.yaw); var n := sin(s.yaw); var u := clampf((eye.x - s.x) * c - (eye.z - s.z) * n, -s.w / 2, s.w / 2) * .8; var p := Vector3(s.x + u * c, minf(s.y + s.h, s.y + .7), s.z - u * n)
				if _see(p, 2.4, .3): _take("chop", p, Things.NAMES[s.id] if axe else Things.NAMES[s.id] + " · balta gerek", "axe", "Odun yap" if axe else "", "", "", {site = s})
			"bough": if not full: var p := Vector3(s.x, s.y + s.h * .35, s.z); if _see(p, 2.7, .45): _take("chop", p, "Dal" if axe else "Dal · balta gerek", "axe", "Dalı kes" if axe else "", "", "", {site = s})
			"trunk":
				if full: continue
				var c := cos(s.yaw); var n := sin(s.yaw); var u := clampf((eye.x - s.x) * c - (eye.z - s.z) * n, -s.w / 2, s.w / 2); var p := Vector3(s.x + u * c, s.y + s.h * .6 + u * tan(s.get("tilt", 0.0)), s.z - u * n)
				if _see(p, 2.4, 1.1): _take("trunk_", p, "Gövde · önce dallarını temizle", "axe", "")
			"stone":
				if hand or s.h < .16: continue
				var p := Vector3(s.x, s.y + s.h * .6, s.z); var kg := Things.kg(s)
				if _see(p, 2 + r, .55): _take("stone", p, "Taş" if kg < Things.LIFT.hand else "Kaya", "stone", "Kaldır" if kg < Things.LIFT.hand else "Yuvarla" if kg < Things.LIFT.roll else "", "", "", {site = s})
			"seat": if not busy: var p := Vector3(s.x, s.y + .5, s.z); if _see(p, 1.9 + r, .3): _take("seat", p, Things.NAMES[s.id] + Climate.word(s.get("wet", 0.0)), "chair", "Otur", "Eline al" if Outfit.KIT.has(s.id) and hand.is_empty() else "", "hand", {site = s})
			"table": if hand.is_empty(): var p := Vector3(s.x, s.y + s.h, s.z); if _see(p, 2.2 + r, .3): _take("gear", p, "Katlanır masa" + Climate.word(s.get("wet", 0.0)), "table", "Eline al", "", "", {site = s})
			"chest": if not full: var p := Vector3(s.x, s.y + s.h, s.z); if _see(p, 2.4, .3): _take("chest", p, "Kamp sandığı" + Climate.word(s.get("wet", 0.0)), "chest", "Aç", "Eline al" if hand.is_empty() else "", "hand", {site = s})
			"keg": if hand.is_empty(): var p := Vector3(s.x, s.y + .3, s.z); if _see(p, 2.4, .3): _take("keg", p, "Su deposu · %s L" % litres(keg), "keg", "İç, doldur" if keg >= WATER.sip else "", "Eline al", "hand", {site = s})
			"cooler": if hand.is_empty(): var p := Vector3(s.x, s.y + s.h, s.z); if _see(p, 2.4, .3): _take("gear", p, "Buzluk · mutfak elinin altında", "cooler", "Eline al", "", "", {site = s})
			"hammock": if not busy: var p := Vector3(s.x, s.y + .6, s.z); if _see(p, 3.2, .3): _take("hammock", p, "Hamak" + Climate.word(s.get("wet", 0.0)), "hammock", "Uzan", "Eline al" if hand.is_empty() else "", "hand", {site = s})
			"stove":
				if full and held != "pot": continue
				var p := Vector3(s.x, s.y + .15, s.z); var on: bool = s.lit; var hot: bool = s.get("pot", 0.0) >= WATER.boil; var over: bool = s.has("pot")
				if s.has("brew"):
					if _see(p, 2.4, .3): var k := Kitchen.prompt(self, s); _take("stove", p, k[0], k[1], k[2] if on or Kitchen.ready(s) else "Yak", k[3] if k[3] else "" if Kitchen.ready(s) else "Dök", "flask" if k[3] else "down", {site = s}) # what will not be finished can be poured out, so the stove is never stuck
				elif _see(p, 2.4, .3): _take("stove", p, "Su kaynadı" if hot else "Su ısınıyor · %%%d" % roundi(100 * s.pot / WATER.boil) if over and on else "Kamp ocağı · tencere üstünde" if over else "Kamp ocağı", "bidon" if hot else "stove", "Bidona doldur" if hot else "Yak" if not on else "Ocağa koy" if held == "pot" else "Pişir" if cooks and not over else "Balık pişir" if bag.count("fish") and not over else "Söndür", "Eline al" if hand.is_empty() else "", "hand", {site = s})
			"lantern": if hand.is_empty(): var p := Vector3(s.x, s.y + .2, s.z); if _see(p, 2.6, .3): _take("lantern", p, "Gaz lambası", "lantern", "Eline al", "Söndür" if s.lit else "Yak", "fire", {site = s})
			"lamp" when s.has("world"): if troubles and troubles.g: var p := Vector3(s.x, s.y + 1.5, s.z); if _see(p, 3.0, .3): var q := troubles.prompt(s); _take("lamp", p, q.name, "lantern", q.e, "", "", {site = s}) # the shore lamp at Gölhisar (troubles.gd)
			"lamp": if not full: var p := Vector3(s.x, s.y + 1.5, s.z); if _see(p, 2.7, .3): _take("lamp", p, "Fener direği", "lantern", "Söndür" if s.lit else "Yak", "", "", {site = s})
			"smoker":
				if full: continue
				var o := campsite; var left := ceili((Campsite.CURE - (clock - o.hung)) / 60); var n := bag.count("fish"); var p := Vector3(s.x, s.y + 1, s.z)
				if _see(p, 2.7, .3): _take("smoker", p, ("Tütsü rafı · %d balık · %d saat sonra" % [o.fish, left] if left > 0 else "%d balık tütsülendi" % o.fish) if o.fish else "Tütsü rafı" if n else "Tütsü rafı · çiğ balık as", "smoked", ("" if left > 0 else "Al") if o.fish else "%d balığı as" % mini(n, Campsite.SMOKE) if n else "", "", "", {site = s})
			"barrel": if not full or held == "pot": var p := Vector3(s.x, s.y + .8, s.z); if _see(p, 2.6, .25): _take("barrel", p, "Su fıçısı · %d L" % int(campsite.water), "water", "Süzgece dök" if held == "pot" else "İç, doldur", "" if held == "pot" else "Yıkan", "clean", {site = s})
			"sign":
				if full: continue
				var l := campsite.level(); var rest := campsite.open(); var p := Vector3(s.x, s.y + .9, s.z)
				if _see(p, 2.6, .35): _take("sign", p, "%s · %s" % [Campsite.LEVELS[l] if l > 1 else "Kampın", "eksik: " + ", ".join(rest.map(func(q: Dictionary) -> String: return q.name.to_lower())) if rest else "tamam"], "tent", "Ne eksik?" if rest else "", "Emin misin?" if armed > 0 else "Kampı topla", "tarp", {site = s})
			"block": if s.id == "chop_block" and not bag.count("axe") and not trunk.count("axe"): var p := Vector3(s.x, s.y + .7, s.z); if _see(p, 2.4, .3): _take("axe", p, "Balta", "axe", "Baltayı al", "", "", {site = s})
	for s in finds:
		var far_ := Prompts.FAR if _scan else 2.7; if absf(s.x - eye.x) > far_ or absf(s.z - eye.z) > far_: continue
		var p := Vector3(s.x, s.y + .18, s.z); if not _see(p, REACH.find, .22): continue
		var id: String = "wood" if s.kind == "pallet" else s.kind; var fits := bag.room(id) > 0; var arms := arm_room(id) > 0; var first := arms and (not fits or armful(id) > 0) # with an armful begun, or a full bag, the arms come first
		_take("find", p, ("Palet" if s.kind == "pallet" else Bag.ITEMS[id][0]) + ("" if fits or arms else " · çanta da elin de dolu"), Bag.ITEMS[id][2], ("Kır" if s.kind == "pallet" else "Kucakla" if first else "Topla") if fits or arms else "", ("Çantaya" if first else "Kucakla") if fits and arms and s.kind != "pallet" else "", "bag" if first else "hand", {find = s, arms = first})
	if held == "oil_lantern" and setting.get("on", {}) and setting.why == "": _best = {} # a free corner of a table under the eye: the lamp goes there, whatever else stands on it
	if _best.is_empty() and setting and held != "oil_lantern": _take("hand", Vector3.INF, ("Su deposu · %s L" % litres(keg) if held == "water_keg" else Outfit.KIT[held][1]) + (" · " + setting.why if setting.why else ""), "down", "" if setting.why else "Buraya kur", "Döndür", "turn")
	if _best.is_empty() and Kitchen.SERVE.has(held): var m: Array = Kitchen.MENU[hand.of]; var d: bool = Kitchen.drink(hand.of); _take("hand", Vector3.INF, m[0] + ("" if hand.warm else " · ılık"), "mug" if d else "plate", "" if sip else "İç" if d else "Ye", "Bırak", "down")
	elif _best.is_empty() and hand:
		var lamp: bool = held == "oil_lantern"; _take("hand", Vector3.INF, "Gaz lambası" if lamp else "Kucağında %d %s" % [hand.n, HUG[hand.of]] if held == "armful" else "Göl suyu · ateşte kaynat" if held == "pot" else "Levhalar" if held == "boards" else "Bidon %s L" % Fuel.litres(fuel.can) if held == "jerrycan" else "Mazot tabancası" if held == "nozzle" else "Sandalye" if held == "camp_chair" else "Taş", "down", "" if held == "nozzle" else "Dök" if held == "pot" else "Üstüne koy" if setting.get("on", {}) else "Yere bırak", ("Söndür" if hand.lit else "Yak") if lamp else "", "fire")
	if (_best.is_empty() or _best.kind == "hand" and held != "pot" and not full) and near_water(eye): _take("water", Vector3.INF, "Göl", "pot", "Su al", "Olta at" if bag.count("rod") else "Yıkan", "rod" if bag.count("rod") else "clean")
	if _best.is_empty() and shelter.ghost: _take("shelter", Vector3.INF, "Barınak" if shelter.ghost.ok else shelter.ghost.why, "tarp", "Buraya kur" if shelter.ghost.ok else "", "", "", {what = "site", i = 0})
	if campsite.ghost: # the camp comes before the first roof once there is canvas for it, and before what lies about: that is picked up looking down
		var g := campsite.ghost; shelter.ghost = {}
		if _best.is_empty() or _best.kind in ["shelter", "stone", "find"]: _take("camp", Vector3.INF, _quiet(g) if g.ok else g.why, "tent", "Kampı buraya kur" if g.ok else "", "", "", {part = {}})
		else: campsite.ghost = {}
	if _best and _best.kind != "shelter": shelter.ghost = {}
	return _best

# --- The player's own camp (campsite.gd): a place, its pieces, what they are for ---
const NEED := {stone = "taş", wood = "odun", metal = "boru", canvas = "bez", nails = "çivi"}
## What is at hand for the work: the truck standing by counts with all that is in it and on its roof.
func _has(n: String) -> int:
	if n == "stone": return int(Things.kind(hand) == "stone") if hand else 0
	return have(n) + (trunk.count(n) + (roof if n == "wood" else 0) if handy else 0)
func _spend(n: String, k: int) -> void:
	if n == "stone": hand = {}; return
	k -= spend(n, k); if k > 0: k -= trunk.remove(n, k)
	if k > 0 and n == "wood": roof -= k
func _find_camp(eye: Vector3, yaw: float, pitch: float) -> void:
	var c := campsite; var o := truck.global_position; var stone: bool = not hand.is_empty() and Things.kind(hand) == "stone"
	if c.at:
		if Vector2(c.at.x - eye.x, c.at.z - eye.z).length() > 14: return
		handy = Vector2(o.x - c.at.x, o.z - c.at.z).length() < 18
		if hand and not stone and not armful(): return
		for q in c.open():
			if stone != (q.how == "lay"): continue
			# The nearest side of a big piece, not its middle.
			var a := Campsite.place(q, c.at); var d := Vector2(eye.x - a.x, eye.z - a.z); var l := maxf(d.length(), .001); var k := minf(l, minf(q.w, q.d) * .42) / l; var p := Vector3(a.x + d.x * k, 0, a.z + d.y * k); p.y = World.height(p.x, p.z) + minf(.75, q.h * .6)
			if not _see(p, 2.9, .3): continue
			var need := c.lack(q); var name_: String = q.name; var act := ""
			if need: name_ += " · " + " · ".join(need.map(func(e: Array) -> String: return "%s %d/%d" % [NEED[e[0]], c.laid(q, e[0]), q.need[e[0]]])); act = "Koy" if need.any(func(e: Array) -> bool: return _has(e[0]) > 0) else ""
			elif q.how == "nail": name_ += " · %d/%d" % [c.nails.get(q.id, 0), q.blows]; act = "Çak"
			else: act = "Ger"
			_take("camp", p, name_, "stone" if stone else "tent" if q.how == "raise" else "nails", act, "", "", {part = q})
		return
	if hand or pitch > -.1 or pitch < -.6 or not (bag.count("canvas") or c.put.get("tent", {}).get("canvas", 0)): return
	var x := eye.x + sin(yaw) * Campsite.AHEAD; var z := eye.z + cos(yaw) * Campsite.AHEAD; var l := _spotted
	if Vector2(l.x - x, l.z - z).length() > .2 or absf(l.yaw - yaw) > .05: _spotted = {x = x, z = z, yaw = yaw, why = campground({x = x, z = z, yaw = yaw})}
	c.ghost = _spotted.merged({ok = _spotted.why == ""})

## A place a camp can go and, once they have been counted, the houses that would be in sight of it (K4): told, never forbidden.
func _quiet(g: Dictionary) -> String: var n := lone.alone(g.x, g.z); return "Kamp yeri" if n < 0 else "Kamp yeri · " + Retreat.word(n)
## Why no camp can be founded there; empty when it can.
func campground(s: Dictionary) -> String:
	if maxf(absf(s.x), absf(s.z)) > World.HALF - 14: return "Harita sınırına çok yakın"
	for q in World.t.campgrounds: if Vector2(q[1] - s.x, q[2] - s.z).length() < 30: return "Burada zaten bir kamp var"
	for q in plots.list: if Vector2(q.x - s.x, q.z - s.z).length() < 16: return "Burası satılık arsa"
	var near := []; var ground := things.ground
	if ground:
		var b := ground.blocks; var g := Ground.CELL
		for i in range(floori((s.x - 24) / g), floori((s.x + 24) / g) + 1): for j in range(floori((s.z - 24) / g), floori((s.z + 24) / g) + 1): for k in ground.index.get(Vector2i(i, j), PackedInt32Array()):
			var o: int = k * 8; var far := Vector2(b[o + 1] - s.x, b[o + 3] - s.z).length()
			if far < 24 and minf(b[o + 4], b[o + 6]) > 3 and b[o + 5] > 2.2: return "Evlere çok yakın, kasabadan uzaklaş"
			if far < 10 + Vector2(b[o + 4], b[o + 6]).length() / 2: near.append([b[o + 1], b[o + 3], b[o + 4] / 2 + .1, b[o + 6] / 2 + .1, cos(b[o + 7]), sin(b[o + 7])])
	var low := INF; var high := -INF; var car := truck.global_position
	for q in Campsite.PARTS + [Campsite.SIGN, Campsite.LOG]:
		var f := Campsite.foot(q, s, .15); var h := f.map(func(v: Vector2) -> float: return World.height(v.x, v.y)); var n := ceili(maxf(q.w, q.d) / .8); low = minf(low, h[0]); high = maxf(high, h[0])
		if h.max() - h.min() > .2 + maxf(q.w, q.d) * .13: return "Zemin eğri, daha düz bir yer seç"
		for i in n + 1: for j in n + 1:
			var p: Vector2 = f[1] + (f[2] - f[1]) * i / n + (f[4] - f[1]) * j / n
			if World.kind(p.x, p.y) == 6: return "Suya çok yakın"
			for o in near: var dx: float = p.x - o[0]; var dz: float = p.y - o[1]; if absf(dx * o[4] - dz * o[5]) < o[2] and absf(dx * o[5] + dz * o[4]) < o[3]: return "Engel var, açık bir düzlük seç"
		for i in 8: if World.kind(f[0].x + cos(i * PI / 4) * 2.2, f[0].y + sin(i * PI / 4) * 2.2) < 3: return "Yola çok yakın"
		if Vector2(f[0].x - car.x, f[0].y - car.z).length() < maxf(q.w, q.d) / 2 + 2.2: return "Aracı biraz uzağa çek"
	return "Zemin eğri, daha düz bir yer seç" if high - low > 1.3 else ""

func _use_camp(p: Dictionary) -> String:
	var c := campsite
	if p.is_empty():
		if not c.ghost.get("ok", false): return ""
		c.at = {x = c.ghost.x, z = c.ghost.z, yaw = c.ghost.yaw}; c.ghost = {}; _raise("sign"); sounds.append("peg")
		for q in Campsite.PARTS: if q.how == "lay" and c.lack(q).is_empty(): _finish(q)
		tell.call("found"); return "Kamp yeri senin"
	var need := c.lack(p)
	if need.is_empty():
		if p.how == "raise": c.work = {id = p.id, t = .05}
		else: nailing = p; work = Chop.new(Campsite.site(p, c.at), clock * 7 + p.w * 31); work.need = p.blows; work.done = c.nails.get(p.id, 0)
		return ""
	var got := 0
	for e in need: var m := mini(e[1], _has(e[0])); if m > 0: _spend(e[0], m); c.lay(p, e[0], m); got += m
	if not got: return "Malzeme yok · " + ", ".join(need.map(func(e: Array) -> String: return "%d %s" % [e[1], NEED[e[0]]]))
	sounds.append("stone" if p.how == "lay" else "glance")
	if p.how == "lay" and c.lack(p).is_empty(): _finish(p)
	return ""
## A piece is done: it becomes a thing of the valley.
func _finish(p: Dictionary) -> void:
	var c := campsite; var was := c.level(); c.done[p.id] = true; _raise(p.id); sounds.append("best"); tell.call("camp")
	if p.id == "barrel" and c.water <= 0: c.water = Campsite.FIRST
	if c.level() > was: messages.append("%s · kamp seviyesi %d" % [Campsite.LEVELS[c.level()], c.level()])
func _raise(id: String) -> void:
	var c := campsite; var o: Dictionary = Campsite.SIGN if id == "sign" else Campsite.PART[id]; var s := Campsite.site(o, c.at)
	if id == "smoke" and c.fish: s.id = "smoke_rack_full"
	if id == "lamp": s.lit = c.lit
	things.put(s, id != "sign" and o.solid); c.sites[id] = s
	match id:
		"hearth":
			fires.append({id = "camp-fire", x = s.x, y = s.y, z = s.z, lit = false, fuel = 0.0, fixed = true, site = s}); var l := Campsite.site(Campsite.LOG, c.at); things.put(l, true); c.sites.log = l
		"tent": tents.append({id = "camp-tent", x = s.x, y = s.y, z = s.z, yaw = s.yaw, fixed = true, own = true, site = s})
		"rack": var k := {x = s.x + sin(s.yaw) * 1.1, y = s.y, z = s.z + cos(s.yaw) * 1.1, own = true, camp = true, left = stash, at = 0.0, site = s}; stash = 0; racks.append(k); _dress(k)
## Everything comes down and goes into the truck: put up again elsewhere it only has to be nailed.
func _strike_camp() -> String:
	var c := campsite
	if not handy: return "Aracı kampa yaklaştır"
	if armed <= 0: armed = 6; return "Kampı toplamak için bir daha bas"
	for k in racks: if k.has("camp"): stash = k.left
	for s in c.sites.values(): things.take(s)
	c.sites = {}; c.work = {}; nailing = {}; armed = 0
	fires.assign(fires.filter(func(f: Dictionary) -> bool: return f.id != "camp-fire")); tents.assign(tents.filter(func(t: Dictionary) -> bool: return t.id != "camp-tent")); racks.assign(racks.filter(func(k: Dictionary) -> bool: return not k.has("camp")))
	for id in c.done: if Campsite.PART[id].how == "nail": c.nails[id] = Campsite.PART[id].blows - 1
	c.done = {}; c.at = {}; return "Kamp toplandı · başka bir düzlükte yeniden kur"
func _step_camp(dt: float) -> void:
	var c := campsite; var w := c.work; armed = maxf(0, armed - dt)
	if w.is_empty(): return
	var p: Dictionary = Campsite.PART[w.id]; var o := Campsite.place(p, c.at); var far: bool = Vector2(o.x - feet.x, o.z - feet.z).length() > 3.6 + maxf(p.w, p.d) / 2; var was := int(w.t * 6 + .35); w.t += dt / Campsite.RAISE if holding and not far else -dt * 1.4; var now := int(w.t * 6 + .35)
	if w.t <= 0 or far: c.work = {}
	elif w.t >= 1: c.work = {}; _finish(p)
	elif now > was: sounds.append("peg" if now % 3 else "canvas")
## How far a piece of the camp is, or what is bought for it: for the story.
func camp_fact(what: String) -> float:
	var c := campsite; var had := func(id: String, n: String) -> bool: return bag.count(n) + trunk.count(n) + c.put.get(id, {}).get(n, 0) > 0 or c.done.has(id)
	match what:
		"axe": return float(bag.count("axe") + trunk.count("axe") > 0)
		"tarp": return float(bag.count("tarp") > 0 or shelter.out)
		"stack": return float(racks.reduce(func(n: int, k: Dictionary) -> int: return maxi(n, k.left) if k.own else n, 0))
		"camp": return float(c.at.size() > 0)
		"tentkit": return float(had.call("tent", "canvas")) + float(had.call("rack", "nails"))
		"tentmoney", "roofmoney": return 1e6 if had.call("tent" if what == "tentmoney" else "awning", "canvas") else float(plots.purse.money)
		"roofkit": return float(had.call("awning", "canvas"))
		"hearth": return 4.0 if c.done.has("hearth") else float(c.laid(Campsite.PART.hearth, "stone"))
	return float(c.done.has(what))

# --- The shelter: a place for it, its poles, the canvas ---
var _looked := {x = INF, z = 0.0, yaw = 0.0, why = ""}
func _roof(eye: Vector3, yaw: float, pitch: float) -> void:
	var s := shelter; var pipes := have("metal")
	if s.done(): return
	if s.at:
		var up := s.posts() == 4; var tarp := bag.count("tarp") > 0
		for i in 4:
			var f := s.foot(i)
			if not s.planted[i]:
				if pipes and _see(f + Vector3(0, .25, 0), 2.7, .4): _take("shelter", f, "Direk %d/4" % s.posts(), "metal", "Dik", "", "", {what = "post", i = i})
			elif up and not s.tied[i] and (s.held >= 0 or not s.out and tarp): var t := s.top(i) - Vector3(0, .1, 0); if _see(t, Shelter.REACH, .2): _take("shelter", t, "Branda %d/4" % s.tied.count(true), "tarp", "Bağla", "", "", {what = "tie", i = i})
		if s.out and s.held < 0:
			var j := s.nearest(eye); if _see(s.corner(j), 2.8, .2): _take("shelter", s.corner(j), "Brandanın ucu", "tarp", "Tut", "", "", {what = "cloth", i = j})
		elif up and not s.out and not tarp: for i in 4: var f := s.foot(i) + Vector3(0, 1, 0); if _see(f, 2, .5): _take("shelter", f, "Branda bagajda", "tarp", "", "", "", {what = "none", i = i})
		if s.posts(): return
	# Where the player looks on the ground, the open side towards them.
	if pipes < 4 or pitch > -.12 or pitch < -1.2: return
	var d := clampf(1.6 / tan(-pitch), 2.4, 4.2); var x := eye.x + sin(yaw) * d; var z := eye.z + cos(yaw) * d; var l := _looked; var spot := {x = x, z = z, yaw = yaw}
	if Vector2(l.x - x, l.z - z).length() > .12 or absf(l.yaw - yaw) > .08: _looked = spot.merged({why = _site(x, z, 1.35)}); if not _looked.why and not s.level(spot): _looked.why = "Zemin eğri, daha düz bir yer seç"
	s.ghost = spot.merged({ok = _looked.why == "", why = _looked.why})
func _use_roof(what: String, i: int) -> void:
	var s := shelter
	match what:
		"cloth": s.held = i; s.heard.append("canvas")
		"post": s.begin("plant", i)
		"tie": if s.out or bag.remove("tarp"): s.begin("tie", i)
		"site": if s.ghost.get("ok", false): s.at = {x = s.ghost.x, z = s.ghost.z, yaw = s.ghost.yaw}; var l := range(4).map(func(k: int) -> float: return Vector2(s.foot(k).x - feet.x, s.foot(k).z - feet.z).length()); s.begin("plant", l.find(l.min()))
## Moves the work on, and the canvas with the hand that holds it.
func step_roof(dt: float, palm: Vector3, gust: float) -> void:
	var s := shelter
	if s.at.is_empty(): return
	s.step(dt, palm, holding, gust)
	for w in s.did:
		if w == "slip": messages.append("Branda elinden kaydı"); continue
		if w == "plant": spend("metal"); _stakes()
		elif s.done(): _roof_up(); messages.append("Barınak hazır")
		tell.call(w)
	s.did.clear()
func _roof_up() -> void: if not tents.any(func(t: Dictionary) -> bool: return t.id == "shelter"): tents.append({id = "shelter", x = shelter.at.x, y = World.height(shelter.at.x, shelter.at.z), z = shelter.at.z, yaw = shelter.at.yaw + PI, fixed = false})
## The truck runs into the poles, the player walks between them.
func _stakes() -> void:
	for b in stakes: b.queue_free()
	stakes.clear()
	if not truck.is_inside_tree() or shelter.at.is_empty(): return
	for i in 4: if shelter.planted[i]: var b := StaticBody3D.new(); var c := CollisionShape3D.new(); var x := BoxShape3D.new(); x.size = Vector3(.08, .9, .08); c.shape = x; b.add_child(c); truck.get_parent().add_child(b); b.global_position = shelter.foot(i) + Vector3(0, .45, 0); stakes.append(b)

func _is_fruit(s: Dictionary) -> bool: return fruit.any(func(t: Dictionary) -> bool: return absf(t.x - s.x) < .1 and absf(t.z - s.z) < .1)

## The tyres, and the boards on the truck, in the hands or in the mud.
func _gear(eye: Vector3, held: String) -> void:
	var k := truck.kit; var mine := held == "boards"; var o := truck.global_position
	if Vector2(o.x - eye.x, o.z - eye.z).length() < 4.5 and (mine or not held):
		var ahead := Basis(Vector3.UP, truck.global_basis.get_euler().y).z
		for i in 4:
			var h := Gear.HUBS[i]; var p := beside(h.x * 1.15, h.y); p.y = minf(o.y, World.height(p.x, p.z) + .36)
			if not _see(p, 2.5 if k.spare.torn[i] or k.spare.job.get("wheel", -1) == i else 1.9, .6): continue # a wheel being changed is worked on from further out
			# Which end of the tyre the player stands at says where the boards go; beside it, outwards from the truck.
			var along := (eye - p).dot(ahead); var side := int(signf(along if absf(along) > .35 else h.y)); var more := {wheel = i, side = side}; var name_: String = Gear.WHERE[i]
			if mine: _take("wheel", p, name_ + " lastik", "boards", "Önüne koy" if side > 0 else "Arkasına koy", "", "", more)
			elif k.spare.job: _take("wheel", p, "Önce öteki tekerleği bitir" if k.spare.job.wheel != i else name_ + " tekerlek" if k.spare.job.wait else Spare.CHANGE[k.spare.job.stage].now, "jack", Spare.CHANGE[k.spare.job.stage].next if k.spare.job.wait and k.spare.job.wheel == i else "", "", "", more)
			elif k.spare.torn[i]: _take("wheel", p, name_ + (" · yanağı yırtık" if k.spare.good else " · stepne de yırtık"), "jack", "Değiştir" if k.spare.good else "", "", "", more)
			elif k.mending: _take("wheel", p, "Delik kapatılıyor…", "tyre", "", "", "", more)
			elif k.hole[i]: _take("wheel", p, name_ + " · patlak", "tyre", "Onar", "", "", more)
			else: _take("wheel", p, "%s · %s psi%s" % [name_, ("%.1f" % k.cold[i]).replace(".", ","), " → %d" % k.pump.goal if k.blowing() else ""], "minus", "İndir", "Şişir", "plus", more)
		if mine or k.stowed: var p := spot(Cars.at.board); if _see(p, 2, .62): _take("boards", p, "Kurtarma levhası", "boards", "Yerine tak" if mine else "Al")
	if not held: for b in k.boards: if absf(b.x - eye.x) < 3 and absf(b.z - eye.z) < 3: var p := Vector3(b.x, World.height(b.x, b.z) + .05, b.z); if _see(p, 2.4, .5): _take("boards", p, "Kurtarma levhası", "boards", "Al")

## The diesel pump, the filler ahead of the left rear wheel and the can: in the open bed, or behind the tailgate, where only somebody at the back reaches it.
func _fuel(eye: Vector3, held: String) -> void:
	if held and held != "nozzle" and held != "jerrycan": return
	var o := truck.global_position; var put := func(what: String, p: Vector3, i := 0) -> void: var s := fuel.offer(what, held); _take("fuel", p, s[0], "can" if what == "can" else "fuel", s[1], "", "", {what = what, pump = i})
	if held != "jerrycan": for i in fuel.pumps.size():
		var p: Vector3 = fuel.pumps[i].at; if absf(p.x - eye.x) < 4 and absf(p.z - eye.z) < 4 and fuel.nozzle.get("pump", i) == i and _see(p + Vector3(0, 1.2, 0), 2.7, .45): put.call("pump", p + Vector3(0, 1.2, 0), i)
	if Vector2(o.x - eye.x, o.z - eye.z).length() < 4.5:
		# The neck and the shelf above it are a hand apart: the one the eye points at, not the nearer.
		var a := beside(Fuel.FILLER.x, Fuel.FILLER.z) + Vector3(0, Fuel.FILLER.y, 0); var b := beside(Fuel.SHELF.x, Fuel.SHELF.z) + Vector3(0, Fuel.SHELF.y + .22, 0)
		if _see(a, 2.1, .72): put.call("filler", a)
		var behind: bool = not Cars.at.shut or truck.global_basis.z.dot(eye - o) < Cars.at.rear + .6
		if behind and (fuel.at is String and fuel.at == "truck" or held == "jerrycan") and _see(b, 2.1, .72): put.call("can", b)
	if not held and fuel.at is Array: var p := Vector3(fuel.at[0], World.height(fuel.at[0], fuel.at[1]) + .25, fuel.at[1]); if _see(p, 2.4, .45): put.call("can", p)

## The main action. Sitting, sleeping and the trunk window belong to the game (it asks for `kind`).
func use(t: Dictionary) -> String:
	match t.get("kind", ""):
		"mate": return give.call(t.mate)
		"hood": hood_open = not hood_open; return ""
		"roost":
			var at := truck.global_position
			if roofed(at.x, at.z): return "Burada yer yok · açık havada açılır"
			if truck.global_basis.y.y < .96: return "Araç çok eğik · düz bir yer bul"
			pitched = true; return ""
		"fuel":
			var was: String = hand.get("id", ""); var got := fuel.use(t.what, t.pump, was)
			if got[0] != was: hand = {id = got[0], w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false} if got[0] else {}
			return got[1]
		"wheel":
			var k := truck.kit
			if hand: k.lay(truck.global_position, truck.global_basis.get_euler().y, t.wheel, t.side); hand = {}; return "Levhalar yerinde · yavaşça gaz ver"
			if k.spare.job or k.spare.torn[t.wheel]: return k.spare.press(t.wheel, truck.global_basis.y.y, truck.linear_velocity.length())
			if k.mending: return ""
			if k.hole[t.wheel]: k.mend(t.wheel); return ""
			return k.turn(t.wheel, false)
		"boat": return sail.call(t.get("site", {})) if sail.is_valid() else ""
		"hangar": return hangar.use(_bodies())
		"gate": return barns.use(t.barn, _bodies())
		"tyres":
			var cost: int = truck.kit.worn() * Spare.JACK.price; var o := truck.global_position
			if Vector2(o.x - feet.x, o.z - feet.z).length() > 25: return "Aracı yanaştır, lastiği burada takalım"
			if plots.purse.money < cost: return "Yeterli paran yok (%s)" % Freight.lira(cost)
			plots.purse.money -= cost; truck.kit.renew(); return "Yeni lastik takıldı · stepne yerinde"
		"boards":
			if hand: hand = {}; truck.kit.stowed = true; return "Levhalar yerine takıldı"
			truck.kit.stowed = false; truck.kit.boards.clear(); hand = {id = "boards", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}
		"stow":
			if armful():
				var of: String = hand.of; var got := trunk.add(of, hand.n); spend(of, got); return "%d %s bagajda" % [got, HUG[of]] if got else "Bagaj dolu"
			var id: String = Outfit.KIT[hand.id][0]
			if not trunk.add(id): return "Bagaj dolu"
			hand = {}; return Outfit.KIT[Outfit.model(id)][1] + " bagajda"
		"roof":
			var n := mini(have("wood"), ROOF.max - roof); if n <= 0: return "Tavan dolu" if roof >= ROOF.max else "Odunun yok"
			spend("wood", n); roof += n; return "%d odun tavana bağlandı" % n
		"fire":
			var f: Dictionary = t.fire
			if f.has("brew") and (f.lit or Kitchen.ready(f)): return Kitchen.take(self, f)
			if f.get("pot", 0.0) >= WATER.boil:
				if not bag.count("can"): return "Su bidonu bagajda"
				if can > WATER.can - .1: return "Bidon dolu"
				f.erase("pot"); _put_away("pot"); var say := "Kaynamış su dolduruldu" + _fill(WATER.pot); tell.call("pour"); return say
			if f.has("pot") and f.lit: return "Su daha kaynamadı"
			if f.lit and hand.get("id", "") == "pot": hand = {}; f.pot = 0.0; return "Tencere ateşte"
			if f.lit and bag.count("fish"):
				var n := bag.count("fish"); bag.remove("fish", n); var got := bag.add("cookedFish", n); if got < n: bag.add("fish", n - got)
				tell.call("cook", got); return "%d balık pişti" % got if got else "Çanta dolu"
			if f.lit: f.lit = false; return "Ateş söndü"
			if f.fuel <= 0: return "Ocak boş · önce çalı ya da odun koy"
			if not bag.count("matches"): return "Kibrit bagajda"
			f.lit = true; tell.call("light"); return "Ateş yandı"
		"shelter": _use_roof(t.what, t.i)
		"camp": return _use_camp(t.part)
		"lamp" when t.site.has("world"): return troubles.use(t.site)
		"lamp": t.site.lit = not t.site.lit; campsite.lit = t.site.lit; changed += 1
		"sign": return "Sıradaki · " + " · ".join(campsite.open().map(func(p: Dictionary) -> String: var l := campsite.lack(p); return p.name + ": " + (", ".join(l.map(func(e: Array) -> String: return "%d %s" % [e[1], NEED[e[0]]])) if l else "kur")))
		"smoker":
			var c := campsite
			if c.fish:
				if clock - c.hung < Campsite.CURE: return ""
				var got := bag.add("smokedFish", c.fish); if not got: return "Çanta dolu"
				c.fish -= got; tell.call("smoke", got); if not c.fish: things.swap(t.site, "smoke_rack")
				return "+%d tütsülenmiş balık" % got
			var n := mini(bag.count("fish"), Campsite.SMOKE); if not n: return "Asacak çiğ balığın yok"
			if not bag.remove("brush") and not bag.remove("wood"): return "Duman için bir çalı ya da odun gerek"
			bag.remove("fish", n); c.fish = n; c.hung = clock; things.swap(t.site, "smoke_rack_full"); tell.call("hang", n); return "%d balık asıldı · 4 saatte hazır" % n
		"barrel":
			var c := campsite
			if hand.get("id", "") == "pot":
				if c.water > Campsite.BARREL - .1: return "Fıçı dolu"
				hand = {}; _put_away("pot"); c.water = minf(Campsite.BARREL, c.water + WATER.pot); sounds.append("plop"); return "Fıçıda %d L süzülmüş su var" % int(c.water)
			if c.water < WATER.sip: return "Fıçı boş · tencereyle göl suyu getir"
			c.water -= WATER.sip; needs.thirst = minf(100, needs.thirst + 30); var was := can; var say := _fill(c.water); c.water = maxf(0, c.water - (can - was)); return "Su içtin" + say
		"tap": needs.thirst = minf(100, needs.thirst + 60); return "Su içtin" + _fill(WATER.can) + _fill_keg()
		"keg":
			if keg < WATER.sip: return "Depo boş · su tankından doldur"
			keg -= WATER.sip; needs.thirst = minf(100, needs.thirst + 30); var was := can; var say := _fill(keg); keg = maxf(0, keg - (can - was)); tell.call("drink"); return "Su içtin" + say
		"water":
			if hand: return "Elin dolu"
			if not bag.remove("pot"): return "Göl suyu kaynatılmadan içilmez" + (" · tencere bagajda" if trunk.count("pot") else "")
			hand = {id = "pot", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}; tell.call("scoop"); return "Tencere doldu · ateşte kaynat"
		"rack":
			var k: Dictionary = t.rack
			if k.own and have("wood") and k.left < RACK.full:
				var n := mini(have("wood"), RACK.full - k.left); spend("wood", n); k.left += n; _dress(k); tell.call("stack", n); return "Odunluğun %d/%d" % [k.left, RACK.full]
			if k.left <= 0: return "Odunluk boş" if k.own else "Odunluk boş · zamanla dolar"
			return _from_rack(k, bag.add("wood", mini(RACK.wood, k.left)))
		"mushroom": return gather(t.site)
		"fruit":
			if clock < t.tree.ready: return "Olgun elma kalmadı"
			var got := bag.add("fruit", 3); if not got: return "Çanta dolu"
			t.tree.ready = clock + 1440; return "+%d elma" % got
		"chop":
			var saw := bag.count("saw") > 0 and (tank > 0 or _refuel())
			if not saw and not bag.count("axe"): return "Testerenin yakıtı bitti · marketten yakıt al" if bag.count("saw") else "Testere bagajda · çantana al" if trunk.count("saw") else "Balta bagajda" if trunk.count("axe") else "Baltan yok · kamptaki kütükte bir tane var"
			var from: float = clock * 7 + t.site.x * 31 + t.site.z * 17
			if not work: work = Saw.new(t.site, from) if saw else Chop.new(t.site, from)
		"axe":
			if not bag.add("axe"): return "Çanta dolu"
			things.swap(t.site, "chop_block_bare"); tell.call("axe"); return "Balta çantanda"
		"stone", "lantern":
			if t.kind == "stone" and Things.kg(t.site) >= Things.LIFT.roll: return "Bu kaya elle oynamaz"
			_pick(t.site); if t.kind == "lantern": hand.lit = true
		"find":
			if t.get("arms", false) and t.find.kind != "pallet": return hug(t.find)
			var id: String = "wood" if t.find.kind == "pallet" else t.find.kind; var n := 4 if t.find.kind == "pallet" else 1; var got := bag.add(id, n); if got < n: got += _arm(id, n - got)
			if not got: return "Çanta da elin de dolu"
			_picked(t.find); if armful(id): return ""
			return "%s · %d" % [Bag.ITEMS[id][0], bag.count(id)]
		"hand": return Kitchen.begin(self, atan2(_way.x, _way.z)) if Kitchen.SERVE.has(hand.get("id", "")) else set_down(setting) if setting else put_down(feet, atan2(_way.x, _way.z))
		"gear": return take_up(t.site)
		"chest": chest_open = true
		"stove": return _stove(t.site)
	return ""

func alt(t: Dictionary) -> String:
	match t.get("kind", ""):
		"seat": if hand.is_empty() and Outfit.KIT.has(t.site.id): return take_up(t.site)
		"stove" when t.get("x", "") == "Termosa doldur": return Kitchen.fill(self, t.site)
		"stove" when t.get("x", "") == "Dök": t.site.erase("brew"); changed += 1; return "Döküldü"
		"fire" when t.get("x", "") == "Termosa doldur": return Kitchen.fill(self, t.fire)
		"hand" when Kitchen.SERVE.has(hand.get("id", "")): var d: bool = Kitchen.drink(hand.of); hand = {}; sip = {}; gaze = NAN; changed += 1; return "Fincan boşaldı" if d else "Tabak kalktı"
		"chest", "hammock", "stove", "keg": return take_up(t.site)
		"wheel": if hand.is_empty() and truck.kit.mending.is_empty() and truck.kit.spare.job.is_empty() and not truck.kit.hole[t.wheel]: return truck.kit.turn(t.wheel, true)
		"lantern": t.site.lit = not t.site.lit; changed += 1
		"hand":
			if hand.id == "oil_lantern": hand.lit = not hand.lit
			elif Outfit.KIT.has(hand.id): hand.turn = wrapf(hand.get("turn", 0.0) + Outfit.TURN, -PI, PI); sounds.append("glance")
		"roost": pitched = false
		"roof": var got := bag.add("wood", mini(6, roof)); roof -= got; return "%d odun indirildi" % got if got else "Çanta dolu"
		"find": return hug(t.find) if not t.arms else use(t.merged({arms = false}, true))
		"fire":
			var log_ := have("wood") > 0; if not log_ and not have("brush"): return "Çalın ya da odunun yok"
			if t.fire.fuel >= FIRE.max - 1: return "Ateş zaten harlı"
			spend("wood" if log_ else "brush"); t.fire.fuel = minf(FIRE.max, t.fire.fuel + (FIRE.wood if log_ else FIRE.brush)); if log_: tell.call("stoke")
			return ("Ateşe odun atıldı · " if log_ else "Ateşe çalı atıldı · ") + clock_text(t.fire.fuel)
		"rack": return _from_rack(t.rack, _arm("wood", t.rack.left))
		"tent":
			if t.tent.id == "shelter":
				if bag.room("metal") < 4 or not bag.room("tarp"): return "Barınağı toplamak için çantada yer aç"
				shelter.clear(); _stakes(); tents.erase(t.tent); bag.add("tarp"); bag.add("metal", 4); return "Barınak toplandı · başka bir yere kurabilirsin"
			if bag.room("metal") < COST: return "Çantada yer yok"
			bag.add("metal", COST); tents.erase(t.tent); _unbuild(t.tent); return "Çadır toplandı"
		"tap": needs.hygiene = 100; return "Yıkandın"
		"hood": return wash()
		"sign": return _strike_camp()
		"barrel":
			if campsite.water < 3: return "Fıçıda yıkanacak kadar su yok"
			campsite.water -= 3; needs.hygiene = 100; return "Yıkandın · tertemizsin"
		"boat": if bag.count("rod") and not t.has("site"): line = Angling.new(int(clock * 13) + changed, .45) # out on the water the line goes down where the big ones are
		"water":
			if not bag.count("rod"): needs.hygiene = 100; return "Yıkandın"
			if hand: return "Önce elindekini bırak"
			line = Angling.new(int(clock * 13) + changed); return ""
	return ""

func _from_rack(k: Dictionary, got: int) -> String:
	if not got: got = _arm("wood", mini(RACK.wood, k.left)); if not got: return "Çanta da elin de dolu"
	if k.left >= (4 if k.own else RACK.full): k.at = clock
	k.left -= got; _dress(k); return "" if armful("wood") else "+%d odun" % got
func _pick(s: Dictionary) -> void: kit.erase(s); laid += 1; things.take(s); hand = {id = s.id, w = s.w, h = s.h, d = s.d, yaw = s.yaw, tint = s.tint, lit = s.lit, wet = s.get("wet", 0.0)}; changed += 1

## Gear left out in the rain gets wet, under a canvas it stays dry, beside a fire and in the sun it dries; dew dampens
## what stood out overnight (climate.gd). Looked at once a second, and drawn again only when a piece changes its look.
func _air(dt: float) -> void:
	aired += dt; if aired < 1: return
	var step := aired; aired = 0
	if rain <= .05: dry_spell = false
	for t in kit:
		var was: float = t.get("wet", 0.0); var roof := roofed(t.x, t.z); var hot: bool = t.lit or fires.any(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - t.x, f.z - t.z).length() < DRY)
		var now := Climate.soak(was, step, 0.0 if roof else rain, snowy, hot, false, roof, daylight, dewy); t.steam = hot and now > Climate.DAMP * .6
		if now == was: continue
		t.wet = now; if Climate.level(now) != Climate.level(was): things.redraw(t)
const DRY := 3.5 ## a fire dries what stands this near
## Sitting dry under a canvas while it rains is rest: the weather stays outside.
func sheltered(p: Vector3) -> bool:
	if rain <= .05 or seated.is_empty() or Climate.level(seated.get("wet", 0.0)) == 2 or not roofed(p.x, p.z): return false
	if not dry_spell: dry_spell = true; messages.append("Kar dışarıda kaldı · kuru yerde dinleniyorsun" if snowy > .5 else "Yağmur dışarıda kaldı · kuru yerde dinleniyorsun")
	return true
## A piece of gear back into the hand: not a table with a lamp still on it, and a pot on the stove comes off first.
func take_up(s: Dictionary) -> String:
	if s.has("guest"): return "Arkadaşının eşyası · kullanabilirsin, toplayamazsın"
	if hand: return "Elin dolu"
	if Outfit.TOP.has(s.id) and kit.any(func(t: Dictionary) -> bool: var l := Outfit.local(s, t.x, t.z); return t.id in Outfit.SMALL and absf(t.y - s.y - Outfit.TOP[s.id]) < .05 and absf(l.x) < s.w / 2 and absf(l.y) < s.d / 2): return "Önce üstündekileri al"
	if s.has("brew"): return "Önce üstündekini al"
	var spilt := s.has("pot"); if spilt: s.erase("pot"); _put_away("pot")
	_pick(s); hand.lit = hand.lit and s.id == "oil_lantern"; hand.turn = 0.0; return "Su döküldü · tencere çantada" if spilt else ""
## The piece in the hand stands where outfit.gd found room for it.
func set_down(q: Dictionary) -> String:
	if q.why: return q.why
	var h := hand; var s := {id = h.id, x = q.x, y = q.y, z = q.z, yaw = q.yaw, w = h.w, h = h.h, d = h.d, tint = h.tint, lit = h.lit, wet = h.get("wet", 0.0)}
	things.put(s, h.id in Outfit.SOLID); kit.append(s); laid += 1; hand = {}; setting = {}; changed += 1; sounds.append("stone" if h.id in Outfit.SOLID else "glance"); tell.call("gear"); return ""
## The camp stove: lit with a match, it boils the pot and cooks the catch as a fire does, without wood.
func _stove(s: Dictionary) -> String:
	if s.has("brew") and (s.lit or Kitchen.ready(s)): return Kitchen.take(self, s)
	if s.get("pot", 0.0) >= WATER.boil:
		if not bag.count("can"): return "Su bidonu bagajda"
		if can > WATER.can - .1: return "Bidon dolu"
		s.erase("pot"); _put_away("pot"); var say := "Kaynamış su dolduruldu" + _fill(WATER.pot); tell.call("pour"); return say
	if not s.lit:
		if not bag.count("matches"): return "Kibrit bagajda"
		s.lit = true; changed += 1; return "Ocak yandı"
	if hand.get("id", "") == "pot": hand = {}; s.pot = 0.0; return "Tencere ocakta"
	if bag.count("fish") and not s.has("pot"):
		var n := bag.count("fish"); bag.remove("fish", n); var got := bag.add("cookedFish", n); if got < n: bag.add("fish", n - got)
		tell.call("cook", got); return "%d balık pişti" % got if got else "Çanta dolu"
	s.lit = false; changed += 1; return "Ocak söndü"
func _fill(n: float) -> String:
	if not bag.count("can"): return ""
	var got := minf(n, WATER.can - can); can += got; return " · bidon %s L" % litres(can) if got > .05 else ""
static func litres(v: float) -> String: return ("%.1f" % v).replace(".", ",")
func _put_away(id: String) -> void: if not bag.add(id): trunk.add(id)
## The keg is at hand in the hands, set down a few steps away, or in the truck standing near.
## Free time (K7). A mushroom goes into the bag and its place stands empty for three days; the red one stays where it is.
func gather(s: Dictionary) -> String:
	var m: Array = Leisure.MUSHROOMS[s.id]
	if m[1] and not bag.room("mushroom"): return "Çanta dolu"
	leisure.pick(s.id, s.key, int(clock / 1440) + 1, fmod(clock, 1440), Leisure.where(s.x, s.z))
	if not m[1]: return m[0] + " · zehirli, yerinde kalır"
	bag.add("mushroom"); _bare(s.key, true); changed += 1; return "+1 mantar · " + m[0]
func _bare(key: String, yes: bool) -> void:
	var at := key.rsplit("/", true, 1); if at.size() != 2 or not things.sites.has(at[0]) or not at[1].is_valid_int() or int(at[1]) < 0 or int(at[1]) >= things.sites[at[0]].buffer.size() / 16: return
	var s := things._site(at[0], int(at[1]))
	if yes: things.taken[key] = true
	elif things.under(s.x, s.z): things.taken[key] = "under"; return # it came up again under the tent: not to be seen till that is gone
	else: things.taken.erase(key)
	if things.scenery and yes: things.scenery.hide_thing(s, null)
	elif things.scenery: things.scenery.show_thing(s)
func regrow(keys: Array) -> void: for k: String in keys: _bare(k, false)
## After a load: what was picked lately is still gone.
func picked() -> void: for k: String in leisure.grown: _bare(k, true)
## Washing the truck (K7): four litres from the keg, or the lake when one stands at its edge. One wash takes half
## the dirt off; it runs down in a few seconds. `grime` is the truck's dirt as the game tells it, `rinse` what was
## just washed off and is still to go.
const WASH := 4.0
var grime := 0.0; var rinse := 0.0
func washable() -> bool: return grime > .12 and (near_water(feet) or keg_near() and keg >= WASH)
func wash() -> String:
	if grime <= .12: return "Araç temiz"
	var lake := near_water(feet)
	if not lake and not (keg_near() and keg >= WASH): return "Yıkamak için su gerek: dolu bir su deposu ya da göl kıyısı"
	if not lake: keg -= WASH
	rinse += .5; changed += 1; tell.call("wash"); return "Araç yıkanıyor" + ("" if lake else " · depodan %s L" % litres(WASH))
## A keg left out under the sky catches the rain; at the dripping edge of a stretched canvas it fills four times as fast.
const CATCH := [.0125, .05]
func _catch(dt: float) -> void:
	if rain <= .05 or snowy > .5 or keg >= WATER.keg: catching = false; return
	for t in kit: if t.id == "water_keg" and not roofed(t.x, t.z):
		var edge: bool = shelter.done() and not shelter.at.is_empty() and Vector2(t.x - shelter.at.x, t.z - shelter.at.z).length() < 4.5
		if not catching: catching = true; messages.append("Tenteden süzülen su depoya doluyor" if edge else "Yağmur depoya doluyor · tentenin ucunda daha çabuk dolar")
		keg = minf(WATER.keg, keg + rain * dt * CATCH[int(edge)])
		if keg >= WATER.keg: messages.append("Depo yağmur suyuyla doldu"); tell.call("rain")
		return
func keg_near() -> bool:
	if hand.get("id", "") == "water_keg" or kit.any(func(t: Dictionary) -> bool: return t.id == "water_keg" and Vector2(t.x - feet.x, t.z - feet.z).length() < Kitchen.NEAR): return true
	return trunk.count("keg") > 0 and feet.distance_to(truck.global_position) < Kitchen.NEAR
func _fill_keg() -> String:
	if keg > WATER.keg - .1 or not keg_near(): return ""
	keg = WATER.keg; return " · depo doldu"
func took(id: String) -> void: if id == "tarp": tell.call("tarp")
func _dress(k: Dictionary) -> void: if k.site: things.swap(k.site, "wood_rack" if k.left >= RACK.full else "wood_rack_%d" % (ceili(k.left / 2.0) * 2))
func eat() -> String:
	var id := "cookedFish" if bag.count("cookedFish") else "smokedFish" if bag.count("smokedFish") else "fruit" if bag.count("fruit") else ""
	if not id and Kitchen.stock(self, "tin"): galley.remove("tin"); needs.hunger = minf(100, needs.hunger + Kitchen.COLD); return "Konserve soğuk yendi · ısıtınca daha iyi"
	if not id: return "Çiğ balık yenmez · ateşte pişir" if bag.count("fish") else "Yiyecek yok"
	bag.remove(id); if id == "cookedFish": tell.call("eatfish")
	needs.hunger = minf(100, needs.hunger + {cookedFish = 38, smokedFish = 34, fruit = 10}[id]); needs.thirst = clampf(needs.thirst + {cookedFish = 0, smokedFish = -6, fruit = 6}[id], 0, 100); return "Afiyet olsun"
func drink() -> String:
	if not bag.count("can"): return "Su bidonu bagajda"
	if can < WATER.sip and keg >= WATER.sip and keg_near(): var got := minf(keg, WATER.can - can); can += got; keg -= got # the big can is at hand: the small one is filled from it
	if can < WATER.sip: return "Bidon boş · göl suyunu kaynat ya da su tankından doldur"
	can = maxf(0, can - WATER.sip); needs.thirst = minf(100, needs.thirst + 22); tell.call("drink"); return "Su içtin · bidonda %s L" % litres(can)

## The shop takes the whole catch, raw or smoked.
func sell(purse: Freight, id := "fish") -> String:
	var n := bag.count(id); var pay: int = n * Freight.CATCH[id]
	if n == 0: return "Satacak balığın yok"
	bag.remove(id, n); purse.money += pay; tell.call("sell" if id == "fish" else "sellsmoked", n); return "%d balık satıldı · +%s" % [n, Freight.lira(pay)]

func sit(s: Dictionary, p: Vector3) -> Vector3:
	var c := cos(s.yaw); var n := sin(s.yaw); var dx: float = p.x - s.x; var dz: float = p.z - s.z; var u := dx * c - dz * n; var side := -1 if dx * n + dz * c < 0 else 1; var at := .02; var look: float = s.yaw
	if s.id == "log_seat": look += PI if side < 0 else 0.0
	elif s.id == "picnic_table": at = side * .74; look += PI if side > 0 else 0.0
	var along := 0.0 if s.id == "camp_chair" else clampf(u, minf(0, -s.w / 2 + .35), maxf(0, s.w / 2 - .35)); seated = s; face = wrapf(look, -PI, PI); _damp(s)
	return Vector3(s.x + along * c + at * n, s.y + Things.SEAT[s.id] + .76, s.z - along * n + at * c)

func blocked(x: float, z: float, r: float) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); var s := SphereShape3D.new(); s.radius = maxf(.05, r); q.shape = s; q.transform.origin = Vector3(x, World.height(x, z) + r + .3, z); q.collision_mask = 3
	return truck.is_inside_tree() and not truck.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()

func put_down(p: Vector3, yaw: float) -> String:
	if hand.is_empty() or Kitchen.SERVE.has(hand.id): return ""
	if hand.id == "pot": hand = {}; _put_away("pot"); return "Su döküldü"
	if hand.id == "boards": truck.kit.drop(p, yaw); hand = {}; return ""
	if hand.id == "nozzle": return "Tabancayı pompadaki yerine as"
	if hand.id == "jerrycan": fuel.at = [p.x + sin(yaw) * .7, p.z + cos(yaw) * .7, yaw]; fuel.pouring = false; hand = {}; return ""
	if hand.id == "armful":
		var c := cos(yaw); var n := sin(yaw); var at := Vector2(p.x + n * 1.05, p.z + c * 1.05)
		if maxf(absf(at.x), absf(at.y)) > World.HALF - 4 or World.kind(at.x, at.y) == 6: return "Buraya bırakılmaz"
		if blocked(at.x, at.y, .25): return "Burada yer yok"
		for i in int(hand.n): var u: float = (i % 3 - 1) * .24; var v: float = i / 3 * .3; _find(hand.of, at.x + u * c + v * n, at.y - u * n + v * c, yaw + PI / 2 + (i * 5 % 3 - 1) * .12)
		hand = {}; changed += 1; return ""
	var h := hand; var r := .75 + maxf(h.w, h.d) / 2; var x := p.x + sin(yaw) * r; var z := p.z + cos(yaw) * r; var stone := Things.kind(h) == "stone"
	if maxf(absf(x), absf(z)) > World.HALF - 4: return "Buraya bırakılmaz"
	if blocked(x, z, maxf(h.w, h.d) * .3): return "Burada yer yok"
	things.put({id = h.id, x = x, y = World.height(x, z) - (h.h * .12 if stone else 0.0), z = z, yaw = h.yaw if stone else yaw, w = h.w, h = h.h, d = h.d, tint = h.tint, lit = h.lit}); if Outfit.KIT.has(h.id): kit.append(things.placed[-1]); laid += 1
	hand = {}; changed += 1; return ""

## The player strikes: now, wherever the needle is (chop.gd).
func strike() -> bool: return work != null and work.hit()
## A bottle of mix into the saw's tank.
func _refuel() -> bool:
	if not bag.remove("mix"): return false
	tank = 1; var n := bag.count("mix"); messages.append("Testereye yakıt kondu · " + ("%d şişe kaldı" % n if n else "son şişeydi")); return true
func _axe(dt: float) -> void:
	for f in falls: f.t += dt
	while falls and falls[0].t >= Chop.SWING.fall:
		var f: Dictionary = falls.pop_front(); var left := Things.felled(f.site, f.dx, f.dz)
		for s in left: things.put(s)
		if not left.any(func(s: Dictionary) -> bool: return Things.kind(s) == "bough"): tell.call("limb", 9) # over water only bare logs are left to work on
		landed.append(f)
	if not work: return
	var s := work.site; var job := work.job
	if Vector2(s.x - feet.x, s.z - feet.z).length() > 3.4 + (0.0 if job == "fell" else maxf(s.w, s.d) / 2): work = null; return
	var saw := work as Saw; if saw: saw.down = holding
	work.tired = needs.energy < 25; var b := work.step(dt)
	if saw:
		tank = maxf(0, tank - saw.burnt); saw.burnt = 0
		if tank <= 0 and not _refuel() and b.is_empty(): work = null; messages.append("Testerenin yakıtı bitti · marketten yakıt al"); return
	if b.is_empty(): return
	var at: Vector3 = Chop.cut_at(s, feet)[0]; struck.append({at = at, job = job, saw = saw != null, clean = b.clean, best = b.best, creak = job == "fell" and b.clean and work.done < work.need and work.done >= work.need * .6})
	needs.energy = maxf(0, needs.energy - (.05 if saw else .12 if b.clean else .3))
	if job == "nail":
		campsite.nails[nailing.id] = work.done
		if work.done >= work.need: work = null; _finish(nailing); nailing = {}
		return
	if not b.clean or work.done < work.need: return
	needs.hygiene = maxf(0, needs.hygiene - 1)
	if job == "fell":
		var d := Vector2(s.x - feet.x, s.z - feet.z).normalized(); work = null; things.take(s); tell.call("fell"); falls.append({site = s, dx = d.x, dz = d.y, t = 0.0})
	elif job == "limb":
		var t := things.trunk_of(s); things.take(s); tell.call("limb"); _give("brush", 1, s); var left: Array = things.boughs(t) if t else []
		if t and not left:
			things.take(t)
			for l in Things.logs(t): things.put(l)
			messages.append("Gövde temiz · kütükleri odun yap")
		# On to the next bough an arm's length away; the rest are a few steps along the trunk.
		var next := Guide.near(left, feet)
		if next and Vector2(next.x - feet.x, next.z - feet.z).length() < 2.7: work.next(next)
		else: work = null
	else:
		chips.append([at + Vector3(0, .1, 0), s.yaw]); tell.call("split"); _give("wood", Things.CUT.wood, s)
		if s.id.begins_with("fallen_log"):
			var rest := Things.shorter(s, feet); things.take(s)
			if rest: things.put(rest); work.next(rest)
			else: work = null
		else:
			var id: String = s.get("key", str(s.x)); var n: int = rounds.get(id, 0) + 1
			if n >= Things.TIMBER[s.id]: rounds.erase(id); things.take(s); work = null
			else: rounds[id] = n; work.next(s)
## Into the bag, and on the ground what does not fit.
func _give(id: String, n: int, s: Dictionary) -> void:
	var got := bag.add(id, n)
	for i in range(got, n): var a: float = i * 2.1 + s.x; _find(id, feet.x + (s.x - feet.x) * .5 + cos(a) * .35, feet.z + (s.z - feet.z) * .5 + sin(a) * .35, a)
	messages.append("Çanta dolu · yerdekini kucakla" if got < n else "+%d %s" % [n, "odun" if id == "wood" else "çalı"])

# --- Trunk window ---
func swap_slot(from_bag: bool, i: int) -> String:
	var side := store if chest_open else trunk # the sheet shows the bag beside one of them
	if from_bag: return "" if bag.move(i, side) or not bag.slots[i] else "Sandık dolu" if chest_open else "Bagaj dolu"
	if not side.slots[i]: return ""
	var id: String = side.slots[i][0]
	if Outfit.model(id): # camp gear goes from the trunk into the hands, not onto a back
		if hand: return "Elin dolu"
		side.remove(id); hand = Outfit.one(Outfit.model(id), id == "lantern"); return ""
	if not side.move(i, bag): return "Çanta dolu"
	took(id); return ""

# --- Building ---
func _look(of: String, id: String) -> Dictionary:
	var l := things.all(of).filter(func(s: Dictionary) -> bool: return s.id == id); return l[0] if l else {w = 1.2, h = .4, d = 1.2}
## Why nothing can be set up at a place; empty when it can.
func _site(x: float, z: float, size: float) -> String:
	if World.kind(x, z) == 6: return "Suyun içine kurulmaz"
	if World.normal(x, z).y < .887: return "Zemin çok dik"
	if blocked(x, z, size): return "Burada yer yok"
	for q in plots.list: if q.stage and Vector2(q.x - x, q.z - z).length() < size + 4.2: return "Evin dibine kurulmaz"
	for f in fires: if Vector2(f.x - x, f.z - z).length() < size + 1.1: return "Ateşe çok yakın"
	for t in tents: if Vector2(t.x - x, t.z - z).length() < size + 1.9: return "Çadıra çok yakın"
	return ""
func build(p: Vector3, yaw: float) -> String:
	var item := "brush" if bag.count("brush") >= COST else "wood"; var x := p.x + sin(yaw) * 2.2; var z := p.z + cos(yaw) * 2.2
	if bag.count(item) < COST: return "Ateş için %d çalı ya da odun gerek" % COST
	var why := _site(x, z, .65); if why: return why
	bag.remove(item, COST); _built("fire", x, z, yaw + PI, FIRE.initial if item == "wood" else FIRE.brush * COST, false); return "Ateş hazır"
func _built(what: String, x: float, z: float, yaw: float, fuel: float, lit: bool) -> void:
	var tent := what == "tent"; var id := "camp_tent" if tent else "fire_pit"; var k := _look(what, id); var y := World.height(x, z); var s := {id = id, home = "", x = x, y = y, z = z, yaw = yaw, w = k.w, h = k.h, d = k.d, tint = [1.0, 1.0, 1.0]}
	if things.scenery: things.scenery.show_thing(s)
	if things.ground: things.ground.put([2, x, y + (.75 if tent else .2), z, 2.1 if tent else .9, 1.5 if tent else .4, 2.6 if tent else .9, yaw])
	(tents if tent else fires).append({id = "own%d" % Time.get_ticks_usec(), x = x, y = y, z = z, yaw = yaw, fixed = false, site = s, lit = lit, fuel = fuel})
func _unbuild(t: Dictionary) -> void:
	if things.scenery: things.scenery.hide_thing(t.site, null)
	if things.ground: things.ground.lift(t.x, t.z)

## Until an hour of the next day (or the same one, later), or for some hours.
func sleep(day: Day, tent: Dictionary, until: float, hours := 0.0) -> float:
	var gone := hours * 60 if hours > 0 else until * 60 - day.minutes
	if gone <= 15: gone += 1440
	day.minutes += gone
	while day.minutes >= 1440: day.minutes -= 1440; day.day += 1
	var h := gone / 60; var warm := fires.any(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - tent.x, f.z - tent.z).length() < 10); for f in fires: if f.lit: f.fuel = maxf(0, f.fuel - h * 60); f.lit = f.fuel > 0
	needs.hunger = maxf(0, needs.hunger - 100 * h / 30 * .6); needs.thirst = maxf(0, needs.thirst - 100 * h / 16 * .6); needs.energy = minf(100, needs.energy + h * 12.5); needs.warmth = 100.0 if warm or tent.has("look") else maxf(needs.warmth, 80); needs.last = -1; torch_clock = -1
	if tent.has("look"): tell.call("sleephome")
	elif not tent.get("fixed", true) or tent.has("own"): tell.call("sleep")
	return h

func snapshot() -> Dictionary:
	var racks_ := []
	for i in racks.size():
		var rack := racks[i]
		if rack.has("camp"): continue
		# Even an empty home rack needs its refill clock after signing the agreement.
		var supplied: bool = rack.own and plots != null and plots.purse.wood_share == "camp"
		if supplied or rack.left != (0 if rack.own else RACK.full):
			racks_.append([i, rack.left, clock - rack.at])
	return {barns = barns.snapshot(), hangar = hangar.snapshot(), campsite = campsite.snapshot(), stash = racks.filter(func(k: Dictionary) -> bool: return k.has("camp")).reduce(func(_n: int, k: Dictionary) -> int: return k.left, stash), can = can, keg = keg, ways = ways.keys(), record = record, shelter = shelter.snapshot(), bag = bag.save(), trunk = trunk.save(), store = store.save(), galley = galley.save(), flask = [flask.of, flask.n, clock - flask.at] if flask else [], things = things.snapshot(), hand = {} if Kitchen.SERVE.has(hand.get("id", "")) else hand, gear = truck.kit.snapshot(), fuel = fuel.snapshot(), roof = roof, racks = racks_, charge = charge, tank = tank,
		fires = fires.filter(func(f: Dictionary) -> bool: return not f.fixed).map(func(f: Dictionary) -> Array: return [f.x, f.z, f.yaw, f.fuel, int(f.lit)]), tents = tents.filter(func(f: Dictionary) -> bool: return not f.fixed and f.id != "shelter").map(func(f: Dictionary) -> Array: return [f.x, f.z, f.yaw]),
		camps = fires.filter(func(f: Dictionary) -> bool: return f.fixed and not f.has("guest") and (f.lit or f.fuel > 0)).map(func(f: Dictionary) -> Array: return [f.id, f.fuel, int(f.lit)]), found = fresh.keys(), drops = finds.filter(func(s: Dictionary) -> bool: return s.n < 0).map(func(s: Dictionary) -> Array: return [s.kind, s.x, s.z, s.yaw]),
		axe = things.all("block").filter(func(s: Dictionary) -> bool: return s.id == "chop_block_bare").map(func(s: Dictionary) -> Array: return [s.x, s.z]), fruit = fruit.map(func(t: Dictionary) -> float: return maxf(0, t.ready - clock)), needs = [needs.hunger, needs.thirst, needs.hygiene, needs.energy, needs.warmth, snappedf(needs.wet, .01)]}

## Into a fresh valley only: the game is started again for another save.
func restore(d: Dictionary, now: float) -> void:
	clock = now; bag.restore(d.get("bag")); trunk.restore(d.get("trunk")); store.restore(d.get("store")); galley.restore(d.get("galley")); var fl: Variant = d.get("flask"); if fl is Array and fl.size() == 3 and Kitchen.MENU.has(fl[0]) and Kitchen.drink(fl[0]) and Things.number(fl[1]) and Things.number(fl[2]) and fl[1] >= 1: flask = {of = fl[0], n = mini(int(fl[1]), Kitchen.FLASK), at = now - maxf(0, fl[2])}
	things.restore(d.get("things")); kit.assign(things.placed.filter(func(q: Dictionary) -> bool: return Outfit.KIT.has(q.id))); laid += 1; barns.restore(d.get("barns")); hangar.restore(d.get("hangar")); truck.kit.restore(d.get("gear"), truck.setup); fuel.restore(d.get("fuel")); roof = clampi(int(d.get("roof", 0)), 0, ROOF.max); charge = clampf(float(d.get("charge", 100)), 0, 100); tank = clampf(float(d.get("tank", 1)), 0, 1)
	var ok := func(e: Variant, n: int) -> bool: return e is Array and e.size() == n and e.slice(1 if e[0] is String else 0).all(Things.number)
	var h: Variant = d.get("hand"); if h is Dictionary and Things.KINDS.has(h.get("id", "")) and [h.get("w"), h.get("h"), h.get("d"), h.get("yaw")].all(Things.number) and h.get("tint") is Array and h.tint.size() == 3: hand = {id = h.id, w = h.w, h = h.h, d = h.d, yaw = h.yaw, tint = h.tint, lit = bool(h.get("lit", false))}
	if h is Dictionary and h.get("id") == "armful" and ARMS.has(h.get("of")) and Things.number(h.get("n")) and h.n >= 1: _arm(h.of, int(h.n))
	campsite.restore(d.get("campsite"))
	if Things.number(d.get("stash")): stash = clampi(int(d.stash), 0, RACK.full)
	if campsite.at:
		_raise("sign")
		for id in campsite.done.keys(): _raise(id)
	for e in d.get("racks", []): if ok.call(e, 3) and int(e[0]) < racks.size(): var k := racks[int(e[0])]; k.left = clampi(int(e[1]), 0, RACK.full); k.at = clock - e[2]; _dress(k)
	for e in d.get("fires", []): if ok.call(e, 5): _built("fire", e[0], e[1], e[2], clampf(e[3], 0, FIRE.max), e[4] == 1 and e[3] > 0)
	for e in d.get("tents", []): if ok.call(e, 3): _built("tent", e[0], e[1], e[2], 0, false)
	for e in d.get("camps", []): if ok.call(e, 3): for f in fires: if f.id == e[0]: f.fuel = clampf(e[1], 0, FIRE.max); f.lit = e[2] == 1 and f.fuel > 0
	var gone := {}; for n in d.get("found", []): gone[int(n)] = true
	for s in finds.duplicate(): if s.n >= 0 and gone.has(s.n): _unfind(s)
	for e in d.get("drops", []): # older saves knew only wood
		if ok.call(e, 3): _find("wood", e[0], e[1], e[2])
		elif ok.call(e, 4) and ARMS.has(e[0]): _find(e[0], e[1], e[2], e[3])
	for e in d.get("axe", []): if ok.call(e, 2): for s in things.all("block"): if absf(s.x - e[0]) < .02 and absf(s.z - e[1]) < .02: things.swap(s, "chop_block_bare")
	var t: Variant = d.get("fruit"); if t is Array: for i in mini(t.size(), fruit.size()): fruit[i].ready = clock + minf(1440, t[i]) if t[i] > 0 else 0.0
	var n: Variant = d.get("needs"); if n is Array and n.size() in [5, 6] and n.all(Things.number): needs.hunger = clampf(n[0], 0, 100); needs.thirst = clampf(n[1], 0, 100); needs.hygiene = clampf(n[2], 0, 100); needs.energy = clampf(n[3], 0, 100); needs.warmth = clampf(n[4], 5, 100); needs.wet = clampf(n[5], 0, 1) if n.size() > 5 else 0.0; needs.soaked = needs.wet >= Climate.WET # a save from before 3.0.18 has no sixth number: dry
	var r: Variant = d.get("record"); if r is Array and r.size() == 2 and Things.number(r[1]): for q in Angling.FISHES: if q.name == r[0]: record = [q.name, clampf(r[1], 0, q.max)]
	if Things.number(d.get("can")): can = clampf(d.can, 0, WATER.can)
	keg = clampf(d.keg, 0, WATER.keg) if Things.number(d.get("keg")) else 0.0
	ways.clear(); if d.get("ways") is Array: for id: Variant in d.ways: if id is String: ways[id] = true
	shelter.restore(d.get("shelter")); if shelter.done(): _roof_up()
	_stakes()
	# What the truck is packed with is never lost: older saves had none of it, and a pot may have been on a fire.
	if hand.get("id", "") == "pot": hand = {}
	for id in ["matches", "can", "pot", "tarp", "rod"]: if not bag.count(id) + trunk.count(id) and not (id == "tarp" and shelter.out): if not trunk.add(id): bag.add(id)
	needs.last = -1; changed += 1
