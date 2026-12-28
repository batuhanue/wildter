"""Hard-surface pattern, runnable: a crowned panel, a bolted recess cut into it, rounded edges, clean highlights, a lying trim strip.
python panel.py out.glb [out.png]"""
import sys, math, bpy, bmesh, addon_utils  # bmesh and mathutils exist only after bpy
from mathutils import Vector
out = sys.argv[1]; shot = sys.argv[2] if len(sys.argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def add(name, me): o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def make(name, fill):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); fill(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return add(name, me)
# 1. The big form first: few points, the curve comes from a subdivision, never from many hand-set points.
def sheet(bm):
    n, m = 4, 3; X = [[bm.verts.new((x / n * 1.6 - .8, y / m - .5, .10 * (1 - (x / n * 2 - 1) ** 2) * (1 - .4 * (y / m * 2 - 1) ** 2))) for y in range(m + 1)] for x in range(n + 1)]
    for i in range(n):
        for j in range(m): bm.faces.new((X[i][j], X[i + 1][j], X[i + 1][j + 1], X[i][j + 1]))
p = make('panel', sheet)
s = p.modifiers.new('form', 'SUBSURF'); s.levels = s.render_levels = 3
t = p.modifiers.new('gauge', 'SOLIDIFY'); t.thickness = .06; t.offset = -1
# 2. Cuts after the form, so the crown stays: boolean with a hidden, closed cutter whose upright corners are round
#    and whose sides do not run along a grid line of the panel (that makes slivers, and slivers break the bevel).
def box(sx, sy, sz, at): return lambda bm: [bmesh.ops.create_cube(bm, size=1), bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts), bmesh.ops.translate(bm, vec=at, verts=bm.verts)]
c = make('cut', box(.47, .27, .06, (0, 0, .080))); g = c.modifiers.new('corner', 'BEVEL'); g.width = .035; g.segments = 5; c.hide_render = True; c.hide_viewport = True
g.limit_method = 'WEIGHT'; a = c.data.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
for e in c.data.edges:
    q = [c.data.vertices[i].co for i in e.vertices]; a.data[e.index].value = float(abs(q[0].z - q[1].z) > .01)
b = p.modifiers.new('cut', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
m = p.modifiers.new('weld', 'WELD'); m.merge_threshold = .004  # joins what the cut left closer than the coming radius
# 3. Every real edge has a radius. Angle limit: only true corners, not the facets of the crown.
v = p.modifiers.new('edge', 'BEVEL'); v.width = .006; v.segments = 3; v.limit_method = 'ANGLE'; v.angle_limit = math.radians(35); v.use_clamp_overlap = False  # clamped, one sliver of the boolean shrinks every radius to nothing
# 4. Highlights belong to the big faces.
w = p.modifiers.new('light', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80
p.data.shade_smooth()
# 5. A strip that lies on the skin whatever the skin does.
def strip(bm): bmesh.ops.create_grid(bm, x_segments=40, y_segments=2, size=1); bmesh.ops.scale(bm, vec=(.72, .012, 1), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, -.34, .5), verts=bm.verts)
r = make('strip', strip); q = r.modifiers.new('lie', 'SHRINKWRAP'); q.target = p; q.wrap_method = 'PROJECT'; q.use_project_z = True; q.use_negative_direction = True; q.offset = .002
h = r.modifiers.new('gauge', 'SOLIDIFY'); h.thickness = .008; h.offset = 1; h.use_even_offset = True
def stuff(name, rgb, rough, metal): m = bpy.data.materials.new(name); i = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs; i['Base Color'].default_value = (*rgb, 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; return m
p.data.materials.append(stuff('paint', (.05, .16, .10), .25, 0)); r.data.materials.append(stuff('black', (.02, .02, .02), .5, 0))
# Numbers that say it worked: evaluated meshes, not the raw ones.
d = bpy.context.evaluated_depsgraph_get()
for o in (p, r):
    e = o.evaluated_get(d); me = e.to_mesh(); bm = bmesh.new(); bm.from_mesh(me); z = [(o.matrix_world @ u.co).z for u in bm.verts]
    print(o.name, 'faces', len(bm.faces), 'open edges', sum(x.is_boundary for x in bm.edges), 'bad edges', sum(not x.is_manifold for x in bm.edges), f'z {min(z):.3f}..{max(z):.3f}'); bm.free(); e.to_mesh_clear()
bpy.ops.object.select_all(action='DESELECT')
for o in (p, r): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_apply=True)
if shot:
    addon_utils.enable('cycles', default_set=True); L = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); L.data.energy = 60; L.data.size = 1.2; L.location = (-.6, .9, 1.6); L.rotation_euler = (Vector((0, 0, 0)) - L.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(L)
    W = bpy.data.worlds.new('w'); sc.world = W; next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.35, .4, .5, 1)
    C = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.location = (.9, -1.7, 1.2); C.rotation_euler = (Vector((0, 0, 0)) - C.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(C); sc.camera = C
    k = sc.render; k.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; k.resolution_x, k.resolution_y = 900, 560; k.image_settings.file_format = 'PNG'; k.filepath = shot; bpy.ops.render.render(write_still=True)
