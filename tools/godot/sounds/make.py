"""The noises of the valley: feet, tyres, water, weather, wood, animals and gear.

Every one is laid out from recordings of the real thing in the public domain, played back by earshot
(github.com/Leonxlnx/earshot, MIT; it learned them from CC0 recordings, some of them found through Openverse):
a tyre on gravel is hundreds of pieces of gravel under a sole, as many a second as the speed asks for.
The engines, the tyre and meadow recordings of public/audio and the tunes of an order are not touched here.

    python3 -m venv .cache/ears && .cache/ears/bin/pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
    .cache/ears/bin/python tools/godot/sounds/make.py [id ...]     -> .cache/godot-bake/nature/*.wav
    godot --headless --path godot --script res://tools/nature.gd   -> tools/godot/sounds/nature.res (committed)

A loop has no seam: grains that run past its end go on at its start, and its filters run round it.
How loud each one is comes from levels.json: the level of the sound it replaces, weighted as the ear hears.
"""
import json, os, sys, zlib
from multiprocessing import Pool
os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
from scipy.signal import butter, sosfilt, resample, resample_poly

SR, OUT = 48000, 44100
HERE = os.path.dirname(os.path.abspath(__file__))
TO = os.path.join(HERE, '..', '..', '..', '.cache', 'godot-bake', 'nature')
S, LOOP, WIDE = {}, set(), set()   # id -> maker; the ones that go round; the ones kept in stereo


def sound(id, loop=False, wide=False):
    def put(f):
        S[id] = f
        if loop: LOOP.add(id)
        if wide: WIDE.add(id)
        return f
    return put


# ---- material
_kept = {}
def take(id, seed=0, dur=None, wide=False, **req):
    """One take of a recording, mono unless asked, loudest sample 1."""
    key = (id, seed, dur, wide, tuple(sorted(req.items())))
    if key not in _kept:
        from earshot.sounds import registry
        if dur: req['dur'] = dur
        y = np.asarray(registry.render(id, seed=seed, **req)[0], float)
        if y.ndim == 1: y = y[:, None]
        y = y if wide else y.mean(1)
        _kept[key] = y / (np.abs(y).max() + 1e-9)
    return _kept[key].copy()

def pitch(y, semis): return resample_poly(y, 1000, max(1, int(round(1000 * 2 ** (semis / 12)))), axis=0)
def _f(kind, y, hz, order, round_):
    s = butter(order, min(hz, SR * .49), kind, fs=SR, output='sos')
    if not round_: return sosfilt(s, y, axis=0)
    return sosfilt(s, np.concatenate([y, y]), axis=0)[len(y):]
def low(y, hz, loop=False, order=2): return _f('low', y, hz, order, loop)
def high(y, hz, loop=False, order=2): return _f('high', y, hz, order, loop)
def fade(y, a=.003, b=.03):
    n, m = max(1, int(a * SR)), max(1, int(b * SR)); w = np.ones(len(y))
    w[:n] = np.linspace(0, 1, n); w[-m:] *= np.linspace(1, 0, m) ** 2
    return y * (w if y.ndim == 1 else w[:, None])
def cut(y, a, b=None, i=.003, o=.03): return fade(y[int(a * SR):None if b is None else int(b * SR)], i, o)
def onset(y, share=.25):
    """The time a noise begins in earnest."""
    return int(np.argmax(np.abs(y) > share * np.abs(y).max())) / SR
def struck(y, before=.004): return cut(y, max(0, onset(y) - before))
def mix(*layers, long=None):
    """(sound, dB, at seconds) on one line."""
    layers = [(l + (0, 0))[:3] if isinstance(l, tuple) else (l, 0, 0) for l in layers]
    n = max(int(at * SR) + len(y) for y, _, at in layers) if long is None else int(long * SR); o = np.zeros(n)
    for y, db, at in layers:
        i = int(at * SR); k = min(len(y), n - i)
        if k > 0: o[i:i + k] += y[:k] * 10 ** (db / 20)
    return o
def rms(y): return np.sqrt(np.mean(y ** 2)) + 1e-9
def even(y): return y / rms(y)
def ring(y, long, over=1.2):
    """A piece of a longer recording that goes round: its end runs into its start."""
    n, k = int(long * SR), int(over * SR); assert len(y) >= n + k, (len(y) / SR, long)
    w = np.linspace(0, 1, k); w = w if y.ndim == 1 else w[:, None]
    o = y[:n].copy(); o[:k] = o[:k] * np.sqrt(w) + y[n:n + k] * np.sqrt(1 - w); return o
def calm(y, over=.5, keep=.35):
    """Round a loop, takes the swelling out of it: gusts and waves are the game's to make."""
    p = (y ** 2 if y.ndim == 1 else (y ** 2).mean(1)); n = int(over * SR); c = np.cumsum(np.concatenate([p, p, p]))
    e = np.sqrt((c[len(p) + n // 2:2 * len(p) + n // 2] - c[len(p) - n + n // 2:2 * len(p) - n + n // 2]) / n) + 1e-6
    g = (e.mean() / e) ** (1 - keep); return y * (g if y.ndim == 1 else g[:, None])
def hiss(r, long, slope=1.0):
    """Noise that goes round, its power falling by `slope` with the pitch."""
    n = int(long * SR); f = np.fft.rfftfreq(n, 1 / SR); a = np.zeros(len(f)); a[1:] = f[1:] ** (-slope / 2)
    a[f < 18] = 0; return even(np.fft.irfft(a * np.exp(1j * r.uniform(0, 2 * np.pi, len(f))), n))
def shower(r, takes, long, rate, spread=2.0, soft=9.0, grain=None, shift=0.0):
    """Grains strewn round a loop, `rate` a second: each a little higher or lower, most of them softer."""
    n = int(long * SR); o = np.zeros(n); bank = [pitch(t, shift + spread * k) for t in takes for k in (-1, -.5, 0, .5, 1)]
    for k in range(int(rate * long)):
        y = bank[r.integers(len(bank))]; g = 10 ** (-soft * r.random() ** .7 / 20)
        if grain:
            m = min(len(y), int(grain * SR * r.uniform(.6, 1.4))); a = r.integers(0, max(1, len(y) - m)); y = fade(y[a:a + m], .004, grain * .4)
        i = int((k + r.random()) / (rate * long) * n); y = y[:n]; e = min(len(y), n - i)
        o[i:i + e] += y[:e] * g; o[:len(y) - e] += y[e:] * g
    return o


OCT = 31.25 * 2.0 ** np.arange(10)
def _octaves(y, sr):
    f = np.fft.rfftfreq(len(y), 1 / sr); p = np.abs(np.fft.rfft(y)) ** 2; b = np.array([p[(f >= c / 1.414) & (f < c * 1.414)].sum() for c in OCT]); return 10 * np.log10(b / b.sum() + 1e-7)
def like(y, name, v, share=.8):
    """Brings a tyre to the colour of the player's own recording of it, so one runs into the other as the truck
    gathers speed; a faster tyre keeps a little more of its top. Round a loop."""
    import soundfile as sf
    own, sr = sf.read(os.path.join(HERE, '..', '..', '..', 'public', 'audio', 'world', name + '.wav')); own = own if own.ndim == 1 else own.mean(1)
    d = share * (_octaves(own, sr) - _octaves(y, SR)) + .5 * np.log2(max(v, 3) / 6) * np.linspace(-1, 1, 10); d = np.clip(d - d[3:8].mean(), -14, 10)
    f = np.fft.rfftfreq(len(y), 1 / SR); return np.fft.irfft(np.fft.rfft(y) * 10 ** (np.interp(np.log2(np.maximum(f, 1)), np.log2(OCT), d) / 20), len(y))


# ---- feet: five of each, so a walk is never the same foot twice
def _feet(name, f, n=5):
    for q in range(n): sound('step_%s%d' % (name, q))(lambda r, q=q: f(r, q))
def _sole(q, hz=900): return low(struck(take('step/concrete', 1 + q % 4)), hz)[:int(.16 * SR)]
_feet('grass', lambda r, q: mix((pitch(struck(take('step/lawn', q)), r.uniform(-1, 1.5)), 0), (high(cut(take('cloth/rustle', q), .05, .3, .02, .15), 1800), -13, .02), (cut(take('step/leaves', q), 0, .22, .01, .15), -19, .03)))
_feet('dirt', lambda r, q: mix((pitch(struck(take('step/lawn', q + 5)), -2 + r.uniform(-1, 1)), 0), (fade(_sole(q, 500)), -5), (low(struck(take('step/pebbles', q)), 3200)[:int(.3 * SR)], -11, .012)))
_feet('mud', lambda r, q: mix((pitch(struck(take('step/mud', q)), -1.5 + r.uniform(-1, 1)), 0), (low(struck(take('land/dirt', q)), 260), -7)))
_feet('gravel', lambda r, q: mix((pitch(struck(take('step/pebbles', q)), r.uniform(-1.5, 1)), 0), (fade(_sole(q, 400)), -9)))
_feet('rock', lambda r, q: mix((struck(take('step/concrete', 1 + q))[:int(.34 * SR)], 0), (high(struck(take('step/pebbles', q + 3)), 1500)[:int(.2 * SR)], -17, .02)))
_feet('asphalt', lambda r, q: mix((low(pitch(struck(take('step/concrete', 1 + q)), -2 + r.uniform(-.7, .7)), 2600)[:int(.32 * SR)], 0), (high(cut(take('cloth/rustle', q + 3), .1, .24, .02, .1), 2500), -20, .03)))
_feet('snow', lambda r, q: mix((pitch(cut(take('step/powder', q), .08), r.uniform(-1.5, 1)), 0), (low(struck(take('land/dirt', q)), 220), -12, .1)))
_feet('water', lambda r, q: mix((pitch(struck(take('step/puddle', q)), -2 + r.uniform(-1, 1)), 0), (struck(take('splash/plunge', q)), -8, .05)))
_feet('sand', lambda r, q: mix((low(pitch(cut(take('step/powder', q + 7), .15), -3 + r.uniform(-1, 1)), 3400), 0), (low(struck(take('land/dirt', q)), 240), -7, .06)))
_feet('wood', lambda r, q: mix((struck(take('step/floorboard', q)), 0), (struck(take('land/wood', q)), -13)))
_feet('forest', lambda r, q: mix((pitch(struck(take('step/lawn', q + 9)), -1), -2), (pitch(struck(take('step/leaves', q)), r.uniform(-2, 0)), -8), (struck(take('step/twigs', q)), -13 if q % 2 else -30, .04)))


# ---- tyres. Slow, a tread picks its way; fast, the pieces run together and the carcass hums under them.
SPEED = {'slow': 3.0, 'mid': 9.0, 'fast': 20.0}
def roll(r, v, long, body, hum=0.0, deep=0.0, lug=.115):
    """`body` over the rumble of the casing, and the lugs of the tread passing `v / lug` times a second."""
    o = even(body)
    if deep: o = o + deep * low(high(hiss(r, long, 1.6), 38, True), 90 + 9 * v, True) * 1.4
    if hum:
        n = len(o); t = np.arange(n) / n; k = max(1, round(v / lug * long)); wander = .22 * np.sin(2 * np.pi * (3 * t + .3)) + .15 * np.sin(2 * np.pi * (7 * t + .8))
        o = o + hum * even(np.sin(2 * np.pi * k * t + 2.2 * wander) * (1 + .5 * even(low(hiss(r, long, .5), 6, True))))
    return o
def pebbles(k=10): return [struck(take('step/pebbles', i)) for i in range(k)]
def lawn(k=8): return [struck(take('step/lawn', i)) for i in range(k)]
def stones(k=6): return [struck(take('step/concrete', 1 + i))[:int(.2 * SR)] for i in range(k)]
def leaves(k=6): return [take('step/leaves', i) for i in range(k)]
def stalks(long, seed=0): return calm(ring(take('wind/trees', seed, 20), long), .4, .2)

def _gravel(r, v, long):
    n = {3: 34, 9: 90, 20: 170}[v]; crunch = shower(r, pebbles(), long, n, 3, 14, .16 if v > 5 else .22, -2.5)
    spit = shower(r, pebbles(), long, n * .12, 5, 10, .05, 5); return roll(r, v, long, even(low(crunch, 5200 + 160 * v, True)) + .32 * even(spit), 0, .55 + .012 * v)
def _dirt(r, v, long):
    n = {3: 16, 9: 46, 20: 95}[v]; soil = shower(r, lawn(), long, n, 3, 10, .2, -3); grit = low(shower(r, pebbles(), long, n * 1.1, 4, 14, .1, -1), 3600, True)
    return roll(r, v, long, even(soil) + (.5 + .015 * v) * even(grit), 0, .75 + .016 * v)
def _grass(r, v, long):
    n = {3: 14, 9: 40, 20: 80}[v]; blades = even(high(stalks(long), 700, True)) * .55 + even(shower(r, leaves(), long, n, 3, 12, .16, -2)) * .28
    return roll(r, v, long, even(shower(r, lawn(), long, n, 3, 9, .22, -1)) + blades * (1 + .02 * v), 0, .6 + .014 * v)
def _mud(r, v, long):
    n = {3: 10, 9: 28, 20: 60}[v]; wet = [struck(take('step/mud', i)) for i in range(8)]; suck = [take('drain/gurgle', i)[int(1 * SR):int(5 * SR)] for i in range(2)]
    body = even(low(shower(r, wet, long, n, 3, 9, .3, -3), 5200, True)) + .35 * even(low(shower(r, suck, long, n * .5, 4, 10, .18, -4), 1800, True))
    return roll(r, v, long, body + (.2 + .012 * v) * even(low(shower(r, [take('splash/plunge', i) for i in range(4)], long, n * .5, 4, 12, .25, -2), 6000, True)), 0, .55 + .012 * v)
def _snow(r, v, long):
    n = {3: 9, 9: 30, 20: 70}[v]; pack = [cut(take('step/powder', i), .12, .62, .06, .12) for i in range(8)]
    return roll(r, v, long, low(shower(r, pack, long, n, 2.5, 7, None if v < 5 else .24, -2.5), 5600, True), 0, .5 + .014 * v)
def _sand(r, v, long):
    n = {3: 12, 9: 34, 20: 75}[v]; pack = [low(cut(take('step/powder', i + 9), .12, .62, .06, .12), 3000) for i in range(8)]
    return roll(r, v, long, even(shower(r, pack, long, n, 3, 9, .3, -5)) + .3 * even(high(low(hiss(r, long, .6), 4200, True), 600, True)), 0, .8 + .014 * v)
def _rock(r, v, long):
    n = {3: 7, 9: 24, 20: 55}[v]; knock = shower(r, [low(s, 1500) for s in stones()], long, n, 3, 12, None, -4); scrub = low(shower(r, pebbles(), long, n * 2, 4, 14, .1, -3), 3000, True)
    return roll(r, v, long, even(knock) + .4 * even(scrub), .05, .7 + .014 * v)
def _wood(r, v, long):
    planks = [low(struck(take(i, q)), 4200, order=1) for i in ('land/wood', 'knock/hollow') for q in range(4)]; n = {3: 7, 9: 21, 20: 48}[v]
    return roll(r, v, long, even(shower(r, planks, long, n, 1.5, 5, None, -6)) + .3 * even(low(shower(r, stones(), long, n * 2, 3, 12, .1, -2), 3800, True)), .04, .7 + .012 * v)
def _water(r, v, long):
    wash = [take(i, q) for i in ('splash/plunge', 'step/puddle') for q in range(5)]; n = {3: 9, 9: 30, 20: 60}[v]
    run = even(calm(ring(take('stream/brook', 1, 20), long), .4, .2)); spray = even(high(calm(ring(take('hose/spray', 0, 10), long, .8), .4, .2), 900, True)) if long < 9 else 0
    return roll(r, v, long, even(shower(r, wash, long, n, 4, 9, None if v < 5 else .3, -4)) + run * (.7 - .02 * v) + spray * .035 * v, 0, .4 + .014 * v)
GROUND = {'gravel': (_gravel, ['fast']), 'dirt': (_dirt, ['mid', 'fast']), 'grass': (_grass, ['mid', 'fast']), 'mud': (_mud, ['mid', 'fast']), 'snow': (_snow, ['mid', 'fast']), 'rock': (_rock, ['slow', 'fast']),
          'sand': (_sand, ['slow', 'mid', 'fast']), 'wood': (_wood, ['slow', 'mid', 'fast']), 'water': (_water, ['slow', 'mid', 'fast'])}
OWN = {'gravel': 'tire_gravel_mid', 'dirt': 'tire_dirt_slow', 'grass': 'tire_grass_slow', 'mud': 'tire_mud_slow', 'snow': 'tire_snow_slow', 'rock': 'tire_rock_mid'}
def _tyre(r, g, f, w):
    v = int(SPEED[w]); y = calm(f(r, v, 7.3 if w == 'slow' else 8.1), .5, .45); return like(y, OWN[g], v) if g in OWN else high(y, 60, True)
for g, (f, l) in GROUND.items():
    for w in l: sound('tire_%s_%s' % (g, w), True)(lambda r, g=g, f=f, w=w: _tyre(r, g, f, w))
# Rain on a road: the film of water that the tread presses out and throws up.
@sound('tire_wet', True)
def _(r): return high(even(calm(ring(take('hose/spray', 0, 10), 7.0), .4, .1)) + .7 * even(calm(ring(take('rain/street', 0, 20), 7.0), .4, .2)) + .5 * even(shower(r, [take('splash/plunge', i) for i in range(5)], 7.0, 14, 4, 14, .14, 0)), 500, True)
@sound('spin_loose', True)
def _(r): return roll(r, 14, 6.1, even(shower(r, pebbles(), 6.1, 130, 5, 14, .1, -1)) + .5 * even(shower(r, lawn(), 6.1, 40, 4, 9, .16, -4)) + .25 * even(shower(r, stones(), 6.1, 7, 6, 10, None, 2)), .1, .7)
@sound('spin_snow', True)
def _(r): return roll(r, 14, 6.1, even(shower(r, [cut(take('step/powder', i), .12, .62, .06, .12) for i in range(8)], 6.1, 60, 4, 9, .14, 0)) + .4 * even(high(low(hiss(r, 6.1, .5), 5000, True), 900, True)), .12, .6)
@sound('skid_asphalt', True)
def _(r):
    cry = [cut(take('tyres/screech', i), .1, 1.6, .25, .35) for i in range(4)]; long = 5.2; o = np.zeros(int(long * SR))
    for k in range(8): y = pitch(cry[k % 4], r.uniform(-1.2, .8)); i = int(k * long / 8 * SR); idx = (np.arange(len(y)) + i) % len(o); o[idx] += y
    return even(calm(o, .3, .3)) + .35 * even(low(high(hiss(r, long, .8), 300, True), 2600, True))
@sound('skid_gravel', True)
def _(r): return roll(r, 12, 5.3, even(shower(r, pebbles(), 5.3, 150, 4, 12, .18, -3)) + .35 * even(shower(r, lawn(), 5.3, 40, 3, 9, .2, -5)) + .2 * even(shower(r, stones(), 5.3, 6, 5, 9, None, 0)), 0, .8)
@sound('rustle', True)
def _(r): return high(even(shower(r, leaves(), 4.3, 16, 3, 10, .3, -1)) + .8 * even(shower(r, [take('cloth/rustle', i) for i in range(4)], 4.3, 7, 3, 8, .3, 2)) + .7 * even(stalks(4.3)), 500, True)
@sound('knock')
def _(r): return mix((low(pitch(struck(take('step/concrete', 2)), -5), 2400)[:int(.16 * SR)], 0), (high(struck(take('metal/drop', 0)), 500)[:int(.2 * SR)], -15), (struck(take('knock/hollow', 1)), -6))
@sound('thump')
def _(r): return mix((low(struck(take('car_door/slam', 0)), 420)[:int(.42 * SR)], 0), (low(pitch(struck(take('heavy_drop/floor', 0)), -4), 700)[:int(.4 * SR)], -7), (fade(cut(take('floor/creak', 1), .2, .42, .02, .1)), -26, .06))
@sound('door')
def _(r): y = struck(take('car_door/slam', 1)); return mix((struck(take('lock/latch', 0)), -9), (y, 0, .07))
@sound('slam')
def _(r): return mix((pitch(struck(take('car_door/slam', 0)), -5), 0), (pitch(struck(take('heavy_drop/floor', 1)), -5), -6), (cut(take('chain/rattle', 1), .1, .6, .01, .3), -23, .08), (pitch(struck(take('land/dirt', 0)), -4), -5))
@sound('crash')
def _(r): return mix((pitch(struck(take('car_trunk/slam', 0)), -6), 0), (pitch(struck(take('metal/drop', 0)), -5), -4), (pitch(struck(take('metal/drop', 1)), -1), -10, .05), (pitch(struck(take('car_door/slam', 0)), -6), -1), (struck(take('can/drop', 0)), -14, .16), (cut(take('chain/rattle', 0), .1, .7, .01, .4), -20, .12))


# ---- wind, rain, thunder, fire, water
@sound('wind', True, True)
def _(r): return low(calm(take('wind/open', 0, 16, True), .7, .15), 2400, True)
@sound('breeze', True, True)
def _(r): return calm(take('wind/trees', 0, 24, True), 1.2, .45)
@sound('rain', True, True)
def _(r): a = take('rain/street', 0, 21, True); b = take('rain/leaves', 0, 21, True); n = min(len(a), len(b)); return ring(even(a[:n]) + .8 * even(b[:n]), 18)
@sound('drum', True, True)
def _(r): return ring(low(take('rain/tin_roof', 0, 20, True), 7000), 17)
@sound('drum_tent', True, True)
def _(r): a = take('rain/umbrella', 0, 20, True); b = take('rain/tent', 0, 20, True); n = min(len(a), len(b)); return ring(even(a[:n]) + .5 * even(b[:n]), 17)
for q, (a, b, s) in enumerate([('thunder/crack', 'thunder/distant', 0), ('thunder/roll', 'thunder/distant', 0), ('thunder/crack', 'thunder/roll', 1), ('thunder/roll', 'thunder/clap', 1)]):
    sound('thunder%d' % q)(lambda r, a=a, b=b, s=s: fade(mix((low(take(a, s), 3200), 0), (low(pitch(take(b, s), -2), 900), -5, .4)), .01, 2.2))
@sound('fire', True, True)
def _(r): return calm(take('fire/camp', 0, 24, True), .3, .5)
# A lake, not a sea: the wash of small waves on sand, now and then one that slaps a stone.
@sound('shore', True)
def _(r): a = calm(ring(take('waves/sand', 0, 30), 26), 1.5, .5); return low(even(a), 5200, True) + .42 * even(low(ring(take('waves/pebbles', 0, 30), 26), 3600, True)) + .5 * even(low(shower(r, [take(i, q) for i in ('splash/plunge', 'water/plop') for q in range(4)], 26, .8, 3, 12, None, -4), 2600, True))
@sound('brook', True)
def _(r): return take('stream/brook', 0, 20)
@sound('river', True)
def _(r): a = take('stream/brook', 2, 20); return even(calm(low(ring(np.concatenate([pitch(a, -7)]), 18), 4200, True), .6, .3)) + .55 * even(low(calm(ring(take('waves/rocks', 0, 24), 18), .6, .15), 2400, True)) + .35 * low(high(hiss(r, 18, 1.2), 60, True), 420, True)


# ---- water that is touched: the float, the fish, the oar
@sound('plop')
def _(r): return struck(take('water/plop', 1))[:int(.6 * SR)]
@sound('gulp')
def _(r): return mix((pitch(struck(take('water/plop', 0)), -5), 0), (pitch(struck(take('splash/plunge', 0)), -3), -8, .05))
@sound('splash')
def _(r): return mix((struck(take('splash/big', 0)), -3), (struck(take('step/puddle', 0)), 0), (struck(take('splash/plunge', 1)), -5, .16))
@sound('dip')
def _(r): return mix((pitch(struck(take('step/puddle', 2)), -5), 0), (low(pitch(struck(take('splash/plunge', 0)), -5), 3000), -2, .12), (low(pitch(take('stream/brook', 3, 20)[:int(.9 * SR)], -4), 2500) * np.hanning(int(.9 * SR) * 1000 // int(round(1000 * 2 ** (-4 / 12))) + 1)[:len(pitch(np.zeros(int(.9 * SR)), -4))], -9, .1))
@sound('lift')
def _(r):
    drip = [struck(take('water/drop', i)) for i in range(4)]; return mix((pitch(struck(take('splash/plunge', 0)), -1), -5), *[(pitch(drip[k % 4], r.uniform(-3, 4)), -6 - k * 1.7, .12 + k * .085 + r.uniform(0, .05)) for k in range(8)])
@sound('scrape')
def _(r): long = 1.35; n = int(long * SR); y = low(shower(r, pebbles(), long, 90, 3, 12, .14, -5), 3000) + .5 * low(shower(r, [take('drawer/wood', i) for i in range(2)], long, 9, 2, 6, .3, -5), 1400); return fade(even(y) * np.sin(np.pi * np.linspace(0, 1, n) ** .7) ** .6, .05, .3)
@sound('bump')
def _(r): return mix((pitch(struck(take('land/wood', 0)), -5), 0), (pitch(struck(take('knock/hollow', 0)), -7), -3), (low(struck(take('splash/plunge', 0)), 2500), -13, .06))
@sound('board')
def _(r): return mix((struck(take('land/wood', 1)), 0), (pitch(cut(take('floor/creak', 1), 0, .7, .03, .2), -3), -15, .14), (low(struck(take('splash/plunge', 1)), 2200), -15, .22))
@sound('whip')
def _(r): return mix((pitch(take('whip/swish', 0), 1), 0), (cut(take('bicycle/freewheel', 0), .1, .6, .05, .4), -24, .22))
@sound('run')
def _(r): return cut(take('bicycle/freewheel', 1), .2, .95, .01, .1)
@sound('reel')
def _(r): return cut(take('bicycle/freewheel', 0), .5, .63, .004, .04)


# ---- wood and the axe
def _split(q): return struck(take('knife/chop', q))[:int(.2 * SR)]
for q in range(5): sound('chop%d' % q)(lambda r, q=q: mix((pitch(struck(take('hammer/nail', 0))[:int(.3 * SR)], -8 + q * .6), -4), (pitch(_split(q), -7 + r.uniform(-1, 1)), 0), (low(pitch(struck(take('land/wood', q)), -2), 1400), -3), (high(pitch(struck(take('twigs/snap', q)), -4), 900)[:int(.14 * SR)], -10, .008)))
@sound('glance')
def _(r): return mix((pitch(_split(2), -3), 0), (high(struck(take('clash/sword', 0)), 1500), -15), (struck(take('knock/hollow', 2)), -5))
@sound('crack')
def _(r): t = [struck(take('twigs/snap', q))[:int(.2 * SR)] for q in range(4)]; return mix((pitch(t[0], -9), 0), (pitch(t[1], -6), -3, .022), (pitch(t[2], -4), -7, .06), (pitch(struck(take('break/crate', 0)), -2)[:int(.4 * SR)], -9), (pitch(t[3], -2), -11, .1))
@sound('creak')
def _(r): return mix((pitch(cut(take('floor/creak', 1), 0, .85, .04, .2), -7), 0), (pitch(cut(take('door/creak', 1), 0, .35, .02, .1), -9), -9, .25), *[(pitch(struck(take('twigs/snap', k))[:int(.1 * SR)], -7), -13, .5 + k * .19) for k in range(3)])
@sound('timber')
def _(r):
    # The trunk meets the ground 1.84 s after it lets go, as the falling tree on the screen does.
    y = take('tree/fall', 0); e = np.convolve(np.abs(low(y, 300)), np.ones(4800) / 4800, 'same'); a, b = int(1.2 * SR), int(3 * SR); hit = (a + int(np.argmax(e[a:b]))) / SR
    return fade(mix((cut(y, max(0, hit - 1.84), hit + 4.6), 0, max(0, 1.84 - hit)), (low(pitch(struck(take('heavy_drop/floor', 0)), -9), 300), -3, 1.84), (pitch(struck(take('land/dirt', 1)), -7), -4, 1.85)), .004, 1.6)
@sound('peg')
def _(r): return mix((struck(take('hammer/nail', 1))[:int(.32 * SR)], 0), (low(struck(take('land/dirt', 1)), 500), -8))
@sound('rope')
def _(r): return mix((take('leather/grab', 0), 0), (pitch(take('leather/grab', 1), -2), -2, .24), (pitch(cut(take('floor/creak', 1), .1, .4, .03, .1), 2), -22, .3))
@sound('canvas')
def _(r): return mix((take('cloth/flag', 0), 0), (take('cloth/rustle', 0), -4, .1))


# ---- beasts, bells, work in a shed
for q in range(3):
    sound('moo%d' % q)(lambda r, q=q: fade(low(pitch(take('cow/moo', q), [-1, 0, -2][q]), 3000), .05, .25))
    sound('baa%d' % q)(lambda r, q=q: fade(low(pitch(take('sheep/bleat', q), [0, -1.5, 1][q]), 5000), .02, .12))
    sound('caw%d' % q)(lambda r, q=q: mix(*[(pitch(struck(take('crow/caw', 1 + q)), -k * .4)[:int(.5 * SR)], -k * 1.5, k * [.46, .52, .58][q]) for k in range([2, 3, 2][q])]))
    sound('cowbell%d' % q)(lambda r, q=q: mix(*[(pitch(struck(take('note/cowbell', q)), [-9, -6, -12][q] + r.uniform(-.1, .1)), -g, at + r.uniform(0, .03)) for at, g in ((0, 0), (.21, 6), (.47, 3))], (pitch(struck(take('can/drop', q)), -5)[:int(.12 * SR)], -14)))
@sound('bell')
def _(r): return fade(mix((pitch(take('note/church_bell', 0), -5), 0), (pitch(struck(take('anvil/strike', 0)), -14), -20)), .001, 1.2)
@sound('flap')
def _(r): return fade(take('wings/flap', 0), .004, .2)
@sound('fly0')
def _(r): y = take('fly/buzz', 0); return y * np.hanning(len(y))
@sound('fly1')
def _(r): y = pitch(take('fly/buzz', 1), -2); return y * np.hanning(len(y))
@sound('bee')
def _(r): y = take('bee/buzz', 0); return y * np.hanning(len(y))
sound('work0')(lambda r: low(struck(take('anvil/strike', 0)), 3400))
sound('work1')(lambda r: low(struck(take('hammer/nail', 0))[:int(.45 * SR)], 3000))
sound('work2')(lambda r: low(pitch(struck(take('anvil/strike', 1)), -3), 2800))


# ---- gear: the pump, the can, the jack, the wheel nuts, doors, the motor saw
@sound('pump', True)
def _(r): return ring(pitch(take('motorboat/run', 0)[int(.8 * SR):int(5.2 * SR)], -6), 4.0, .8)
@sound('hiss', True)
def _(r): return high(calm(ring(take('hose/spray', 1, 8), 5.0), .3, .1), 1800, True)
@sound('flow', True)
def _(r): return low(calm(ring(pitch(take('faucet/run', 0)[int(.3 * SR):int(3 * SR)], -5), 2.6, .7), .3, .2), 2200, True)
@sound('glug', True)
def _(r): y = take('drain/gurgle', 1)[int(.6 * SR):int(5.4 * SR)]; return even(ring(pitch(y, -3), 4.2, .8)) + .5 * even(ring(pitch(take('drink/pour', 0)[int(.4 * SR):int(4.4 * SR)], -4), 4.2, .8))
sound('click')(lambda r: struck(take('lock/latch', 0)))
sound('clack')(lambda r: mix((pitch(struck(take('lock/latch', 1)), -5), 0), (low(pitch(struck(take('metal/drop', 0)), -2), 1800)[:int(.2 * SR)], -9)))
@sound('nut')
def _(r): y = take('ratchet/wrench', 1); a = onset(y, .4); return cut(y, a, a + .34, .004, .06)
sound('thud')(lambda r: mix((pitch(struck(take('ball/bounce', 0)), -9), 0), (pitch(struck(take('land/dirt', 0)), -3), -2), (struck(take('ball/bounce', 1)), -12, .24)))
@sound('burst')
def _(r): return mix((pitch(struck(take('balloon/burst', 0)), -5), 0), (fade(high(take('hose/spray', 2, 8)[int(1 * SR):int(2.1 * SR)], 1200) * np.linspace(1, 0, int(2.1 * SR) - int(1 * SR)) ** 1.5), -7, .02))
@sound('gate')
def _(r): y = take('garage_door/open', 0); return fade(mix((pitch(cut(y, 1.2, 3.3, .15, .3), -4), 0), (pitch(cut(take('door/creak', 0), 0, 1.4, .05, .3), -6), -7, .1)), .1, .3)
sound('gatestop')(lambda r: mix((pitch(struck(take('door/slam', 0)), -5), 0), (pitch(struck(take('land/wood', 0)), -6), -3), (cut(take('chain/rattle', 0), .2, .7, .01, .3), -20, .05)))
@sound('hangar_roll')
def _(r): y = take('garage_door/open', 0); return fade(cut(y, 3.6, 7.4, .12, .3), .1, .35)
def _saw(): return pitch(take('chainsaw/cut', 0), -3)   # the game turns it up to 1.33 at full gas
@sound('saw', True)
def _(r): return calm(ring(_saw()[int(2.1 * SR):int(6.0 * SR)], 3.1, .7), .25, .1)
sound('cord')(lambda r: fade(mix((cut(take('zipper/jacket', 0), .05, .6, .02, .2), -6), (cut(_saw(), 0, .9, .01, .2), 0)), .01, .15))
@sound('catch')
def _(r): return cut(_saw(), 1.13, 2.2, .03, .25)
@sound('choke')
def _(r): y = _saw(); return pitch(cut(y, 6.1, 6.85, .02, .4), -3)
for q in range(3): sound('page%d' % q)(lambda r, q=q: fade(take('page/turn', q), .01, .1))
sound('book')(lambda r: mix((struck(take('book/shut', 0)), 0), (struck(take('book/place', 0)), -5, .05)))


# ---- out
def aweight(y, sr):
    f = np.fft.rfftfreq(len(y), 1 / sr); f2 = f ** 2
    a = 1.2589 * 12194 ** 2 * f2 ** 2 / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2)); return np.fft.irfft(np.fft.rfft(y) * a, len(y))
def loud(y, sr, loop):
    """dB as the ear weighs it: the whole of a loop, the loudest eighth of a second of a stroke."""
    p = aweight(y if y.ndim == 1 else y.mean(1), sr) ** 2
    if loop: return 10 * np.log10(p.mean() + 1e-12)
    n = min(len(p), sr // 8); c = np.concatenate([[0], np.cumsum(p)]); return 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)
def make(id):
    import soundfile as sf
    r = np.random.default_rng(zlib.crc32(id.encode())); y = np.asarray(S[id](r), float); loop = id in LOOP
    if y.ndim == 2 and id not in WIDE: y = y.mean(1)
    y = y - y.mean(0)
    if loop: y = resample(y, int(round(len(y) * OUT / SR)), axis=0)   # by its spectrum: the seam stays shut
    else: y = resample_poly(high(y, 25), 147, 160, axis=0); k = int(.004 * OUT); w = np.linspace(1, 0, k); y[-k:] *= w if y.ndim == 1 else w[:, None]
    now, want = loud(y, OUT, loop), json.load(open(os.path.join(HERE, 'levels.json'))).get(id)
    if want is None: return id, 'levels.json does not name it'
    y = y * 10 ** ((want - now) / 20); top = np.abs(y).max(); held = ''
    if top > .97:   # a soft knee for the few samples that stand out; the rest is untouched
        k = .7; o = np.abs(y) > k; y[o] = np.sign(y[o]) * (k + (.97 - k) * np.tanh((np.abs(y[o]) - k) / (.97 - k))); held = ' tepe %.1f dB, son %.1f' % (20 * np.log10(top), loud(y, OUT, loop) - want)
    sf.write(os.path.join(TO, id + '.wav'), y, OUT, subtype='PCM_16')
    return id, '%.2f s %.1f dB%s' % (len(y) / OUT, want, held)
def _safe(id):
    try: return make(id)
    except Exception as e: return id, 'HATA %s: %s' % (type(e).__name__, e)
if __name__ == '__main__':
    os.makedirs(TO, exist_ok=True); ids = [i for i in (sys.argv[1:] or S)]; bad = 0
    with Pool(min(4, os.cpu_count() or 1)) as p:
        for id, say in p.imap_unordered(_safe, ids): bad += 'HATA' in say or 'does not' in say; print('%-18s %s' % (id, say), flush=True)
    json.dump({'loops': sorted(LOOP), 'tires': [['tire_%s_%s' % (g, w), g, SPEED[w]] for g, (_, l) in GROUND.items() for w in l]}, open(os.path.join(TO, 'list.json'), 'w'))
    print(len(ids), 'ses,', bad, 'hata'); sys.exit(bool(bad))
