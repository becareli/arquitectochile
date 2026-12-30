# Render: PYTHONPATH=.:../vsl-regularizacion, desde una carpeta con words.json, foto.png y logo_c.png
import sys, os, json
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQ, os.path.join(AQ, "../vsl-regularizacion")]
import esc, rv
rv.DUR = float(os.environ.get("VSL_DUR", json.load(open("words.json"))[-1][2] + 3.2))
if __name__ == "__main__":
    if sys.argv[1] == "s": rv.sheet([float(x) for x in sys.argv[3:]], sys.argv[2])
    elif sys.argv[1] == "mid":
        S = esc.SC; ts = [S[i][0] + .25 + .8 * ((S[i + 1][0] if i + 1 < len(S) else rv.DUR) - max(S[i][0], 0)) for i in range(len(S))]
        a, b = int(sys.argv[3]), int(sys.argv[4]); print([(esc.SC[i][1].__name__, round(ts[i], 1)) for i in range(a, min(b, len(ts)))]); rv.sheet(ts[a:b], sys.argv[2])
    elif sys.argv[1] == "all":
        from multiprocessing import Pool
        os.makedirs("sv", exist_ok=True); F = rv.FPS; N = int(rv.DUR * F); n = 15 * F
        J = [(a, min(N, a + n), f"sv/{a // n:02d}.mp4") for a in range(0, N, n)]
        open("sv/l.txt", "w").writelines(f"file '{a // n:02d}.mp4'\n" for a in range(0, N, n))
        with Pool(os.cpu_count(), maxtasksperchild=1) as p: p.map(rv.run, [j for j in J if not os.path.exists(j[2])], chunksize=1)
