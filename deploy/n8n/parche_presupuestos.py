"""Cada presupuesto automático enviado queda en la cabina, con su PDF (idempotente).
Uso: python3 parche_presupuestos.py   (modifica los flujos 2, 10 y 13 de ./flujos)
Volver a correrlo si se regeneran los flujos. Los nodos nuevos no pueden frenar el envío:
van después del correo y siguen aunque el portal no responda.
"""
import json, os, uuid

BASE = "https://portal.arquitectochile.com/api/office/intake/presupuesto"
CRED = {"httpHeaderAuth": {"name": "Cabina (x-intake-key)"}}
AQUI = os.path.dirname(os.path.abspath(__file__))


def nodo(nombre, parametros, x, y):
    return {"parameters": {"authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth", **parametros},
            "id": str(uuid.uuid5(uuid.NAMESPACE_URL, "presupuesto:" + nombre)), "name": nombre,
            "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [x, y], "credentials": CRED,
            "onError": "continueRegularOutput", "alwaysOutputData": True}


def salidas(w, origen):
    return w["connections"].setdefault(origen, {"main": [[]]})["main"][0]


def parchar(archivo, envios):
    ruta = os.path.join(AQUI, "flujos", archivo)
    texto = open(ruta).read()
    sangria = len(texto.split("\n")[1]) - len(texto.split("\n")[1].lstrip(" "))
    crudo = json.loads(texto)
    w = crudo[0] if isinstance(crudo, list) else crudo
    por_nombre = {n["name"]: n for n in w["nodes"]}
    for e in envios:
        registrar, subir = "Cabina: presupuesto" + e["sufijo"], "Cabina: PDF" + e["sufijo"]
        if registrar in por_nombre:
            continue
        # 1) Datos: rama aparte, después de anotar el envío en la planilla (lo que ya había no cambia)
        despues = por_nombre[e["despues_de"]]
        x, y = despues["position"]
        primero = registrar
        if e.get("monto"):  # el monto exacto lo guardó el cotizador en un archivo
            primero = "Cabina: monto" + e["sufijo"]
            w["nodes"].append({"parameters": {"command": e["monto"]}, "id": str(uuid.uuid5(uuid.NAMESPACE_URL, "presupuesto:" + primero)),
                               "name": primero, "type": "n8n-nodes-base.executeCommand", "typeVersion": 1, "position": [x + 60, y + 180],
                               "onError": "continueRegularOutput", "alwaysOutputData": True})
            w["connections"][primero] = {"main": [[{"node": registrar, "type": "main", "index": 0}]]}
        w["nodes"].append(nodo(registrar, {"method": "POST", "url": BASE, "sendBody": True, "specifyBody": "json",
                                           "jsonBody": "={{ JSON.stringify(" + e["datos"] + ") }}", "options": {"timeout": 10000}}, x + 280, y + 180))
        salidas(w, e["despues_de"]).append({"node": primero, "type": "main", "index": 0})
        # 2) PDF: rama aparte desde el nodo que lo genera; va más abajo, así corre después del envío
        origen = por_nombre[e["pdf"]]
        w["nodes"].append(nodo(subir, {"method": "PUT", "url": "=" + BASE + "/{{ encodeURIComponent(" + e["folio"] + ") }}/pdf",
                                       "sendBody": True, "contentType": "binaryData", "inputDataFieldName": e["campo"],
                                       "options": {"timeout": 20000}}, origen["position"][0] + 220, y + 320))
        salidas(w, e["pdf"]).append({"node": subir, "type": "main", "index": 0})
    with open(ruta, "w") as f:
        json.dump(crudo, f, ensure_ascii=False, indent=sangria)
        if texto.endswith("\n"):
            f.write("\n")
    print("[OK]", archivo)


def revisor(accion):
    v = f"$('Validar ({accion})').first().json"
    return {"sufijo": f" ({accion})", "despues_de": f"Actualizar planilla ({accion})", "pdf": f"PDF del presupuesto ({accion})",
            "campo": "pdf", "folio": f"{v}.pdf.folio",
            "datos": f"{{ folio: {v}.pdf.folio, servicio: 'revisor', nombre: {v}.pdf.nombre, email: {v}.correo, "
                     f"direccion: {v}.pdf.direccion, comuna: {v}.pdf.comuna, total: Number({v}.total_final) }}"}


def cotizador(servicio):
    v = "$('Validar y armar correo').first().json"
    monto = ("=cat \"/opt/n8n/datos/" + servicio + "/{{ String(" + v + ".folio).replace(/[^A-Za-z0-9_-]/g, '') }}.res.json\" 2>/dev/null || echo '{}'")
    total = "(() => { try { return JSON.parse($json.stdout || '{}').clp_neto; } catch (e) { return undefined; } })()"
    return {"sufijo": "", "despues_de": "Marcar enviado", "pdf": "Descargar PDF", "campo": "presupuesto", "folio": f"{v}.folio", "monto": monto,
            "datos": f"{{ folio: {v}.folio, servicio: '{servicio}', nombre: {v}.nombre, email: {v}.correo, "
                     f"telefono: {v}.telefono || '', direccion: {v}.direccion || '', comuna: {v}.comuna || '', total: {total} }}"}


parchar("10-revisor-decision.json", [revisor("Aprobar"), revisor("Ajustar (envío)")])
parchar("2-aprobar-y-verificar.json", [cotizador("subdivision")])
parchar("13-fusion-aprobar-y-verificar.json", [cotizador("fusion")])
