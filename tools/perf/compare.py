#!/usr/bin/env python3
"""Two captures of the same frame: raw pixel difference first, then PSNR, SSIM and a heat map.

  compare.py a.png b.png [heat.png]      exit 0 only when every pixel is identical
  compare.py --dirs a/ b/ [heat/]        the same for every picture the two folders share

An equivalent optimisation must report 0 changed pixels. PSNR and SSIM help to find what went wrong;
they never excuse a difference.
"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image

def load(p): return np.asarray(Image.open(p).convert("RGBA"), dtype=np.int16)

def ssim(a, b):
    """Mean SSIM of luma over 8x8 windows (Wang et al. 2004, uniform window)."""
    w = np.array([.299, .587, .114]); x = a[..., :3] @ w; y = b[..., :3] @ w; n = 8
    def mean(m):
        c = np.pad(m, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
        return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)
    mx, my = mean(x), mean(y); vx = mean(x * x) - mx * mx; vy = mean(y * y) - my * my; c = mean(x * y) - mx * my
    k1, k2 = (.01 * 255) ** 2, (.03 * 255) ** 2
    return float((((2 * mx * my + k1) * (2 * c + k2)) / ((mx * mx + my * my + k1) * (vx + vy + k2))).mean())

def compare(pa, pb, heat=None):
    a, b = load(pa), load(pb)
    if a.shape != b.shape: return {"size": [list(a.shape[1::-1]), list(b.shape[1::-1])], "changed": None}
    d = np.abs(a - b).max(2); n = int((d > 0).sum()); mse = float(((a - b)[..., :3].astype(float) ** 2).mean())
    if heat and n:
        g = (a[..., :3] @ np.array([.299, .587, .114]) * .35)[..., None].repeat(3, 2); m = d > 0
        t = np.clip(d / 32, 0, 1)[..., None]; hot = np.concatenate([np.full_like(t, 255.), 220 * (1 - t), 40 * (1 - t)], 2)
        g[m] = hot[m]; Image.fromarray(g.astype(np.uint8)).save(heat)
    return {"size": list(a.shape[1::-1]), "changed": n, "changed_pct": round(100 * n / d.size, 4), "over_8": int((d > 8).sum()), "max_delta": int(d.max()),
            "psnr": None if mse == 0 else round(10 * np.log10(255 ** 2 / mse), 2), "ssim": round(ssim(a, b), 6)}

def main(v):
    if v[:1] == ["--dirs"]:
        a, b = Path(v[1]), Path(v[2]); out = Path(v[3]) if len(v) > 3 else None; bad = 0
        if out: out.mkdir(parents=True, exist_ok=True)
        for p in sorted(a.glob("*.png")):
            if not (b / p.name).exists(): print(p.name, "karşılığı yok"); bad = 1; continue
            r = compare(p, b / p.name, out / p.name if out else None); bad |= r["changed"] != 0; print(p.stem.ljust(16), json.dumps(r))
        return int(bad)
    r = compare(v[0], v[1], v[2] if len(v) > 2 else None); print(json.dumps(r)); return int(r["changed"] != 0)
if __name__ == "__main__": sys.exit(main(sys.argv[1:]))
