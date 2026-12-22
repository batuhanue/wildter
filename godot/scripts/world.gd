extends Node
## The valley's tables: ground height, surface kinds, roads, towns. Same numbers as the web game.

const CELL := 2.5
const GRID := 1152
const SIDE := GRID + 1
const HALF := GRID * CELL * .5
const KINDS := ["asphalt", "gravel", "dirt", "mud", "rock", "grass", "water", "sand", "snow"]

var t: Dictionary
var maps: Dictionary
var heights: PackedFloat32Array
var surface: PackedByteArray

func _enter_tree() -> void:
	if not ResourceLoader.exists("res://world/tables.res"): return
	t = (load("res://world/tables.res") as Pack).data
	maps = (load("res://world/maps.res") as Pack).data
	heights = (maps.height as ImageTexture).get_image().get_data().to_float32_array()
	surface = t.surface

## Height of the physics triangle under a point (the same split as the web grid).
func height(x: float, z: float) -> float:
	var fx := (x + HALF) / CELL; var fz := (z + HALF) / CELL
	var i := clampi(floori(fx), 0, GRID - 1); var j := clampi(floori(fz), 0, GRID - 1)
	var u := fx - i; var v := fz - j; var o := j * SIDE + i
	var b := heights[o + 1]; var c := heights[o + SIDE]
	if u + v <= 1.0:
		var a := heights[o]
		return a + (b - a) * u + (c - a) * v
	var d := heights[o + SIDE + 1]
	return d + (c - d) * (1.0 - u) + (b - d) * (1.0 - v)

func normal(x: float, z: float) -> Vector3:
	var fx := (x + HALF) / CELL; var fz := (z + HALF) / CELL
	var i := clampi(floori(fx), 0, GRID - 1); var j := clampi(floori(fz), 0, GRID - 1)
	var o := j * SIDE + i; var b := heights[o + 1]; var c := heights[o + SIDE]
	if fx - i + fz - j <= 1.0: return Vector3((heights[o] - b) / CELL, 1.0, (heights[o] - c) / CELL).normalized()
	var d := heights[o + SIDE + 1]
	return Vector3((c - d) / CELL, 1.0, (b - d) / CELL).normalized()

func kind(x: float, z: float) -> int:
	var n := GRID * CELL
	var i := clampi(floori(x + n * .5), 0, int(n) - 1); var j := clampi(floori(z + n * .5), 0, int(n) - 1)
	return surface[j * int(n) + i]
