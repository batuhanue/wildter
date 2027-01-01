extends Node3D
## Adım 2 · The Akdağ road follows the sky whether anybody has a job there or not: snow after a fall, rocks after a
## storm, open otherwise. A pure function of the clock, so the same day is the same road in every game and after every load.
## godot --headless --path godot --fixed-fps 60 res://tests/weather_road_test.tscn
var checks := 0; var failures := 0; var g: Game
const P := Freight.Peak
func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok: failures += 1; push_error(label)
func at(t: float) -> int: return P.left(floori(t / 1440) + 1, fposmod(t, 1440))
## The first quarter hour from a day on at which the pass is in a state: [day, minutes].
func when(state: int, from: int) -> Array:
	for q in range((from - 1) * 96, 96 * 120):
		if P.left(q / 96 + 1, q % 96 * 15.0) == state: return [q / 96 + 1, q % 96 * 15.0]
	return []
func clock(w: Array) -> void: g.day.day = w[0]; g.day.minutes = w[1]; g.freight.today = w[0]; g.freight.minutes = w[1]; g.freight.survey()
## Puts the player by the snow pile, or far from the whole pass.
func away(far: bool) -> void:
	var n: int = g.freight.peak.blocks[P.SNOW]; var q := Route.net().p[n] + (Vector2(400, 0) if far else Vector2(30, 0)); var to := Vector3(q.x, World.height(q.x, q.y) + 1, q.y)
	if g.walker: g.walker.global_position = to
	else: g.truck.global_position = to

func _ready() -> void:
	if FileAccess.file_exists(SaveGame.FILE): get_tree().quit(2); return
	Prefs.file = ConfigFile.new(); var main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; var chart: BigMap
	for node in main.find_children("*", "", true, false):
		if node is Menu: node.close()
		if node is BigMap: chart = node
	g.fresh = false; g.day.speed = 0; var f := g.freight; var p := f.peak
	# 1 · The rule, spell by spell.
	var light := 0; var hard := 0; var ok := true; var first := true
	for n in 240:
		var s := Weather.spell(n); if s.is_empty(): continue
		var storm: bool = s[2] > P.HARD; hard += int(storm); light += int(not storm)
		var before := at(s[0] + P.LAG - 1); var after := at(s[0] + P.LAG + 1); var lying := at(s[1] + 60)
		ok = ok and after >= (P.ROCK if storm else P.SNOW) and after >= before and lying == after
		if storm: ok = ok and at(s[1] + P.ROCKED - 1) == P.ROCK
		if first and not storm and Weather.spell(n - 1).is_empty() and Weather.spell(n - 2).is_empty() and Weather.spell(n + 1).is_empty():
			first = false
			check(at(s[0] + P.LAG - 1) == P.CLEAR and at(s[0] + P.LAG + 1) == P.SNOW, "the road shuts twenty-five minutes into a fall")
			check(at(s[1] + P.SNOWED - 1) == P.SNOW and at(s[1] + P.SNOWED + 1) == P.CLEAR, "the snow lies ten hours after the fall, then the road is open")
	check(ok and light > 20 and hard > 5, "every spell shuts the road: snow for rain, rock for a storm (%d falls, %d storms)" % [light, hard])
	check(not first, "a lone light fall was found to measure")
	# 2 · A pure function of the clock, and a road that is open about half of the time.
	var share := [0, 0, 0]; var same := true
	for q in range(0, 60 * 144): var t := q * 10.0; var state := at(t); share[state] += 1; same = same and state == P.left(q / 144 + 1, q % 144 * 10.0)
	var total := float(share[0] + share[1] + share[2]); print("Akdağ · açık %%%d · kar %%%d · kaya %%%d" % [roundi(share[0] / total * 100), roundi(share[1] / total * 100), roundi(share[2] / total * 100)])
	check(same, "the same hour is the same road")
	check(share[0] / total > .3 and share[0] / total < .75 and share[1] / total > .12 and share[2] / total > .04, "open about half the time, snow and rock both common enough to be met")
	# 3 · When it turns, and what the board says of it.
	var turns := true; var words := true
	for d in range(1, 30): for m in [0.0, 370.0, 735.0, 1100.0]:
		var now_ := P.left(d, m); var t := P.turn(d, m); var w := P.outlook(d, m); words = words and w.length() > 12
		if t.is_empty(): continue
		var then: float = (d - 1) * 1440 + m + t[1]; turns = turns and t[0] != now_ and at(then) == t[0] and at(then - 10) == now_ and t[1] > 0 and t[1] <= 2880
	check(turns, "the next turn is where the road really changes")
	check(words, "the board always has a word on the days ahead")
	var snow := when(P.SNOW, 2); var rock := when(P.ROCK, 2); var clear := when(P.CLEAR, 2)
	check(P.outlook(snow[0], snow[1]).contains("Kar") or P.outlook(snow[0], snow[1]).contains("kaya") or P.outlook(snow[0], snow[1]).contains("sağanak"), "under snow the board says when it lifts or what follows: " + P.outlook(snow[0], snow[1]))
	check(P.outlook(rock[0], rock[1]).contains("temizlenir") or P.outlook(rock[0], rock[1]).contains("Yol"), "under rock the board says when the road is cleared: " + P.outlook(rock[0], rock[1]))
	# 4 · Shut with no job taken: the road, the slide on it, the way round.
	check(f.active.is_empty() and p.day == 0, "nobody has a job on the pass")
	away(true); clock(snow); g.trade._slide()
	check(p.now == P.SNOW and p.blocked() == p.blocks[P.SNOW] and g.trade.slide != null and g.trade.slide_node == p.blocked(), "snow lies on the road with no job taken")
	var pile: Vector3 = g.trade.slide.global_position; check(Vector2(pile.x, pile.z).distance_to(Route.net().p[p.blocked()]) < 6, "the pile stands where the road is shut")
	check(f.northern_block() == (f.north.blocked() if f.north.blocked() >= 0 else p.blocked()), "the unbuilt Karadere bridge comes first")
	var phase := f.north.phase; f.north.phase = Freight.North.SUPPLY
	check(f.north.open() and f.northern_block() == p.blocked(), "with the bridge open the way north goes round the snow")
	check(g.radio_says().contains("Akdağ’da kar"), "the radio speaks of the snow: " + g.radio_says())
	check(chart.list().any(func(r: Array) -> bool: return r[0] == "town" and str(r[3]).begins_with("Akdağ · ")), "the map marks the shut road")
	f.north.phase = Freight.North.DORMANT
	check(not g.radio_says().contains("Akdağ") and not chart.list().any(func(r: Array) -> bool: return r.size() > 3 and str(r[3]).begins_with("Akdağ · ")), "before the north is reached nobody has heard of it")
	f.north.phase = Freight.North.SUPPLY
	# 5 · Nothing falls or melts before one's eyes.
	away(false); clock(rock); g.trade._slide()
	check(g.place().distance_to(g.trade.slide.global_position) < 90 and p.now == P.ROCK and g.trade.slide_node == p.blocks[P.SNOW], "by the pile the road does not change")
	away(true); g.trade._slide()
	check(g.trade.slide_node == p.blocks[P.ROCK] and g.trade.slide != null, "once the player is away the rocks are there")
	clock(clear); g.trade._slide(); check(p.now == P.CLEAR and p.blocked() < 0 and g.trade.slide == null and f.northern_block() < 0, "an open sky clears the road")
	check(not g.radio_says().contains("Akdağ"), "and the radio has nothing to say of it")
	# 6 · A save does not keep the road: the clock does.
	clock(snow); SaveGame.store(g); clock(clear); check(p.now == P.CLEAR, "another hour, another road")
	check(SaveGame.load_into(g) and g.freight.peak.now == P.SNOW and g.freight.peak.met == P.CLEAR and g.freight.peak.day == 0, "loaded at the hour of the snow the road is shut again, and no job was made of it")
	f.north.phase = phase
	print("%d kontrol, %d hata" % [checks, failures]); get_tree().quit(1 if failures else 0)
