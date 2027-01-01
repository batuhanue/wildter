class_name Together extends Node
## Camping together (K8). Friends on one network (the same Wi-Fi, or one phone's hotspot) meet in the same valley:
## one opens the camp, the others find it there or type its code. Each still plays a game of their own: story,
## money, needs and bags are nobody else's. What is shared is the place: where everyone is, the sky, every fire,
## the camp each has set up, and whatever one hands to another. There is no server: ENet between the phones, and
## the one who opened the camp passes on what the others say. Nothing of this is saved.
const VERSION := 1; const PORT := 24817; const BEACON := 24818; const MOST := 4; const RATE := 12.0; const REACH := 2.6
enum {HELLO, WELCOME, STATE, LAYOUT, FIRE, GIVE, TOOK, SKY, SLEEP, BYE}
const FOOT := 1; const LAMPS := 2; const TRUNK := 4; const ROOF := 8; const SAT := 16; const LAIN := 32; const BED := 64; const RUNS := 128
## What of a camp is shown to the others: its gear and its own pieces, never the valley's trees and stones.
const CAMPY := ["seat", "fire", "tent", "lantern", "lamp", "smoker", "barrel", "sign", "part", "table", "stove", "chest", "hammock", "keg", "cooler", "block"]
signal told(text: String) ## a word for the player
signal slept(tent: Dictionary, hours: float) ## everybody lay down: the night passes for all
signal changed ## who is here, or what is found: the sheet draws itself again
var game: Game; var net: ENetMultiplayerPeer; var host := false; var phase := "" ## "" alone · "open" · "joining" · "joined"
var uid := ""; var first := ""; var mates := {}; var ids := {} ## who opened the camp; uid -> friend; the host's book: peer -> uid
var found := {}; var ear: PacketPeerUDP; var beacon: PacketPeerUDP; var now := 0.0 ## camps heard on the network: address -> {car, n, at, code}
var _body := NAN; var _sat := Vector3.INF; var _news: Array = []; var _last: ENetMultiplayerPeer; var _last_at := 0; var patience := 8.0; var bed := {}; var given := {}; var strikes := {}; var late := {} ## where one lies waiting for the others; what is on its way to a friend; bad packets of a peer; who is shown the door in a moment
var _beat := 0.0; var _tick := 0.0; var _slow := 0.0; var _seq := 0; var _since := 0.0; var _rev := 0; var _was := 0; var _fires := {}; var _nonce := 0; var _speed := -1.0

static func _n(v: Variant, lo: float, hi: float) -> bool: return (v is float or v is int) and is_finite(v) and v >= lo and v <= hi
static func _s(v: Variant, most: int) -> bool: return v is String and v.length() <= most
static func _id(v: Variant) -> bool: return v is String and v.length() == 6 and v.is_valid_hex_number()

## A camp's code: its address on the home network in digits one can say aloud. "" for an address that is not a home one.
static func code(ip: String) -> String:
	var p := Array(ip.split(".")); if p.size() != 4 or not p.all(func(s: String) -> bool: return s.is_valid_int() and int(s) >= 0 and int(s) < 256): return ""
	var a := int(p[0]); var b := int(p[1]); var n := int(p[2]) * 256 + int(p[3])
	if a == 192 and b == 168: return "1%05d" % n
	if a == 10: return "2%08d" % (b * 65536 + n)
	if a == 172 and b >= 16 and b < 32: return "3%07d" % ((b - 16) * 65536 + n)
	return ""
## And back: the address a code stands for; an address typed as it is stays; "" for anything else.
static func address(text: String) -> String:
	var s := text.strip_edges().replace(" ", "").replace("-", ""); if code(s): return s
	if not s.is_valid_int() or s.begins_with("+") or s.length() < 6: return ""
	var n := int(s.substr(1)); var c := n / 256 % 256; var d := n % 256
	match s[0]:
		"1": return "192.168.%d.%d" % [c, d] if s.length() == 6 and n < 65536 else ""
		"2": return "10.%d.%d.%d" % [n / 65536, c, d] if s.length() == 9 and n < 16777216 else ""
		"3": return "172.%d.%d.%d" % [16 + n / 65536, c, d] if s.length() == 8 and n < 1048576 else ""
	return ""
static func pretty(c: String) -> String: return c.substr(0, 1) + " " + c.substr(1) if c else "" ## as it is read out
## The addresses the others can reach one by: the Wi-Fi's and the hotspot's, never the mobile network's, which also
## hands out addresses that look like a home's. [[interface, address], ...], the likeliest first.
const MOBILE := ["rmnet", "ccmni", "pdp", "seth", "ppp", "clat", "v4-", "dummy", "tun"]
static func homes(nets: Array) -> Array:
	var out := nets.filter(func(n: Array) -> bool: return code(n[1]) != "" and not MOBILE.any(func(m: String) -> bool: return String(n[0]).to_lower().contains(m)))
	var rank := func(n: Array) -> int: return 0 if n[1].begins_with("192.168.") else 1 if n[1].begins_with("172.") else 2
	out.sort_custom(func(a: Array, b: Array) -> bool: return rank.call(a) < rank.call(b)); return out
static func nets() -> Array:
	var all := []
	for i: Dictionary in IP.get_local_interfaces(): for a: String in i.get("addresses", []): all.append([i.get("name", ""), a])
	return homes(all)
static func home() -> String: var l := nets(); return l[0][1] if l else ""

## One piece of a camp as it is told: [id, x, y, z, yaw, w, h, d, bits, role]; bits: 1 lit, 2 solid; role: "", "fire:<id>", "tent:<id>".
static func piece(e: Variant) -> bool:
	if not (e is Array and e.size() == 10 and e[0] is String and e[8] is int and _s(e[9], 40)): return false
	if not (Outfit.KIT.has(e[0]) or Things.KINDS.get(e[0], "") in CAMPY) or e[8] < 0 or e[8] > 3: return false
	if not (_n(e[1], -World.HALF, World.HALF) and _n(e[2], -300, 2000) and _n(e[3], -World.HALF, World.HALF) and _n(e[4], -7, 7) and _n(e[5], .02, 12) and _n(e[6], .02, 12) and _n(e[7], .02, 12)): return false
	return absf(e[2] - World.height(e[1], e[3])) <= 4 and (e[9] == "" or e[9].begins_with("fire:") or e[9].begins_with("tent:"))
## What goes from hand to hand: ["gear", id, 0], ["armful", of, n], ["serve", of, 0].
static func gift(e: Variant) -> bool:
	if not (e is Array and e.size() == 3 and e[0] is String and e[1] is String and e[2] is int): return false
	match e[0]:
		"gear": return Outfit.KIT.has(e[1])
		"armful": return Camp.ARMS.has(e[1]) and e[2] >= 1 and e[2] <= Camp.ARMS[e[1]]
		"serve": return Kitchen.MENU.has(e[1])
	return false
static func _ember(f: Variant) -> bool: return f is Array and f.size() == 4 and _s(f[0], 64) and _n(f[1], 0, 1) and _n(f[2], 0, 2000) and _n(f[3], 0, 1e9)
## Whether a packet is one of ours, whole and within bounds. Whatever fails this is dropped unread.
static func sane(m: Variant) -> bool:
	if not (m is Array and m.size() >= 2 and m[0] is int): return false
	var far := World.HALF + 60.0
	match m[0]:
		HELLO: return m.size() == 3 and m[1] is int and _id(m[2])
		WELCOME: return m.size() == 7 and m[1] is int and _id(m[2]) and _n(m[3], 0, 1e6) and _n(m[4], 0, 1440) and _n(m[5], 0, 100) and m[6] is Array and m[6].size() <= 400 and m[6].all(_ember)
		STATE:
			if not (m.size() == 19 and _id(m[1]) and _n(m[2], 0, 1e12) and m[3] is String and Cars.has(m[3]) and m[13] is int and m[13] >= 0 and m[13] < 256 and _s(m[18], 24)): return false
			if not (_n(m[4], -far, far) and _n(m[5], -300, 2000) and _n(m[6], -far, far) and _n(m[11], -95, 95) and _n(m[12], -1.3, 1.3) and _n(m[14], -far, far) and _n(m[15], -300, 2000) and _n(m[16], -far, far) and _n(m[17], -7, 7)): return false
			return range(7, 11).all(func(i: int) -> bool: return _n(m[i], -1.01, 1.01)) and absf(Quaternion(float(m[7]), float(m[8]), float(m[9]), float(m[10])).length() - 1) < .05
		LAYOUT: return m.size() == 4 and _id(m[1]) and _n(m[2], 0, 1e9) and m[3] is Array and m[3].size() <= 96 and m[3].all(piece)
		FIRE: return m.size() == 6 and _s(m[1], 64) and _n(m[2], 0, 1) and _n(m[3], 0, 2000) and _n(m[4], 0, 1e9) and _id(m[5])
		GIVE: return m.size() == 5 and _id(m[1]) and _id(m[2]) and _n(m[3], 0, 1e9) and gift(m[4])
		TOOK: return m.size() == 5 and _id(m[1]) and _id(m[2]) and _n(m[3], 0, 1e9) and _n(m[4], 0, 1)
		SKY: return m.size() == 4 and _n(m[1], 0, 1e6) and _n(m[2], 0, 1440) and _n(m[3], 0, 100)
		SLEEP: return m.size() == 2 and _n(m[1], 1, 1470)
		BYE: return m.size() == 2 and _s(m[1], 24)
	return false

func _ready() -> void: process_mode = Node.PROCESS_MODE_ALWAYS
func live() -> bool: return phase == "open" or phase == "joined"
func near() -> Array: return mates.values().filter(func(m: Dictionary) -> bool: return not m.b.is_empty())

## Opens the camp to whoever is on the same network. "" when it is open, else why not.
func open(port := PORT) -> String:
	if phase: return "Önce buradan ayrıl"
	_shut(); var p := ENetMultiplayerPeer.new(); if p.create_server(port, MOST - 1) != OK: return "Kamp açılamadı · ağ kapalı olabilir"
	_begin(p, true); phase = "open"; first = uid; beacon = PacketPeerUDP.new(); beacon.set_broadcast_enabled(true); _beat = 0; changed.emit(); return ""
## Sets out for a camp: a code, or the address itself.
func join(text: String, port := PORT) -> String:
	if phase: return "Önce buradan ayrıl"
	var to := address(text) if text != "127.0.0.1" else text; if to == "": return "Kod okunamadı"
	var p := ENetMultiplayerPeer.new(); if p.create_client(to, port) != OK: return "Yola çıkılamadı · ağ kapalı olabilir"
	_begin(p, false); phase = "joining"; _since = 0; changed.emit(); return ""
func _begin(p: ENetMultiplayerPeer, mine: bool) -> void:
	net = p; host = mine; uid = "%06x" % (randi() & 0xffffff); mates.clear(); ids.clear(); strikes.clear(); _fires.clear(); given.clear(); bed = {}; _rev = 0; _was = 0; _seq = 0; seek(false)
	_news.clear(); net.peer_connected.connect(func(id: int) -> void: _news.append([true, id])); net.peer_disconnected.connect(func(id: int) -> void: _news.append([false, id]))
## Away from the others: their camps and cars go with them, one's own game is as it was.
func leave(why := "") -> void:
	if phase == "": return
	var said := net != null and live() and net.get_connection_status() == MultiplayerPeer.CONNECTION_CONNECTED and net.host != null # nothing to say on a line that has dropped
	if said: _all([BYE, uid], true); net.host.flush()
	phase = ""
	for u: String in mates.keys(): _gone(u)
	for n: int in given.keys(): _back(n)
	if net and said and host: _shut(); _last = net; _last_at = Time.get_ticks_msec() + 500 # the goodbye has to arrive before the line closes, or the others only see it drop
	elif net: net.close()
	net = null; beacon = null; host = false; bed = {}; ids.clear(); late.clear(); _fires.clear()
	if game: game.day.shift = 0; game.camp.mates = []
	if game and _speed >= 0: game.day.speed = _speed
	_speed = -1
	if why: told.emit(why)
	changed.emit()
func _shut() -> void:
	if _last: _last.close(); _last = null
## Listens for camps on the network while the sheet is open.
func seek(on: bool) -> void:
	if not on or phase: ear = null; found.clear(); return
	if ear == null: ear = PacketPeerUDP.new(); if ear.bind(BEACON) != OK: ear = null

func _put(to: int, m: Array, sure: bool) -> void:
	if net == null or net.get_connection_status() != MultiplayerPeer.CONNECTION_CONNECTED or host and not ids.has(to): return
	net.set_target_peer(to); net.set_transfer_mode(MultiplayerPeer.TRANSFER_MODE_RELIABLE if sure else MultiplayerPeer.TRANSFER_MODE_UNRELIABLE); net.put_packet(var_to_bytes(m))
func _all(m: Array, sure: bool, but := 0) -> void:
	if not host: _put(1, m, sure); return
	for id: int in ids: if id != but: _put(id, m, sure)
func _mate(u: String) -> Dictionary:
	if not mates.has(u): mates[u] = {uid = u, peer = 0, car = Cars.FIRST, a = {}, b = {}, flags = 0, hold = "", things = [], rev = -1, seq = -1}; changed.emit()
	return mates[u]
func _came(id: int) -> void: if not host and id == 1: _put(1, [HELLO, VERSION, uid], true)
func _went(id: int) -> void:
	if phase == "": return
	if not host: leave("Bağlantı koptu"); return
	var u: String = ids.get(id, ""); ids.erase(id); strikes.erase(id); late.erase(id); if u == "": return
	_gone(u); _all([BYE, u], true); told.emit("Arkadaşın ayrıldı")
func _strike(from: int) -> void:
	strikes[from] = strikes.get(from, 0) + 1
	if host and strikes[from] > 20 and net: net.disconnect_peer(from)
## A friend is gone: the camp they had set up goes with them, and what was on its way to them comes back.
func _gone(u: String) -> void:
	if not mates.has(u): return
	_lay(mates[u], []); mates.erase(u)
	for n: int in given.keys(): if given[n].to == u: _back(n)
	changed.emit()

## By the clock on the wall, not the game's: the network keeps its own time whatever the frame rate is.
func _process(_dt: float) -> void:
	var clock := Time.get_ticks_msec() / 1000.0; var dt := clampf(clock - now, 0, .5) if now > 0 else 0.0; now = clock
	if ear: _hear()
	if _last:
		_last.poll()
		if Time.get_ticks_msec() > _last_at: _shut()
	if net == null: return
	net.poll(); var news := _news; _news = [] # who came and went is handled after the read, never inside it: leaving closes the line
	while net and net.get_available_packet_count() > 0: var from := net.get_packet_peer(); _got(from, net.get_packet())
	for e: Array in news:
		if net == null: return
		if e[0]: _came(e[1])
		else: _went(e[1])
	if net == null: return
	if phase == "joining":
		_since += dt; if _since > patience or net.get_connection_status() == MultiplayerPeer.CONNECTION_DISCONNECTED: leave("Kamp bulunamadı · aynı ağda mısınız?")
		return
	if not live() or game == null: return
	_tick += dt; if _tick >= 1 / RATE: _tick = 0; _all(_state(), false)
	_slow += dt
	if _slow >= .5:
		_slow = 0; _look(); _rise(); _rest()
		if bed and game.place().distance_to(bed.at) > 3: bed = {} # up again: the night waits
		for n: int in given.keys(): if now - given[n].at > 4: _back(n)
		for id: int in late.keys(): if now > late[id]: late.erase(id); net.disconnect_peer(id)
	if host: _beat -= dt
	if host and _beat <= 0: _beat = 1; _call(); _all([SKY, game.day.day + game.day.shift, game.day.minutes, game.day.speed], false)
	_people()

## The host's call over the network, once a second: the game's name, the car and how many are there.
func _call() -> void:
	var word := ("WLDT%d %s %d" % [VERSION, game.truck.id, mates.size() + 1]).to_utf8_buffer(); var to := {"255.255.255.255": true, "127.0.0.1": true}
	for n: Array in nets(): to[n[1].substr(0, n[1].rfind(".")) + ".255"] = true
	for a: String in to: beacon.set_dest_address(a, BEACON); beacon.put_packet(word)
func _hear() -> void:
	var n := found.size()
	while ear.get_available_packet_count() > 0:
		var w := ear.get_packet().get_string_from_utf8().split(" "); var ip := ear.get_packet_ip()
		if w.size() == 3 and w[0] == "WLDT%d" % VERSION and Cars.has(w[1]) and w[2].is_valid_int() and (code(ip) or ip == "127.0.0.1"): found[ip] = {car = w[1], n = clampi(int(w[2]), 1, MOST), at = now, code = code(ip)}
	for ip: String in found.keys(): if now - found[ip].at > 4: found.erase(ip)
	if found.size() != n: changed.emit()

## Where one is, a dozen times a second.
func _state() -> Array:
	var t := game.truck.global_transform; var q := t.basis.orthonormalized().get_rotation_quaternion(); var w: Walker = game.walker; var c := game.camp; _seq += 1
	# Sitting or lying, the eye rests in one place while the feet stay where they stood: the place told is the eye's,
	# and the body keeps the way it first faced, however one looks about.
	var on := w != null and w.seat != Vector3.INF
	if not on: _body = NAN
	elif (is_nan(_body) or w.seat.distance_to(_sat) > .05) and is_nan(c.face): _body = game.yaw; _sat = w.seat
	var p := w.seat if on else w.global_position if w else t.origin; var way := _body if on and not is_nan(_body) else game.yaw
	var f := (FOOT if w else 0) | (LAMPS if game.lamps_on() else 0) | (TRUNK if c.trunk_open else 0) | (ROOF if c.pitched else 0) | (SAT if on and not c.lying else 0) | (LAIN if on and c.lying else 0) | (BED if bed else 0) | (RUNS if game.phase == "RUNNING" else 0)
	return [STATE, uid, _seq, game.truck.id, t.origin.x, t.origin.y, t.origin.z, q.x, q.y, q.z, q.w, clampf(game.truck.speed, -95, 95), clampf((game.truck.angle[0] + game.truck.angle[1]) * .5, -1.3, 1.3), f, p.x, p.y, p.z, wrapf(way, -PI, PI), String(c.hand.get("id", "")).left(24)]
## What the camp knows of the others, for its marks: who stands where, and whether their hands are free.
func _people() -> void:
	var out := []
	for m: Dictionary in near(): var s := pose(m); out.append({uid = m.uid, at = s.foot - Vector3(0, 1.4 if s.flags & SAT else 1.25 if s.flags & LAIN else 0.0, 0), foot = s.flags & FOOT != 0, hold = m.hold, car = m.car})
	game.camp.mates = out
## A friend as they are to be drawn now: between the last two things heard, a little way on when the next is late.
func pose(m: Dictionary) -> Dictionary:
	var b: Dictionary = m.b; var a: Dictionary = m.a if m.a else b; var k := clampf((now - b.t) / maxf(b.t - a.t, .02), 0, 1.5) if m.a else 1.0
	return {at = Transform3D(Basis(a.q.slerp(b.q, minf(k, 1))), a.p.lerp(b.p, k)), foot = a.foot.lerp(b.foot, k), yaw = lerp_angle(a.yaw, b.yaw, minf(k, 1)), speed = b.speed, steer = lerpf(a.steer, b.steer, minf(k, 1)), flags = m.flags, moving = a.foot.distance_to(b.foot) > .01}

func _got(from: int, raw: PackedByteArray) -> void:
	var m: Variant = bytes_to_var(raw) if raw.size() >= 8 and raw.size() <= 24000 and raw.decode_u32(0) & 0xffff == TYPE_ARRAY else null # anything that is not a list is not even opened
	if not sane(m): _strike(from); return
	var who: String = ids.get(from, "")
	if host:
		if m[0] == HELLO: _hello(from, m); return
		var by: String = m[5] if m[0] == FIRE else m[1] if m[0] in [STATE, LAYOUT, GIVE, TOOK, BYE] else ""
		if who == "" or by != who: _strike(from); return
	elif from != 1 or m[0] == HELLO: return
	match m[0]:
		WELCOME: _welcome(m)
		STATE:
			if m[1] != uid: _heard(m)
			if host: _all(m, false, from)
		LAYOUT:
			if m[1] != uid: var e := _mate(m[1]); if m[2] > e.rev: e.rev = m[2]; _lay(e, m[3])
			if host: _all(m, true, from)
		FIRE:
			_burn(m[1], m[2] > 0, m[3], m[4], m[5])
			if host: _all(m, true, from)
		GIVE, TOOK:
			if m[2] == uid: _handed(m)
			elif host and mates.has(m[2]): _put(mates[m[2]].peer, m, true)
		SKY: _sky(m[1], m[2], m[3], false)
		SLEEP: _night(m[1])
		BYE:
			if host: net.disconnect_peer(from); _went(from)
			elif m[1] == first or m[1] == "kapandı": leave("Kamp kapandı")
			elif m[1] == "sürüm": leave("Sürümler farklı · ikiniz de son sürümü kurun")
			elif m[1] == "dolu": leave("Kamp dolu")
			elif mates.has(m[1]): _gone(m[1]); told.emit("Arkadaşın ayrıldı")

func _hello(from: int, m: Array) -> void:
	if m[1] != VERSION or mates.has(m[2]) or m[2] == uid: _put_raw(from, [BYE, "sürüm" if m[1] != VERSION else "dolu"]); late[from] = now + 1; return
	ids[from] = m[2]; _mate(m[2]).peer = from; var d := game.day
	_put(from, [WELCOME, VERSION, uid, d.day + d.shift, d.minutes, d.speed, _fires.keys().filter(func(k: String) -> bool: return _fires[k].lit or _fires[k].fuel > 0).slice(0, 400).map(func(k: String) -> Array: return [k, int(_fires[k].lit), _fires[k].fuel, _fires[k].rev])], true)
	_put(from, [LAYOUT, uid, _rev, _layout()], true)
	for e: Dictionary in mates.values(): if e.uid != m[2] and e.rev >= 0: _put(from, [LAYOUT, e.uid, e.rev, e.things.map(func(s: Dictionary) -> Array: return s.told)], true)
	told.emit("Arkadaşın geldi"); changed.emit()
func _put_raw(to: int, m: Array) -> void: net.set_target_peer(to); net.set_transfer_mode(MultiplayerPeer.TRANSFER_MODE_RELIABLE); net.put_packet(var_to_bytes(m)) ## to one who is not in the book yet
func _welcome(m: Array) -> void:
	if phase != "joining": return
	if m[1] != VERSION: leave("Sürümler farklı · ikiniz de son sürümü kurun"); return
	phase = "joined"; first = m[2]; _mate(first).peer = 1; _look(true); _sky(m[3], m[4], m[5], true)
	var known := {}
	for f: Array in m[6]: _burn(f[0], f[1] > 0, f[2], f[3], first); known[f[0]] = true
	# What burns here and not there is told in turn: nobody's wood is lost by meeting.
	for k: String in _fires:
		var f: Dictionary = _fires[k]
		if (f.lit or f.fuel > 0) and not known.has(k): f.rev += 1; f.by = uid; _all([FIRE, k, int(f.lit), f.fuel, f.rev, uid], true)
	_all([LAYOUT, uid, _rev, _layout()], true); told.emit("Kamptasın"); changed.emit()
func _heard(m: Array) -> void:
	var e := _mate(m[1]); if m[2] <= e.seq: return
	e.seq = m[2]; e.car = m[3]; e.flags = m[13]; e.hold = m[18]; e.a = e.b
	e.b = {t = now, p = Vector3(m[4], m[5], m[6]), q = Quaternion(float(m[7]), float(m[8]), float(m[9]), float(m[10])).normalized(), speed = float(m[11]), steer = float(m[12]), foot = Vector3(m[14], m[15], m[16]), yaw = float(m[17])}
	if e.a and e.a.p.distance_to(e.b.p) > 30: e.a = {} # brought back to the road or home: no sliding across the valley

## The same sky for all: the hour of whoever opened the camp, and that day's weather. One's own calendar stays.
func _sky(day_: float, minutes: float, speed: float, at_once: bool) -> void:
	var d := game.day; var gap := fposmod(minutes - d.minutes, 1440.0)
	if not at_once and gap > 720: gap -= 1440
	if at_once or absf(gap) > .02:
		d.minutes += gap
		if d.minutes >= 1440: d.minutes -= 1440; d.day += 1
		elif d.minutes < 0: d.minutes += 1440; d.day -= 1
	d.shift = int(day_) - d.day
	if _speed < 0: _speed = d.speed
	d.speed = speed

## Every fire is everybody's. A fire of the valley is known by its place; one somebody built, by whose it is.
func key(f: Dictionary) -> String: return f.net if f.has("net") else f.id if f.fixed and f.id != "camp-fire" else uid + ":" + f.id
## Looks the fires over: one that was lit, put out or fed here is told to the others.
func _look(quiet := false) -> void:
	for f: Dictionary in game.camp.fires:
		var k := key(f); var was: Dictionary = _fires.get(k, {})
		if was.is_empty(): _fires[k] = {lit = f.lit, fuel = f.fuel, rev = 0, by = ""}; continue
		if was.has("wait"): f.lit = was.lit; f.fuel = was.fuel; was.erase("wait"); game.camp.changed += 1; continue # heard of before it stood here
		var news: bool = f.lit != was.lit or f.fuel > was.fuel + 1
		was.lit = f.lit; was.fuel = f.fuel
		if news and not quiet: was.rev += 1; was.by = uid; _all([FIRE, k, int(f.lit), f.fuel, was.rev, uid], true)
## Two who touch a fire at once: the later change holds; of two at the same moment, the camp's opener's, else the greater name's.
func _rank(by: String) -> String: return "~" if by == first else by
func _burn(k: String, lit: bool, fuel: float, rev: int, by: String) -> void:
	var was: Dictionary = _fires.get(k, {}); if was and (rev < was.rev or rev == was.rev and _rank(by) <= _rank(was.by)): return
	_fires[k] = {lit = lit, fuel = fuel, rev = rev, by = by}
	for f: Dictionary in game.camp.fires: if key(f) == k: f.lit = lit; f.fuel = fuel; game.camp.changed += 1; return
	_fires[k].wait = true

## One's own camp as it is told: the gear set out, the camp's own pieces, the fires and tents one built.
func _layout() -> Array:
	var c := game.camp; var out := []; var roles := []; var all: Array = c.things.placed.filter(func(s: Dictionary) -> bool: return not s.has("guest") and (s.has("own") or c.kit.has(s)))
	roles.resize(all.size()); roles.fill("")
	for f: Dictionary in c.fires + c.tents:
		var fire := f.has("fuel"); if f.has("guest") or not f.has("site") or f.id == "shelter" or f.fixed and not (f.id == "camp-fire" or f.has("own")): continue
		var i := _at(all, f.site); if i < 0: i = all.size(); all.append(f.site); roles.append("")
		roles[i] = ("fire:" if fire else "tent:") + f.id
	for i in mini(all.size(), 96):
		var s: Dictionary = all[i]; var e := [s.id, snappedf(s.x, .01), snappedf(s.y, .01), snappedf(s.z, .01), snappedf(s.yaw, .001), s.w, s.h, s.d, (1 if s.get("lit", false) else 0) | (2 if s.has("own") or s.id in Outfit.SOLID else 0), roles[i]]
		if piece(e): out.append(e)
	return out
func _at(l: Array, s: Dictionary) -> int:
	for i in l.size(): if is_same(l[i], s): return i
	return -1
func _rise() -> void:
	var l := _layout(); var h := hash(l); if h == _was: return
	_was = h; _rev += 1; _all([LAYOUT, uid, _rev, l], true)
## A friend's camp stands here as they told it. What has not changed is not touched: somebody may be sitting on it.
func _lay(e: Dictionary, items: Array) -> void:
	var c := game.camp; var keep := []; var old: Array = e.things
	for it: Array in items:
		var i := old.find_custom(func(s: Dictionary) -> bool: return s.told.slice(0, 8) == it.slice(0, 8) and s.told[9] == it[9])
		if i < 0: keep.append(_stand(e.uid, it)); continue
		var s: Dictionary = old[i]; var lit: bool = it[8] & 1 == 1; old.remove_at(i); keep.append(s); s.told = it
		if s.lit != lit: s.lit = lit; c.things.redraw(s)
	for s: Dictionary in old:
		if is_same(c.seated, s) and game.walker: game.walker.seat = Vector3.INF
		c.kit.erase(s); c.things.take(s); c.fires.assign(c.fires.filter(func(f: Dictionary) -> bool: return not is_same(f.site, s))); c.tents.assign(c.tents.filter(func(t: Dictionary) -> bool: return not is_same(t.get("site"), s)))
	e.things = keep; c.laid += 1; c.changed += 1
func _stand(u: String, it: Array) -> Dictionary:
	var c := game.camp; var s := {id = it[0], x = float(it[1]), y = float(it[2]), z = float(it[3]), yaw = float(it[4]), w = float(it[5]), h = float(it[6]), d = float(it[7]), tint = [1.0, 1.0, 1.0], lit = it[8] & 1 == 1, guest = u, told = it}
	c.things.put(s, it[8] & 2 == 2); var role: String = it[9]; var k := u + ":" + role.substr(5)
	if Outfit.KIT.has(s.id): c.kit.append(s)
	if role.begins_with("tent:"): c.tents.append({id = k, x = s.x, y = s.y, z = s.z, yaw = s.yaw, fixed = true, site = s, guest = u})
	if not role.begins_with("fire:"): return s
	if not _fires.has(k): _fires[k] = {lit = false, fuel = 0.0, rev = 0, by = ""}
	var was: Dictionary = _fires[k]; was.erase("wait"); c.fires.append({id = k, net = k, x = s.x, y = s.y, z = s.z, yaw = s.yaw, lit = was.lit, fuel = was.fuel, fixed = true, site = s, guest = u}); return s

## Hands to a friend what is in the hand. They take it if their hands are free; else it is back in a moment.
func give(to: String) -> String:
	var c := game.camp; var h := c.hand; var m: Dictionary = mates.get(to, {}); if m.is_empty() or h.is_empty(): return ""
	var what: Array = ["gear", h.id, 0] if Outfit.KIT.has(h.id) else ["armful", h.of, int(h.n)] if h.id == "armful" else ["serve", h.of, 0] if Kitchen.SERVE.has(h.id) else []
	if not gift(what): return "Bu elden ele verilmez"
	if m.hold: return "Arkadaşının eli dolu"
	_nonce += 1; given[_nonce] = {hand = h, to = to, at = now}; c.hand = {}; c.setting = {}; c.sip = {}; c.gaze = NAN; c.changed += 1; c.sounds.append("glance")
	var word := [GIVE, uid, to, _nonce, what]
	if host: _put(m.peer, word, true)
	else: _put(1, word, true)
	return ""
func _back(n: int) -> void:
	var g: Dictionary = given[n]; given.erase(n); var c := game.camp
	if c.hand.is_empty(): c.hand = g.hand; c.changed += 1; return
	if g.hand.id == "armful": c.bag.add(g.hand.of, g.hand.n) # the hands were filled meanwhile: nothing is lost
	elif Outfit.KIT.has(g.hand.id): c._put_away(Outfit.KIT[g.hand.id][0])
func _handed(m: Array) -> void:
	var c := game.camp
	if m[0] == TOOK:
		if not given.has(m[3]) or given[m[3]].to != m[1]: return
		if m[4] > 0: given.erase(m[3]); told.emit("Arkadaşın aldı")
		else: _back(m[3]); told.emit("Arkadaşının eli dolu")
		return
	var ok: bool = c.hand.is_empty() and mates.has(m[1]); var it: Array = m[4]
	if ok:
		match it[0]:
			"gear": var k: Array = Outfit.KIT[it[1]]; c.hand = {id = it[1], w = k[2], h = k[3], d = k[4], yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false, wet = 0.0, turn = 0.0}
			"armful": c._arm(it[1], it[2])
			"serve": c.hand = Kitchen.cup(it[1])
		c.changed += 1; c.sounds.append("glance"); told.emit("Arkadaşın sana bir şey verdi")
	var word := [TOOK, uid, m[1], m[3], int(ok)]
	if host and mates.has(m[1]): _put(mates[m[1]].peer, word, true)
	elif not host: _put(1, word, true)

## Lying down to sleep while others are about: the night passes when all have lain down, for as long as whoever
## opened the camp asked. True when one has to wait for the others.
func lie(tent: Dictionary, until: float, hours: float) -> bool:
	if not live() or mates.is_empty(): return false
	bed = {tent = tent, until = until, hours = hours, at = game.place()}; _rest(); return true
func _rest() -> void:
	if not host or bed.is_empty() or mates.values().any(func(m: Dictionary) -> bool: return m.flags & BED == 0): return
	var gone: float = bed.hours * 60 if bed.hours > 0 else bed.until * 60 - game.day.minutes
	if gone <= 15: gone += 1440
	_all([SLEEP, gone], true); _night(gone)
func _night(gone: float) -> void:
	if bed.is_empty(): return
	var t: Dictionary = bed.tent; bed = {}; slept.emit(t, gone / 60)
