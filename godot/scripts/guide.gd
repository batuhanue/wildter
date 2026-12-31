class_name Guide
## Where the step at hand has its place (guide.ts): the mark on the map and in the world. INF when there is none.
static func near(l: Array, p: Vector3, ok := Callable()) -> Dictionary:
	var best := {}; var d := INF
	for t in l: var e: float = (t.x - p.x) ** 2 + (t.z - p.z) ** 2; if e < d and (not ok or ok.call(t)): d = e; best = t
	return best
static func up(t: Dictionary, h: float) -> Vector3: return Vector3(t.x, World.height(t.x, t.z) + h, t.z) if t else Vector3.INF

static func game_over(g: Game) -> bool: return g.story.open().is_empty() and g.freight.active.is_empty()
static func find(g: Game) -> Vector3:
	var at: String = g.story.step().get("at", "")
	if game_over(g): at = "board"
	return spot(g, at, g.place(), g.story.step())
## Where every open mission that nobody leads waits: [{id, name, at}].
static func waits(g: Game) -> Array:
	var out := []; var s := g.story; if s.guided(): return out
	var from := Vector3(Game.HOME.x, 0, Game.HOME.z); var led: String = s.now().get("id", "")
	for m in s.open():
		if m.id == led: continue
		var i := s.turn(m); var w: String = Story.WAITS.get(m.id, m.steps[maxi(0, i)].get("at", "")); if w == "": continue
		var p := spot(g, w, g.place() if w in ["board", "shop"] else from, m.steps[maxi(0, i)]); if p != Vector3.INF: out.append({id = m.id, name = m.name, at = p})
	return out
## The place called `at`, the nearest of its kind to `me`.
static func spot(g: Game, at: String, me: Vector3, step := {}) -> Vector3:
	var c := g.camp; var car := g.truck.global_position; var sites := func(of: Array, r := 90.0, ok := Callable()) -> Dictionary: return near(c.things.near(me.x, me.z, r, of), me, ok)
	match at:
		"hangar": return c.hangar.at(0, 2.6, Hangar.OUT + .4)
		"catalogue": return c.hangar.at(Hangar.DESK.x, 1.5, Hangar.DESK.z)
		"campfire": var f := near(c.fires, me); return up(f, 1.3) if f and Vector2(f.x - me.x, f.z - me.z).length() < 60 else spot(g, "home", me)
		"campaxe": var b: Dictionary = sites.call(["chop_block"]); return up(b, 1.1) if b else spot(g, "home", me)
		"campshore": var s := LifeSound.shore_of(me.x, me.z); return up({x = s.x, z = s.z}, .6)
		"home": return Vector3(Game.HOME.truck[0], World.height(Game.HOME.truck[0], Game.HOME.truck[1]) + 1.6, Game.HOME.truck[1])
		"wheel": var w := maxi(0, g.truck.kit.spare.torn.find(true)) if g.truck.kit.spare.job.is_empty() else int(g.truck.kit.spare.job.wheel); return c.beside(Gear.HUBS[w].x * 1.2, Gear.HUBS[w].y) + Vector3(0, .5, 0)
		"metal", "brush": return up(near(c.finds, me, func(p: Dictionary) -> bool: return p.kind == at), .4)
		"trunk": return c.spot(Cars.at.boot)
		"truck": return car + Vector3(0, 1.5, 0)
		"shelter":
			var s := c.shelter; if s.at.is_empty(): return Vector3.INF
			var i := (s.planted if s.posts() < 4 else s.tied).find(false)
			return up(s.at, 1.4) if i < 0 else s.foot(i) + Vector3(0, .5, 0) if s.posts() < 4 else s.top(i)
		"fire": return up(near(c.fires, me), 1.3)
		"lake": var s := LifeSound.shore_of(me.x, me.z); return Vector3.INF if s.y < 4 else up({x = s.x, z = s.z}, .6)
		"axe": return up(sites.call(["chop_block"]), 1.1)
		"tree": return up(sites.call(["tree"], 45.0, func(s: Dictionary) -> bool: return not c._is_fruit(s)), 2.2)
		"bough": return up(sites.call(["bough"]), .9)
		"log": return up(sites.call(["fallen_log", "fallen_log_2", "log_stack"]), .9)
		"rack": return up(near(c.racks, me, func(k: Dictionary) -> bool: return k.own), 1.9)
		"part":
			var o := c.campsite.at; var p: Dictionary = Campsite.PART.get(step.get("has", ""), {})
			if o: return up(Campsite.place(p, o) if p else o, minf(2, p.h * .75) if p else 1.6)
		"pump": return up(near(c.fuel.pumps.map(func(p: Dictionary) -> Dictionary: return {x = p.at.x, z = p.at.z}), me), 1.9)
		"cem":
			var people := g.residents
			if people.stations[0] == "camp" and not people.walking[0]:
				return (people.actors[0].position if people.actors[0].visible else people.destinations[0]) + Vector3.UP * 1.5
			var p: Vector2 = people.STOPS.camp[1]
			return Vector3(p.x, World.height(p.x, p.y) + 1.5, p.y)
		"board": return up(near(c.boards, me), 1.9)
		"shop": return up(near(c.shops, me), 1.9)
		"job": var j := g.freight.target(); return up(j if j else near(c.boards, me), 2)
		"sight": return up(near(g.sights.left(), me), 2.2)
		"summit": var q: Array = World.t.campgrounds[1]; return up({x = q[1], z = q[2]}, 2)
		"plot": var own := near(g.plots.list, me, func(p: Dictionary) -> bool: return p.owned); return up(own if own else near(g.plots.list, me), 2)
	return Vector3.INF
