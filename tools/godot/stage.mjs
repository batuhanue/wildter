// The sounds of the catalogue and of the filmed moments, made from nothing: paper, pencil, rolling doors, lamps,
// a tyre letting go, a jack, and the tunes that play when a vehicle is ordered. 44.1 kHz stereo, 16 bit.
//   node tools/godot/stage.mjs   then   godot --headless --path godot --script res://tools/sound.gd
// Tunes of your own: put mp3, ogg or wav files into tools/godot/cheers and they are used in place of these.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
const RATE = 44100, OUT = new URL('../../.cache/godot-bake/stage/', import.meta.url); rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, pos = () => rnd() * .5 + .5;
const bell = (t, at, w) => Math.exp(-(((t - at) / w) ** 2)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
const pan = (l, r, i, v, p) => { l[i] += v * Math.cos((p + 1) * Math.PI / 4) * 1.2; r[i] += v * Math.sin((p + 1) * Math.PI / 4) * 1.2 };
/** Two-pole band filter whose middle can move. */
const band = () => { let a = 0, b = 0; return (x, f, q) => { const k = 2 * Math.sin(Math.PI * Math.min(f, 9000) / RATE); a += k * b; const h = x - a - b / q; b += k * h; return b } };
const low = () => { let a = 0; return (x, f) => a += (x - a) * (1 - Math.exp(-2 * Math.PI * f / RATE)) };
function save(name, seconds, fill, { peak = .8, room = 0, tail = 0 } = {}) {
  const n = Math.floor(seconds * RATE), l = new Float32Array(n), r = new Float32Array(n); fill(l, r, n);
  if (room) hall(l, r, room, tail || .72);
  let m = 1e-6; for (let i = 0; i < n; i++) { const e = Math.min(1, (n - i) / (RATE * .03)); l[i] *= e; r[i] *= e; m = Math.max(m, Math.abs(l[i]), Math.abs(r[i])) }
  const b = new Int16Array(n * 2); for (let i = 0; i < n; i++) { b[i * 2] = l[i] / m * peak * 32767; b[i * 2 + 1] = r[i] / m * peak * 32767 }
  const w = Buffer.alloc(44); w.write('RIFF'); w.writeUInt32LE(36 + n * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(RATE, 24); w.writeUInt32LE(RATE * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 4, 40);
  writeFileSync(new URL(`${name}.wav`, OUT), Buffer.concat([w, Buffer.from(b.buffer)])); console.log(name, seconds.toFixed(2) + ' s');
}
/** A small hall: six combs and two all-passes a side. */
function hall(l, r, wet, hold) {
  const run = (x, off) => {
    const y = new Float32Array(x.length);
    for (const d of [1557, 1617, 1491, 1422, 1277, 1356]) { const s = d + off, z = new Float32Array(s); let k = 0, f = 0; for (let i = 0; i < x.length; i++) { const v = z[k]; f = v * .72 + f * .28; z[k] = x[i] * .14 + f * hold * 1.18; y[i] += v; k = (k + 1) % s } }
    for (const d of [225 + off, 556 + off]) { const z = new Float32Array(d); let k = 0; for (let i = 0; i < x.length; i++) { const v = z[k], w = y[i] + v * .5; z[k] = w; y[i] = v - w * .5; k = (k + 1) % d } }
    return y;
  };
  const a = run(l, 0), b = run(r, 23); for (let i = 0; i < l.length; i++) { l[i] += a[i] * wet; r[i] += b[i] * wet }
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
/** A plucked steel string (Karplus and Strong), with the wood of the body under it. */
function pluck(l, r, at, m, g, { long = 2.6, soft = .5, side = 0 } = {}) {
  const f = hz(m), d = RATE / f, N = Math.floor(d), frac = d - N, z = new Float32Array(N + 2); let k = 0, was = 0; const lp = low();
  for (let i = 0; i < N + 2; i++) z[i] = lp(rnd(), 1200 + 7000 * (1 - soft)); const keep = 10 ** (-3 / (f * long)), n0 = Math.floor(at * RATE), body = band(), body2 = band(); let mean = 0; for (const v of z) mean += v / z.length; for (let i = 0; i < z.length; i++) z[i] -= mean;
  for (let i = 0; i + n0 < l.length && i < long * 1.4 * RATE; i++) { const a = z[k], b = z[(k + 1) % (N + 1)], v = a * (1 - frac * .5) + b * frac * .5; z[k] = (v * .5 + was * .5) * keep; was = v; k = (k + 1) % (N + 1); const w = v + body(v, 190, 3) * .5 + body2(v, 410, 4) * .3; pan(l, r, i + n0, w * g, side) }
}
/** A struck bar: kalimba, or a glockenspiel when `hard`. */
function bar(l, r, at, m, g, { long = 1.4, hard = 0, side = 0 } = {}) {
  const f = hz(m), n0 = Math.floor(at * RATE); for (let i = 0; i + n0 < l.length && i < long * 3 * RATE; i++) { const t = i / RATE; pan(l, r, i + n0, g * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / long * 2.2) + (.16 + .3 * hard) * Math.sin(2 * Math.PI * f * (hard ? 2.76 : 3.01) * t) * Math.exp(-t / long * 7) + (.05 + .16 * hard) * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / long * 16) + rnd() * .12 * Math.exp(-t * 260)) * Math.min(1, t * 900), side) }
}
/** Horns or strings, many a little apart. */
function choir(l, r, at, m, g, { long = 2, rise = .2, fall = .8, bright = 1400, voices = 4, side = 0 } = {}) {
  const n0 = Math.floor(at * RATE); for (let v = 0; v < voices; v++) { const f = hz(m) * (1 + (v - (voices - 1) / 2) * .0024), ph = pos() * 6.28, F = low(), F2 = low(), w = (v / Math.max(1, voices - 1) - .5) * .9 + side; let p = pos(); for (let i = 0; i + n0 < l.length && i < (long + fall) * RATE; i++) { const t = i / RATE, e = ease(t / rise) * (t > long ? ease(1 - (t - long) / fall) : 1); p = (p + f * (1 + .0022 * Math.sin(t * 31 + ph) * ease(t / .5)) / RATE) % 1; pan(l, r, i + n0, F2(F(p * 2 - 1, bright * (.35 + .65 * e)), bright * 1.6 * (.4 + .6 * e)) * e * g / voices, w) } }
}
function drum(l, r, at, g, f = 58, long = .3) { const n0 = Math.floor(at * RATE), F = low(); for (let i = 0; i + n0 < l.length && i < long * 4 * RATE; i++) { const t = i / RATE; pan(l, r, i + n0, g * (Math.sin(2 * Math.PI * (f * t + 1.4 * (1 - Math.exp(-t * 30)))) * Math.exp(-t / long) + F(rnd(), 900) * Math.exp(-t * 40) * 1.2), 0) } }

// ---- paper and pencil
for (let q = 0; q < 3; q++) save('page' + q, 1.15, (l, r, n) => {
  const a = band(), b = band(), c = low(), long = .92 + q * .05; let g = 0, gp = 0;
  for (let i = 0; i < n; i++) { const t = i / RATE, u = t / long, x = rnd(); if (pos() > .9994 - .0016 * (bell(u, .16, .1) + bell(u, .62, .2))) { g = .5 + pos(); gp = pos() * 900 } g *= .9955; const lift = bell(u, .15, .085), air = bell(u, .52, .2), land = u > .84 ? Math.exp(-(u - .84) * 26) * ease((u - .84) * 90) : 0; pan(l, r, i, a(x, 2300 + 1900 * u + 300 * q, 1.1) * (lift * .8 + air * .5) + b(x, 900 + 800 * Math.sin(u * 3), .8) * air * .55 + b(x, 3900 + gp, 2) * g * .5 * (lift + air * .8) + c(x, 420) * land * 1.5 + a(x, 2600, 1) * land * .35, .5 - u * 1.1) }
}, { peak: .5 });
save('pencil', .62, (l, r, n) => { const a = band(), b = band(); for (let i = 0; i < n; i++) { const t = i / RATE, down = ease(t / .02) * ease((.15 - t) / .03) * .7, up = ease((t - .19) / .03) * ease((.47 - t) / .08), v = down + up, x = rnd(), grain = .6 + .4 * Math.sin(t * 2 * Math.PI * 173 + Math.sin(t * 700)); pan(l, r, i, (a(x, 2500 + 1900 * up, 1.6) + b(x, 5600, 2) * .5) * v * grain + b(x, 1500, 3) * Math.exp(-Math.abs(t - .012) * 500) * 1.6, -.25) } }, { peak: .42 });
save('pencil_down', .4, (l, r, n) => { for (let i = 0; i < n; i++) { const t = i / RATE; let v = 0; for (const [at, g] of [[0, 1], [.09, .42], [.15, .2], [.19, .1]]) if (t > at) { const u = t - at; v += g * (Math.sin(6.283 * 1240 * u) * Math.exp(-u * 95) + Math.sin(6.283 * 2130 * u) * .5 * Math.exp(-u * 140) + rnd() * .5 * Math.exp(-u * 420)) } pan(l, r, i, v, .5) } }, { peak: .34, room: .12 });
save('book', .7, (l, r, n) => { const c = low(), a = band(); for (let i = 0; i < n; i++) { const t = i / RATE, x = rnd(); pan(l, r, i, c(x, 260) * Math.exp(-t * 16) * 3 + Math.sin(6.283 * 82 * t) * Math.exp(-t * 26) * .8 + a(x, 2600, 1) * bell(t, .1, .07) * .25, 0) } }, { peak: .6, room: .1 });
// ---- the hangar
save('hangar_roll', 3.7, (l, r, n) => { const c = low(), a = band(), s = band(), k = band(); let g = 0; for (let i = 0; i < n; i++) { const t = i / RATE, e = ease(t / .45) * ease((3.45 - t) / .5), x = rnd(), rail = .5 + .5 * Math.sin(6.283 * (5.2 * t + .4 * Math.sin(t * 2.1))) ** 8; if (pos() > .9997) g = 1; g *= .9984; pan(l, r, i, c(x, 170) * 3.2 * e * (.6 + .4 * rail) + a(x, 640 + 120 * Math.sin(t * 9), 5) * .5 * e * rail + s(x, 1880 + 260 * Math.sin(t * 5.3), 26) * .3 * e * Math.max(0, Math.sin(t * 7.1)) ** 3 + k(x, 2900, 9) * g * e * .7, Math.sin(t * 1.4) * .4) } for (const [at, v] of [[.02, .9], [3.42, 1.5]]) drum(l, r, at, v, 47, .16) }, { peak: .8, room: .35, tail: .8 });
save('lamp', 1.5, (l, r, n) => { const k = band(), h = low(); for (let i = 0; i < n; i++) { const t = i / RATE, x = rnd(); pan(l, r, i, (k(x, 1700, 2) * Math.exp(-t * 90) * 2 + Math.sin(6.283 * 140 * t) * Math.exp(-t * 34) * .9 + Math.sin(6.283 * 3100 * t) * Math.exp(-t * 60) * .18) + h(Math.sign(Math.sin(6.283 * 100 * t)), 900) * .06 * ease(t / .1) * ease((1.4 - t) / .9), 0) } }, { peak: .75, room: .5, tail: .82 });
// ---- the tyre and the jack
save('tyre_burst', 3.6, (l, r, n) => { const c = low(), a = band(), b = band(), f = low(); for (let i = 0; i < n; i++) { const t = i / RATE, x = rnd(), u = t - .055; pan(l, r, i, (x * Math.exp(-t * 95) * 1.5 + c(x, 700) * Math.exp(-t * 17) * 3.2 + Math.sin(6.283 * (62 * t + 1.7 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 11) * 1.3) + (u > 0 ? (a(x, 5200 - 1700 * ease(t / 3), 1.2) * .5 + b(x, 2500 - 900 * ease(t / 3), 2.4) * .28) * Math.exp(-u * 1.25) * ease(u / .05) * ease((3.4 - t) / .6) : 0) + f(x, 120) * 2.6 * Math.max(0, Math.sin(6.283 * (4.6 * t - .62 * t * t))) ** 6 * ease((3 - t) / 1.4) * ease(t / .3), .25) } }, { peak: .92, room: .1 });
for (let q = 0; q < 3; q++) save('ratchet' + q, .34, (l, r, n) => { for (let i = 0; i < n; i++) { const t = i / RATE; let v = 0; for (const [at, g] of [[.02, .35], [.1 + q * .012, 1], [.128 + q * .01, .5]]) if (t > at) { const u = t - at; v += g * (Math.sin(6.283 * (1650 + q * 90) * u) * Math.exp(-u * 110) * .6 + Math.sin(6.283 * 3420 * u) * Math.exp(-u * 170) * .4 + rnd() * Math.exp(-u * 300) + Math.sin(6.283 * 190 * u) * Math.exp(-u * 45) * .7) } pan(l, r, i, v, -.1) } }, { peak: .55, room: .08 });
// ---- music under the pictures
save('score_reveal', 11, (l, r) => { // a low swell, then the chord opens with the doors
  for (const m of [38, 45, 50]) choir(l, r, 0, m, .5, { long: 9, rise: 3.4, fall: 1.8, bright: 620, voices: 5 });
  for (const [at, ms] of [[3.1, [57, 62, 66]], [5.6, [59, 62, 67]], [7.6, [57, 62, 66, 69, 74]]]) for (const m of ms) choir(l, r, at, m, .3, { long: at > 7 ? 1.9 : 2, rise: .9, fall: 1.5, bright: 1700, voices: 4 });
  for (const [at, m] of [[3.3, 74], [3.75, 69], [4.2, 78], [5.7, 79], [6.15, 74], [6.6, 71], [7.7, 81], [8.0, 78], [8.3, 86]]) pluck(l, r, at, m - 12, .3, { long: 3, soft: .55, side: ((at * 7) % 1) - .5 });
  for (const [at, g] of [[3.05, .8], [5.55, .5], [7.55, 1]]) drum(l, r, at, g, 44, .5);
}, { peak: .62, room: .5, tail: .83 });
save('score_jack', 9.5, (l, r) => { // a lone guitar, patient
  for (const [at, m, g] of [[.1, 45, .6], [.5, 57, .4], [.95, 60, .4], [1.4, 64, .45], [2.3, 43, .6], [2.7, 55, .4], [3.15, 59, .4], [3.6, 62, .45], [4.5, 41, .6], [4.9, 57, .4], [5.35, 60, .4], [5.8, 65, .45], [6.7, 40, .65], [7.05, 56, .4], [7.4, 59, .42], [7.75, 64, .5]]) pluck(l, r, at, m, g, { long: 3.4, soft: .6, side: (m % 5) / 10 - .2 });
  for (const [at, m] of [[.1, 45], [2.3, 43], [4.5, 41], [6.7, 40]]) choir(l, r, at, m, .2, { long: 1.8, rise: .7, fall: .9, bright: 500, voices: 4 });
}, { peak: .55, room: .42, tail: .8 });
// ---- ordered: five short tunes
save('cheer0', 3.6, (l, r) => { [62, 66, 69, 74, 78].forEach((m, i) => pluck(l, r, .02 + i * .085, m - 12, .5, { long: 3, soft: .35, side: i * .16 - .32 })); [50, 57].forEach(m => pluck(l, r, 0, m, .5, { long: 3.4 })); [[.62, 74], [.78, 76], [.94, 78], [1.26, 81]].forEach(([t, m]) => bar(l, r, t, m, .4, { side: .2 })); drum(l, r, 0, .5); drum(l, r, 1.26, .6) }, { room: .35, tail: .78, peak: .78 });
save('cheer1', 3.8, (l, r) => { [[0, 55, .22], [.24, 60, .2], [.46, 64, .2], [.68, 67, 1.3]].forEach(([t, m, d]) => { choir(l, r, t, m, .8, { long: d, rise: .045, fall: .5, bright: 2300, voices: 5 }); choir(l, r, t, m - 12, .5, { long: d, rise: .05, fall: .5, bright: 1300, voices: 3 }) }); [48, 60, 64, 72].forEach(m => choir(l, r, .7, m, .35, { long: 1.4, rise: .12, fall: 1, bright: 1700 })); drum(l, r, 0, .5); drum(l, r, .68, 1, 50, .5) }, { room: .42, tail: .82, peak: .78 });
save('cheer2', 3.2, (l, r) => { [[0, 67], [.11, 71], [.22, 74], [.33, 79], [.55, 78], [.66, 79], [.88, 83]].forEach(([t, m], i) => bar(l, r, t, m, .5, { long: 1.5, side: Math.sin(i * 2) * .5 })); [[0, 43], [.44, 50], [.88, 55]].forEach(([t, m]) => pluck(l, r, t, m, .6, { long: 2.4 })); for (let i = 0; i < 9; i++) bar(l, r, 1.0 + i * .05, 86 + [0, 2, 5, 7, 9, 12, 14, 17, 19][i], .07, { hard: 1, long: .8, side: i / 5 - .8 }) }, { room: .34, tail: .76, peak: .76 });
save('cheer3', 3.7, (l, r) => { [[0, [45, 57, 61, 64]], [.3, [45, 57, 61, 64]], [.45, [47, 59, 62, 66]], [.75, [50, 57, 62, 66, 69]], [1.2, [52, 59, 64, 68, 71]], [1.5, [45, 57, 61, 64, 69, 73]]].forEach(([t, ms], k) => ms.forEach((m, i) => pluck(l, r, t + i * (k === 5 ? .028 : .012), m, .36, { long: k === 5 ? 3 : .8, soft: .3, side: i * .12 - .3 }))); for (const t of [0, .45, .75, 1.2, 1.5]) drum(l, r, t, .55, 62, .18) }, { room: .28, tail: .72, peak: .78 });
save('cheer4', 4.0, (l, r) => { [53, 60, 65, 69].forEach(m => choir(l, r, 0, m, .4, { long: 1.1, rise: .3, fall: .6, bright: 1500 })); [55, 62, 67, 71].forEach(m => choir(l, r, 1.0, m, .35, { long: .55, rise: .12, fall: .5, bright: 1800 })); [48, 55, 60, 64, 72].forEach(m => choir(l, r, 1.55, m, .42, { long: 1.3, rise: .1, fall: 1, bright: 2200 })); [[.1, 77], [.4, 81], [.7, 84], [1.0, 83], [1.27, 79], [1.55, 88]].forEach(([t, m]) => bar(l, r, t, m, .3, { hard: .5, long: 1.8, side: .15 })); drum(l, r, 1.55, .9, 48, .5) }, { room: .45, tail: .82, peak: .76 });
// ---- the roof of a camper: catches, gas struts, canvas filling out and pulled taut; and all of it back again
for (const up of [1, 0]) save(up ? 'camper_up' : 'camper_down', up ? 2.1 : 2.0, (l, r, n) => {
  const a = band(), b = band(), c = low(), s = band(), end = up ? 1.62 : 1.66; let f = 0, fp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, x = rnd(), go = ease((t - .12) / .25) * ease((end - t) / .3), k = clamp((t - .1) / (end - .1), 0, 1), flap = up ? bell(k, .35, .16) + .8 * bell(k, .72, .12) : bell(k, .3, .2) + .7 * bell(k, .8, .1);
    if (pos() > .9996 - .0012 * flap) { f = .4 + pos(); fp = pos() * 700 } f *= .9968;
    let v = s(x, 1500 + 900 * (up ? k : 1 - k), 1.2) * go * .10 + c(x, 420) * flap * 1.5 + a(x, 900 + 500 * Math.sin(t * 9), .9) * flap * .5 + b(x, 1500 + fp, 1.6) * f * flap * .9;
    for (const [at, g, h] of up ? [[0, .5, 1900], [.07, .4, 2300], [end, .8, 1500]] : [[.02, .35, 1700], [end, 1, 1300], [end + .1, .5, 2100]]) if (t > at) { const u = t - at; v += g * (Math.sin(6.283 * h * u) * Math.exp(-u * 120) * .5 + Math.sin(6.283 * 150 * u) * Math.exp(-u * 42) * (at >= end ? 1 : .25) + x * Math.exp(-u * 160) * .4) }
    pan(l, r, i, v, .3 * Math.sin(t * 2.2));
  }
}, { peak: .55, room: .05 });
