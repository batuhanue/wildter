#!/usr/bin/env python3
"""Procedural terrain atlas: 15 seamless 512 px PBR layers, generated from noise.

Replaces the Meshy tile bakes, whose albedo carried the flat-shaded facets of the
low-poly source models (the "triangles" visible on every road and meadow).

Layout (5 x 3 tiles, row-major), as in src/client/terrainMaterial.ts:
  0 asphalt, 1 cobblestone, 2 gravel, 3 dirt, 4 forest_trail, 5 autumn_path,
  6 mud_track, 7 rock_trail, 8 swamp_trail   (ribbons: u across the road, s along it)
  9 grass_meadow, 10 rock_slope, 11 swamp_shore, 12 forest_floor,
  13 autumn_floor, 14 cobble_plaza          (areas: fully tileable)

Outputs (public/terrain/):
  albedo.webp  sRGB colour
  pbr.webp     R,G = tangent normal x (across u) / z (along s), B = height; lossless
  rough.webp   roughness in R; lossless (kept apart from pbr so the browser's
               premultiplied-alpha decode cannot quantise the normals)

Every field is periodic on the tile, so ribbons and areas wrap without seams.
Usage: python3 scripts/gen_terrain.py [out_dir] [manifest.json]
  e.g. python3 scripts/gen_terrain.py public/terrain reports/terrain-tiles.json
"""
import sys, os
import numpy as np
from PIL import Image

N = 512
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'public', 'terrain')
U = (np.arange(N) + .5) / N
UU, VV = np.meshgrid(U, U)            # UU: across (columns), VV: along (rows)


def rng(seed):
    return np.random.default_rng(seed)


def spectral(seed, beta=2.0, lo=1, hi=None, aniso=(1.0, 1.0)):
    """Periodic fractal noise with power ~ 1/f^beta between frequencies lo..hi, normalised to [0,1]."""
    r = rng(seed)
    fx = np.fft.fftfreq(N) * N
    FX, FY = np.meshgrid(fx, fx)
    f = np.sqrt((FX * aniso[0]) ** 2 + (FY * aniso[1]) ** 2)
    amp = np.where(f >= lo, 1.0 / np.maximum(f, 1e-6) ** (beta / 2), 0.0)
    if hi:
        amp *= np.exp(-(f / hi) ** 2)
    ph = r.uniform(0, 2 * np.pi, (N, N))
    x = np.real(np.fft.ifft2(amp * np.exp(1j * ph)))
    x -= x.min()
    return x / max(x.max(), 1e-9)


def blur(x, s):
    """Periodic gaussian blur (sigma in px) through the FFT."""
    fx = np.fft.fftfreq(N)
    FX, FY = np.meshgrid(fx, fx)
    g = np.exp(-2 * (np.pi * s) ** 2 * (FX ** 2 + FY ** 2))
    if x.ndim == 3:
        return np.stack([np.real(np.fft.ifft2(np.fft.fft2(x[..., c]) * g)) for c in range(x.shape[2])], -1)
    return np.real(np.fft.ifft2(np.fft.fft2(x) * g))


def voronoi(seed, count, jitter=1.0, sx=1.0, sy=1.0, points=None):
    """Periodic Voronoi: F1, F2 distances (tile units) and the nearest cell id."""
    r = rng(seed)
    if points is None:
        points = r.uniform(0, 1, (count, 2))
    p = points
    f1 = np.full((N, N), 9.0)
    f2 = np.full((N, N), 9.0)
    cid = np.zeros((N, N), np.int32)
    for i, (px, py) in enumerate(p):
        dx = np.abs(UU - px); dx = np.minimum(dx, 1 - dx) * sx
        dy = np.abs(VV - py); dy = np.minimum(dy, 1 - dy) * sy
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < f1
        f2 = np.where(closer, f1, np.minimum(f2, d))
        cid = np.where(closer, i, cid)
        f1 = np.where(closer, d, f1)
    return f1, f2, cid


def lerp(a, b, t):
    t = np.asarray(t)
    if np.ndim(a) and np.ndim(a) == 1:
        a = np.asarray(a)
    if np.ndim(b) and np.ndim(b) == 1:
        b = np.asarray(b)
    if t.ndim == 2:
        t = t[..., None]
    return a + (np.asarray(b) - a) * t


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def col(hexv):
    return np.array([(hexv >> 16) & 255, (hexv >> 8) & 255, hexv & 255], float) / 255


def ramp(t, stops):
    """Colour ramp: stops = [(t, hex), ...]."""
    out = np.zeros((N, N, 3))
    ts = [s[0] for s in stops]
    cs = [col(s[1]) for s in stops]
    out[:] = cs[0]
    for i in range(len(ts) - 1):
        k = np.clip((t - ts[i]) / (ts[i + 1] - ts[i]), 0, 1)[..., None]
        m = (t >= ts[i])[..., None]
        out = np.where(m, cs[i] + (cs[i + 1] - cs[i]) * k, out)
    return out


def splat(seed, count, size, shape, colours, height=None, img=None, hgt=None, rough=None, rval=.7, angle=None, zone=None):
    """Scatter small periodic stamps (leaves, pebbles, needles) over the tile.
    shape(dx,dy) returns coverage in [0,1] for local coordinates in [-1,1]."""
    r = rng(seed)
    pts = []
    while len(pts) < count:
        x, y = r.uniform(0, 1, 2)
        if zone is not None and r.uniform() > zone(x, y):
            continue
        pts.append((x, y))
    for x, y in pts:
        s = size * r.uniform(.6, 1.4)
        a = r.uniform(0, np.pi) if angle is None else angle + r.normal(0, .25)
        c = colours[r.integers(len(colours))] * r.uniform(.82, 1.12)
        R = int(np.ceil(s * N)) + 1
        cx, cy = int(x * N), int(y * N)
        ys = (np.arange(cy - R, cy + R + 1)) % N
        xs = (np.arange(cx - R, cx + R + 1)) % N
        ly, lx = np.meshgrid(np.arange(-R, R + 1) + (cy - y * N), np.arange(-R, R + 1) + (cx - x * N), indexing='ij')
        ca, sa = np.cos(a), np.sin(a)
        u = (lx * ca + ly * sa) / (s * N)
        v = (-lx * sa + ly * ca) / (s * N)
        cov = np.clip(shape(u, v), 0, 1)
        if cov.max() <= 0:
            continue
        sub = np.ix_(ys, xs)
        if img is not None:
            img[sub] = img[sub] * (1 - cov[..., None]) + c * cov[..., None]
        if hgt is not None and height is not None:
            hgt[sub] = np.maximum(hgt[sub], hgt[sub] * (1 - cov) + (height * r.uniform(.7, 1.1) + .0) * cov)
        if rough is not None:
            rough[sub] = rough[sub] * (1 - cov) + rval * cov


leaf = lambda u, v: ss(1.0, .75, u * u + (v * 1.9) ** 2) * (1 - ss(.0, .04, np.abs(v)) * ss(-.9, .9, u) * .25)
pebble = lambda u, v: ss(1.0, .55, u * u + (v * 1.25) ** 2)
needle = lambda u, v: ss(1.0, .6, u * u + (v * 9) ** 2)
blade = lambda u, v: ss(1.0, .5, (u * .9) ** 2 + (v * 7) ** 2)


def normal_from(h, strength):
    """Tangent normal (x across, z along) from a periodic height field (0..1)."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * strength
    nx, nz, ny = -dx, -dy, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    return nx / l, nz / l


def finish(alb, h, rough, strength):
    h = np.clip(h, 0, 1)
    # Cavity shading: crevices darken a little, as baked AO in a scanned texture would.
    cav = np.clip(h - blur(h, 6) + .5, 0, 1)
    alb = np.clip(alb * (.82 + .36 * cav)[..., None], 0, 1)
    nx, nz = normal_from(h, strength)
    return alb, nx, nz, h, np.clip(rough, .02, 1)


# ---------------------------------------------------------------- shared building blocks
def dirt_base(seed, tone=0x6e5638, dark=0x4a3a26, light=0x8f7552):
    n = spectral(seed, 2.2, 1, 140)
    m = spectral(seed + 1, 1.6, 4, 200)
    alb = ramp(n * .7 + m * .3, [(0, dark), (.5, tone), (1, light)])
    h = n * .55 + spectral(seed + 2, 1.2, 30, 250) * .25
    return alb, h


def gravel_layer(seed, density, size, colours, alb, h, rough, zone=None):
    splat(seed, density, size, pebble, [col(c) for c in colours], .95, alb, h, rough, .78, zone=zone)


def grass_tufts(seed, count, alb, h, rough, zone=None, size=.03):
    greens = [col(c) for c in (0x5a7a30, 0x66843a, 0x50692c, 0x6e8a3e, 0x768f46)]
    tmp = alb.copy()
    splat(seed, count, size, blade, greens, .85, tmp, h, rough, .8, zone=zone)
    alb[:] = alb * .35 + tmp * .65


def leaves(seed, count, palette, alb, h, rough, size=.022, zone=None):
    splat(seed, count, size, leaf, [col(c) for c in palette], .8, alb, h, rough, .72, zone=zone)


def tyre_tracks(depth, width=.075, centres=(.34, .66)):
    """Two parallel wheel tracks along s (periodic in s by construction)."""
    d = np.zeros((N, N))
    for c in centres:
        wobble = .012 * np.sin(VV * 2 * np.pi * 2 + c * 7)
        d = np.maximum(d, 1 - ss(width * .35, width, np.abs(UU - c - wobble)))
    return d * depth


def tread(period=.022):
    """Chevron tread print inside the tracks."""
    return (np.sin((VV + np.abs(UU - .5) * .6) / period * 2 * np.pi) > .3).astype(float)


def shoulders(w=.1):
    return 1 - ss(w * .6, w, np.minimum(UU, 1 - UU))


# ---------------------------------------------------------------- layers
def asphalt():
    s = 100
    agg = spectral(s, .6, 60, 400)                       # fine aggregate
    blotch = spectral(s + 1, 2.4, 1, 40)
    alb = ramp(blotch * .6 + agg * .4, [(0, 0x2b2c2e), (.55, 0x3b3c3e), (1, 0x515150)])
    speck = (spectral(s + 2, .2, 120, 500) > .72).astype(float)
    alb = lerp(alb, col(0x6d6c69), speck * .55)
    # Wheel-polished lanes: lighter, smoother bands.
    lanes = tyre_tracks(1, .09, (.3, .7))
    alb = lerp(alb, alb * 1.12 + .015, lanes * .6)
    h = .55 + agg * .18 - lanes * .03
    rough = .86 - lanes * .12 + agg * .05
    # Cracks: thin dark lines on Voronoi edges, only where the noise lets them run.
    f1, f2, _ = voronoi(s + 3, 26)
    crack = (1 - ss(.0, .004, f2 - f1)) * ss(.55, .75, spectral(s + 4, 2, 2, 30))
    alb = lerp(alb, col(0x1c1c1c), crack * .85)
    h -= crack * .15
    # Patched repairs.
    patch = ss(.8, .83, spectral(s + 5, 2.6, 2, 20))
    alb = lerp(alb, col(0x2a2b2d), patch * .45)
    # Markings: white edge lines, dashed yellow centre (3 dashes per tile, as the old bake).
    paint_noise = spectral(s + 6, 1, 20, 300)
    edge = (np.abs(UU - .135) < .012) | (np.abs(UU - .865) < .012)
    dash = (np.abs(UU - .5) < .01) & (((VV * 3) % 1) < .42)
    wear = ss(.25, .55, paint_noise)
    alb = np.where(edge[..., None], lerp(alb, col(0xe8e6de), wear * .92), alb)
    alb = np.where(dash[..., None], lerp(alb, col(0xd9b23a), wear * .95), alb)
    h = np.where(edge | dash, h + .02, h)
    rough = np.where(edge | dash, .6, rough)
    # Gravel shoulders beyond the white lines.
    sh = shoulders(.115)
    galb, gh = dirt_base(s + 7, 0x7d7464, 0x5c5548, 0x9b927f)
    gr = np.full((N, N), .9)
    gravel_layer(s + 8, 900, .008, (0x9a948a, 0x7f7a72, 0xb2ab9f, 0x6c675f), galb, gh, gr)
    alb = lerp(alb, galb, sh)
    h = h * (1 - sh) + gh * .9 * sh
    rough = rough * (1 - sh) + gr * sh
    return finish(alb, h, rough, 9)


def paver_field(seed, cols, rows, gap, stagger, base, mortar, rounding=.3, worn=None):
    """Rows of stones (cobbles / pavers) on a periodic grid."""
    r = rng(seed)
    x = UU * cols
    y = VV * rows
    row = np.floor(y)
    off = np.where(row % 2 == 1, stagger, 0)
    xs = x + off + np.take(r.uniform(-.15, .15, rows + 1), row.astype(int) % rows) * 0
    cx, cy = np.floor(xs) % cols, row % rows
    fx, fy = xs - np.floor(xs), y - row
    # Rounded stones: distance to the cell border.
    jit = r.uniform(-.06, .06, (rows, cols, 2))
    jx = jit[cy.astype(int), cx.astype(int), 0]
    jy = jit[cy.astype(int), cx.astype(int), 1]
    ex = np.minimum(fx - gap + jx, 1 - gap - fx + jx)
    ey = np.minimum(fy - gap + jy, 1 - gap - fy + jy)
    e = np.minimum(ex * 1.0, ey * 1.0)
    dome = ss(0, rounding, np.minimum(ex, ey)) * (1 - .25 * ((fx - .5) ** 2 + (fy - .5) ** 2))
    stone = (e > 0).astype(float)
    tone = r.uniform(.82, 1.12, (rows, cols))[cy.astype(int), cx.astype(int)]
    hue = r.uniform(-.008, .008, (rows, cols, 3))[cy.astype(int), cx.astype(int)]
    grain = spectral(seed + 1, 1.0, 20, 300)
    salb = base * tone[..., None] * (.85 + .3 * grain)[..., None] + hue
    malb = mortar * (.8 + .4 * spectral(seed + 2, 1.5, 8, 200))[..., None]
    alb = lerp(malb, salb, ss(0, .02, e))
    h = .25 + dome * .6 + grain * .06
    h = np.where(stone > 0, h, .18 + spectral(seed + 3, 1.5, 10, 200) * .08)
    rough = np.where(stone > 0, .72 + grain * .15, .93)
    if worn is not None:
        alb = lerp(alb, alb * 1.08 + .02, worn * stone * .5)
        rough = rough - worn * stone * .15
    return alb, h, rough, stone, e


def cobblestone():
    s = 200
    alb, h, rough, stone, e = paver_field(s, 7, 14, .06, .5, col(0x8d8a82), col(0x5b5440), .22, tyre_tracks(1, .1, (.32, .68)))
    moss = ss(.5, .8, spectral(s + 9, 2, 3, 60)) * (1 - stone)
    alb = lerp(alb, col(0x4f6229), moss * .8)
    sh = shoulders(.1)
    galb, gh = dirt_base(s + 4, 0x6a5a3a)
    gr = np.full((N, N), .93)
    grass_tufts(s + 5, 700, galb, gh, gr, size=.03)
    alb = lerp(alb, galb, sh)
    h = h * (1 - sh) + gh * sh
    rough = rough * (1 - sh) + gr * sh
    return finish(alb, h, rough, 10)


def gravel():
    s = 300
    alb, h = dirt_base(s, 0x8a8170, 0x6b6456, 0xa59c8a)
    rough = np.full((N, N), .9)
    gravel_layer(s + 1, 4200, .0075, (0xa8a296, 0x8b867c, 0xbdb6a8, 0x77736b, 0x9b8e78), alb, h, rough)
    ruts = tyre_tracks(1, .1, (.3, .7))
    alb = lerp(alb, alb * .9, ruts * .5)
    h = h - ruts * .12
    sh = shoulders(.09)
    grass_tufts(s + 2, 600, alb, h, rough, zone=lambda x, y: float(min(x, 1 - x) < .13))
    return finish(alb, h, rough, 9)


def dirt():
    s = 400
    alb, h = dirt_base(s, 0x7a5b3a, 0x553f27, 0x977552)
    rough = np.full((N, N), .92)
    ruts = tyre_tracks(1, .085, (.33, .67))
    tr = tread() * ruts
    alb = lerp(alb, col(0x4d3a24), ruts * .45)
    h = h * .7 - ruts * .25 + tr * .05
    gravel_layer(s + 1, 900, .006, (0x8a7a62, 0x6f604b, 0xa08e72), alb, h, rough)
    grass_tufts(s + 2, 900, alb, h, rough, zone=lambda x, y: float(min(x, 1 - x) < .14 or abs(x - .5) < .05) * .9)
    return finish(alb, h, rough, 10)


def forest_trail():
    s = 500
    alb, h = dirt_base(s, 0x6b4e31, 0x463322, 0x86684a)
    rough = np.full((N, N), .93)
    side = lambda x, y: float(min(x, 1 - x) < .28)
    needles = [col(c) for c in (0x7a5a30, 0x8d6c3c, 0x5e4526, 0x9a7b48)]
    splat(s + 1, 2600, .02, needle, needles, .7, alb, h, rough, .8, zone=side)
    moss = ss(.45, .75, spectral(s + 2, 2, 3, 80)) * shoulders(.3)
    alb = lerp(alb, col(0x4d6326), moss * .85)
    h += moss * .15
    grass_tufts(s + 3, 500, alb, h, rough, zone=lambda x, y: float(min(x, 1 - x) < .18))
    # Roots crossing the trail.
    root = np.zeros((N, N))
    for k, (y0, amp) in enumerate([(.2, .05), (.63, .04)]):
        yy = y0 + amp * np.sin(UU * np.pi * 2 + k)
        root = np.maximum(root, 1 - ss(.004, .011, np.abs(VV - yy)))
    root *= ss(.15, .4, spectral(s + 4, 1.6, 2, 40) + .2)
    alb = lerp(alb, col(0x5a3d24), root)
    h += root * .3
    return finish(alb, h, rough, 10)


def autumn_path():
    s = 600
    alb, h = dirt_base(s, 0x6d4b2c, 0x4a321e, 0x8a6440)
    rough = np.full((N, N), .9)
    pal = (0xc8641e, 0xe08a2a, 0xa8431b, 0xd9a03a, 0x8e3a1a, 0xb87a2a)
    leaves(s + 1, 2400, pal, alb, h, rough, .02, zone=lambda x, y: .35 + .65 * float(min(x, 1 - x) < .3))
    return finish(alb, h, rough, 9)


def mud_track():
    s = 700
    alb, h = dirt_base(s, 0x4e3a26, 0x33251a, 0x664c33)
    rough = .7 - spectral(s + 1, 2, 2, 60) * .3
    ruts = tyre_tracks(1, .1, (.32, .68))
    tr = tread(.026) * ruts
    h = h * .6 - ruts * .35 + tr * .06
    puddle = ss(.52, .58, spectral(s + 2, 2.4, 2, 30) * .7 + ruts * .4)
    alb = lerp(alb, col(0x2b2219), puddle * .85)
    rough = rough * (1 - puddle) + .06 * puddle
    h = h * (1 - puddle) + .1 * puddle
    alb = lerp(alb, alb * .78, ruts * .6)
    grass_tufts(s + 3, 500, alb, h, rough, zone=lambda x, y: float(min(x, 1 - x) < .12))
    return finish(alb, h, rough, 11)


def flagstones(seed, count, base_hex, mortar_hex, sx=1.0, sy=1.0):
    f1, f2, cid = voronoi(seed, count, sx=sx, sy=sy)
    r = rng(seed + 1)
    tone = r.uniform(.75, 1.2, count)[cid]
    edge = f2 - f1
    grain = spectral(seed + 2, 1.2, 15, 300)
    face = ss(.0, .035, edge)
    alb = lerp(col(mortar_hex) * (.7 + .4 * grain)[..., None], col(base_hex) * (tone * (.85 + .3 * grain))[..., None], face)
    bevel = ss(0, .05, edge)
    h = .2 + bevel * (.5 + r.uniform(-.1, .15, count)[cid]) + grain * .1
    rough = .75 + .15 * grain
    return alb, h, rough, face


def rock_trail():
    s = 800
    alb, h, rough, face = flagstones(s, 40, 0x8a8678, 0x5d5648)
    sh = shoulders(.12)
    galb, gh = dirt_base(s + 3, 0x6a5a3e)
    gr = np.full((N, N), .93)
    grass_tufts(s + 4, 500, galb, gh, gr)
    lich = ss(.6, .8, spectral(s + 5, 2, 4, 120)) * face
    alb = lerp(alb, col(0x9aa05a), lich * .5)
    alb = lerp(alb, galb, sh)
    h = h * (1 - sh) + gh * sh
    rough = rough * (1 - sh) + gr * sh
    return finish(alb, h, rough, 10)


def swamp_trail():
    s = 900
    alb, h = dirt_base(s, 0x3f3a22, 0x2a2617, 0x57502f)
    rough = .6 - spectral(s + 1, 2, 2, 60) * .3
    water = ss(.5, .56, spectral(s + 2, 2.2, 2, 30) + shoulders(.35) * .25)
    alb = lerp(alb, col(0x26302a), water * .9)
    rough = rough * (1 - water) + .04 * water
    h = h * (1 - water) + .08 * water
    moss = ss(.4, .7, spectral(s + 3, 2, 3, 90)) * (1 - water)
    alb = lerp(alb, col(0x55652a), moss * .8)
    grass_tufts(s + 4, 900, alb, h, rough, zone=lambda x, y: float(min(x, 1 - x) < .3) * .8, size=.035)
    ruts = tyre_tracks(1, .1, (.33, .67))
    h -= ruts * .2
    return finish(alb, h, rough, 10)


def grass_meadow():
    s = 1000
    base = spectral(s, 2.3, 1, 60)
    fine = spectral(s + 1, .8, 40, 400)
    alb = ramp(base * .6 + fine * .4, [(0, 0x3f5d1f), (.45, 0x5a7d2c), (.8, 0x759838), (1, 0x8ca848)])
    h = .35 + fine * .3 + base * .15
    rough = np.full((N, N), .88)
    grass_tufts(s + 2, 9000, alb, h, rough, size=.018)
    dry = ss(.6, .8, spectral(s + 3, 2.4, 2, 40))
    alb = lerp(alb, col(0x9a9a52), dry * .35)
    flowers = [col(c) for c in (0xf2f0e6, 0xf3d34a, 0xc9a8e0)]
    splat(s + 4, 160, .006, pebble, flowers, .9, alb, h, rough, .7)
    soil = ss(.75, .8, spectral(s + 5, 2.4, 2, 30))
    alb = lerp(alb, col(0x6a5638), soil * .55)
    return finish(alb, h, rough, 7)


def rock_slope():
    s = 1100
    strata = spectral(s, 2.0, 1, 50, aniso=(.25, 1.0))
    alb, h, rough, face = flagstones(s + 1, 22, 0x8f8b82, 0x4f4a42, sx=1.0, sy=1.6)
    alb = alb * (.85 + .3 * strata)[..., None]
    h = h * .7 + strata * .3
    crack = (1 - ss(0, .006, voronoi(s + 2, 60)[1] - voronoi(s + 2, 60)[0]))
    alb = lerp(alb, col(0x3a3631), crack * .6)
    h -= crack * .1
    lich = ss(.62, .8, spectral(s + 3, 2.2, 3, 120))
    alb = lerp(alb, col(0xa7a65e), lich * .45)
    moss = ss(.7, .85, spectral(s + 4, 2.2, 2, 60)) * (1 - face)
    alb = lerp(alb, col(0x4b6127), moss * .8)
    return finish(alb, h, rough, 12)


def swamp_shore():
    s = 1200
    alb, h = dirt_base(s, 0x4a4127, 0x30291a, 0x625637)
    rough = .55 - spectral(s + 1, 2, 2, 60) * .25
    moss = ss(.35, .65, spectral(s + 2, 2.2, 2, 80))
    alb = lerp(alb, ramp(spectral(s + 3, 1.5, 5, 200), [(0, 0x3d5220), (1, 0x6a7d33)]), moss * .85)
    h += moss * .2
    water = ss(.55, .6, spectral(s + 4, 2.4, 2, 30))
    alb = lerp(alb, col(0x28322c), water * .85)
    rough = rough * (1 - water) + .04 * water
    h = h * (1 - water) + .05 * water
    grass_tufts(s + 5, 900, alb, h, rough, size=.035)
    pads = [col(c) for c in (0x4e7a2c, 0x5f8a35)]
    splat(s + 6, 60, .02, pebble, pads, .2, alb, h, rough, .3, zone=lambda x, y: .2)
    return finish(alb, h, rough, 9)


def forest_floor():
    s = 1300
    alb, h = dirt_base(s, 0x4f3c27, 0x332619, 0x6a543a)
    rough = np.full((N, N), .92)
    needles = [col(c) for c in (0x7a5a30, 0x8d6c3c, 0x5e4526, 0x6b5030, 0xa0804a)]
    splat(s + 1, 5000, .016, needle, needles, .6, alb, h, rough, .85)
    moss = ss(.5, .75, spectral(s + 2, 2.2, 2, 70))
    alb = lerp(alb, col(0x47601f), moss * .85)
    h += moss * .2
    leaves(s + 3, 500, (0x6e5a2a, 0x80652c, 0x5b4a22), alb, h, rough, .02)
    ferns = [col(c) for c in (0x4f7a2a, 0x5d8a30)]
    splat(s + 4, 120, .035, blade, ferns, .9, alb, h, rough, .7)
    return finish(alb, h, rough, 9)


def autumn_floor():
    s = 1400
    alb, h = dirt_base(s, 0x5a3e24, 0x3c2918, 0x74532f)
    rough = np.full((N, N), .88)
    pal = (0xc8641e, 0xe08a2a, 0xa8431b, 0xd9a03a, 0x8e3a1a, 0xb87a2a, 0x7d5a22)
    leaves(s + 1, 5200, pal, alb, h, rough, .022)
    grass_tufts(s + 2, 600, alb, h, rough)
    return finish(alb, h, rough, 8)


def cobble_plaza():
    s = 1500
    alb, h, rough, stone, e = paver_field(s, 8, 8, .04, .5, col(0x8f8b84), col(0x5a5446), .12)
    moss = ss(.55, .8, spectral(s + 9, 2, 3, 60)) * (1 - stone)
    alb = lerp(alb, col(0x55682c), moss * .8)
    stain = ss(.6, .85, spectral(s + 10, 2.4, 2, 30))
    alb = lerp(alb, alb * .82, stain * .5)
    return finish(alb, h, rough, 9)


LAYERS = [asphalt, cobblestone, gravel, dirt, forest_trail, autumn_path, mud_track, rock_trail, swamp_trail,
          grass_meadow, rock_slope, swamp_shore, forest_floor, autumn_floor, cobble_plaza]


def main():
    cols, rows = 5, 3
    A = np.zeros((rows * N, cols * N, 3), np.uint8)
    P = np.zeros((rows * N, cols * N, 3), np.uint8)
    R = np.zeros((rows * N, cols * N), np.uint8)
    for i, f in enumerate(LAYERS):
        alb, nx, nz, h, rough = f()
        y, x = (i // cols) * N, (i % cols) * N
        A[y:y + N, x:x + N] = np.clip(alb * 255 + .5, 0, 255).astype(np.uint8)
        P[y:y + N, x:x + N, 0] = np.clip((nx * .5 + .5) * 255 + .5, 0, 255).astype(np.uint8)
        P[y:y + N, x:x + N, 1] = np.clip((nz * .5 + .5) * 255 + .5, 0, 255).astype(np.uint8)
        P[y:y + N, x:x + N, 2] = np.clip(h * 255 + .5, 0, 255).astype(np.uint8)
        R[y:y + N, x:x + N] = np.clip(rough * 255 + .5, 0, 255).astype(np.uint8)
        print('layer', i, f.__name__, flush=True)
    files = {'albedo': ('albedo.webp', dict(quality=92, method=6), A),
             'pbr': ('pbr.webp', dict(lossless=True, method=6), P),
             'rough': ('rough.webp', dict(lossless=True, method=6), R)}
    for name, (fn, opts, img) in files.items():
        Image.fromarray(img).save(os.path.join(OUT, fn), **opts)
    # Manifest: provenance, per-layer seam check and content hashes (tests/terrain-tiles.test.mjs).
    import hashlib, json
    layers = []
    for i, f in enumerate(LAYERS):
        y, x = (i // cols) * N, (i % cols) * N
        t = A[y:y + N, x:x + N].astype(float) / 255
        rms = lambda a, b: float(np.sqrt(np.mean((a - b) ** 2)))
        inner = (rms(t[1], t[0]) + rms(t[:, 1], t[:, 0])) / 2
        seam = (rms(t[0], t[-1]) + rms(t[:, 0], t[:, -1])) / 2
        mean = t.reshape(-1, 3).mean(0)
        layers.append({'index': i, 'id': f.__name__, 'source': 'procedural', 'kind': 'ribbon' if i < 9 else 'area',
                       'seamRms': round(seam, 4), 'innerRms': round(inner, 4),
                       'meanColor': '#%02x%02x%02x' % tuple(int(c * 255) for c in mean)})
    manifest = {'tileSize': N, 'cols': cols, 'rows': rows, 'generator': 'scripts/gen_terrain.py', 'layers': layers}
    for name, (fn, _, _) in files.items():
        b = open(os.path.join(OUT, fn), 'rb').read()
        manifest[name] = {'file': 'public/terrain/' + fn, 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
    if len(sys.argv) > 2:
        open(sys.argv[2], 'w').write(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()
