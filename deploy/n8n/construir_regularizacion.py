#!/usr/bin/env python3
"""Genera los 5 flujos de REGULARIZACIÓN (18 a 22) a partir de los de fusión (12 a 16).

Uso: python3 construir_regularizacion.py   (desde deploy/n8n, después de construir_fusion.py y parche_presupuestos.py)

Diferencias con fusión:
- El formulario entra por /api/formulario (Vercel), que lo reenvía con la clave de la cabina: el webhook
  exige esa clave (credencial «Cabina (x-intake-key)»), así que no necesita Turnstile.
- Precios fijos en pesos por tramo (cotizador_regularizacion.py). En «Modificar» se cambia el total en pesos.
"""
import json
import os
import re
import uuid

from construir_fusion import AQUI, AVISO as _, F, FIRMA, GID_FUS, GID_GUIA_FUS, GUIA_FUS, SHEET_FUS, CARPETA_FUS, esquema

SHEET_REG = "1OZd4v3gPJrUpA_mFm-KP3139nl4PWRtePbBMXQd6SmM"   # Regularización · Presupuestos
GUIA_REG = "1RLeDRfWojj3A7pOxMlR1DoePKx7t2bnT6iKAMz9IX9c"    # Regularización · Guía
CARPETA_REG = "1XpdTKMUk2fUmG1DMNx4Xdd12Llr4TMT6"
PAGINA = "https://arquitectochile.com/regularizacion-inmuebles"
GUIA_PDF = "https://arquitectochile.com/guias/guia-casa-lista-para-vender.pdf"

COLS = {SHEET_REG: ["folio", "fecha", "nombre", "correo", "telefono", "comuna", "tramo", "motivo", "uf_total", "derechos", "huella",
                    "token", "pdf_id", "estado", "paso", "thread_id", "fecha_envio", "direccion", "tmp", "carpeta_id"],
        GUIA_REG: ["nombre", "correo", "comuna", "fecha", "paso", "estado"]}
HOJA = {SHEET_REG: "Presupuestos", GUIA_REG: "Guía"}

ARCHIVOS = [("1", "12-fusion-diagnostico.json", "18-regularizacion-diagnostico.json", "Regularización 1 · Diagnóstico y borrador"),
            ("2", "13-fusion-aprobar-y-verificar.json", "19-regularizacion-aprobar-y-verificar.json", "Regularización 2 · Aprobar, enviar y verificar"),
            ("3", "14-fusion-seguimiento.json", "20-regularizacion-seguimiento.json", "Regularización 3 · Seguimiento diario"),
            ("4", "15-fusion-guia.json", "21-regularizacion-guia.json", "Regularización 4 · Guía y sus correos"),
            ("5", "16-fusion-modificar-rechazar.json", "22-regularizacion-modificar-rechazar.json", "Regularización 5 · Modificar o rechazar")]

BOTON = lambda url, t: (f'<p style="margin:18px 0"><a href="{url}" style="background:#F97316;color:#ffffff;text-decoration:none;font-weight:bold;'
                        f'padding:12px 20px;border-radius:8px;display:inline-block">{t}</a></p>')

AVISO = r"""function aviso(d) {
  const base = 'https://n8n.arquitectochile.com/webhook/';
  const q = `folio=${encodeURIComponent(d.folio)}&t=${d.token}`;
  const lugar = [d.direccion, d.comuna].filter(Boolean).join(', ');
  const al = d.alertas || [];
  const esc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const clp = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
  const vende = /vender|cr[eé]dito/i.test(d.motivo || '');
  const btn = (h, t, bg) => `<a href="${h}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 18px;border-radius:6px;margin:0 8px 8px 0">${t}</a>`;
  const fila = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#64748b;vertical-align:top">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>`;
  const caja = al.length
    ? `<div style="background:#FEF2F2;border-left:4px solid #DC2626;padding:10px 14px;margin:0 0 14px"><b style="color:#B91C1C">⚠ Revisar con cuidado antes de aprobar</b><br>${al.map(a => '• ' + a).join('<br>')}</div>`
    : `<div style="background:#F0FDF4;border-left:4px solid #16A34A;padding:10px 14px;margin:0 0 14px"><b style="color:#15803D">Sin alertas automáticas.</b> Igual confirme fecha, superficie y avalúo.</div>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1f2937;max-width:640px">
<h2 style="margin:0 0 2px;color:#0F172A">${esc(lugar)}</h2>
<div style="color:#64748b;margin:0 0 14px">Folio ${d.folio} · Regularización${vende ? ' · 🔥 TIENE UNA VENTA O CRÉDITO' : ''} · ${d.rev ? 'Presupuesto modificado' : 'Solicitud nueva'}</div>
${caja}
<table style="border-collapse:collapse;margin:0 0 14px">${fila('Cliente', esc(d.nombre))}${fila('Correo', esc(d.correo))}${fila('WhatsApp', esc(d.telefono || '—'))}${fila('m² sin permiso', esc(d.m2_txt || d.tramo_titulo))}${fila('Se construyó', esc(d.cuando_txt || '—'))}${fila('Lo necesita para', esc(d.motivo || '—'))}${fila('Tramo cotizado', esc(d.tramo_titulo))}${fila('Honorarios', clp(d.clp_neto))}</table>
${d.nota ? `<p><b>Su nota:</b> ${esc(d.nota)}</p>` : ''}
<p>📎 Adjunto el presupuesto tal como lo recibirá el cliente.${d.carpeta_id ? ` <a href="https://drive.google.com/drive/folders/${d.carpeta_id}">Abrir la carpeta en Drive</a>` : ''}</p>
<p style="color:#64748b">Antes de aprobar, confirme: fecha de construcción con una prueba, avalúo fiscal, que no esté en zona de riesgo o utilidad pública y que no haya reclamos de vecinos pendientes.</p>
<div style="margin-top:16px">${btn(base + 'regularizacion-aprobar?' + q, '✅ Aprobar y enviar', '#16A34A')}${btn(base + 'regularizacion-modificar?' + q, '✏️ Modificar', '#F97316')}${btn(base + 'regularizacion-rechazar?' + q, '✖ Rechazar', '#64748B')}</div>
</div>`;
  const asunto = `[Por aprobar · Regularización${al.length ? ' · ⚠ REVISAR' : ''}] ${lugar} · ${d.telefono || ''} · ${d.nombre}`;
  return { html, asunto };
}
"""

CODIGO = {
 ("1", "Revisar archivos"): r"""// La solicitud llega desde /api/formulario (ya filtró robots y validó el correo)
const b = $json.body || {};
if (!b.correo || !b.nombre) return [];
return [{ json: { body: b }, binary: {} }];""",
 ("1", "Preparar datos"): r"""// Convierte el formulario en los datos del cotizador de regularización
const b = $json.body || $json;
const resp = re => ((b.respuestas || []).find(x => re.test(x.p)) || {}).r || '';
const folioTmp = 'tmp' + Date.now();
const token = [...Array(24)].map(() => Math.random().toString(36)[2]).join('');
const partes = resp(/direcci/i).split(',').map(x => x.trim()).filter(Boolean);
const comuna = partes.length > 1 ? partes.pop() : '';
const datos = {
  nombre: b.nombre, correo: b.correo, telefono: b.telefono || '',
  direccion: partes.join(', '), comuna,
  m2: resp(/m²/i), cuando: resp(/cu[aá]ndo/i), motivo: resp(/para qu[eé]/i),
  tiene_avaluo: false, fecha: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10),
};
datos.m2_txt = datos.m2; datos.cuando_txt = datos.cuando;
return [{ json: { datos, token, folioTmp, b64: Buffer.from(JSON.stringify(datos)).toString('base64') } }];""",
 ("1", "Leer resultado"): r"""const r = JSON.parse($json.stdout);
const prev = $('Preparar datos').first().json;
return [{ json: { ...prev.datos, ...r, token: prev.token, folioTmp: prev.folioTmp,
  aprobar: `https://n8n.arquitectochile.com/webhook/regularizacion-aprobar?folio=${r.folio}&t=${prev.token}`,
  estado_auto: r.automatico ? 'AUTOMÁTICO' : 'REVISIÓN PERSONAL',
  alertas_txt: (r.alertas || []).map(a => '• ' + a).join('<br>') || 'Sin alertas' } }];""",
 ("2", "Validar y armar correo"): r"""const q = $('Aprobar (enlace)').first().json.query;
const row = $input.all().map(i => i.json).find(r => r.folio === q.folio);
if (!row || row.token !== q.t) throw new Error('Folio o token inválido');
if (row.estado !== 'por_aprobar') return [{ json: { ...row, ya: true } }];
const validez = new Date(Date.now() + 15 * 864e5).toLocaleDateString('es-CL');
const lugar = [row.direccion, row.comuna].filter(Boolean).join(', ');
const vende = /vender|cr[eé]dito/i.test(row.motivo || '');
const FIRMA = `__FIRMA__`;
const html = `<p>Estimado propietario:</p>
<p>Junto con saludar. Le comento que revisé los antecedentes que me envió de su propiedad${lugar ? ' en ' + lugar : ''}, y le adjunto su diagnóstico y presupuesto para regularizarla.</p>
<p>${vende ? 'Sé que tiene una venta o un crédito de por medio, así que lo primero que haremos es ordenar lo que el banco le va a pedir.' : 'Ahí verá qué incluye, cómo se paga y qué costos cobra la municipalidad aparte.'} El presupuesto es válido hasta el ${validez}.</p>
<p><b>Para aceptar, responda este correo.</b> Le enviaré los datos para apartar su cupo con una reserva de $200.000, que ya está descontada de la Cuota 1.</p>
<p>Mientras tanto, dos papeles nos hacen avanzar más rápido: el certificado de avalúo fiscal (gratis en el sitio del SII, con su rol) y fotos de lo construido.</p>
<p>Si tiene dudas, lo conversamos por WhatsApp o respóndame aquí mismo.</p>
<p>Saludos cordiales,</p>${FIRMA}`;
const asunto = 'Su diagnóstico y presupuesto de regularización' + (lugar ? ' para ' + lugar : '');
return [{ json: { ...row, html, asunto, validez } }];""",
 ("3", "Qué toca hoy"): r"""const FIRMA = `<p>Saludos cordiales,</p>__FIRMA__`;
// Decide qué correo de seguimiento toca hoy a cada cliente de regularización (días 2, 5, 9 y 15)
const PASOS = {
 2: ['¿Le llegó bien?', n => `<p>${n}, ¿pudo abrir el presupuesto?</p><p>Las tres dudas que más me hacen:</p><ol><li>¿Tengo que ir a la municipalidad? No. Yo ingreso el expediente, respondo las observaciones y retiro el certificado.</li><li>¿Los derechos municipales van incluidos? No, los cobra la municipalidad aparte. Se los calculo antes de ingresar.</li><li>¿Y si la DOM hace observaciones? Las respondo yo, sin costo adicional.</li></ol><p>¿Le queda alguna otra?</p>`],
 5: ['Antes de poner el letrero', n => `<p>Estimado(a) ${n}:</p><p>Le dejo una guía corta que escribí para quien piensa vender: qué revisar en su casa y en sus papeles antes de publicar el aviso, para que el banco del comprador no le dé una sorpresa.</p>__BOTON__<p>Si al leerla le aparece una duda sobre su caso, respóndame aquí. La leo yo.</p>`],
 9: ['El comprador no espera', n => `<p>${n}:</p><p>Cuando una casa tiene una ampliación sin recepción final, el problema casi nunca aparece antes. Aparece con el comprador ya encontrado, cuando su banco pide el certificado.</p><p>Ahí todo hay que hacerlo con apuro, y la Dirección de Obras no se apura por nadie. Partir hoy, con calma, es la diferencia.</p><p>¿Quiere que partamos por el levantamiento?</p>`],
 15: ['¿Cierro su carpeta?', (n, v) => `<p>${n}:</p><p>No quiero insistir. Su presupuesto vence el ${v}.</p><p>Le recuerdo que parte con una reserva de $200.000, descontada de la Cuota 1, y que el resto se paga por avance: antes de comenzar, al ingresar a la DOM y con la aprobación.</p><p>¿Sigue interesado en regularizar, o archivo su caso por ahora?</p>`],
};
const out = [];
for (const it of $input.all()) {
  const r = it.json;
  if (r.estado !== 'enviado' || !r.thread_id) continue;
  const dias = Math.floor((Date.now() - new Date(r.fecha_envio)) / 864e5);
  const paso = Number(r.paso || 0);
  const toca = Object.keys(PASOS).map(Number).filter(d => d > paso && d <= dias).pop();
  const venc = new Date(new Date(r.fecha_envio).getTime() + 15 * 864e5).toLocaleDateString('es-CL');
  if (toca) out.push({ json: { ...r, accion: 'correo', dia: toca, asunto: PASOS[toca][0], html: PASOS[toca][1](String(r.nombre).trim().split(' ')[0].replace(/^./, c => c.toUpperCase()), venc) + FIRMA } });
  else if (paso >= 15 && dias >= 22) out.push({ json: { ...r, accion: 'boletin' } });
}
return out;""".replace("__BOTON__", BOTON(GUIA_PDF, "Descargar la guía en PDF (7 páginas)")),
 ("4", "Datos"): r"""const b = $json.body || $json;
return [{ json: { nombre: String(b.nombre || '').trim(), correo: String(b.correo || '').trim().toLowerCase(), comuna: b.comuna || '',
  fecha: new Date().toISOString().slice(0, 10), paso: 0, estado: 'activo' } }];""",
 ("4", "Qué correo toca"): r"""const FIRMA = `<p>Saludos cordiales,</p>__FIRMA__`;
const hola = n => n ? `Hola ${n}:` : 'Hola:';
const D = {
 2: ['El papel que pide el banco', n => `<p>${hola(n)}</p><p>De todos los papeles de una venta, el que más ventas frena es el certificado de recepción final.</p><p>Lo entrega la Dirección de Obras de su comuna. Pídalo hoy y compare los metros que dice con los metros que tiene su casa. Si no calzan, ahí está lo que hay que regularizar.</p><p>¿Ya lo tiene?</p>`],
 4: ['Busque una foto antigua', n => `<p>${hola(n)}</p><p>Para regularizar, la fecha en que construyó lo es todo. Y casi nadie la puede probar a la primera.</p><p>Sirven fotos con fecha, boletas de materiales, contribuciones donde aparezca la superficie o una cuenta de luz. Busque una esta semana y guárdela con los papeles de la casa.</p>`],
 7: ['¿Vemos su caso?', n => `<p>${hola(n)}</p><p>Si quiere saber si su casa califica y cuánto cuesta dejarla en regla, cuénteme de ella aquí: <a href="__PAGINA__#diagnostico">pedir mi diagnóstico</a>. Son 2 minutos.</p><p>Le respondo con un diagnóstico y un presupuesto, sin costo. Y si su casa no califica, se lo digo antes de que pague.</p>`],
};
const out = [];
for (const it of $input.all()) {
  const r = it.json; if (r.estado !== 'activo') continue;
  const dias = Math.floor((Date.now() - new Date(r.fecha)) / 864e5), paso = Number(r.paso || 0);
  const toca = Object.keys(D).map(Number).filter(d => d > paso && d <= dias).pop();
  if (toca) out.push({ json: { ...r, dia: toca, asunto: D[toca][0], html: D[toca][1](String(r.nombre || '').split(' ')[0]) + FIRMA } });
}
return out;""".replace("__PAGINA__", PAGINA),
 ("5", "Formulario HTML"): r"""const pagina = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#1f2937"><div style="max-width:540px;margin:auto;background:#fff;padding:24px;border-radius:10px">${cuerpo}</div></body></html>`;
const esc = x => x == null ? '' : String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const row = $('Validar (abrir)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const PRECIO = { m120: 1180000, m180: 1890000, micro: 2490000, normal: 2490000 };
const total = d.total_clp_manual || PRECIO[row.tramo] || '';
const campo = (lab, name, val, tipo = 'text', extra = '') => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><input name="${name}" type="${tipo}" value="${esc(val)}" ${extra} style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px">`;
const sel = (lab, name, val, ops) => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><select name="${name}" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px">${ops.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const cuerpo = `<h2 style="margin:0;color:#0F172A">Modificar presupuesto de regularización</h2>
<p style="color:#64748b;margin:4px 0 6px">${esc(row.folio)} · ${esc(d.direccion)}${d.comuna ? ', ' + esc(d.comuna) : ''} · ${esc(d.nombre)}</p>
<form method="POST" action="https://n8n.arquitectochile.com/webhook/regularizacion-modificar-guardar">
<input type="hidden" name="folio" value="${esc(row.folio)}"><input type="hidden" name="t" value="${esc(row.token)}"><input type="hidden" name="total_antes" value="${esc(total)}">
${sel('Tramo', 'tramo', row.tramo, [['m120', 'Hasta 120 m²'], ['m180', 'Entre 120 y 180 m²'], ['micro', 'Microempresa o equipamiento social'], ['normal', 'Vía normal (permiso y recepción final)']])}
${campo('Honorarios totales, en pesos', 'total_clp', total, 'number', 'step="1000" min="0"')}
<p style="color:#64748b;font-size:13px;margin:4px 0 0">Cámbielo para fijar el valor a mano. Si lo deja igual, se usa el precio del tramo elegido.</p>
${campo('Dirección (calle y número)', 'direccion', d.direccion)}
${campo('Comuna', 'comuna', d.comuna)}
${sel('¿Ya revisó el certificado de avalúo fiscal?', 'avaluo', d.tiene_avaluo ? 'si' : 'no', [['no', 'Todavía no'], ['si', 'Sí, cumple el tope']])}
<label style="display:block;margin:14px 0 4px;font-weight:bold">Nota para usted (el cliente no la ve)</label>
<textarea name="nota" rows="3" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px"></textarea>
<button style="margin-top:18px;width:100%;background:#F97316;color:#fff;border:0;padding:13px;border-radius:6px;font-size:16px;font-weight:bold;cursor:pointer">Recalcular y enviarme el nuevo borrador</button>
<p style="color:#64748b;font-size:13px">No se envía nada al cliente: le llegará un correo nuevo para aprobar.</p></form>`;
return [{ json: { html: pagina('Modificar ' + row.folio, cuerpo) } }];""",
 ("5", "Nuevos datos"): r"""const { row, b } = $('Validar (guardar)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const num = x => (x === '' || x == null) ? null : Number(x);
const cambio = num(b.total_clp) != null && num(b.total_clp) !== num(b.total_antes);
Object.assign(d, {
  folio: row.folio, fecha: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10),
  tramo: b.tramo || row.tramo, direccion: b.direccion || d.direccion, comuna: b.comuna || d.comuna, tiene_avaluo: b.avaluo === 'si',
  // Honorarios: si cambió el valor queda fijo; si cambió el tramo se usa el precio del tramo; si no, se mantiene
  total_clp_manual: cambio ? num(b.total_clp) : (b.tramo && b.tramo !== row.tramo ? null : (d.total_clp_manual || null)),
});
return [{ json: { d, row, nota: b.nota || '', b64: Buffer.from(JSON.stringify(d)).toString('base64') } }];""",
}

GUIA_HTML = ("=<p>{{ $('Datos').first().json.nombre ? 'Hola ' + $('Datos').first().json.nombre.split(' ')[0] + ':' : 'Hola:' }}</p>"
             "<p>Aquí tiene la guía <b>«¿Su casa está lista para vender?»</b>.</p>" + BOTON(GUIA_PDF, "Descargar la guía en PDF (7 páginas)").replace('"', "'") +
             "<p>Si solo tiene cinco minutos, haga esto hoy:</p><ol>"
             "<li>Pida en la Dirección de Obras el certificado de recepción final de su casa.</li>"
             "<li>Compare los metros que dice con los metros que tiene.</li>"
             "<li>Si no calzan, busque una foto o una boleta que muestre cuándo construyó.</li></ol>"
             f"<p>¿Quiere que vea su caso? <a href='{PAGINA}#diagnostico'>Pida su diagnóstico sin costo</a> o respóndame este correo; lo leo yo.</p>"
             "<p>Saludos cordiales,</p>" + FIRMA)


def transformar(k, w, nombre):
    w["name"] = nombre
    s = json.dumps(w, ensure_ascii=False)
    for a, b in [(SHEET_FUS, SHEET_REG), (GUIA_FUS, GUIA_REG), (CARPETA_FUS, CARPETA_REG),
                 ("/opt/n8n/datos/fusion", "/opt/n8n/datos/regularizacion"), ("cotizador_fusion.py", "cotizador_regularizacion.py"),
                 ("webhook/fusion-", "webhook/regularizacion-"), ("'fusion-", "'regularizacion-"), ("servicio: 'fusion'", "servicio: 'regularizacion'"),
                 ("Presupuestos Fusión", "Presupuestos Regularización"), ("fusion-boletin", "regularizacion-boletin"),
                 ("Todos los días 09:50", "Todos los días 10:00"), ("Todos los días 10:20", "Todos los días 10:30")]:
        s = s.replace(a, b)
    w = json.loads(s)
    for n in w["nodes"]:
        n["id"] = str(uuid.uuid5(uuid.NAMESPACE_URL, f"regularizacion/{k}/{n['name']}"))
        p = n["parameters"]
        if "webhookId" in n:
            n["webhookId"] = str(uuid.uuid5(uuid.NAMESPACE_URL, f"regularizacion/webhook/{k}/{n['name']}"))
        if n["type"].endswith(".webhook"):
            p["path"] = {"fusion": "regularizacion", "guia-fusion": "guia-regularizacion"}.get(p["path"], p["path"].replace("fusion", "regularizacion"))
            if p["path"] == "regularizacion":  # solo entra lo que reenvía nuestro servidor, con la clave de la cabina
                p["authentication"] = "headerAuth"
                p["options"] = {}
                n["credentials"] = {"httpHeaderAuth": {"name": "Cabina (x-intake-key)"}}
        if n["type"].endswith("scheduleTrigger"):  # 10 minutos después que fusión
            for r in p["rule"]["interval"]:
                r["expression"] = {"50 9 * * 1-6": "0 10 * * 1-6", "20 10 * * *": "30 10 * * *"}[r["expression"]]
        if n["type"].endswith("googleSheets"):
            doc = next(c for c in COLS if c in p["documentId"]["value"])
            p["sheetName"] = {"__rl": True, "mode": "name", "value": HOJA[doc]}
            if p.get("columns") is not None:
                p["columns"]["schema"] = esquema(COLS[doc])
                v = p["columns"].get("value") or {}
                if "n_predios" in v:
                    v.pop("n_predios"), v.pop("segmento", None)
                    res = "Resultado" if k == "5" else "Leer resultado"
                    for c in ("tramo", "motivo"):
                        v[c] = "={{ $('" + res + "').first().json." + c + " }}"
                    if k == "5":  # en Modificar también se corrige la dirección
                        v["direccion"], v["comuna"] = ("={{ $('Resultado').first().json." + c + " }}" for c in ("direccion", "comuna"))
        if n["type"].endswith(".code"):
            if (k, n["name"]) in CODIGO:
                p["jsCode"] = CODIGO[(k, n["name"])].replace("__FIRMA__", FIRMA)
            elif n["name"] in ("Armar aviso", "Armar aviso (nuevo)"):
                p["jsCode"] = AVISO + p["jsCode"].split("\n}\n", 1)[1]
        if n["type"].endswith("gmail") and n["name"] == "Enviar guía":
            p["subject"], p["message"] = "Su guía: ¿su casa está lista para vender?", GUIA_HTML
    if k == "1":  # sin Turnstile: la autenticidad la da la clave del webhook
        fuera = {"Verificar Turnstile", "¿Es una persona?"}
        w["nodes"] = [n for n in w["nodes"] if n["name"] not in fuera]
        w["connections"] = {a: c for a, c in w["connections"].items() if a not in fuera}
        w["connections"]["Revisar archivos"] = {"main": [[{"node": "Preparar datos", "type": "main", "index": 0}]]}
    return w


if __name__ == "__main__":
    for k, src, dst, nombre in ARCHIVOS:
        w = transformar(k, json.load(open(os.path.join(F, src), encoding="utf-8")), nombre)
        txt = json.dumps(w, ensure_ascii=False, indent=1)
        restos = sorted(set(re.findall(r"[Ff]usi[oó]n[\w-]*|predio\w*|" + GID_FUS + "|" + GID_GUIA_FUS, txt)))
        with open(os.path.join(F, dst), "w", encoding="utf-8") as f:
            f.write(txt)
        print(f"[OK] {dst} · {len(w['nodes'])} nodos" + (f" · revisar: {restos}" if restos else ""))
