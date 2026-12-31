extends RefCounted
## Guided convoy through the pass. Save the manifest and the last safe portal only.
const TRIP := 30.0
const MOUNTAIN := Vector2(795,900)
const LAKE := Vector2(880,150)
const HEIGHT := 260.0
var south := marker("mountain","Akdağ Tüneli", MOUNTAIN, 6)
var north := marker("lake","Gölhisar Tüneli", LAKE, 7)
var west := marker("west","Batı yol ayrımı", Vector2(650,80), 14)
var opened := false
var trips := 0
var detours := 0
var passed := false
var moving := false
var speed := 0.0
var seconds := 0.0

static func marker(id: String, title: String, at: Vector2, radius: int) -> Dictionary:
	return {id="tunnel-"+id,name=title,x=at.x,y=World.road_height(at.x,at.y),z=at.y,radius=radius}

func leg() -> String:
	if not opened: return "repair"
	return "fish" if trips % 2 else "supply"

func portal(exit_side := false) -> Dictionary:
	return north if (leg() == "fish") != exit_side else south

func heading() -> float:
	var dir := LAKE - MOUNTAIN
	return atan2(dir.x,dir.y) + (PI if leg() == "fish" else 0.0)

func position() -> Vector3:
	var t := clampf(seconds / TRIP,0,1)
	var p := MOUNTAIN.lerp(LAKE,1-t if leg() == "fish" else t)
	return Vector3(p.x,HEIGHT,p.y)

func snapshot() -> Dictionary:
	return {opened=opened,trips=trips,detours=detours,passed=passed}

func restore(data: Variant) -> void:
	var d: Dictionary = data if data is Dictionary else {}
	opened = d.get("opened") == true
	trips = clampi(int(d.trips),0,1000000) if opened and Things.number(d.get("trips")) else 0
	detours = clampi(int(d.detours),0,1000000) if Things.number(d.get("detours")) else 0
	passed = false
	moving = false
	seconds = 0
