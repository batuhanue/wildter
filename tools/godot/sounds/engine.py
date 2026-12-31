"""The engines: one for every vehicle, each at eight speeds, off and on the throttle.

  node tools/godot/art/cars/voices.mjs                       (the bare pressure in each exhaust, from Engine Simulator)
  python tools/godot/sounds/engine.py [ids]                  -> .cache/godot-bake/voices/<id>/{*.wav, bank.json}
  godot --headless --path godot --script res://tools/voices.gd   -> godot/world/voices, kept in tools/godot/voices

Needs earshot (see make.py), numpy, scipy, soundfile. Two sources make a voice. The beat is the simulated breath of that
vehicle's own cylinders, through a pipe as long as its own and a silencer of its own. The machine around it is texture
taken from earshot's public-domain recordings of running engines, a diesel's for diesels. A loop holds whole turns of the
cycle and starts at the same crank angle at every speed, so the game can play neighbours locked to each other
(godot/scripts/motor.gd). All filters run round the loop, so there is no seam.
"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np, soundfile as sf

SR = 44100
ROOT = Path(__file__).resolve().parents[3]
DRY, OUT = ROOT / '.cache/godot-bake/dry', ROOT / '.cache/godot-bake/voices'
BANDS = np.array([31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000.])

# What is heard a few metres off, octave by octave (dB): real engines keep their weight between 250 Hz and 4 kHz.
LOAD = [-20, -9, -6, -6, -6, -8, -11, -17, -25, -40]
COAST = [-20, -9, -7, -6, -7, -10, -14, -19, -28, -42]

def describe(d):
    """What the vehicle's numbers mean for its sound. The dice are its own and always fall the same."""
    r = np.random.default_rng(1000 + d['seed']); one = d['litres'] / d['n']; big = (2.4 / d['litres']) ** .30 * (4.4 / d['pipe']) ** .35; base = 122 * big * r.uniform(.93, 1.08)
    ratio = np.array([1, 2.25, 4.7, 9.4, 17.5]) * r.uniform(.86, 1.16, 5); sport, van, dz, turbo = d['sport'], d['van'], d['diesel'], d['turbo']
    return dict(pipe=d['pipe'], tail=base * ratio, gain=db(r.uniform(-4, 4, 5)), box=(.011 if sport else .026 if van else .018) * r.uniform(.85, 1.2) * (d['litres'] / 2.4) ** .2,
                suck=(1.45 if sport else .55 if turbo else 1.0) * (.55 if dz else 1), air=165 * (.55 / one) ** .25 * r.uniform(.88, 1.14), iron=(1.5 if dz else .85) * (1.15 if van and d['row'] == 'H' else 1) * r.uniform(.85, 1.15),
                bright=(1.6 if sport else -1.0 if van else 0) + (.5 if d['litres'] < 1.7 else -.5 if d['litres'] > 4 else 0), tilt=r.uniform(-2.2, 2.2, 10), size=-1.5 * np.log2(one / .5) + r.uniform(-1.2, 1.2))

db = lambda v: 10 ** (np.asarray(v, float) / 20)
rms = lambda y: float(np.sqrt((y * y).mean()) + 1e-12)


def around(y, H):
    """Filter a loop as a loop; H(frequencies) is the answer of the thing it goes through."""
    return np.fft.irfft(np.fft.rfft(y) * H(np.fft.rfftfreq(len(y), 1 / SR)), len(y))

def lp(hz, n=1): return lambda f: 1 / (1 + 1j * f / hz) ** n
def hp(hz, n=1): return lambda f: (1j * f / hz / (1 + 1j * f / hz)) ** n
def tones(at, q, g=None):
    """A few broad resonances side by side."""
    def H(f):
        s = 1j * np.maximum(f, 1e-3); o = 0
        for i, a in enumerate(at): o = o + (1 if g is None else g[i]) * (s * a / q) / (a * a - f * f + s * a / q)
        return o
    return H

def balance(y):
    P = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR)
    return np.array([10 * np.log10(P[(f >= b / 2 ** .5) & (f < b * 2 ** .5)].sum() + 1e-12) for b in BANDS])

def towards(y, want, how, most=26):
    """Shift the balance of octaves towards `want`; smooth between them, so harmonics keep their own order."""
    have = balance(y); d = np.asarray(want, float) - have; d -= d[3:7].mean(); d = np.clip(d * how, -most, most)
    return around(y, lambda f: db(np.interp(np.log2(np.maximum(f, 8)), np.log2(BANDS), d)))

def weight(y):
    """How loud it is to an ear (A curve), in dB."""
    def A(f):
        f2 = f * f + 1e-9; return 1.2589 * 12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    return 20 * np.log10(rms(around(y, A)))


def cycles(path, rpm):
    """The recording folded into turns of the cycle, each on 4096 steps of crank angle."""
    y, _ = sf.read(path); T = 120 / rpm * SR; k = int(len(y) // T); a = (np.arange(4096) / 4096)[None, :] + np.arange(k)[:, None]
    c = np.interp(a * T, np.arange(len(y)), y); return c - c.mean()

def turn(c, like):
    """How far to turn c round so that its strokes fall where those of `like` do."""
    F = np.fft.rfft; m = lambda z: np.fft.irfft(F(z) * (np.arange(2049) < 64), 4096)
    return int(np.argmax(np.fft.irfft(F(m(like)) * np.conj(F(m(c))), 4096)))

def burst(rng, modes, tau, n):
    """Metal that is hit once: its own few tones, gone in milliseconds, and the scrape of the contact."""
    t = np.arange(n) / SR; o = np.zeros(n)
    for m in modes: o += rng.uniform(.5, 1) * np.sin(2 * np.pi * m * rng.uniform(.96, 1.04) * t + rng.uniform(0, 6)) * np.exp(-t / (tau * (1500 / m) ** .5))
    return (o / len(modes) + .5 * rng.standard_normal(n) * np.exp(-t / (tau * .3))) * np.minimum(1, t / .00012)

def strike(o, at, y):
    i = (int(at) + np.arange(len(y))) % len(o); np.add.at(o, i, y)


_heard = {}
def running(kind, semis, N, seed):
    """N samples of a real engine's own rattle and rush, its beat taken out: grains of steady running, laid over each other."""
    if (kind, semis) not in _heard:
        from earshot.sounds import registry
        from scipy.signal import resample_poly
        got = []
        for id, take, a, b in dict(diesel=(('car_engine/start', 0, 2.0, 3.9),), petrol=(('car_engine/start', 2, 2.0, 3.9), ('car_engine/start', 1, 1.7, 2.6)), sport=(('motorboat/run', 0, 1.0, 5.0), ('car_engine/start', 2, 2.0, 3.9)))[kind]:
            y = np.asarray(registry.render(id, seed=take)[0], float); y = (y.mean(1) if y.ndim > 1 else y)[int(a * SR):int(b * SR)]; y = resample_poly(y, 1000, int(round(1000 * 2 ** (semis / 12)))); got.append(y / rms(y))
        _heard[kind, semis] = got
    r = np.random.default_rng(seed); g = 5200; w = np.hanning(g); o = np.zeros(N); hop = N / round(N / 700)
    for q in range(round(N / 700)):
        y = _heard[kind, semis][q % len(_heard[kind, semis])]; i = r.integers(0, len(y) - g); strike(o, q * hop, y[i:i + g] * w * r.choice((-1, 1)))
    e = np.sqrt(np.maximum(around(o * o, lp(25, 2)), 1e-9)); o = o / e; return o / rms(o)


def make(name, car, dry, rpm, on, ref):
    """One loop. Returns it and the mean cycle, for the next speed to be turned to."""
    n, knock = dry['n'], dry['diesel']; rng = np.random.default_rng(7)     # the same small faults at every speed
    k = (rpm - dry['speeds'][0]) / (dry['speeds'][-1] - dry['speeds'][0]); P = round(120 * SR / rpm); C = max(8, round(1.75 * SR / P)); N = P * C
    c = cycles(DRY / name / ('%s_%04d.wav' % ('on' if on else 'off', rpm)), rpm); c = np.roll(c, turn(c.mean(0), ref), axis=1) if ref is not None else c
    mean = c.mean(0); c = c / np.abs(mean).max()
    # No two turns are alike, least of all at idle: the breath of each cylinder varies a little on its own.
    ang = np.arange(N) / P; which = rng.integers(0, len(c), C)
    loose = .05 + .10 * (1 - k) ** 2 * (0 if on else 1); own = 1 + rng.uniform(-.09, .09, n); amp = own[None, :] * (1 + rng.normal(0, loose, (C, n)))
    g = np.interp(ang * n, np.arange(C * n + 1), np.append(amp.reshape(-1), amp.reshape(-1)[0]))
    turnno = ang.astype(int); f = (ang % 1) * 4096; i = f.astype(int); w = np.clip((ang % 1) * 12, 0, 1)
    a = c[which[turnno], i % 4096] * (1 - f % 1) + c[which[turnno], (i + 1) % 4096] * (f % 1); b = c[which[(turnno - 1) % C], i % 4096]
    p = (b * (1 - w) + a * w) * g; p -= p.mean()

    # --- the exhaust. A strong pulse outruns its own foot and arrives as a front: that is what crackles.
    slope = np.percentile(np.abs(np.diff(p)), 99.8); s = (.97 if on else .85) / slope
    x = np.arange(N); q = np.interp(np.arange(N), np.maximum.accumulate(np.concatenate([x - N - s * p, x - s * p, x + N - s * p])), np.concatenate([p, p, p]))
    d = car['pipe'] * 2 / 520; back = lambda f: 1 / (1 + (.42 if on else .5) * np.exp(-2j * np.pi * f * d) * lp(900)(f))
    out = around(q, lambda f: hp(min(170, .75 * rpm * n / 120))(f) * back(f) * (.55 + tones(car['tail'][:1], .8, car['gain'][:1] ** .5)(f) + 1.2 * tones(car['tail'][1:], 2.0, car['gain'][1:])(f))); out /= rms(out)
    # The silencer: a beat goes in, and comes out as a hundred small ones that fill the gap to the next.
    r = np.random.default_rng(300 + dry['seed']); m = int(.16 * SR); t = np.arange(m) / SR; can = r.standard_normal(m) * (np.exp(-t / car['box']) * .8 + np.exp(-t / (car['box'] * 2.6)) * .2) * np.minimum(1, t / .0012)
    can = np.append(can / np.sqrt((can * can).sum()), np.zeros(max(0, N - m)))[:N]; thru = np.fft.irfft(np.fft.rfft(out) * np.fft.rfft(can), N); thru /= rms(thru)
    out = out * (.42 if on else .30) + thru * .9; out = np.tanh(out / rms(out) * .5) / .5 if on else out; out /= rms(out)

    # --- the intake: every opening valve pulls at the air box, which answers with its own note.
    draw = np.zeros(N); at = (np.arange(C * n) + .37) * P / n; long = P * min(.22, .9 / n)
    for j, t0 in enumerate(at):
        m = int(long); u = np.arange(m) / m; strike(draw, t0, -np.sin(np.pi * u) ** 2 * (1 - .45 * np.cos(6 * np.pi * u)) * amp.reshape(-1)[(j + 1) % (C * n)])
    draw -= draw.mean(); gulp = around(draw, lambda f: hp(160)(f) ** 2 * (.25 + 1.5 * tones(car['air'] * np.array((1, 2.1, 4.1, 8.1)), 2.6, (1.2, 1, .9, .7))(f))); gulp /= rms(gulp)

    # --- the machine around it, breathing with each stroke but never falling silent between two.
    env = around(np.maximum(p, 0), lp(260, 2)); env = np.clip(env / (np.sqrt((env * env).mean()) + 1e-9), 0, 2.2)
    kind = 'diesel' if knock else 'sport' if dry['sport'] else 'petrol'; bed = running(kind, round(car['size']), N, 40 + int(rpm)); deep = (.42 if knock else .30) * (1 - .4 * k)
    bed = around(bed * (1 - deep + deep * env), lambda f: hp(420)(f)); bed /= rms(bed)

    y = out + gulp * car['suck'] * ((.30 + .50 * k) if on else .10) + bed * car['iron'] * ((.30 + .06 * k) if on else (.42 - .10 * k))
    want = np.array(LOAD if on else COAST, float) + car['tilt']; want[5:] += car['bright'] * np.arange(1, 6) * .6
    if knock: want[4:8] += (.5, 2, 2.5, 1)
    want[1:3] += (3 * (1 - k), 0); want[4:8] += (np.array([0, .8, 1.5, 2]) * (2 * k - 1)) * 1.4      # it opens up as it turns
    y = towards(y, want, .60)
    # Down low only the beat itself is heard as pitch. What differs from turn to turn is a rumble without one, which would sit
    # still while the engine climbs, so it is kept small; an even-firing engine also has little between its beats.
    F = np.fft.rfft(y); j = np.arange(len(F)); f = j * SR / N; low = 1 / (1 + (f / 330) ** 4); even = dry['row'] == 'I' or dry['row'] == 'V' and n == 6
    F *= 1 - low * np.where(j % C, .80, np.where(j % (C * n), .60 if even else .15, 0)); y = np.fft.irfft(F, N)
    # The ground and the walls of the bay: a few short echoes.
    y = around(y, lambda f: 1 + .30 * np.exp(-2j * np.pi * f * .0021) * lp(3000)(f) + .18 * np.exp(-2j * np.pi * f * .0047) * lp(2000)(f))
    y = around(y, hp(32, 2)); loud = (-17 + 7.5 * k) if on else (-23.5 + 8 * k); y *= db(loud - weight(y)); return y, mean


class Mixer:
    """The game's own way of playing the loops (godot/scripts/motor.gd), for starting, stopping and trying out."""
    def __init__(s, bank): s.bank, s.rows = bank, sorted({r for _, r in bank})
    def play(s, rpm, load, start=0.0):
        rpm = np.maximum(np.asarray(rpm, float), 1); load = np.clip(load, 0, 1); turns = start + np.cumsum(rpm / 120 / SR); L = np.log(np.array(s.rows, float)); x = np.interp(np.log(rpm), L, np.arange(len(L))); o = np.zeros(len(rpm))
        for i, r in enumerate(s.rows):
            g = np.clip(1 - np.abs(x - i), 0, 1); hot = np.nonzero(g > 0)[0]
            if not len(hot): continue
            for kind, h in (('on', np.sin(load[hot] * np.pi / 2)), ('off', np.cos(load[hot] * np.pi / 2))):
                y = s.bank[kind, r]; P = round(120 * SR / r); at = (turns[hot] * P) % len(y); j = at.astype(int); o[hot] += (y[j] * (1 - at % 1) + y[(j + 1) % len(y)] * (at % 1)) * np.sin(g[hot] * np.pi / 2) ** 1.4 * h
        return o


def events(dry, bank, car):
    """Starting, failing to, and stopping. The starter's pinion whines and strains against each compression."""
    n, knock, idle = dry['n'], dry['diesel'], dry['idle']; mix = Mixer(bank); rng = np.random.default_rng(11); hold = rms(mix.play(np.full(SR, idle), np.zeros(SR))); S = lambda t: int(t * SR)
    def starter(T, fade):
        t = np.arange(S(T)) / SR; up = 1 - np.exp(-t / .09); turns = np.cumsum((165 if knock else 200) * up / 60) / SR; squeeze = np.sin(2 * np.pi * turns * n / 2); rate = up * (1 - .20 * squeeze); a = np.cumsum((165 if knock else 200) * rate / 60) / SR * 2 * np.pi
        whine = sum(np.sin(a * 132 * h + h * h) * v for h, v in ((1, 1), (2, .6), (3, .35), (4, .15))) * (.6 + .4 * squeeze) + .5 * np.sin(a * 10 * 9)
        noise = rng.standard_normal(len(t)); F = np.fft.rfft(noise); f = np.fft.rfftfreq(len(t), 1 / SR); brush = np.fft.irfft(F * hp(1200)(f) * lp(4500, 2)(f), len(t)); puff = np.fft.irfft(np.fft.rfft(noise * np.maximum(squeeze, 0) ** 3) * hp(70)(f) * lp(420, 2)(f), len(t))
        y = whine / rms(whine) * .5 + brush / rms(brush) * .28 * (1 + .6 * squeeze) + puff / rms(puff) * .9; y *= up * np.minimum(1, (T - t) / fade); return y / rms(y) * hold * .95
    def clack(y, t0, g): u = burst(np.random.default_rng(5), (420, 900, 1700, 2900), .006, S(.05)); y[S(t0):S(t0) + len(u)] += u / rms(u) * hold * g; return y
    T = 1.35 + 2.35; y = np.zeros(S(T)); y[S(.05):S(.05) + S(1.42)] += starter(1.42, .10); clack(y, .02, 1.5)
    t = np.arange(S(T - 1.30)) / SR; rpm = np.interp(t, (0, .12, .42, .7, 1.3, 2.4), (260, 520, idle * 1.95, idle * 1.8, idle * 1.12, idle)); fire = mix.play(rpm, np.interp(t, (0, .1, .4, .7, 2.4), (.8, .8, .45, 0, 0)))
    y[S(1.30):S(1.30) + len(t)] += (fire * np.minimum(1, t / .05))[:len(y) - S(1.30)]
    if knock: y[S(1.0):S(1.3)] += .5 * mix.play(np.full(S(1.3) - S(1.0), 240), np.zeros(S(1.3) - S(1.0))) * (np.random.default_rng(3).random(S(1.3) - S(1.0)) > 0)
    y[-S(.6):] *= np.cos(np.linspace(0, np.pi / 2, S(.6))) ** 2
    no = clack(np.append(starter(2.7, .22), np.zeros(S(.25))), .0, 1.3)
    t = np.arange(S(1.5)) / SR; rpm = np.interp(t, (0, .12, 1.05, 1.5), (idle, idle * .97, 90, 20)); stop = mix.play(rpm, np.zeros(len(t))) * np.interp(rpm, (20, 90, 260, idle), (0, .25, .75, 1)); shake = burst(np.random.default_rng(8), (46, 71, 118), .09, S(.4)); stop[S(1.02):S(1.02) + len(shake)] += shake / rms(shake) * hold * .45; stop[-S(.12):] *= np.linspace(1, 0, S(.12))
    pop = []
    for v in range(3):
        r = np.random.default_rng(60 + v); m = S(.16); t = np.arange(m) / SR; u = r.standard_normal(m) * np.exp(-t / .012) + 1.6 * np.sin(2 * np.pi * r.uniform(95, 140) * t) * np.exp(-t / .03); pop.append(around(np.append(u, np.zeros(m)), lambda f: .3 + 1.4 * tones(car['tail'], 2.5)(f))[:m] * np.minimum(1, (m / SR - t) / .03))
    top = rms(bank['off', dry['speeds'][-2]]); return dict(start=y, failed=no, shutdown=stop, **{'pop%d' % v: p / rms(p) * top * 1.1 for v, p in enumerate(pop)})


def agree(y, C, orders, phase):
    """Give the low harmonics of a loop the phases of the first one made, or two neighbours could cancel where they meet."""
    F = np.fft.rfft(y); at = np.arange(1, orders + 1) * C; at = at[at < len(F)]; have = np.angle(F[at])
    if phase is None: return y, have
    F[at] *= np.exp(1j * (phase[:len(at)] - have)); return np.fft.irfft(F, len(y)), phase


def family(name):
    dry = json.loads((DRY / name / 'dry.json').read_text()); car = describe(dry); bank = {}; ref = phase = None
    for r in dry['speeds']:
        y, m = make(name, car, dry, r, True, ref); bank['on', r] = y; ref = m
        bank['off', r] = make(name, car, dry, r, False, ref)[0]
        for kind in ('on', 'off'): y = bank[kind, r]; bank[kind, r], phase = agree(y, round(len(y) * r / 120 / SR), 5 * dry['n'], phase)
    ev = events(dry, bank, car); g = .5; crest = lambda y: np.where(np.abs(y) < .7, y, np.sign(y) * (.7 + .27 * np.tanh((np.abs(y) - .7) / .27))); d = OUT / name; d.mkdir(parents=True, exist_ok=True)
    for f in d.glob('*.wav'): f.unlink()
    for (kind, r), y in bank.items(): y = crest(y * g); sf.write(d / ('%s_%04d.wav' % (kind, r)), np.append(y, y[:4]), SR, subtype='PCM_16')     # four samples past the seam, for the mixer to read
    for k, y in ev.items(): sf.write(d / (k + '.wav'), crest(y * g), SR, subtype='PCM_16')
    (d / 'bank.json').write_text(json.dumps(dict(anchors=dry['speeds'], period=[round(120 * SR / r) for r in dry['speeds']]))); return '%s %d silindir %.1f litre, egzoz %.1f m' % (name, dry['n'], dry['litres'], dry['pipe'])


def drive():
    """What every vehicle shares: gears under load, a turbine, a lever going home, the slack of a driveline."""
    N = SR * 2; t = np.arange(N) / SR; rng = np.random.default_rng(31); out = {}; tau = 2 * np.pi
    # Teeth in mesh, 500 a second: every tooth a little different, each shaft a little out of true.
    tooth = 1 + .22 * rng.standard_normal(25)[(t * 500).astype(int) % 25]; tooth = around(tooth, lp(900)); sway = 1 + .30 * np.sin(tau * 20 * t) + .22 * np.sin(tau * 29.5 * t + 1) + .10 * np.sin(tau * 3.5 * t)
    wob = .9 * np.sin(tau * 20 * t) + .5 * np.sin(tau * 29.5 * t); a = tau * 500 * t + wob; y = (np.sin(a) + .55 * np.sin(2 * a + .7) + .30 * np.sin(3 * a + 2) + .12 * np.sin(4 * a)) * tooth * sway
    h = around(rng.standard_normal(N), lambda f: hp(350)(f) * lp(2600, 2)(f)); y = y / rms(y) + .35 * h / rms(h) * np.maximum(0, 1 + np.sin(a)) / 1.4; out['mesh'] = y / rms(y) * .12, True
    # A compressor: blades far above, their unevenness below, air rushing through all of it.
    slow = around(rng.standard_normal(N), lp(6, 2)); slow /= rms(slow); a = tau * 2600 * t + 1.1 * slow; h = around(rng.standard_normal(N), lambda f: tones((2600, 5200), 1.6)(f) * hp(900)(f)); y = np.sin(a) * (1 + .2 * slow) + .3 * np.sin(a / 2 + 1); out['whistle'] = (y / rms(y) * .55 + h / rms(h)) * .09, True
    for v in range(2):     # the charge let go when the throttle shuts
        r = np.random.default_rng(70 + v); m = int(.42 * SR); u = np.arange(m) / SR; y = r.standard_normal(m); f0 = np.fft.rfftfreq(m, 1 / SR); y = np.fft.irfft(np.fft.rfft(y) * hp(1300, 2)(f0) * lp(6500, 2)(f0), m) * np.minimum(1, u / .012) * np.exp(-u / (.09 + .03 * v)) * (1 + .35 * np.sin(tau * (31 - 25 * u) * u)); out['psst%d' % v] = y / rms(y) * .10, False
    for v in range(4):     # dogs sliding into a gear, the lever's gate, the case answering
        r = np.random.default_rng(80 + v); m = int(.26 * SR); y = np.zeros(m)
        for at, modes, ta, g in ((0, (1350, 2100, 3400), .004, .45), (.018 + .006 * v, (150, 290, 520, 880), .020, 1.0), (.052 + .008 * v, (900, 1500, 2600), .006, .5)): b = burst(r, modes, ta, int(.15 * SR)); i = int(at * SR); y[i:i + len(b)] += b[:m - i] / rms(b) * g
        out['shift%d' % v] = y / np.abs(y).max() * .75, False
    for v in range(3):     # play in the joints taken up
        r = np.random.default_rng(95 + v); m = int(.30 * SR); y = np.zeros(m)
        for at, g in ((0, 1), (.021 + .008 * v, .55), (.047 + .01 * v, .25)): b = burst(r, (96, 180, 410, 760, 1240), .022, int(.2 * SR)); i = int(at * SR); y[i:i + len(b)] += b[:m - i] / rms(b) * g
        out['lash%d' % v] = y / np.abs(y).max() * .75, False
    d = OUT / 'drive'; d.mkdir(parents=True, exist_ok=True)
    for k, (y, loop) in out.items(): sf.write(d / (k + '.wav'), np.append(y, y[:4]) if loop else y * np.minimum(1, (len(y) - np.arange(len(y))) / 400), SR, subtype='PCM_16')
    (d / 'bank.json').write_text(json.dumps(dict(loops=[k for k, v in out.items() if v[1]]))); return 'drive %d' % len(out)


if __name__ == '__main__':
    print(drive())
    with Pool(3) as p:
        for s in p.imap_unordered(family, sys.argv[1:] or sorted(d.parent.name for d in DRY.glob('*/dry.json'))): print(s, flush=True)
