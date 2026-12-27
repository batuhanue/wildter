---
name: blender
description: >
  Runs Blender without a window through its Python module (bpy 5.x): modelling with bmesh and
  modifiers, clean hard-surface edges, path-traced pictures, zebra stripes that show dents in a
  skin, glTF in and out. Use for "model this in Blender", a body that looks boxy or dented, a
  bevel or boolean that breaks, a true-light picture of a model or a .blend/.glb conversion. Not
  for Godot scenes (`godot-3d-essentials`) or loading glTF in three.js (`threejs-gltf-loading`).
---

# Blender without a window (bpy 5.x)

Everything below was run on bpy 5.3.1, CPU only. Other versions: look the name up first
(`bpy.types.X.bl_rna.properties`), do not guess.

## Set up

```bash
python3.13 -m venv "$DIR/v" && "$DIR/v/bin/pip" install -q bpy
"$DIR/v/bin/python" -c "import bpy; print(bpy.app.version_string)"
```

Put the environment outside the repository. The module needs its own Python version (5.3 → 3.13).

## Workflow

1. **Know the size and the picture.** Metres, and the reference beside the render, taken by the
   same camera. Judge the outline first, then the big faces, then edges, then small parts.
2. **Big form from few points.** A coarse cage and `SUBSURF`, or a loft. Curves set by many
   hand-placed points are what dents come from.
3. **Modifiers in this order:** form (`SUBSURF`, `SOLIDIFY`) → cuts (`BOOLEAN`, solver `EXACT`)
   → `WELD` → `BEVEL` by angle → `WEIGHTED_NORMAL`. `scripts/panel.py` is that order, runnable.
4. **Trim lies on the skin** by `SHRINKWRAP` (`PROJECT`, small `offset`) before its `SOLIDIFY`.
5. **Check with numbers and with light.**
   - On the evaluated mesh: open edges and non-manifold edges are 0, extents are the wanted ones.
   - Zebra: stripes must run on across panels. A kink is an edge, a swirl is a dent.
   - A path-traced picture from the reference's camera, side by side with it.

## In this project

Cars are made by `tools/godot/art/cars/*.mjs`; that stays the only source. Blender looks at them
and tries forms out; what works is carried back into the `.mjs`.

```bash
node tools/godot/art/blender/dump.mjs 07 "$DIR/07.bin"
"$DIR/v/bin/python" tools/godot/art/blender/car.py "$DIR/07.bin" "$DIR/07.png" mode=zebra eye=-3.4,1.9,-5.9 at=0,.85,-.5 fov=32
```

`mode=paint|clay|zebra`, `stripes=24`, `size=`, `samples=`, `blend=`, `glb=`. About 8 s for the
dump and 10 s for a 900x520 picture on four cores.

## Gotchas

- **`No module named 'bmesh'`** → `bmesh` and `mathutils` exist only after `import bpy`.
- **`CYCLES` is not an engine** → `addon_utils.enable('cycles', default_set=True)` first.
- **The process dies without a Python error when custom normals are set** → call `me.validate()`
  first, then `normals_split_custom_set` per corner.
- **Bevel shows nothing** → with `use_clamp_overlap` one sliver from the boolean shrinks every
  radius. Turn it off, and put `WELD` before it.
- **Black shards at the corners of a cut** → the cutter's side runs along a grid line, or its
  upright corners are sharp. Move it off the line and round the cutter itself.
- **Hole in a recess** → the cut is deeper than the shell where the crown falls away.
- **Axes** → Blender is z up. From y up: `(x, -z, y)`. Godot's fronts are clockwise, Blender's
  are not: turn the triangles round.
- **`use_nodes = True`** is deprecated; materials and worlds have nodes from the start.
- **Draco and meshopt errors on glTF export** → those two libraries are not in the pip module;
  the plain export still works.
- **Modifiers missing in the file** → `export_scene.gltf(..., export_apply=True)`.
- EEVEE needs a graphics device; it was not tried here. Cycles on the CPU is enough for stills.

## The blender-skills pack

Ninety-five art guides sit beside this one (`vehicle-artist`, `hard-surface`, `materials`, `lookdev`,
`qa-review`, `blender-director` and others; shared notes in `../references/`). They come from
[arjun988/blender-skills](https://github.com/arjun988/blender-skills) 2.1.0 at `357fc8f`, MIT, licence in
`../LICENSE-blender-skills`. Its `godot-export` is here as `blender-godot-export`, because that name was taken.

- They speak of a **Blender MCP** (`execute_blender_code`, `get_viewport_screenshot`). There is none here:
  run the same Python with `bpy` as above and render a still where they ask for a screenshot.
- For vehicles: `vehicle-artist`, then `hard-surface`, then `../references/reference-image-match.md` and
  `../references/visual-match-checklist.md` with the picture beside the render from the same camera.
- Their triangle budgets, LOD drops and baked panel lines are general advice. This project's own rules in
  `CLAUDE.md` win: no loss of quality or resolution.
- `meshy-3d` sends pictures to a paid service. Do not use it unless the user asks for it.

## Related skills

`create-game-assets` for planning assets, `game-visuals` for the look in play,
`godot-3d-essentials` for the scene they stand in.

## Version notes

Written for this project and tried on 2026-12-27 with bpy 5.3.1 and Python 3.13.18 on Linux.
Sources: [Blender Python API](https://docs.blender.org/api/current/), [bpy on PyPI](https://pypi.org/project/bpy/).
