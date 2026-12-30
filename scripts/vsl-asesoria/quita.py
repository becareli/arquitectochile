# 30-dic: quita "Nos vemos en su terreno" (mal pronunciada) de v2.wav y corre las palabras siguientes. Se usa una sola vez.
import json, numpy as np
from scipy.io import wavfile
SR, V = wavfile.read("v2.wav"); W = json.load(open("words.json")); n = [w[3] for w in W]
i = max(k for k in range(len(n)) if n[k:k + 5] == ["Nos", "vemos", "en", "su", "terreno."]); a0, b0 = W[i - 1][2], W[i][1]; a1, b1 = W[i + 4][2], W[i + 5][1]
x = V.astype(np.float64) / 32768; lv = lambda t: np.sqrt((x[int((t - .015) * SR):int((t + .015) * SR)] ** 2).mean())
A = min(np.arange(a0 + .05, b0 + .02, .005), key=lv); B = min(np.arange(a1 + .02, b1 + .02, .005), key=lv); f = int(.02 * SR); w = np.linspace(0, 1, f); i0, j0 = int(A * SR), int(B * SR)
y = np.concatenate([V[:i0], (V[i0:i0 + f] * (1 - w) + V[j0:j0 + f] * w).astype(V.dtype), V[j0 + f:]]); d = (j0 - i0) / SR
W2 = W[:i] + [[k, round(p - d, 3), round(q - d, 3), t] for k, p, q, t in W[i + 5:]]
wavfile.write("v3.wav", SR, y); json.dump(W2, open("words3.json", "w"), ensure_ascii=False); print("corte", round(A, 3), round(B, 3), "quita", round(d, 3), "niveles", lv(A), lv(B), W2[-7:], len(y) / SR)
