extends Node
## How long the drive from home to each quiet place takes (K4). The test driver takes the truck over the roads and then
## by a way through the land a truck can take (tests/retreat_ways.json: the least steep way from a road, clear of trunks
## and rocks), never faster than 43 km/h. Where it gets stuck its own rescue puts it a little further on: those are
## counted, and the time it stood still is told apart from the time it drove. It is a measurement, not a check, and no
## part of the suite: it drives for several minutes of the game's time. ONLY=<id>[,<id>] for some of the places.
## godot --headless --path godot --fixed-fps 60 res://tests/retreat_drive.tscn -- --bot-manual --quality=low
var main: Node; var bot: Bot; var g: Game
func frames(n: int) -> void:
	for i in n: await get_tree().physics_frame
func _ready() -> void:
	Bot.on = true; Bot.again = false; Prefs.file = ConfigFile.new(); main = load("res://main.tscn").instantiate(); add_child(main); await frames(5)
	for o in main.find_children("*", "", true, false): if o is Bot: bot = o
	g = main.game; g.cinema.clock = 1; g.cinema.skip(); await frames(60); g.story.start("camligol"); g.camp.hangar.own(Cars.FIRST)
	var ways: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tests/retreat_ways.json")); var only := OS.get_environment("ONLY")
	for q in Retreat.list():
		if only != "" and not q.id in only.split(","): continue
		g.reset(Vector3(Game.HOME.truck[0], 0, Game.HOME.truck[1]), Game.HOME.truck[2]); g.go_home(); await frames(20)
		if g.walker: await bot._travel(g.truck.global_position, true, 2.5); g.toggle_seat(); await frames(10)
		var off: Array = ways[q.id].points; var from := Vector3(off[0][0], 0, off[0][1]); var way := Route.net().route(g.place(), from, g.blocked_road(), g.freight.northern_block())
		var path := PackedVector2Array(way.points); var road := path.size(); for p in off: path.append(Vector2(p[0], p[1]))
		bot.destination = Vector3(q.x, q.y, q.z); bot.walking = false; bot.radius = 9.0; bot.path = path; bot.cursor = 1; bot.stuck = 0; bot.failures = 0; bot.last_place = Vector3.INF; bot.best_distance = INF
		var n := 0; var left := -1; var idle := 0; var at := bot.cursor; var top := 0.0; var jumps := 0; var was := g.place(); var gone := 0.0; var still := 0
		while n < 60 * 900:
			await get_tree().physics_frame; n += 1; bot.progress_clock = 0; var p := g.place(); var step := Vector2(p.x - was.x, p.z - was.z).length()
			if step > 12: jumps += 1; print("  takıldı, %.0f. sn: (%.0f, %.0f) → (%.0f, %.0f), zemin %s" % [n / 60.0, was.x, was.z, p.x, p.z, World.KINDS[World.kind(was.x, was.z)]]) # put back by the driver's own rescue
			else: gone += step; still += int(step * 60 < .4)
			was = p; top = maxf(top, absf(g.truck.speed)); if left < 0 and bot.cursor >= road: left = n
			if bot.cursor != at: at = bot.cursor; idle = 0
			else: idle += 1
			if Vector2(p.x - q.x, p.z - q.z).length() < bot.radius or idle > 60 * 120 or g.walker: break
		var there := Vector2(g.place().x - q.x, g.place().z - q.z).length() < bot.radius + 1; bot.destination = Vector3.INF; g.held = {brake = 1.0}; await frames(30)
		print("SURUS %s | %s | vardı %s | süre %.0f sn (%.1f dk) | yolda %.0f sn, arazide %.0f sn | yol %d m + arazi %d m (en dik %.1f°) | gidilen %d m | en hızlı %.0f km/s | duruk %.0f sn, giderken %.0f sn (%.1f dk) | takılma %d" % [q.id, q.name, "evet" if there else "HAYIR", n / 60.0, n / 3600.0, maxi(left, 0) / 60.0, (n - maxi(left, 0)) / 60.0, way.length, ways[q.id].length, ways[q.id].slope, gone, top * 3.6, still / 60.0, (n - still) / 60.0, (n - still) / 3600.0, jumps])
	get_tree().quit()
