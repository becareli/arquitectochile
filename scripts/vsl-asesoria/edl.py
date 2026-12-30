# Cortes sobre la grabación original (voz48.wav) -> v2raw.wav y marks.json
import numpy as np, json
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR = 48000; V = wavfile.read("voz48.wav")[1].astype(np.float32) / 32768
V = sosfilt(butter(2, 75, "hp", fs=SR, output="sos"), V).astype(np.float32)
# (bloque, [trozos pegados], pausa después). Dos trozos pegados = se quita una palabra de más en medio de la frase
P = [("1", [(16.50, 41.55)], .75), ("2", [(47.88, 68.02)], .75), ("3", [(74.00, 95.36)], .55), ("3", [(102.32, 121.22)], .80),
("4", [(127.10, 152.58)], .75), ("5", [(158.86, 171.05)], .50), ("5", [(173.53, 184.82)], .75),
("6", [(188.68, 323.42)], .50), ("6", [(327.24, 340.74), (340.92, 347.80), (347.925, 358.08)], .80),
("7", [(364.35, 374.88)], .70), ("8", [(378.93, 401.30)], .55), ("8", [(403.47, 405.88)], .50), ("8", [(416.87, 425.40)], .75),
("9", [(431.14, 453.52)], .75), ("10", [(461.06, 478.98)], .75), ("11", [(484.85, 498.78)], .75), ("12", [(503.95, 536.66)], 0)]
def rms(x, n=480): k = len(x) // n; return 20 * np.log10(np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1)) + 1e-7)
def lvl(x): d = rms(x); d = d[d > -42]; return 10 * np.log10((10 ** (d / 10)).mean())
def zc(t):
    i = int(t * SR); s = V[i - 200:i + 200]; z = np.where((s[:-1] <= 0) & (s[1:] > 0))[0]; return i - 200 + int(z[np.argmin(abs(z - 200))])
def une(ps):
    y = V[int(ps[0][0] * SR):int(ps[0][1] * SR) if len(ps) == 1 else zc(ps[0][1])].copy(); n = int(.007 * SR); w = np.linspace(0, 1, n, dtype=np.float32)
    for k, (a, b) in enumerate(ps[1:], 1): c = V[zc(a):int(b * SR) if k == len(ps) - 1 else zc(b)].copy(); y = np.concatenate([y[:-n], y[-n:] * (1 - w) + c[:n] * w, c[n:]])
    return y
def tidy(x, mx=.50, to=.40):
    """acorta los silencios largos"""
    d = rms(x) < -42; out = []; i = 0; n = 480; pos = 0
    while i < len(d):
        if d[i]:
            j = i
            while j < len(d) and d[j]: j += 1
            if i > 0 and j < len(d) and (j - i) * .01 > mx: out.append((pos, i * n + int(to * .55 * SR))); pos = j * n - int(to * .45 * SR)
            i = j
        else: i += 1
    out.append((pos, len(x))); y = []; f = int(.008 * SR); w = np.linspace(0, 1, f, dtype=np.float32)
    for a, b in out: c = x[a:b].copy(); c[:f] *= w; c[-f:] *= w[::-1]; y.append(c)
    return np.concatenate(y)
t = .35; out = [np.zeros(int(.35 * SR), np.float32)]; M = []
for n, ps, g in P:
    x = une(ps); f = int(.015 * SR); w = np.linspace(0, 1, f, dtype=np.float32); x[:f] *= w; x[-f:] *= w[::-1]; x = tidy(x); x *= 10 ** ((-20 - lvl(x)) / 20)
    M.append((n, round(t, 3), round(t + len(x) / SR, 3))); out += [x, np.zeros(int(g * SR), np.float32)]; t += len(x) / SR + int(g * SR) / SR
y = np.concatenate(out + [np.zeros(int(3.6 * SR), np.float32)]); wavfile.write("v2raw.wav", SR, y); json.dump(M, open("marks.json", "w")); print(len(y) / SR, M)
