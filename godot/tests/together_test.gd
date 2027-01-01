extends Node
## Camping together (K8): friends on one network in the same valley. The rules by themselves (codes, packets that
## are dropped unread), then the game as the one who opened the camp against a friend played by this script, then
## as the one who joins, and at last two whole games that find each other on this machine.
## godot --headless --path godot --fixed-fps 60 res://tests/together_test.tscn
const T := preload("res://scripts/together.gd")
var bad := 0; var n := 0; var g: Game; var main: Node3D; var c: Camp; var sheet: Sheet; var t: Together; var said: Array[String] = []
var ghost: ENetMultiplayerPeer; var inbox := []; var peer := 1; var gid := "a1b2c3"; var seq := 0
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func boot() -> void:
	main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; t = g.together; await wait(5); sheet = main.find_children("*", "Sheet", true, false)[0]
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	g.said.connect(func(s: String, _sec: float) -> void: said.append(s))
func pump() -> void:
	if ghost == null or ghost.get_connection_status() == MultiplayerPeer.CONNECTION_DISCONNECTED: return
	ghost.poll()
	while ghost.get_available_packet_count() > 0: peer = ghost.get_packet_peer(); inbox.append(bytes_to_var(ghost.get_packet()))
## Waits by the clock on the wall: the network does not run faster because the frames do.
func until(cond: Callable, secs := 8.0) -> bool:
	var end := Time.get_ticks_msec() + int(secs * 1000)
	while Time.get_ticks_msec() < end:
		pump()
		if cond.call(): return true
		await get_tree().process_frame
	return false
func send(m: Array, sure := true) -> void: ghost.set_target_peer(peer); ghost.set_transfer_mode(MultiplayerPeer.TRANSFER_MODE_RELIABLE if sure else MultiplayerPeer.TRANSFER_MODE_UNRELIABLE); ghost.put_packet(var_to_bytes(m))
func raw(b: PackedByteArray) -> void: ghost.set_target_peer(peer); ghost.set_transfer_mode(MultiplayerPeer.TRANSFER_MODE_RELIABLE); ghost.put_packet(b)
func got(kind: int) -> Array: return inbox.filter(func(m: Variant) -> bool: return m is Array and m.size() > 1 and m[0] == kind)
func state(uid: String, p: Vector3, flags := 0, hold := "", car := "12") -> Array: seq += 1; return [T.STATE, uid, seq, car, p.x, p.y, p.z, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, flags, p.x, p.y, p.z + 3.2, 0.0, hold]
func on_ground(x: float, z: float) -> Vector3: return Vector3(x, World.height(x, z), z)
func item(id: String, p: Vector3, size: Vector3, bits := 0, role := "") -> Array: return [id, snappedf(p.x, .01), snappedf(p.y, .01), snappedf(p.z, .01), 0.0, size.x, size.y, size.z, bits, role]
func kit(id: String) -> Vector3: var k: Array = Outfit.KIT[id]; return Vector3(k[2], k[3], k[4])
func theirs(id := "") -> Array: return c.things.placed.filter(func(s: Dictionary) -> bool: return s.has("guest") and (id == "" or s.id == id))
func look(p: Vector3) -> void: var e := g.walker.eye(); g.yaw = atan2(p.x - e.x, p.z - e.z); g.pitch = atan2(p.y - e.y, Vector2(p.x - e.x, p.z - e.z).length()); g._aim()
func lights() -> int: return main.find_children("*", "Light3D", true, false).size()
func connect_ghost(port: int) -> bool:
	ghost = ENetMultiplayerPeer.new(); ghost.create_client("127.0.0.1", port); inbox.clear(); peer = 1
	return await until(func() -> bool: return ghost.get_connection_status() == MultiplayerPeer.CONNECTION_CONNECTED)
func outside() -> String:
	var view: Rect2 = sheet.get_viewport_rect().grow(1); var off: Array = sheet.body.find_children("*", "Control", true, false).filter(func(k: Control) -> bool: return not view.encloses(k.get_global_rect()))
	return "" if off.is_empty() else "%d: %s %s %s" % [off.size(), off[0].get_class(), off[0].get("text"), off[0].get_global_rect()]
func buttons(s: String) -> Array: return sheet.body.find_children("*", "Button", true, false).filter(func(k: Button) -> bool: return k.text == s)
func labels(s: String) -> Array: return sheet.body.find_children("*", "Label", true, false).filter(func(k: Label) -> bool: return k.text.begins_with(s))
func exact(s: String) -> Array: return sheet.body.find_children("*", "Label", true, false).filter(func(k: Label) -> bool: return k.text == s)
func page() -> void: sheet.close(); sheet.page = "ways"; sheet.leaf = 4; sheet.visible = true; sheet.draw_(); await wait(2)
func crowd() -> String:
	var l: Array = sheet.body.find_children("*", "Button", true, false)
	for a: Button in l: for b: Button in l: if a != b and a.get_global_rect().intersects(b.get_global_rect()): return "%s %s x %s %s" % [a.text, a.get_global_rect(), b.text, b.get_global_rect()]
	return ""

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() == 3 and args[0] == "guest": await _guest(int(args[1]), args[2]); return
	DirAccess.remove_absolute(SaveGame.FILE)
	# --- The rules by themselves ---
	check("ev ağı adresi altı haneli koda döner, kod adrese", T.code("192.168.1.37") == "100293" and T.address("100293") == "192.168.1.37" and T.address("1 00293") == "192.168.1.37" and T.pretty("100293") == "1 00293")
	check("10.x ve 172.16–31 adresleri de koda döner", T.address(T.code("10.42.7.9")) == "10.42.7.9" and T.address(T.code("172.20.10.2")) == "172.20.10.2" and T.code("10.42.7.9").length() == 9 and T.code("172.20.10.2").length() == 8)
	check("ev ağı olmayan adresin kodu yok, bozuk kod okunmaz", T.code("8.8.8.8") == "" and T.code("192.168.1") == "" and T.code("192.168.1.300") == "" and T.address("12") == "" and T.address("965536") == "" and T.address("abc") == "" and T.address("165536") == "" and T.address("") == "")
	var hs := T.homes([["rmnet_data0", "10.12.3.4"], ["lo", "127.0.0.1"], ["wlan0", "10.0.0.7"], ["ap0", "192.168.43.1"], ["eth0", "8.8.8.8"]])
	check("kamp kodu Wi-Fi ya da hotspot adresinden çıkar, mobil ağdan çıkmaz", hs.size() == 2 and hs[0][1] == "192.168.43.1" and hs[1][1] == "10.0.0.7" and T.homes([["rmnet0", "10.1.2.3"], ["ccmni1", "192.168.0.9"]]).is_empty())
	check("adres olduğu gibi de yazılabilir", T.address("192.168.43.1") == "192.168.43.1" and T.address(" 192.168.43.1 ") == "192.168.43.1")
	await boot(); var at := g.truck.global_position; var here := on_ground(at.x + 5, at.z + 2); var car := on_ground(at.x + 12, at.z)
	var ok := state(gid, car)
	check("yerinde bir konum paketi geçer", T.sane(ok))
	var wrong := func(i: int, v: Variant) -> bool: var b := ok.duplicate(); b[i] = v; return not T.sane(b)
	check("bozuk konum paketleri geçmez", wrong.call(4, NAN) and wrong.call(4, 99999.0) and wrong.call(3, "tank") and wrong.call(13, 999) and wrong.call(18, "x".repeat(40)) and wrong.call(1, "zzzzzz") and wrong.call(1, "abc") and wrong.call(10, 0.0) and wrong.call(11, 400.0) and wrong.call(5, INF) and not T.sane(ok.slice(0, 18)) and not T.sane("selam") and not T.sane([]) and not T.sane([T.STATE]) and not T.sane([99, 1]) and not T.sane(null))
	var chair := item("camp_chair", on_ground(here.x + 2, here.z + 1), kit("camp_chair"))
	check("kamp eşyası anlatılır; ağaç, gömülü ya da dev eşya anlatılamaz", T.piece(chair) and not T.piece(item("spruce", here, Vector3(2, 9, 2))) and not T.piece(item("camp_chair", here - Vector3(0, 30, 0), kit("camp_chair"))) and not T.piece(item("camp_chair", here, Vector3(40, 1, 1))) and not T.piece(item("camp_chair", here, kit("camp_chair"), 0, "door:1")) and not T.piece(chair.slice(0, 9)))
	var many := []; many.resize(97); many.fill(chair)
	check("bir kamp en çok 96 parça anlatır", T.sane([T.LAYOUT, gid, 1, many.slice(0, 96)]) and not T.sane([T.LAYOUT, gid, 1, many]))
	check("elden ele: eşya, kucak ve fincan geçer; başka şey geçmez", T.gift(["gear", "camp_chair", 0]) and T.gift(["armful", "wood", 6]) and T.gift(["serve", "turk", 0]) and not T.gift(["gear", "spruce", 0]) and not T.gift(["armful", "wood", 7]) and not T.gift(["armful", "gold", 2]) and not T.gift(["serve", "rakı", 0]) and not T.gift(["money", "lira", 500]))
	# --- Alone nothing changes ---
	check("yalnızken birlikte kamp kapalıdır, uyku beklemez", t.phase == "" and not t.live() and not t.lie(c.tents[0], 7, 0) and c.mates.is_empty() and g.day.shift == 0)
	await page()
	check("deftere Birlikte sayfası geldi: kamp aç, kodla katıl", buttons("Birlikte").size() == 1 and buttons("Kampı aç").size() == 1 and buttons("Katıl").size() == 1 and sheet.body.find_children("*", "LineEdit", true, false).size() == 1 and labels("Yakındaki kamplar").size() == 1)
	check("sayfa ekrana sığar, düğmeler üst üste binmez · %s · %s" % [outside(), crowd()], outside() == "" and crowd() == "")
	sheet.close(); check("sayfa kapanınca ağ dinlenmez", t.ear == null)
	check("bozuk kodla yola çıkılmaz", t.join("12") == "Kod okunamadı" and t.phase == "")
	# --- The one who opens the camp ---
	var port := 24871; var lamps := lights(); var saved: int = c.things.snapshot().placed.size()
	check("kamp açılır, ikinci kez açılmaz", t.open(port) == "" and t.phase == "open" and t.host and t.uid.length() == 6 and t.open(port) == "Önce buradan ayrıl" and t.join("100293") == "Önce buradan ayrıl")
	var other := Together.new(); add_child(other); other.seek(true)
	check("açık kamp ağda duyulur: araç ve kişi sayısıyla", await until(func() -> bool: return other.found.size() > 0, 5) and other.found.values()[0].car == g.truck.id and other.found.values()[0].n == 1)
	other.seek(false); other.queue_free()
	check("sürümü farklı olan içeri alınmaz, nedeni söylenir", await connect_ghost(port) and (func() -> bool: send([T.HELLO, T.VERSION + 7, gid]); return true).call() and await until(func() -> bool: return got(T.BYE).size() == 1) and got(T.BYE)[0][1] == "sürüm" and t.mates.is_empty())
	ghost.close(); said.clear()
	check("arkadaş bağlanır: karşılama, saat ve kampın düzeni gelir", await connect_ghost(port) and (func() -> bool: send([T.HELLO, T.VERSION, gid]); return true).call() and await until(func() -> bool: return got(T.WELCOME).size() == 1 and got(T.LAYOUT).size() >= 1) and got(T.WELCOME)[0][2] == t.uid and absf(got(T.WELCOME)[0][4] - g.day.minutes) < 5 and got(T.LAYOUT)[0][1] == t.uid)
	check("geldiği söylenir", t.mates.has(gid) and said.has("Arkadaşın geldi"))
	send(state(gid, car), false); await wait(2); send(state(gid, car + Vector3(.4, 0, 0)), false)
	check("arkadaşın yeri bilinir", await until(func() -> bool: return t.near().size() == 1) and t.pose(t.mates[gid]).at.origin.distance_to(car) < 1.5 and t.mates[gid].car == "12")
	check("kendi aracıyla görünür, modeli okununca çizilir", await until(func() -> bool: return g.friends.shown.has(gid) and g.friends.shown[gid].ready, 20) and g.friends.shown[gid].car.car == "12" and g.friends.shown[gid].car.visible and not g.friends.shown[gid].fig.visible)
	check("arkadaşın aracı vadiye ışık eklemez", lights() == lamps and g.friends.shown[gid].car.lamps.is_empty())
	var chart: BigMap = main.find_children("*", "BigMap", true, false)[0]; var marks: Array = chart.list().filter(func(m: Array) -> bool: return m[0] == "mate")
	check("haritada arkadaşın yeri görünür: adı, ikonu ve rengi var", marks.size() == 1 and Vector2(marks[0][1], marks[0][2]).distance_to(Vector2(car.x, car.z)) < 1.5 and BigMap.NAMED.mate[0] == "Arkadaşın" and BigMap.FILL.has("mate") and Ui.icon(BigMap.PIC.mate, 32) != null)
	send(state("ffffff", car), false); raw(PackedByteArray([1, 2, 3, 4])); send([T.SKY, 1, 100.0, 50.0]); send([T.WELCOME, T.VERSION, gid, 1, 1.0, 1.0, []]); await until(func() -> bool: return t.strikes.get(t.mates[gid].peer, 0) >= 4, 3)
	check("başkası adına konuşan, bozuk ve yetkisiz paketler sayılır, işlenmez", t.mates.size() == 1 and t.strikes.get(t.mates[gid].peer, 0) == 4 and g.day.speed < 40)
	# Their camp stands here.
	var tp := on_ground(here.x + 4, here.z - 2); var fp := on_ground(here.x + 3, here.z + 3); var tent := on_ground(here.x + 7, here.z + 4)
	send([T.LAYOUT, gid, 1, [chair, item("fold_table", tp, kit("fold_table"), 2), item("fire_pit", fp, Vector3(.9, .4, .9), 0, "fire:own1"), item("camp_tent", tent, Vector3(2.1, 1.5, 2.6), 0, "tent:own2")]])
	check("arkadaşın kampı burada da durur: sandalye, masa, ocak, çadır", await until(func() -> bool: return theirs().size() == 4) and c.kit.filter(func(s: Dictionary) -> bool: return s.has("guest")).size() == 2 and c.fires.any(func(f: Dictionary) -> bool: return f.id == gid + ":own1" and not f.lit) and c.tents.any(func(f: Dictionary) -> bool: return f.id == gid + ":own2"))
	var seat: Dictionary = theirs("camp_chair")[0]
	g.stand(on_ground(seat.x + 1.2, seat.z), 0); await wait(6); look(Vector3(seat.x, seat.y + .5, seat.z))
	check("arkadaşın sandalyesine oturulur, ama ele alınmaz", g.aim.get("kind", "") == "seat" and g.aim.e == "Otur" and g.aim.x == "" and g.aim.name.begins_with("Arkadaşının"))
	check("arkadaşın eşyası kayda girmez, toplanamaz, senin sayılmaz", c.things.snapshot().placed.size() == saved and not c.snapshot().camps.any(func(e: Array) -> bool: return String(e[0]).begins_with(gid)) and c.take_up(seat).begins_with("Arkadaşının eşyası") and theirs("camp_chair").size() == 1 and Camping.state(c) == Camping.state(c))
	send([T.LAYOUT, gid, 2, [chair, item("fire_pit", fp, Vector3(.9, .4, .9), 0, "fire:own1"), item("camp_tent", tent, Vector3(2.1, 1.5, 2.6), 0, "tent:own2")]])
	check("masasını toplayınca masa gider, sandalye yerinde kalır", await until(func() -> bool: return theirs().size() == 3) and is_same(theirs("camp_chair")[0], seat) and theirs("fold_table").is_empty())
	send([T.LAYOUT, gid, 3, [item("spruce", here, Vector3(2, 9, 2))]]); await wait(6)
	check("ağaç diken düzen hiç işlenmez", theirs().size() == 3)
	# Every fire is everybody's.
	var key := gid + ":own1"; var theirs_fire: Dictionary = c.fires.filter(func(f: Dictionary) -> bool: return f.id == key)[0]; inbox.clear()
	send([T.FIRE, key, 1, 200.0, 1, gid])
	check("arkadaş ateşini yakar: burada da yanar", await until(func() -> bool: return theirs_fire.lit) and absf(theirs_fire.fuel - 200) < 20)
	await until(func() -> bool: return false, .7); theirs_fire.fuel += 90
	check("sen odun atarsın: arkadaşa haber gider", await until(func() -> bool: return got(T.FIRE).any(func(m: Array) -> bool: return m[1] == key and m[4] == 2 and m[3] > 250 and m[5] == t.uid), 4))
	await until(func() -> bool: return false, .7); theirs_fire.lit = false
	check("sen söndürürsün: arkadaşa haber gider", await until(func() -> bool: return got(T.FIRE).any(func(m: Array) -> bool: return m[1] == key and m[4] == 3 and m[2] == 0), 4))
	send([T.FIRE, key, 1, 50.0, 3, gid]); await until(func() -> bool: return false, .5)
	check("aynı anda dokunulursa kampı açanın dediği olur", not theirs_fire.lit)
	send([T.FIRE, key, 1, 120.0, 4, gid])
	check("sonraki değişiklik geçerlidir", await until(func() -> bool: return theirs_fire.lit) and absf(theirs_fire.fuel - 120) < 20)
	var ring: Dictionary = c.fires.filter(func(f: Dictionary) -> bool: return f.fixed and not f.has("guest"))[0]; await until(func() -> bool: return false, .7); ring.fuel = 180; ring.lit = true
	check("vadinin ocağı herkeste aynı adla bilinir", t.key(ring) == ring.id and await until(func() -> bool: return got(T.FIRE).any(func(m: Array) -> bool: return m[1] == ring.id and m[2] == 1), 4))
	# From hand to hand.
	g.stand(here, 0); await wait(6); var mate := here + Vector3(0, 0, 1.7); inbox.clear()
	var afoot := func(hold := "", more := 0) -> void: var s := state(gid, car, T.FOOT | more, hold); s[14] = mate.x; s[15] = mate.y; s[16] = mate.z; send(s, false)
	afoot.call(); afoot.call()
	check("yürüyen arkadaş figür olarak görünür", await until(func() -> bool: return c.mates.size() == 1 and c.mates[0].foot and g.friends.shown[gid].fig.visible) and g.friends.shown[gid].fig.position.distance_to(mate) < 1.0)
	look(mate + Vector3(0, 1.15, 0))
	check("eli boşken arkadaşa bakınca yalnız adı görünür", g.aim.get("kind", "") == "mate" and g.aim.e == "" and g.aim.name == "Arkadaşın")
	send([T.GIVE, gid, t.uid, 1, ["gear", "camp_chair", 0]])
	check("arkadaş sandalye verir: elindedir, aldığın bildirilir", await until(func() -> bool: return c.hand.get("id", "") == "camp_chair") and await until(func() -> bool: return got(T.TOOK).any(func(m: Array) -> bool: return m[3] == 1 and m[4] == 1)) and said.has("Arkadaşın sana bir şey verdi"))
	send([T.GIVE, gid, t.uid, 2, ["armful", "wood", 4]])
	check("elin doluyken verilen geri döner", await until(func() -> bool: return got(T.TOOK).any(func(m: Array) -> bool: return m[3] == 2 and m[4] == 0)) and c.hand.id == "camp_chair")
	send([T.GIVE, gid, t.uid, 3, ["gear", "spruce", 0]]); await wait(6); look(mate + Vector3(0, 1.15, 0))
	check("elin doluyken arkadaşa bakınca Ver çıkar", g.aim.get("kind", "") == "mate" and g.aim.e == "Ver")
	inbox.clear(); said.clear(); var told := c.use(g.aim)
	check("Ver: eldeki arkadaşa gider", told == "" and c.hand.is_empty() and t.given.size() == 1 and await until(func() -> bool: return got(T.GIVE).any(func(m: Array) -> bool: return m[1] == t.uid and m[2] == gid and m[4] == ["gear", "camp_chair", 0])))
	send([T.TOOK, gid, t.uid, got(T.GIVE)[0][3], 1])
	check("arkadaş alınca iş biter", await until(func() -> bool: return t.given.is_empty()) and said.has("Arkadaşın aldı") and c.hand.is_empty())
	c._arm("wood", 3); inbox.clear(); c.use({kind = "mate", mate = gid}); await until(func() -> bool: return got(T.GIVE).size() == 1); send([T.TOOK, gid, t.uid, got(T.GIVE)[0][3], 0])
	check("arkadaş alamazsa kucak geri gelir", await until(func() -> bool: return c.armful("wood") == 3) and t.given.is_empty() and got(T.GIVE)[0][4] == ["armful", "wood", 3])
	inbox.clear(); c.use({kind = "mate", mate = gid}); for k: int in t.given: t.given[k].at -= 5
	check("cevap gelmezse de eldeki kaybolmaz", await until(func() -> bool: return c.armful("wood") == 3 and t.given.is_empty(), 3))
	afoot.call("camp_chair"); await until(func() -> bool: return c.mates[0].hold == "camp_chair", 3); look(mate + Vector3(0, 1.15, 0))
	check("arkadaşın eli doluyken Ver çıkmaz", g.aim.get("kind", "") == "mate" and g.aim.e == "" and g.aim.name == "Arkadaşın · eli dolu" and c.use({kind = "mate", mate = gid}) == "Arkadaşının eli dolu" and c.armful("wood") == 3)
	c.hand = {id = "pot", w = 1.0, h = 1.0, d = 1.0, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false}; afoot.call(); await until(func() -> bool: return c.mates[0].hold == "", 3)
	check("tencere gibi şeyler elden ele verilmez", c.use({kind = "mate", mate = gid}) == "Bu elden ele verilmez" and c.hand.id == "pot"); c.hand = {}
	# The night passes when all have lain down.
	g.day.minutes = 22 * 60.0; inbox.clear(); said.clear(); sheet.tent = c.tents[0]; sheet.until = 7.0; sheet.hours = 0; sheet.rest(); await wait(3)
	check("arkadaş ayaktayken yatan bekler", not t.bed.is_empty() and not sheet.asleep and said.has("Arkadaşın da yatınca sabah olur") and absf(g.day.minutes - 1320) < 30 and got(T.SLEEP).is_empty())
	afoot.call("", T.BED)
	check("herkes yatınca sabah olur: süre arkadaşa da gider", await until(func() -> bool: return got(T.SLEEP).size() == 1, 5) and got(T.SLEEP)[0][1] > 500 and got(T.SLEEP)[0][1] < 560 and await until(func() -> bool: return not sheet.asleep and absf(g.day.minutes - 420) < 40, 30) and t.bed.is_empty())
	check("gökyüzü saniyede bir arkadaşa söylenir", await until(func() -> bool: return got(T.SKY).size() >= 2, 4) and absf(got(T.SKY)[-1][2] - g.day.minutes) < 6)
	await page(); check("sayfada kimlerin burada olduğu yazar · %s · %s · %s" % [outside(), crowd(), [buttons("Kampı kapat").size(), exact("Arkadaşın").size(), exact("Sen").size(), labels("Ironwood").size()]], buttons("Kampı kapat").size() == 1 and exact("Arkadaşın").size() == 1 and exact("Sen").size() == 1 and labels("Ironwood").size() == 1 and outside() == "" and crowd() == ""); sheet.close()
	# A second friend who only talks nonsense is shown the door.
	var first := ghost; var box := inbox; ghost = null; check("ikinci arkadaş da bağlanır", await connect_ghost(port) and (func() -> bool: send([T.HELLO, T.VERSION, "0dd0dd"]); return true).call() and await until(func() -> bool: return t.mates.size() == 2))
	said.clear(); for k in 24: raw(PackedByteArray([9, 9, 9]))
	check("hep bozuk paket yollayan kamptan çıkarılır", await until(func() -> bool: return t.mates.size() == 1 and said.has("Arkadaşın ayrıldı"), 6))
	ghost.close(); ghost = first; inbox = box; peer = 1
	# They go: their camp goes with them.
	said.clear(); send([T.BYE, gid])
	check("arkadaş ayrılınca kampı da gider", await until(func() -> bool: return t.mates.is_empty() and theirs().is_empty(), 5) and not c.fires.any(func(f: Dictionary) -> bool: return f.has("guest")) and not c.tents.any(func(f: Dictionary) -> bool: return f.has("guest")) and c.mates.is_empty() and said.has("Arkadaşın ayrıldı"))
	await wait(4); check("aracı ve figürü de gider", g.friends.shown.is_empty() and lights() == lamps)
	t.leave(); ghost.close(); check("kamp kapanır, oyun eskisi gibidir", t.phase == "" and t.net == null and not t.live() and c.things.snapshot().placed.size() == saved)
	# --- The one who joins ---
	var port2 := 24872; ghost = ENetMultiplayerPeer.new(); ghost.create_server(port2, 3); inbox.clear(); said.clear()
	var mine := Things.piece("camp_chair", here.x - 2, here.y, here.z - 2, 0, kit("camp_chair")); mine.y = World.height(mine.x, mine.z); c.things.put(mine); c.kit.append(mine); c.laid += 1
	for f: Dictionary in c.fires: f.lit = false; f.fuel = 0.0
	var rings: Array = c.fires.filter(func(f: Dictionary) -> bool: return f.fixed and not f.has("guest") and f.id != "camp-fire"); var a: Dictionary = rings[0]; var b: Dictionary = rings[1]; b.lit = true; b.fuel = 60.0
	g.day.day = 9; g.day.minutes = 600; var pace: float = g.day.speed
	check("koda gidilir: selam yollanır", t.join("127.0.0.1", port2) == "" and t.phase == "joining" and await until(func() -> bool: return got(T.HELLO).size() == 1) and got(T.HELLO)[0][1] == T.VERSION and got(T.HELLO)[0][2] == t.uid)
	send([T.WELCOME, T.VERSION, "beef01", 5, 900.0, 2.0, [[a.id, 1, 150.0, 3]]])
	check("karşılanınca kamptasın", await until(func() -> bool: return t.phase == "joined") and said.has("Kamptasın") and t.first == "beef01")
	check("gökyüzü kampı açanınkidir: saat ileri gider, takvim kalır, hava onun gününün havası", absf(g.day.minutes - 900) < 8 and g.day.day == 9 and g.day.shift == -4 and is_equal_approx(g.day.speed, 2.0))
	check("oradaki ateş burada da yanar", a.lit and absf(a.fuel - 150) < 20)
	check("buradaki ateş ve kendi kampın oraya anlatılır: kimsenin odunu kaybolmaz", await until(func() -> bool: return got(T.FIRE).any(func(m: Array) -> bool: return m[1] == b.id and m[2] == 1 and m[5] == t.uid) and got(T.LAYOUT).any(func(m: Array) -> bool: return m[1] == t.uid and m[3].any(func(e: Array) -> bool: return e[0] == "camp_chair")), 5) and b.lit and not got(T.FIRE).any(func(m: Array) -> bool: return m[1] == a.id))
	check("konumun saniyede birkaç kez gider", await until(func() -> bool: return got(T.STATE).size() >= 3, 3) and got(T.STATE)[-1][1] == t.uid and got(T.STATE)[-1][3] == g.truck.id and T.sane(got(T.STATE)[-1]))
	send([T.SKY, 5, g.day.minutes - .5, 2.0], false); await until(func() -> bool: return false, .3)
	check("saat küçük farklarla düzeltilir, gün değişmez", g.day.day == 9 and g.day.shift == -4)
	send([T.SKY, 6, .2, 2.0], false)
	check("kampı açan gece yarısını geçince burada da gün döner", await until(func() -> bool: return g.day.day == 10, 3) and g.day.shift == -4 and g.day.minutes < 30)
	send([T.SLEEP, 300.0]); await wait(6)
	check("yatmayan uyumaz", not sheet.asleep and g.day.minutes < 60)
	send(state("c0ffee", car), false); send(state("c0ffee", car), false)
	check("üçüncü arkadaş kampı açan üzerinden görünür", await until(func() -> bool: return t.mates.has("c0ffee") and t.near().size() == 1, 3))
	send([T.BYE, "c0ffee"]); check("ayrılınca gider", await until(func() -> bool: return not t.mates.has("c0ffee"), 3) and t.phase == "joined")
	said.clear(); send([T.BYE, "beef01"])
	check("kamp kapanınca kendi gökyüzüne dönülür", await until(func() -> bool: return t.phase == "", 3) and said.has("Kamp kapandı") and g.day.shift == 0 and is_equal_approx(g.day.speed, pace) and t.mates.is_empty())
	ghost.close(); ghost = null; said.clear(); t.patience = 1.0
	check("kimsenin olmadığı yere gidilirse bir süre sonra vazgeçilir", t.join("127.0.0.1", 24879) == "" and await until(func() -> bool: return t.phase == "", 6) and said.any(func(s: String) -> bool: return s.begins_with("Kamp bulunamadı")))
	t.patience = 8.0; c.kit.erase(mine); c.things.take(mine); for f: Dictionary in c.fires: f.lit = false; f.fuel = 0.0
	# --- Two whole games ---
	await _pair(on_ground(at.x + 5, at.z + 2))
	print("birlikte kamp: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)

## The other game of the two: joins, sets a chair out, lights the valley's fire, takes what it is handed, sleeps.
func _guest(port: int, file: String) -> void:
	var out := FileAccess.open(file, FileAccess.WRITE); var note := func(s: String, ok: bool) -> void: out.store_line("%s %s" % ["ok" if ok else "HATA", s]); out.flush()
	await boot(); g.drive("12"); await wait(8); var at := g.truck.global_position; g.reset(Vector3(at.x - 9, 0, at.z - 12), .6); await wait(20); at = g.truck.global_position
	var p := on_ground(at.x + 3, at.z + 1); g.stand(p, 0); await wait(6)
	var s := Things.piece("camp_chair", p.x + 1.5, 0, p.z + 1, 0, kit("camp_chair")); s.y = World.height(s.x, s.z); c.things.put(s); c.kit.append(s); c.laid += 1
	t.join("127.0.0.1", port)
	note.call("katıldı", await until(func() -> bool: return t.phase == "joined", 30))
	note.call("kampı açanı görür", await until(func() -> bool: return t.near().size() == 1 and g.friends.shown.size() == 1, 30) and t.mates.values()[0].car == Cars.FIRST)
	note.call("onun lambası burada durur", await until(func() -> bool: return theirs("oil_lantern").size() == 1, 30))
	var ring: Dictionary = c.fires.filter(func(f: Dictionary) -> bool: return f.fixed and not f.has("guest") and f.id != "camp-fire")[0]; ring.fuel = 200.0; ring.lit = true
	note.call("attığı odun burada da yanar", await until(func() -> bool: return ring.fuel >= 270, 40))
	note.call("verdiği sandalye eldedir", await until(func() -> bool: return c.hand.get("id", "") == "camp_chair", 40))
	note.call("yatar, bekler", t.lie(c.tents[0], 7, 0) and not sheet.asleep)
	note.call("birlikte sabah olur", await until(func() -> bool: return t.bed.is_empty() and not sheet.asleep and absf(g.day.minutes - 420) < 45, 60))
	note.call("kamp kapanınca yalnız kalır", await until(func() -> bool: return t.phase == "" and said.has("Kamp kapandı"), 60) and theirs().is_empty() and g.friends.shown.size() <= 1)
	out.close(); get_tree().quit(0)

func _pair(here: Vector3) -> void:
	var port := 24873; var home := OS.get_environment("HOME"); var dir := home + "/guest"; DirAccess.make_dir_recursive_absolute(dir); var file := dir + "/result.txt"; said.clear()
	var lamp := Things.piece("oil_lantern", here.x + 1, 0, here.z - 1, 0, kit("oil_lantern")); lamp.y = World.height(lamp.x, lamp.z); c.things.put(lamp); c.kit.append(lamp); c.laid += 1; g.stand(here, 0); await wait(4)
	check("iki oyun: kamp açılır", t.open(port) == "")
	OS.set_environment("HOME", dir); var pid := OS.create_process(OS.get_executable_path(), ["--headless", "--log-file", dir + "/log.txt", "--path", ProjectSettings.globalize_path("res://"), "--fixed-fps", "60", "res://tests/together_test.tscn", "--", "guest", str(port), file]); OS.set_environment("HOME", home)
	check("iki oyun: ikincisi kampı bulur ve katılır", await until(func() -> bool: return t.near().size() == 1, 200) and said.has("Arkadaşın geldi"))
	var m: Dictionary = t.mates.values()[0] if t.mates else {uid = "", car = "", flags = 0, hold = ""}
	check("iki oyun: başka bir araçla gelmiştir, aracı çizilir", m.car == "12" and await until(func() -> bool: return g.friends.shown.has(m.uid) and g.friends.shown[m.uid].ready, 30) and g.friends.shown[m.uid].car.car == "12")
	check("iki oyun: sandalyesi burada da durur", await until(func() -> bool: return theirs("camp_chair").size() == 1, 30))
	var ring: Dictionary = c.fires.filter(func(f: Dictionary) -> bool: return f.fixed and not f.has("guest") and f.id != "camp-fire")[0]
	check("iki oyun: onun yaktığı ateş burada da yanar", await until(func() -> bool: return ring.lit and ring.fuel > 150, 40))
	await until(func() -> bool: return false, .7); ring.fuel += 90
	c.hand = {id = "camp_chair", w = .68, h = .94, d = .62, yaw = 0.0, tint = [1.0, 1.0, 1.0], lit = false, wet = 0.0}; said.clear()
	check("iki oyun: sandalye elden ele geçer", await until(func() -> bool: return m.hold == "", 10) and t.give(m.uid) == "" and await until(func() -> bool: return t.given.is_empty() and said.has("Arkadaşın aldı"), 20) and c.hand.is_empty() and await until(func() -> bool: return m.hold == "camp_chair", 10))
	check("iki oyun: arkadaş yatar", await until(func() -> bool: return m.flags & T.BED != 0, 30))
	g.day.minutes = 22 * 60.0; sheet.tent = c.tents[0]; sheet.until = 7.0; sheet.hours = 0; sheet.rest()
	check("iki oyun: ikisi de yatınca sabah olur", await until(func() -> bool: return not sheet.asleep and absf(g.day.minutes - 420) < 45 and t.bed.is_empty(), 40))
	await until(func() -> bool: return false, 2.5); t.leave("Kamp kapandı")
	var done := await until(func() -> bool: return not OS.is_process_running(pid), 90)
	if not done: OS.kill(pid)
	var lines := FileAccess.get_file_as_string(file).strip_edges().split("\n")
	check("iki oyun: ikinci oyun kendiliğinden biter", done)
	check("iki oyun: ikincisinin gördükleri · %s" % " | ".join(lines), lines.size() == 8 and Array(lines).all(func(l: String) -> bool: return l.begins_with("ok ")))
