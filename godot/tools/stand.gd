extends SceneTree
## What stands on the land and takes sky and sun from it (tools/godot/art/occlusion.mjs), as pictures.
## Part of cook.gd; alone: godot --headless --path godot --script res://tools/stand.gd -- <bake folder>
static func cook(dir: String) -> void:
	var occ := Image.create_from_data(5760, 5760, false, Image.FORMAT_RGB8, FileAccess.get_file_as_bytes(dir + "/occ.bin"))
	occ.generate_mipmaps(); occ.compress(Image.COMPRESS_ETC2)
	var tops := Image.create_from_data(1440, 1440, false, Image.FORMAT_R8, FileAccess.get_file_as_bytes(dir + "/tops.bin"))
	var rim := Image.create_from_data(2880, 2880, false, Image.FORMAT_R8, FileAccess.get_file_as_bytes(dir + "/rim.bin"))
	var p := Pack.new(); p.data = {occ = ImageTexture.create_from_image(occ), tops = ImageTexture.create_from_image(tops), rim = ImageTexture.create_from_image(rim)}
	var e := ResourceSaver.save(p, "res://world/stand.res", ResourceSaver.FLAG_COMPRESS)
	print("stand ", e, " ", occ.get_format(), " ", occ.get_data().size() >> 20, " MB")

func _init() -> void:
	if OS.get_cmdline_user_args(): cook(OS.get_cmdline_user_args()[0])
	quit()
