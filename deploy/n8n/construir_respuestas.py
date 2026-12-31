#!/usr/bin/env python3
"""Genera 17-vigilar-respuestas.json: cada 10 minutos revisa si un cliente respondió su presupuesto.

Uso: python3 construir_respuestas.py   (desde deploy/n8n)

Por cada servicio: planilla -> presupuestos en estado "enviado" -> hilo de Gmail -> ¿escribió el cliente? ->
aviso al portal (Telegram + cabina) -> planilla en "respondio" (así se detienen los seguimientos).
Solo se marca la planilla si el portal recibió el aviso: si falla, se reintenta a los 10 minutos.
"""
import json
import os
import uuid

AQUI = os.path.dirname(os.path.abspath(__file__))
SUB, FUS = "1pn_KJ5KCbzhoRcvjjQgkct6h4zhFQbefOyis8mrHGBk", "1DyWvA1-eZqCCjhiNnNs_IQ6YGrg7FHfDyZC06NOIfh8"
SERVICIOS = [
    dict(n="Subdivisión", clave="subdivision", doc=SUB, hoja={"mode": "id", "value": "1057799722"}, id="folio", datos="/opt/n8n/datos/subdivision"),
    dict(n="Fusión", clave="fusion", doc=FUS, hoja={"mode": "id", "value": "1872411854"}, id="folio", datos="/opt/n8n/datos/fusion"),
    dict(n="Regularización", clave="regularizacion", doc="1OZd4v3gPJrUpA_mFm-KP3139nl4PWRtePbBMXQd6SmM", hoja={"mode": "name", "value": "Presupuestos"}, id="folio", datos="/opt/n8n/datos/regularizacion"),
    dict(n="Permiso", clave="permiso", doc="12r3BisBOA4C63nTnpyiTRsYpI04_W-TUTlhe8_D_qDs", hoja={"mode": "name", "value": "Presupuestos"}, id="folio", datos="/opt/n8n/datos/permiso"),
    dict(n="Revisor", clave="revisor", doc=SUB, hoja={"mode": "name", "value": "Presupuestos revisor"}, id="id", datos=None),
]

ENVIADOS = """// Presupuestos enviados que aún no tienen respuesta
return $input.all().map((i) => i.json).filter((r) => r.estado === 'enviado' && r.thread_id).map((r) => ({ json: r }));"""

DETECTAR = """// ¿Hay un mensaje del cliente en el hilo? (los nuestros salen de @arquitectochile.com)
const filas = $('%(n)s: enviados').all();
const de = (m) => String(m.from?.value?.[0]?.address || m.From || m.from || '').toLowerCase();
const limpio = (t) => String(t || '').replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\\s+/g, ' ').trim();
const out = [];
$input.all().forEach((it, i) => {
  const r = filas[i]?.json;
  const suyos = (it.json.messages || []).filter((m) => de(m) && !de(m).includes('@arquitectochile.com') && !/mailer-daemon|postmaster/.test(de(m)));
  if (r && suyos.length) out.push({ json: { ...r, respuesta: limpio(suyos[suyos.length - 1].snippet || suyos[suyos.length - 1].text).slice(0, 600) }, pairedItem: { item: i } });
});
return out;"""

AVISO_COTIZADOR = """// Cuotas exactas del presupuesto que recibió el cliente (las guardó el cotizador)
return $input.all().map((it, i) => {
  const r = $('%(n)s: ¿respondió?').all()[i].json;
  let c = {}; try { c = JSON.parse(it.json.stdout || '{}'); } catch (e) { /* presupuesto anterior a la reserva */ }
  return { json: { fila: r.folio, aviso: { servicio: '%(clave)s', folio: String(r.folio), nombre: String(r.nombre || ''), email: String(r.correo || ''), telefono: String(r.telefono || ''),
    direccion: String(r.direccion || ''), comuna: String(r.comuna || ''), respuesta: r.respuesta, ...(c.pagos ? { total: c.clp_neto, pagos: c.pagos } : {}) } }, pairedItem: { item: i } };
});"""

AVISO_REVISOR = """// Mismas reglas del PDF: reserva $200.000, Cuota 1 = mitad (mínimo $500.000) menos la reserva, Cuota 2 contra informe
const RESERVA = 200000;
return $input.all().map((it, i) => {
  const r = it.json;
  const total = Math.round(Number(r.total_final || r.total));
  const inicial = total > 500000 ? Math.max(500000, Math.ceil(total / 2000) * 1000) : total;
  const pagos = inicial > RESERVA
    ? [{ clave: 'reserva', nombre: 'Reserva', cuando: 'Al aceptar el presupuesto', monto: RESERVA }, { clave: 'cuota1', nombre: 'Cuota 1', cuando: 'Antes de comenzar la revisión', monto: inicial - RESERVA }]
    : [{ clave: 'cuota1', nombre: 'Cuota 1', cuando: 'Al aceptar el presupuesto', monto: inicial }];
  if (total > inicial) pagos.push({ clave: 'cuota2', nombre: 'Cuota 2', cuando: 'Contra el informe favorable', monto: total - inicial });
  return { json: { fila: r.id, aviso: { servicio: 'revisor', folio: String(r.id), nombre: String(r.nombre || ''), email: String(r.correo || ''), telefono: String(r.telefono || ''),
    direccion: String(r.direccion || ''), comuna: String(r.comuna || ''), respuesta: r.respuesta, ...(total > 0 ? { total, pagos } : {}) } }, pairedItem: { item: i } };
});"""

nodos, con = [], {}


def nodo(nombre, tipo, ver, x, y, params, **extra):
    nodos.append({"id": str(uuid.uuid5(uuid.NAMESPACE_URL, "respuestas/" + nombre)), "name": nombre, "type": "n8n-nodes-base." + tipo,
                  "typeVersion": ver, "position": [x, y], "parameters": params, **extra})


def unir(a, b):
    con.setdefault(a, {"main": [[]]})["main"][0].append({"node": b, "type": "main", "index": 0})


T = "Cada 10 minutos"
nodo(T, "scheduleTrigger", 1.2, 0, 260, {"rule": {"interval": [{"field": "cronExpression", "expression": "*/10 * * * *"}]}})
for k, s in enumerate(SERVICIOS):
    y, n = k * 260, s["n"]
    planilla = {"documentId": {"__rl": True, "mode": "url", "value": f"https://docs.google.com/spreadsheets/d/{s['doc']}/edit"}, "sheetName": {"__rl": True, **s["hoja"]}}
    pasos = [f"{n}: leer planilla", f"{n}: enviados", f"{n}: leer hilo", f"{n}: ¿respondió?"]
    # Si una planilla falla (p. ej. aún no existe la pestaña), los otros servicios siguen
    nodo(pasos[0], "googleSheets", 4.5, 220, y, {**planilla, "options": {}}, onError="continueRegularOutput", alwaysOutputData=False)
    nodo(pasos[1], "code", 2, 440, y, {"jsCode": ENVIADOS})
    nodo(pasos[2], "gmail", 2.1, 660, y, {"resource": "thread", "operation": "get", "threadId": "={{ $json.thread_id }}", "options": {}}, onError="continueRegularOutput")
    nodo(pasos[3], "code", 2, 880, y, {"jsCode": DETECTAR % s})
    if s["datos"]:
        pasos.append(f"{n}: leer cuotas")
        cmd = "=cat \"" + s["datos"] + "/{{ String($json.folio).replace(/[^A-Za-z0-9_-]/g, '') }}.res.json\" 2>/dev/null || echo '{}'"
        nodo(pasos[-1], "executeCommand", 1, 1100, y, {"executeOnce": False, "command": cmd})
    pasos += [f"{n}: armar aviso", f"{n}: avisar (Telegram y cabina)", f"{n}: marcar respondió"]
    nodo(pasos[-3], "code", 2, 1320, y, {"jsCode": (AVISO_COTIZADOR if s["datos"] else AVISO_REVISOR) % s if s["datos"] else AVISO_REVISOR})
    nodo(pasos[-2], "httpRequest", 4.2, 1540, y, {
        "method": "POST", "url": "https://portal.arquitectochile.com/api/office/intake/respuesta", "authentication": "genericCredentialType",
        "genericAuthType": "httpHeaderAuth", "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.aviso) }}", "options": {"timeout": 10000}},
        credentials={"httpHeaderAuth": {"name": "Cabina (x-intake-key)"}})
    esquema = [{"id": h, "displayName": h, "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True} for h in (s["id"], "estado")]
    nodo(pasos[-1], "googleSheets", 4.5, 1760, y, {"operation": "update", **planilla, "columns": {
        "mappingMode": "defineBelow", "matchingColumns": [s["id"]],
        "value": {s["id"]: "={{ $('" + f"{n}: armar aviso" + "').item.json.fila }}", "estado": "respondio"}, "schema": esquema}, "options": {"cellFormat": "RAW"}})
    unir(T, pasos[0])
    for a, b in zip(pasos, pasos[1:]):
        unir(a, b)

w = {"name": "Oficina · Vigilar respuestas a presupuestos", "nodes": nodos, "connections": con, "active": False,
     "settings": {"executionOrder": "v1", "timezone": "America/Santiago"}, "pinData": {}}
with open(os.path.join(AQUI, "flujos", "17-vigilar-respuestas.json"), "w", encoding="utf-8") as f:
    json.dump(w, f, ensure_ascii=False, indent=1)
print("[OK] 17-vigilar-respuestas.json", len(nodos), "nodos")
