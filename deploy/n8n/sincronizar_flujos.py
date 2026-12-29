"""Copia nodos y conexiones desde los flujos del repositorio a los instalados,
conservando el ID de cada flujo y las credenciales ya conectadas.
Uso: python3 sincronizar_flujos.py <carpeta_repo> instalado1.json [...]"""
import json, sys, glob
repo = {json.load(open(f))["name"]: json.load(open(f)) for f in glob.glob(sys.argv[1] + "/*.json")}
TIPOS = {"n8n-nodes-base.gmail": "gmailOAuth2", "n8n-nodes-base.googleDrive": "googleDriveOAuth2Api",
         "n8n-nodes-base.googleSheets": "googleSheetsOAuth2Api", "n8n-nodes-base.httpRequest": "httpCustomAuth"}
def credencial(n):
    """Si el nodo del repositorio nombra su credencial (p. ej. dos httpHeaderAuth distintas), se usa esa."""
    tipo = tipo_de(n)
    if not tipo:
        return None
    pedida = (n.get("credentials") or {}).get(tipo, {}).get("name")
    if pedida:
        return por_nombre.get((tipo, pedida))
    return todas.get(tipo)

def tipo_de(n):
    """Credencial que necesita el nodo. En HTTP Request manda la que el nodo declara
    (Turnstile = httpCustomAuth, copiloto = httpHeaderAuth); sin autenticación, ninguna."""
    if n["type"] == "n8n-nodes-base.httpRequest":
        return n.get("parameters", {}).get("genericAuthType")
    if n["type"] == "n8n-nodes-base.webhook" and n.get("parameters", {}).get("authentication") == "headerAuth":
        return "httpHeaderAuth"  # webhooks que solo aceptan a nuestro servidor (clave de la cabina)
    return TIPOS.get(n["type"])

todas = {}
por_nombre = {}  # (tipo, nombre) -> credencial; para nodos que piden una credencial por su nombre
# Credenciales guardadas en n8n (incluye las recién creadas que aún no usa ningún nodo)
import os, sqlite3
db = os.environ.get("N8N_DB")
if db and os.path.exists(db):
    for i, nombre, tipo in sqlite3.connect(db).execute("select id, name, type from credentials_entity order by updatedAt"):
        todas[tipo] = {"id": i, "name": nombre}
        por_nombre[(tipo, nombre)] = {"id": i, "name": nombre}
for f in sys.argv[2:]:
    for n in json.load(open(f))["nodes"]:
        todas.update(n.get("credentials", {}))
instalados = set()
for f in sys.argv[2:]:
    w = json.load(open(f))
    instalados.add(w["name"])
    r = repo.get(w["name"])
    if not r:
        continue
    for n in r["nodes"]:
        c = credencial(n)
        if c:
            n["credentials"] = {tipo_de(n): c}
    w["nodes"], w["connections"] = r["nodes"], r["connections"]
    json.dump(w, open(f, "w"), ensure_ascii=False)
    print("[OK] sincronizado", w["name"])

# Flujos nuevos del repositorio que aún no están instalados
import os
salida = os.path.dirname(sys.argv[2]) if len(sys.argv) > 2 else "."
for nombre, r in repo.items():
    if nombre in instalados:
        continue
    for n in r["nodes"]:
        c = credencial(n)
        if c:
            n["credentials"] = {tipo_de(n): c}
    json.dump(r, open(os.path.join(salida, "nuevo-" + str(abs(hash(nombre))) + ".json"), "w"), ensure_ascii=False)
    print("[OK] nuevo", nombre)
