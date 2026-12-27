"""A car path-traced by Blender, to judge its form in true light: python car.py in.bin out.png [eye=x,y,z] [at=x,y,z] [fov=27] [size=1200x700] [samples=48] [mode=paint|clay|zebra] [stripes=24] [blend=out.blend] [glb=out.glb]
mode=zebra lays stripes on the skin by its normals: a kink or a dent breaks them. Axes in and out are the game's: y up, z ahead."""
import sys, json, math, numpy as np, bpy, addon_utils
from mathutils import Vector
src, out, *rest = [a for a in sys.argv[1:] if a != '--']
o = dict(a.split('=', 1) for a in rest)
B = lambda p: (p[0], -p[2], p[1])  # game -> Blender, the way a glTF comes in
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('cycles', default_set=True)
raw = open(src, 'rb').read(); cut = raw.index(b'\n') + 1; head = json.loads(raw[:cut])
TYPE = dict(pos=np.float32, nor=np.float32, col=np.uint8, dat=np.uint8, idx=np.uint32)
A = {n: np.frombuffer(raw, TYPE[n], head[n][1], cut + head[n][0]) for n in TYPE}
pos = A['pos'].reshape(-1, 3); nor = A['nor'].reshape(-1, 3); col = A['col'].reshape(-1, 4); dat = A['dat'].reshape(-1, 4)
tri = A['idx'].reshape(-1, 3)[:, ::-1]  # the game's fronts are clockwise
tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 2] != tri[:, 0])]
turn = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
mode = o.get('mode', 'paint')
key = np.concatenate([col[tri[:, 0], :3], dat[tri[:, 0], :3]], 1).astype(np.int64)
kinds, which = np.unique(key, axis=0, return_inverse=True)
me = bpy.data.meshes.new('car')
me.from_pydata(turn(pos).tolist(), [], tri.tolist())
me.polygons.foreach_set('material_index', which.astype(np.int32).ravel()); me.update()
ob = bpy.data.objects.new('car', me); sc = bpy.context.scene; sc.collection.objects.link(ob)
lin = lambda v: (v / 255) ** 2.2
def stuff(r, g, b, rough, metal, kind):
    m = bpy.data.materials.new(f'{r:02x}{g:02x}{b:02x}_{rough}_{metal}_{kind}')
    n = m.node_tree; p = next(q for q in n.nodes if q.type == 'BSDF_PRINCIPLED'); s = p.inputs; glass = kind % 16 == 13
    if mode == 'zebra' and not glass:
        n.nodes.clear(); L = n.links; co = n.nodes.new('ShaderNodeTexCoord'); sp = n.nodes.new('ShaderNodeSeparateXYZ'); w = n.nodes.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = float(o.get('stripes', 24))
        si = n.nodes.new('ShaderNodeMath'); si.operation = 'SINE'; gt = n.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0; e = n.nodes.new('ShaderNodeEmission'); u = n.nodes.new('ShaderNodeOutputMaterial')
        L.new(co.outputs['Reflection'], sp.inputs[0]); L.new(sp.outputs['Z'], w.inputs[0]); L.new(w.outputs[0], si.inputs[0]); L.new(si.outputs[0], gt.inputs[0]); L.new(gt.outputs[0], e.inputs['Color']); L.new(e.outputs[0], u.inputs['Surface']); return m
    c = (.55, .55, .55) if mode == 'clay' and not glass else (lin(r), lin(g), lin(b))
    s['Base Color'].default_value = (*c, 1); s['Roughness'].default_value = .55 if mode == 'clay' else max(.03, rough / 255); s['Metallic'].default_value = 0 if mode == 'clay' else metal / 255
    if glass: s['Alpha'].default_value = .35; s['Roughness'].default_value = .02
    elif kind % 16 == 1 and mode == 'paint': s['Coat Weight'].default_value = .6; s['Coat Roughness'].default_value = .08
    return m
for q in kinds: me.materials.append(stuff(*map(int, q)))
# Validate first: custom normals on a mesh with doubled faces take the whole process down.
N = turn(nor); me.validate(clean_customdata=False); me.shade_smooth()
corner = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', corner)
me.normals_split_custom_set(N[corner].tolist())
bpy.ops.mesh.primitive_plane_add(size=60); f = bpy.context.object; fm = bpy.data.materials.new('floor'); next(q for q in fm.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.22, .21, .19, 1); f.data.materials.append(fm)
W = bpy.data.worlds.new('sky'); sc.world = W; bg = next(q for q in W.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .70, .95, 1); bg.inputs[1].default_value = .7
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.data.angle = .02; sun.data.color = (1, .93, .82); sun.rotation_euler = (math.radians(48), 0, math.radians(38)); sc.collection.objects.link(sun)
v = lambda n, d: [float(q) for q in o.get(n, d).split(',')]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
eye, at = Vector(B(v('eye', '4.6,2.0,6.2'))), Vector(B(v('at', '0,.72,.1'))); cam.location = eye; cam.rotation_euler = (at - eye).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(float(o.get('fov', 27)))
if 'glb' in o: bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.export_scene.gltf(filepath=o['glb'], use_selection=True)
if 'blend' in o: bpy.ops.wm.save_as_mainfile(filepath=o['blend'])
if out != '-':
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(o.get('samples', 48)); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
    r.resolution_x, r.resolution_y = map(int, o.get('size', '1200x700').split('x')); r.image_settings.file_format = 'PNG'; r.filepath = out; sc.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
print(head['id'], len(tri), 'tris', len(kinds), 'materials')
