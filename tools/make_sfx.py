"""Звукові ефекти гри (синтез, без сторонніх файлів): python tools/make_sfx.py audio/sfx"""
import os, subprocess, sys
import numpy as np
SR = 44100; out = sys.argv[1]; os.makedirs(out, exist_ok=True); rnd = np.random.default_rng(7)
def tone(f, d, a=.5, kind='bell', at=0.0, total=None):
    t = np.arange(int(d * SR)) / SR
    if kind == 'bell': x = sum(np.sin(2 * np.pi * f * k * t) * g * np.exp(-t * dk) for k, g, dk in [(1, 1, 5), (2, .35, 8), (3, .16, 12), (4.2, .07, 18)])
    elif kind == 'soft': x = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .2 * np.sin(4 * np.pi * f * t) * np.exp(-t * 12)
    else: x = np.sin(2 * np.pi * np.cumsum(np.linspace(f, kind, len(t))) / SR) * np.exp(-t * 6)
    x[:200] *= np.linspace(0, 1, 200); x[-400:] *= np.linspace(1, 0, 400); return at, x * a
def mix(parts, d):
    y = np.zeros(int(d * SR))
    for at, x in parts: i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
    return y
C, D, E, F, G, A, B, c, e, g = 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1318.5, 1568
def sparkle(at, n, lo, d=.5): return [tone(lo * 2 ** (rnd.choice([0, 2, 4, 7, 9, 12]) / 12), .35, .13, 'bell', at + i * d / n) for i in range(n)]
S = {
 'tap':   mix([tone(660, .09, .35, 880)], .1),
 'place': mix([tone(500, .11, .4, 760)], .12),
 'good':  mix([tone(E, .5, .32, at=0), tone(G, .5, .32, at=.09), tone(c, .8, .36, at=.18)], 1.0),
 'bad':   mix([tone(330, .22, .3, 'soft'), tone(277, .34, .3, 'soft', .16)], .55),
 'pair':  mix([tone(A, .3, .3), tone(e, .45, .3, at=.08)], .6),
 'win':   mix([tone(C, .4, .3), tone(E, .4, .3, at=.13), tone(G, .4, .3, at=.26), tone(c, .9, .34, at=.39), tone(G, .5, .2, at=.62), tone(e, 1.1, .3, at=.75), tone(c, 1.1, .2, at=.75)] + sparkle(.85, 9, c), 2.1),
 'star':  mix([tone(c, .5, .3), tone(g, .6, .22, at=.06)], .7),
 'gift':  mix([tone(300, .3, .3, 900), tone(G, .5, .25, at=.22), tone(c, .5, .28, at=.3), tone(e, .9, .3, at=.38)] + sparkle(.45, 12, c, .7), 1.6),
 'shiny': mix(sparkle(0, 20, e, 1.1) + [tone(c, 1.2, .2, at=.2), tone(e, 1.2, .2, at=.35), tone(g, 1.3, .22, at=.5)], 1.8),
 'page':  mix([tone(x, .5, .28, at=i * .12) for i, x in enumerate([C, E, G, c, G, c, e, g])] + sparkle(1.0, 16, c, 1.0), 2.5),
 'whoosh': mix([(0, np.convolve(rnd.normal(0, 1, int(.3 * SR)), np.ones(24) / 24, 'same') * np.hanning(int(.3 * SR)) * .7)], .3),
}
for n, y in S.items():
    y = np.tanh(y * 1.1); y = y / max(1e-6, np.abs(y).max()) * .7
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f'{out}/{n}.mp3'], input=(y * 32767).astype(np.int16).tobytes(), check=True)
print(len(S), 'ефектів')
