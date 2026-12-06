"""Copia nodos y conexiones desde los flujos del repositorio a los instalados,
conservando el ID de cada flujo y las credenciales ya conectadas.
Uso: python3 sincronizar_flujos.py <carpeta_repo> instalado1.json [...]"""
import json, sys, glob
repo = {json.load(open(f))["name"]: json.load(open(f)) for f in glob.glob(sys.argv[1] + "/*.json")}
for f in sys.argv[2:]:
    w = json.load(open(f))
    r = repo.get(w["name"])
    if not r:
        continue
    creds = {}
    for n in w["nodes"]:
        creds.update(n.get("credentials", {}))
    for n in r["nodes"]:
        tipo = {"n8n-nodes-base.gmail": "gmailOAuth2", "n8n-nodes-base.googleDrive": "googleDriveOAuth2Api",
                "n8n-nodes-base.googleSheets": "googleSheetsOAuth2Api"}.get(n["type"])
        if tipo and tipo in creds:
            n["credentials"] = {tipo: creds[tipo]}
    w["nodes"], w["connections"] = r["nodes"], r["connections"]
    json.dump(w, open(f, "w"), ensure_ascii=False)
    print("[OK] sincronizado", w["name"])
