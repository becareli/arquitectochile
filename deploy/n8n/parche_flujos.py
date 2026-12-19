"""Correcciones a los flujos de subdivisión (idempotente).
Uso: python3 parche_flujos.py archivo1.json [archivo2.json ...]
1) Hojas de cálculo: usar el ID real de la pestaña (gid), no "0".
1b) Esquema de columnas en los nodos que escriben.
2) Flujo 1: el PDF del presupuesto se pierde al crear la carpeta en Drive;
   se agrega un nodo que lo vuelve a adjuntar antes de subirlo.
"""
import json, sys, uuid

COLS = {
    "1pn_KJ5KCbzhoRcvjjQgkct6h4zhFQbefOyis8mrHGBk": ["folio", "fecha", "nombre", "correo", "telefono", "comuna", "n_lotes",
        "uf_total", "derechos", "huella", "token", "pdf_id", "estado", "paso", "thread_id", "fecha_envio", "direccion", "tmp", "carpeta_id"],
    "114nDVTNqgsXvPAKHkfXvymdWITB63_mdZ0ECa7zVQvw": ["nombre", "correo", "comuna", "fecha", "paso", "estado"],
    # Fusión (flujos 12 a 16, generados con construir_fusion.py)
    "1DyWvA1-eZqCCjhiNnNs_IQ6YGrg7FHfDyZC06NOIfh8": ["folio", "fecha", "nombre", "correo", "telefono", "comuna", "n_predios", "segmento",
        "uf_total", "derechos", "huella", "token", "pdf_id", "estado", "paso", "thread_id", "fecha_envio", "direccion", "tmp", "carpeta_id"],
    "11Ieh3BIuiXiGrVSdTaaAX1GyZeHF69wNPpp0gwVNZ7E": ["nombre", "correo", "comuna", "fecha", "paso", "estado", "m2_antes", "m2_despues"],
}

GID = {
    "1pn_KJ5KCbzhoRcvjjQgkct6h4zhFQbefOyis8mrHGBk": "1057799722",  # Presupuestos
    "114nDVTNqgsXvPAKHkfXvymdWITB63_mdZ0ECa7zVQvw": "1061187070",  # Guía
    "1DyWvA1-eZqCCjhiNnNs_IQ6YGrg7FHfDyZC06NOIfh8": "1872411854",  # Fusión · Presupuestos
    "11Ieh3BIuiXiGrVSdTaaAX1GyZeHF69wNPpp0gwVNZ7E": "1325459191",  # Fusión · Guía
}

for f in sys.argv[1:]:
    w = json.load(open(f))
    for n in w["nodes"]:
        if n["type"] == "n8n-nodes-base.googleSheets":
            doc = n["parameters"]["documentId"]["value"]
            for k, g in GID.items():
                if k in doc:
                    n["parameters"]["sheetName"] = {"__rl": True, "mode": "id", "value": g}
                    c = n["parameters"].get("columns")
                    if c is not None:  # n8n exige el esquema de columnas
                        n["parameters"].setdefault("options", {})["cellFormat"] = "RAW"  # "+56 9…" no es fórmula
                        c["schema"] = [{"id": h, "displayName": h, "required": False, "defaultMatch": False,
                                        "display": True, "type": "string", "canBeUsedToMatch": True}
                                       for h in COLS[k]]
    names = {n["name"] for n in w["nodes"]}
    if "Carpeta en Drive" in names and "Adjuntar PDF" not in names:
        carpeta = next(n for n in w["nodes"] if n["name"] == "Carpeta en Drive")
        x, y = carpeta["position"]
        w["nodes"].append({
            "id": str(uuid.uuid4()), "name": "Adjuntar PDF", "type": "n8n-nodes-base.code",
            "typeVersion": 2, "position": [x + 110, y - 90],
            "parameters": {"jsCode": "// Recupera el PDF leído antes de crear la carpeta\n"
                           "return [{ json: $json, binary: $('Leer PDF').first().binary }];"},
        })
        c = w["connections"]["Carpeta en Drive"]["main"][0]
        for e in c:
            if e["node"] == "Subir presupuesto":
                e["node"] = "Adjuntar PDF"
        w["connections"]["Adjuntar PDF"] = {"main": [[{"node": "Subir presupuesto", "type": "main", "index": 0}]]}
    json.dump(w, open(f, "w"), ensure_ascii=False, indent=1)
    print("[OK] corregido", w.get("name", f))
