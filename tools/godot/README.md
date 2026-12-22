# Godot sürümü için aktarım

Dünya, modeller ve dokular web oyununun kendi kodundan üretilir. `godot/world` ve `godot/textures` depoda durmaz.

Geliştirme sunucusu 5199 portunda açıkken, depo kökünden sırayla:

1. `node tools/godot/maps.mjs` (1 metrelik zemin ve ot haritaları)
2. `node tools/godot/bake.mjs` (dünya, modeller, araç)
3. `node tools/godot/textures.mjs` (dokular ve içe aktarma ayarları)
4. `godot --headless --path godot --import`
5. `godot --headless --path godot --script res://tools/cook.gd -- "$PWD/.cache/godot-bake"`
