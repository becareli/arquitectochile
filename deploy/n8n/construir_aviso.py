"""Genera: aviso a Patricio con adjuntos, etiqueta y 3 botones (flujo 1)
y el flujo 5 (modificar / rechazar). Ejecutar desde deploy/n8n."""
import json, uuid

PRES = "https://docs.google.com/spreadsheets/d/1pn_KJ5KCbzhoRcvjjQgkct6h4zhFQbefOyis8mrHGBk/edit"
ETIQUETA = "Presupuestos Subdivisión"
CARPETA_RAIZ = "1oXl6pkJDBFvYNomUC0VKt4As1uhlswQe"

AVISO_FN = r"""function aviso(d) {
  const base = 'https://n8n.arquitectochile.com/webhook/';
  const q = `folio=${encodeURIComponent(d.folio)}&t=${d.token}`;
  const lugar = [d.direccion, d.comuna].filter(Boolean).join(', ');
  const al = d.alertas || [];
  const btn = (h, t, bg) => `<a href="${h}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 18px;border-radius:6px;margin:0 8px 8px 0">${t}</a>`;
  const fila = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#64748b">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>`;
  const caja = al.length
    ? `<div style="background:#FEF2F2;border-left:4px solid #DC2626;padding:10px 14px;margin:0 0 14px"><b style="color:#B91C1C">⚠ Revisar con cuidado antes de aprobar</b><br>${al.map(a => '• ' + a).join('<br>')}</div>`
    : `<div style="background:#F0FDF4;border-left:4px solid #16A34A;padding:10px 14px;margin:0 0 14px"><b style="color:#15803D">Sin alertas automáticas.</b> Igual revise el CIP y el plano adjuntos.</div>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1f2937;max-width:640px">
<h2 style="margin:0 0 2px;color:#0F172A">${lugar}</h2>
<div style="color:#64748b;margin:0 0 14px">Folio ${d.folio} · ${d.rev ? 'Presupuesto modificado' : 'Solicitud nueva'}</div>
${caja}
<table style="border-collapse:collapse;margin:0 0 14px">${fila('Propietario', d.nombre)}${fila('Correo', d.correo)}${fila('Teléfono', d.telefono || '—')}${fila('Lotes', d.n_lotes)}${fila('Superficie', d.superficie_m2 + ' m²')}${fila('Honorarios', d.uf_total + ' UF')}${fila('Derechos municipales (2%)', d.sin_avaluo || !Number(d.derechos) ? 'Por confirmar (falta el avalúo)' : '$' + Number(d.derechos).toLocaleString('es-CL'))}</table>
${d.nota ? `<p><b>Su nota:</b> ${d.nota}</p>` : ''}
<p>📎 Adjunto el presupuesto tal como lo recibirá el cliente${d.rev ? '' : ' y los documentos que subió'}.${d.carpeta_id ? ` <a href="https://drive.google.com/drive/folders/${d.carpeta_id}">Abrir la carpeta en Drive</a>` : ''}</p>
<p style="color:#64748b">Antes de aprobar, revise en el CIP: superficie predial mínima, afectación a utilidad pública y el avalúo del certificado detallado.</p>
<div style="margin-top:16px">${btn(base + 'subdivision-aprobar?' + q, '✅ Aprobar y enviar', '#16A34A')}${btn(base + 'subdivision-modificar?' + q, '✏️ Modificar', '#F97316')}${btn(base + 'subdivision-rechazar?' + q, '✖ Rechazar', '#64748B')}</div>
</div>`;
  const asunto = `[Por aprobar${al.length ? ' · ⚠ REVISAR' : ''}] ${lugar} · ${d.nombre}`;
  return { html, asunto };
}
"""

PAGINA = r"""const pagina = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#1f2937"><div style="max-width:540px;margin:auto;background:#fff;padding:24px;border-radius:10px">${cuerpo}</div></body></html>`;
const esc = x => x == null ? '' : String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
"""

def uid(): return str(uuid.uuid4())

def nd(name, typ, ver, pos, params, **kw):
    n = {"id": uid(), "name": name, "type": "n8n-nodes-base." + typ, "typeVersion": ver, "position": pos, "parameters": params}
    n.update(kw)
    return n

def code(name, pos, js): return nd(name, "code", 2, pos, {"jsCode": js})
def hook(name, pos, path, method="GET"):
    p = {"path": path, "responseMode": "responseNode", "options": {}}
    if method != "GET": p["httpMethod"] = method
    return nd(name, "webhook", 2, pos, p, webhookId=uid())
def leer(name, pos): return nd(name, "googleSheets", 4.5, pos, {"documentId": {"__rl": True, "mode": "url", "value": PRES}, "sheetName": {"__rl": True, "mode": "id", "value": "0"}, "options": {}})
def actualizar(name, pos, valores):
    return nd(name, "googleSheets", 4.5, pos, {"operation": "update", "documentId": {"__rl": True, "mode": "url", "value": PRES},
              "sheetName": {"__rl": True, "mode": "id", "value": "0"},
              "columns": {"mappingMode": "defineBelow", "matchingColumns": ["folio"], "value": valores}, "options": {}})
def responder(name, pos, expr):
    return nd(name, "respondToWebhook", 1.1, pos, {"respondWith": "text", "responseBody": expr,
              "options": {"responseHeaders": {"entries": [{"name": "Content-Type", "value": "text/html; charset=utf-8"}]}}})
def leer_archivo(name, pos, ruta, prop):
    return nd(name, "readWriteFile", 1, pos, {"operation": "read", "fileSelector": ruta, "options": {"dataPropertyName": prop}})
def enviar_aviso(name, pos):
    return nd(name, "gmail", 2.1, pos, {"sendTo": "contacto@arquitectochile.com", "subject": "={{ $json.asunto }}", "message": "={{ $json.html }}",
              "options": {"appendAttribution": False, "attachmentsUi": {"attachmentsBinary": [{"property": "={{ Object.keys($binary || {}).join(',') }}"}]}}})
def etiquetado(prefix, pos, nodo_envio):
    x, y = pos
    return [
        nd(f"Etiquetas Gmail{prefix}", "gmail", 2.1, [x, y], {"resource": "label", "operation": "getAll", "returnAll": True}),
        code(f"Buscar etiqueta{prefix}", [x + 220, y],
             f"const l = $input.all().map(i => i.json).find(l => l.name === '{ETIQUETA}');\n"
             f"if (!l) return [];\nreturn [{{ json: {{ labelId: l.id, messageId: $('{nodo_envio}').first().json.id }} }}];"),
        nd(f"Poner etiqueta{prefix}", "gmail", 2.1, [x + 440, y], {"resource": "message", "operation": "addLabels",
           "messageId": "={{ $json.messageId }}", "labelIds": "={{ [$json.labelId] }}"}),
    ]
def link(c, a, b):
    c.setdefault(a, {"main": [[]]})["main"][0].append({"node": b, "type": "main", "index": 0})

# ---------------------------------------------------------------- Flujo 1
f1 = "flujos/1-diagnostico.json"
w = json.load(open(f1))
w["nodes"] = [n for n in w["nodes"] if n["name"] not in ("Armar aviso", "Etiquetas Gmail", "Buscar etiqueta", "Poner etiqueta")]
reg = next(n for n in w["nodes"] if n["name"] == "Registrar en planilla")
reg["parameters"]["columns"]["value"]["tmp"] = "={{ $('Preparar datos').first().json.folioTmp }}"
reg["parameters"]["columns"]["value"]["carpeta_id"] = "={{ $('Carpeta en Drive').first().json.id }}"
av = next(n for n in w["nodes"] if n["name"] == "Aviso a Patricio")
x, y = av["position"]
av["parameters"] = enviar_aviso("x", [0, 0])["parameters"]
av["position"] = [x + 220, y]
w["nodes"].append(code("Armar aviso", [x, y], AVISO_FN + r"""
const r = $('Leer resultado').first().json;
const { html, asunto } = aviso({ ...r, carpeta_id: $('Carpeta en Drive').first().json.id });
// Adjuntos: el presupuesto + los documentos del cliente (tope ~18 MB por el límite de Gmail)
const bin = { presupuesto: $('Leer PDF').first().binary.presupuesto };
const mb = s => { const m = String(s || '').match(/([\d.,]+)\s*(kB|MB|B)/i); if (!m) return 0; const v = parseFloat(m[1].replace(',', '.')); return /mb/i.test(m[2]) ? v : /kb/i.test(m[2]) ? v / 1024 : v / 1048576; };
let total = 0;
for (const [k, v] of Object.entries($('Revisar archivos').first().binary || {})) { total += mb(v.fileSize); if (total < 18) bin[k] = v; }
return [{ json: { html, asunto }, binary: bin }];"""))
w["nodes"] += etiquetado("", [x + 440, y + 120], "Aviso a Patricio")
c = w["connections"]
c["Registrar en planilla"] = {"main": [[{"node": "Armar aviso", "type": "main", "index": 0}]]}
c["Armar aviso"] = {"main": [[{"node": "Aviso a Patricio", "type": "main", "index": 0}]]}
c["Aviso a Patricio"] = {"main": [[{"node": "Etiquetas Gmail", "type": "main", "index": 0}]]}
c["Etiquetas Gmail"] = {"main": [[{"node": "Buscar etiqueta", "type": "main", "index": 0}]]}
c["Buscar etiqueta"] = {"main": [[{"node": "Poner etiqueta", "type": "main", "index": 0}]]}
json.dump(w, open(f1, "w"), ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- Flujo 5
N, C = [], {}
# A) Abrir formulario de modificación
N += [hook("Modificar (abrir)", [0, 0], "subdivision-modificar"), leer("Leer planilla (abrir)", [220, 0]),
      code("Validar (abrir)", [440, 0], """const q = $('Modificar (abrir)').first().json.query;
const row = $input.all().map(i => i.json).find(r => r.folio === q.folio);
if (!row || row.token !== q.t) throw new Error('Folio o token inválido');
return [{ json: row }];"""),
      leer_archivo("Leer datos (abrir)", [660, 0], "=/opt/n8n/datos/subdivision/{{ $json.tmp }}.json", "data"),
      code("Formulario HTML", [880, 0], PAGINA + r"""const row = $('Validar (abrir)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const campo = (lab, name, val, extra = '') => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><input name="${name}" type="number" value="${esc(val)}" ${extra} style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px">`;
const cuerpo = `<h2 style="margin:0;color:#0F172A">Modificar presupuesto</h2>
<p style="color:#64748b;margin:4px 0 6px">${esc(row.folio)} · ${esc(d.direccion)}, ${esc(d.comuna)} · ${esc(d.nombre)}</p>
<form method="POST" action="https://n8n.arquitectochile.com/webhook/subdivision-modificar-guardar">
<input type="hidden" name="folio" value="${esc(row.folio)}"><input type="hidden" name="t" value="${esc(row.token)}">
${campo('Número de lotes', 'n_lotes', d.n_lotes, 'min="2" step="1"')}
${campo('Superficie del terreno (m²)', 'superficie_m2', d.superficie_m2, 'step="0.01"')}
${campo('Superficie predial mínima según el CIP (m²)', 'superficie_predial_minima', d.superficie_predial_minima || '', 'step="0.01"')}
${campo('Avalúo fiscal del terreno ($)', 'avaluo_terreno', d.avaluo_terreno)}
${campo('Honorarios (UF)', 'uf_total', row.uf_total, 'step="0.5" min="0"')}
<p style="color:#64748b;font-size:13px;margin:4px 0 0">Cámbielo para fijar sus honorarios a mano. Si lo deja igual, se recalcula con la fórmula según los demás datos.</p>
<label style="display:block;margin:16px 0"><input type="checkbox" name="afecto" value="1" ${d.afecto_utilidad_publica ? 'checked' : ''}> Predio afecto a utilidad pública (división afecta)</label>
<label style="display:block;margin:14px 0 4px;font-weight:bold">Nota para usted (el cliente no la ve)</label>
<textarea name="nota" rows="3" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px"></textarea>
<button style="margin-top:18px;width:100%;background:#F97316;color:#fff;border:0;padding:13px;border-radius:6px;font-size:16px;font-weight:bold;cursor:pointer">Recalcular y enviarme el nuevo borrador</button>
<p style="color:#64748b;font-size:13px">No se envía nada al cliente: le llegará un correo nuevo para aprobar.</p></form>`;
return [{ json: { html: pagina('Modificar ' + row.folio, cuerpo) } }];"""),
      responder("Mostrar formulario", [1100, 0], "={{ $json.html }}")]
for a, b in [("Modificar (abrir)", "Leer planilla (abrir)"), ("Leer planilla (abrir)", "Validar (abrir)"), ("Validar (abrir)", "Leer datos (abrir)"),
             ("Leer datos (abrir)", "Formulario HTML"), ("Formulario HTML", "Mostrar formulario")]: link(C, a, b)

# B) Guardar cambios, recalcular y reenviar el aviso
y = 260
N += [hook("Modificar (guardar)", [0, y], "subdivision-modificar-guardar", "POST"), leer("Leer planilla (guardar)", [220, y]),
      code("Validar (guardar)", [440, y], """const b = $('Modificar (guardar)').first().json.body || {};
const row = $input.all().map(i => i.json).find(r => r.folio === b.folio);
if (!row || row.token !== b.t) throw new Error('Folio o token inválido');
return [{ json: { row, b, tmp: row.tmp } }];"""),
      leer_archivo("Leer datos (guardar)", [660, y], "=/opt/n8n/datos/subdivision/{{ $json.tmp }}.json", "data"),
      code("Nuevos datos", [880, y], r"""const { row, b } = $('Validar (guardar)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const num = x => (x === '' || x == null) ? null : Number(x);
Object.assign(d, {
  folio: row.folio, fecha: new Date().toISOString().slice(0, 10),
  n_lotes: num(b.n_lotes) || d.n_lotes,
  superficie_m2: num(b.superficie_m2) ?? d.superficie_m2,
  superficie_predial_minima: num(b.superficie_predial_minima) || 0,
  avaluo_terreno: num(b.avaluo_terreno) ?? d.avaluo_terreno,
  // Honorarios: si cambió el valor del formulario, queda fijo; si no, se mantiene lo anterior
  uf_total_manual: (num(b.uf_total) != null && num(b.uf_total) !== Number(row.uf_total)) ? num(b.uf_total) : (d.uf_total_manual || null),
  afecto_utilidad_publica: b.afecto === '1',
});
return [{ json: { d, row, nota: b.nota || '', b64: Buffer.from(JSON.stringify(d)).toString('base64') } }];"""),
      nd("Cotizador (recalcular)", "executeCommand", 1, [1100, y], {"command": "=echo {{ $json.b64 }} | base64 -d > /opt/n8n/datos/subdivision/{{ $json.row.tmp }}.json && python3 /opt/cotizador/cotizador.py /opt/n8n/datos/subdivision/{{ $json.row.tmp }}.json /opt/n8n/datos/subdivision/{{ $json.row.tmp }}.pdf"}),
      code("Resultado", [1320, y], """const r = JSON.parse($json.stdout);
const p = $('Nuevos datos').first().json;
return [{ json: { ...p.d, ...r, token: p.row.token, tmp: p.row.tmp, carpeta_id: p.row.carpeta_id, nota: p.nota, rev: true } }];"""),
      leer_archivo("Leer PDF (nuevo)", [1540, y], "=/opt/n8n/datos/subdivision/{{ $json.tmp }}.pdf", "presupuesto"),
      nd("Subir presupuesto (nuevo)", "googleDrive", 3, [1760, y], {"name": "=Presupuesto {{ $('Resultado').first().json.folio }} (modificado {{ $now.toFormat('dd-MM HH.mm') }}).pdf",
         "driveId": {"__rl": True, "mode": "list", "value": "My Drive"},
         "folderId": {"__rl": True, "mode": "id", "value": "={{ $('Resultado').first().json.carpeta_id || '" + CARPETA_RAIZ + "' }}"},
         "inputDataFieldName": "presupuesto", "options": {}}),
      actualizar("Actualizar planilla", [1980, y], {"folio": "={{ $('Resultado').first().json.folio }}", "n_lotes": "={{ $('Resultado').first().json.n_lotes }}",
         "uf_total": "={{ $('Resultado').first().json.uf_total }}", "derechos": "={{ $('Resultado').first().json.derechos }}",
         "huella": "={{ $('Resultado').first().json.huella }}", "pdf_id": "={{ $json.id }}", "estado": "por_aprobar"}),
      code("Armar aviso (nuevo)", [2200, y], AVISO_FN + """
const { html, asunto } = aviso($('Resultado').first().json);
return [{ json: { html, asunto }, binary: { presupuesto: $('Leer PDF (nuevo)').first().binary.presupuesto } }];"""),
      enviar_aviso("Aviso (nuevo)", [2420, y]),
      responder("Confirmar cambio", [2640, y], "=<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><div style='font-family:Arial,sans-serif;max-width:540px;margin:40px auto;padding:24px;background:#fff;border-radius:10px'><h2 style='color:#0F172A'>✅ Presupuesto recalculado: {{ $('Resultado').first().json.uf_total }} UF</h2><p>Le envié un correo nuevo con el PDF para revisarlo y aprobarlo. Al cliente no se le envió nada.</p></div>")]
N += etiquetado(" (nuevo)", [2640, y + 160], "Aviso (nuevo)")
for a, b in [("Modificar (guardar)", "Leer planilla (guardar)"), ("Leer planilla (guardar)", "Validar (guardar)"), ("Validar (guardar)", "Leer datos (guardar)"),
             ("Leer datos (guardar)", "Nuevos datos"), ("Nuevos datos", "Cotizador (recalcular)"), ("Cotizador (recalcular)", "Resultado"),
             ("Resultado", "Leer PDF (nuevo)"), ("Leer PDF (nuevo)", "Subir presupuesto (nuevo)"), ("Subir presupuesto (nuevo)", "Actualizar planilla"),
             ("Actualizar planilla", "Armar aviso (nuevo)"), ("Armar aviso (nuevo)", "Aviso (nuevo)"), ("Aviso (nuevo)", "Confirmar cambio"),
             ("Aviso (nuevo)", "Etiquetas Gmail (nuevo)"), ("Etiquetas Gmail (nuevo)", "Buscar etiqueta (nuevo)"), ("Buscar etiqueta (nuevo)", "Poner etiqueta (nuevo)")]:
    link(C, a, b)

# C) Rechazar (con confirmación, para evitar clics por error)
y = 560
N += [hook("Rechazar (abrir)", [0, y], "subdivision-rechazar"),
      code("Página rechazo", [220, y], PAGINA + r"""const q = $json.query || {};
const cuerpo = `<h2 style="margin:0 0 8px;color:#0F172A">¿Rechazar el presupuesto ${esc(q.folio)}?</h2>
<p>Queda marcado como rechazado en la planilla y no se envía nada al cliente. Si quiere explicarle el motivo, escríbale usted.</p>
<form method="POST" action="https://n8n.arquitectochile.com/webhook/subdivision-rechazar-confirmar">
<input type="hidden" name="folio" value="${esc(q.folio)}"><input type="hidden" name="t" value="${esc(q.t)}">
<button style="background:#DC2626;color:#fff;border:0;padding:12px 18px;border-radius:6px;font-size:15px;font-weight:bold;cursor:pointer">Sí, rechazar</button></form>`;
return [{ json: { html: pagina('Rechazar ' + q.folio, cuerpo) } }];"""),
      responder("Mostrar confirmación", [440, y], "={{ $json.html }}"),
      hook("Rechazar (confirmar)", [0, y + 180], "subdivision-rechazar-confirmar", "POST"), leer("Leer planilla (rechazo)", [220, y + 180]),
      code("Validar (rechazo)", [440, y + 180], """const b = $('Rechazar (confirmar)').first().json.body || {};
const row = $input.all().map(i => i.json).find(r => r.folio === b.folio);
if (!row || row.token !== b.t) throw new Error('Folio o token inválido');
return [{ json: row }];"""),
      actualizar("Marcar rechazado", [660, y + 180], {"folio": "={{ $json.folio }}", "estado": "rechazado"}),
      responder("Rechazo listo", [880, y + 180], "=<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><div style='font-family:Arial,sans-serif;max-width:540px;margin:40px auto;padding:24px;background:#fff;border-radius:10px'><h2 style='color:#0F172A'>Presupuesto {{ $('Validar (rechazo)').first().json.folio }} rechazado</h2><p>Quedó marcado en la planilla. Al cliente no se le envió nada.</p></div>")]
for a, b in [("Rechazar (abrir)", "Página rechazo"), ("Página rechazo", "Mostrar confirmación"), ("Rechazar (confirmar)", "Leer planilla (rechazo)"),
             ("Leer planilla (rechazo)", "Validar (rechazo)"), ("Validar (rechazo)", "Marcar rechazado"), ("Marcar rechazado", "Rechazo listo")]:
    link(C, a, b)

w5 = {"name": "Subdivisión 5 · Modificar o rechazar", "nodes": N, "connections": C, "active": False,
      "settings": {"executionOrder": "v1", "timezone": "America/Santiago"}, "pinData": {}}
json.dump(w5, open("flujos/5-modificar-rechazar.json", "w"), ensure_ascii=False, indent=1)
print("[OK] flujo 1 y flujo 5 generados")

# ---------------------------------------------------------------- Flujo 2: no reenviar si ya se envió (doble clic)
f2 = "flujos/2-aprobar-y-verificar.json"
w = json.load(open(f2))
w["nodes"] = [n for n in w["nodes"] if n["name"] not in ("¿Ya enviado?", "Respuesta (ya enviado)")]
v = next(n for n in w["nodes"] if n["name"] == "Validar y armar correo")
x, y = v["position"]
w["nodes"].append(nd("¿Ya enviado?", "if", 2, [x + 110, y + 160], {"conditions": {"options": {"caseSensitive": True, "typeValidation": "loose"},
    "combinator": "and", "conditions": [{"leftValue": "={{ $json.ya === true }}", "rightValue": True,
    "operator": {"type": "boolean", "operation": "true", "singleValue": True}}]}, "options": {}}))
w["nodes"].append(responder("Respuesta (ya enviado)", [x + 330, y + 260],
    "=<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><div style='font-family:Arial,sans-serif;max-width:540px;margin:40px auto;padding:24px;background:#fff;border-radius:10px'><h2 style='color:#0F172A'>Este presupuesto ya estaba {{ $json.estado === 'rechazado' ? 'rechazado' : 'enviado' }}</h2><p>Folio {{ $json.folio }}. No se envió nada de nuevo al cliente.</p></div>"))
c = w["connections"]
c["Validar y armar correo"] = {"main": [[{"node": "¿Ya enviado?", "type": "main", "index": 0}]]}
c["¿Ya enviado?"] = {"main": [[{"node": "Respuesta (ya enviado)", "type": "main", "index": 0}], [{"node": "Descargar PDF", "type": "main", "index": 0}]]}
json.dump(w, open(f2, "w"), ensure_ascii=False, indent=1)
print("[OK] flujo 2: protección contra doble envío")


# ---------------------------------------------------------------- Seguridad: Turnstile, trampa antibots y control de archivos
def verificar(name, pos, token_expr):
    return nd(name, "httpRequest", 4.2, pos, {"method": "POST", "url": "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
        "sendBody": True, "specifyBody": "keypair", "bodyParameters": {"parameters": [{"name": "response", "value": token_expr}]},
        "options": {"timeout": 10000}})

REVISAR = r"""// Revisa cada archivo: tipo real (no solo el nombre) y tamaño. Descarta lo demás.
const b = $json.body || {};
if (String(b.sitio_web || '').trim()) return [];           // trampa antibots: una persona no ve ese campo
const MAX = 15 * 1024 * 1024;
const esValido = (buf) => {
  const h = buf.subarray(0, 16);
  const head = buf.subarray(0, 1024).toString('latin1');
  if (head.includes('%PDF')) return 'pdf';
  if (h[0] === 0xFF && h[1] === 0xD8 && h[2] === 0xFF) return 'jpg';
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47) return 'png';
  const ftyp = h.subarray(4, 12).toString('latin1');
  if (/^ftyp(heic|heix|hevc|mif1|msf1)/.test(ftyp)) return 'heic';
  if (h.subarray(0, 4).toString('latin1') === 'RIFF' && h.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
};
const ok = {}, rechazados = [];
for (const [k, v] of Object.entries($binary || {})) {
  const buf = await this.helpers.getBinaryDataBuffer(0, k);
  if (buf.length > MAX || !esValido(buf)) { rechazados.push(v.fileName || k); continue; }
  ok[k] = v;
}
const claves = Object.keys(ok);
const conNombre = Object.keys($binary || {}).some(k => /^(cip|plano|avaluo|pe_rf)/i.test(k));
const hayCip = conNombre ? claves.some(k => /^cip/i.test(k)) : claves.length > 0;
if (!hayCip) return [];                                     // sin un CIP válido no hay diagnóstico
return [{ json: { body: b, rechazados }, binary: ok }];"""

HUMANO = """// Turnstile confirmó que es una persona; recupera los datos y archivos revisados
if (!$json.success) return [];
const r = $('Revisar archivos').first();
return [{ json: r.json, binary: r.binary }];"""

f1 = "flujos/1-diagnostico.json"
w = json.load(open(f1))
w["nodes"] = [n for n in w["nodes"] if n["name"] not in ("Revisar archivos", "Verificar Turnstile", "¿Es una persona?")]
hook = next(n for n in w["nodes"] if n["name"] == "Formulario (webhook)")
x, y = hook["position"]
w["nodes"] += [code("Revisar archivos", [x + 60, y + 200], REVISAR),
               verificar("Verificar Turnstile", [x + 280, y + 200], "={{ $json.body['cf-turnstile-response'] || '' }}"),
               code("¿Es una persona?", [x + 500, y + 200], HUMANO)]
sep = next(n for n in w["nodes"] if n["name"] == "Separar archivos del cliente")
sep["parameters"]["jsCode"] = sep["parameters"]["jsCode"].replace("$('Formulario (webhook)').first().binary", "$('Revisar archivos').first().binary")
c = w["connections"]
c["Formulario (webhook)"] = {"main": [[{"node": "Revisar archivos", "type": "main", "index": 0}]]}
c["Revisar archivos"] = {"main": [[{"node": "Verificar Turnstile", "type": "main", "index": 0}]]}
c["Verificar Turnstile"] = {"main": [[{"node": "¿Es una persona?", "type": "main", "index": 0}]]}
c["¿Es una persona?"] = {"main": [[{"node": "Preparar datos", "type": "main", "index": 0}]]}
json.dump(w, open(f1, "w"), ensure_ascii=False, indent=1)

f4 = "flujos/4-guia.json"
w = json.load(open(f4))
w["nodes"] = [n for n in w["nodes"] if n["name"] not in ("Verificar Turnstile (guía)", "¿Es una persona? (guía)")]
hook = next(n for n in w["nodes"] if n["name"] == "Formulario guía")
x, y = hook["position"]
w["nodes"] += [verificar("Verificar Turnstile (guía)", [x + 60, y + 200], "={{ $json.body['cf-turnstile-response'] || '' }}"),
               code("¿Es una persona? (guía)", [x + 280, y + 200], """const b = $('Formulario guía').first().json.body || {};
if (!$json.success || String(b.sitio_web || '').trim()) return [];
return [{ json: $('Formulario guía').first().json }];""")]
c = w["connections"]
c["Formulario guía"] = {"main": [[{"node": "Verificar Turnstile (guía)", "type": "main", "index": 0}]]}
c["Verificar Turnstile (guía)"] = {"main": [[{"node": "¿Es una persona? (guía)", "type": "main", "index": 0}]]}
c["¿Es una persona? (guía)"] = {"main": [[{"node": "Datos", "type": "main", "index": 0}]]}
json.dump(w, open(f4, "w"), ensure_ascii=False, indent=1)
print("[OK] seguridad en flujos 1 y 4")
