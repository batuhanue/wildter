## Writes the far-forest atlas with its whole mip chain, for analyze-alpha.mjs:
##   godot --headless --path godot --script $PWD/tools/foliage/dump-card.gd -- <out dir>
extends SceneTree
func _init() -> void:
	var f = load("res://world/forest.res").data
	var c: Texture2D = f.card; var im: Image = c.get_image()
	print(c.get_class(), " ", im.get_width(), "x", im.get_height(), " fmt ", im.get_format(), " mips ", im.has_mipmaps(), " ", im.get_mipmap_count())
	if im.is_compressed(): print("compressed"); im.decompress()
	im.convert(Image.FORMAT_RGBA8) if im.get_format() != Image.FORMAT_RGBA8 else null
	var out := OS.get_cmdline_user_args()[0]
	var g := FileAccess.open(out + "/card.rgba", FileAccess.WRITE); g.store_buffer(im.get_data()); g.close()
	var n := 0
	for k in f.cells: n += f.cells[k].size() / 16
	print("cells ", f.cells.size(), " cards ", n, " bytes ", im.get_data().size()); quit()
