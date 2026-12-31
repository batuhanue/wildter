extends Node3D
## Run in an isolated profile with --fixed-fps 60.
var failures := 0
var checks := 0

func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures += 1
		push_error(label)

func reload_work(f: Freight) -> Freight:
	var other := Freight.new()
	other.restore(JSON.parse_string(JSON.stringify(f.snapshot())))
	return other

func stop(f: Freight) -> void:
	f.step(7.0, f.goal(), Vector3.ZERO, 1.0, false)

func run_plan(plan: String) -> void:
	var f := Freight.new()
	f.start_crossing(plan)
	check(f.active.is_empty(), "locked")
	f.deliveries = 1
	f.wood_share = "camp"
	f.start_crossing(plan)
	check(f.active.get("crossing", false), "start")
	var c := f.crossing
	var a := Vector3(c.market.x, c.market.y, c.market.z)
	var b := Vector3(c.mill.x, c.mill.y, c.mill.z)
	var short := Route.net().route(a, b)
	var long := Route.net().route(a, b, c.closed_node)
	check(not long.has("cut") and short.length < 200 and long.length > 440, "real detour")
	stop(f)
	f = reload_work(f)
	check(f.logs == c.count() and f.crossing.blocked(1800), "loaded save")
	if plan == "forest":
		f.step(7.0, b, Vector3.ZERO, 1.0, false)
		check(f.crossing.crates == 0 and f.target().id == "nk-fork", "fork required")
		stop(f)
		f = reload_work(f)
		check(f.crossing.passed_fork and f.target().id == c.mill.id, "fork save")
	else:
		stop(f)
		f = reload_work(f)
		check(f.crossing.built and not f.logs and not f.money, "repair retained")
		check(not f.crossing.blocked(1856) and f.crossing.blocked(2600) == (plan == "light"), "mass limit")
		stop(f)
		if plan == "light":
			stop(f)
			check(f.crossing.crates == 2 and f.money == 0, "partial shipment")
			stop(f)
	f.step(.1, f.goal(), Vector3.ZERO, .1, false)
	f = reload_work(f)
	check(not f.active and not f.logs and f.crossing.crates == (2 if plan == "light" else 0), "rollover")
	f.start_crossing(plan)
	stop(f)
	if plan == "forest": stop(f)
	stop(f)
	f = reload_work(f)
	check(f.crossing.complete() and not f.active and f.deliveries == 2, "completed")
	check(f.money == Freight.Crossing.PAY[plan], "payment")
	f.start_crossing(plan)
	check(not f.active, "no duplicate")
	var offer := f._offer(World.t.yards[0], c.mill, 3, false, "log")
	var plain := Freight.job(World.t.yards[0], c.mill, 3, false)
	check(offer.pay - plain.pay == Freight.Crossing.BONUS[plan], "next price")

func _ready() -> void:
	for bridge in World.t.bridges:
		check(World.road_height(bridge.x, bridge.z) >= bridge.y - .001, "bridge deck on reload")
	for plan in Freight.Crossing.PLANS: run_plan(plan)
	print("%d kontrol, %d hata" % [checks, failures])
	get_tree().quit(1 if failures else 0)
