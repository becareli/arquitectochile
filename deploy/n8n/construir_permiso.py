#!/usr/bin/env python3
"""Genera los 4 flujos de PERMISO DE EDIFICACIÓN (23 a 26) a partir de los de regularización (18, 19, 20 y 22).

Uso: python3 construir_permiso.py   (desde deploy/n8n, después de construir_regularizacion.py)

- El formulario entra por /api/formulario (Vercel) con la clave de la cabina, igual que regularización.
- Precios en cotizador_permiso.py. Si faltan los m² o el caso se cotiza a mano, el borrador llega SIN PRECIO:
  el aviso no trae el botón de aprobar y el flujo de aprobación lo rechaza hasta fijarlo en «Modificar».
- Sin guía propia: el correo del día 5 usa la lista gratuita de documentos del blog.
- Las columnas de la planilla son las de regularización: «tramo» = tipo de cotización y «motivo» = etapa de la obra.
"""
import json
import os
import re
import uuid

from construir_fusion import F, FIRMA
from construir_regularizacion import BOTON, CARPETA_REG, SHEET_REG

SHEET_PER = "1YftjMwYhvC7nr41lroKJXO2ioVgDgw1Z_YkW18r1nYg"   # Permiso de Edificación · Presupuestos
CARPETA_PER = "1kn7j9_X3xN-Urn4sWL2cfW4vusO0zZrf"
LISTA = "https://arquitectochile.com/blog/solicitud-de-permiso-de-edificacion"

ARCHIVOS = [("1", "18-regularizacion-diagnostico.json", "23-permiso-diagnostico.json", "Permiso 1 · Diagnóstico y borrador"),
            ("2", "19-regularizacion-aprobar-y-verificar.json", "24-permiso-aprobar-y-verificar.json", "Permiso 2 · Aprobar, enviar y verificar"),
            ("3", "20-regularizacion-seguimiento.json", "25-permiso-seguimiento.json", "Permiso 3 · Seguimiento diario"),
            ("4", "22-regularizacion-modificar-rechazar.json", "26-permiso-modificar-rechazar.json", "Permiso 4 · Modificar o rechazar")]

AVISO = r"""function aviso(d) {
  const base = 'https://n8n.arquitectochile.com/webhook/';
  const q = `folio=${encodeURIComponent(d.folio)}&t=${d.token}`;
  const lugar = [d.direccion, d.comuna].filter(Boolean).join(', ');
  const al = d.alertas || [];
  const conPrecio = Number(d.clp_neto) > 0;
  const esc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const clp = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
  const btn = (h, t, bg) => `<a href="${h}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 18px;border-radius:6px;margin:0 8px 8px 0">${t}</a>`;
  const fila = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#64748b;vertical-align:top">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>`;
  const caja = al.length
    ? `<div style="background:#FEF2F2;border-left:4px solid #DC2626;padding:10px 14px;margin:0 0 14px"><b style="color:#B91C1C">⚠ ${conPrecio ? 'Revisar antes de aprobar' : 'Falta que usted fije el precio'}</b><br>${al.map(a => '• ' + esc(a)).join('<br>')}</div>`
    : `<div style="background:#F0FDF4;border-left:4px solid #16A34A;padding:10px 14px;margin:0 0 14px"><b style="color:#15803D">Sin alertas automáticas.</b> Igual confirme los m² y el tipo de obra.</div>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1f2937;max-width:640px">
<h2 style="margin:0 0 2px;color:#0F172A">${esc(lugar)}</h2>
<div style="color:#64748b;margin:0 0 14px">Folio ${esc(d.folio)} · Permiso de Edificación · ${d.rev ? 'Presupuesto modificado' : 'Solicitud nueva'}</div>
${caja}
<table style="border-collapse:collapse;margin:0 0 14px">${fila('Cliente', esc(d.nombre))}${fila('Correo', esc(d.correo))}${fila('WhatsApp', esc(d.telefono || '—'))}${fila('Etapa', esc(d.etapa || '—'))}${fila('Tipo de obra', esc(d.obra || '—'))}${d.dormitorios ? fila('Dormitorios', esc(d.dormitorios)) : ''}${d.banos ? fila('Baños', esc(d.banos)) : ''}${fila('Superficie', d.m2 ? esc(d.m2) + ' m²' : 'No la sabe')}${fila('Planos', esc(d.planos || '—'))}${d.cambios ? fila('¿Quedó igual a los planos?', esc(d.cambios)) : ''}${fila('Se cotizó como', esc(d.tramo_titulo))}${fila('Honorarios líquidos', conPrecio ? clp(d.clp_neto) : 'POR DEFINIR')}</table>
${d.nota ? `<p><b>Su nota:</b> ${esc(d.nota)}</p>` : ''}
<p>📎 ${conPrecio ? 'Adjunto el presupuesto tal como lo recibirá el cliente.' : 'Adjunto el borrador, todavía sin precio.'}${d.carpeta_id ? ` <a href="https://drive.google.com/drive/folders/${d.carpeta_id}">Abrir la carpeta en Drive</a>` : ''}</p>
<div style="margin-top:16px">${conPrecio ? btn(base + 'permiso-aprobar?' + q, '✅ Aprobar y enviar', '#16A34A') : ''}${btn(base + 'permiso-modificar?' + q, conPrecio ? '✏️ Modificar' : '✏️ Fijar el precio', '#F97316')}${btn(base + 'permiso-rechazar?' + q, '✖ Rechazar', '#64748B')}</div>
</div>`;
  const asunto = `[Por aprobar · Permiso${!conPrecio ? ' · FIJAR PRECIO' : al.length ? ' · ⚠ REVISAR' : ''}] ${lugar} · ${d.telefono || ''} · ${d.nombre}`;
  return { html, asunto };
}
"""

CODIGO = {
 ("1", "Preparar datos"): r"""// Convierte el formulario en los datos del cotizador de permiso
const b = $json.body || $json;
const resp = re => ((b.respuestas || []).find(x => re.test(x.p)) || {}).r || '';
const folioTmp = 'tmp' + Date.now();
const token = [...Array(24)].map(() => Math.random().toString(36)[2]).join('');
const partes = resp(/direcci/i).split(',').map(x => x.trim()).filter(Boolean);
const comuna = partes.length > 1 ? partes.pop() : '';
const nombre = String(b.nombre).trim().toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
const datos = {
  nombre, correo: b.correo, telefono: b.telefono || '',
  direccion: partes.join(', '), comuna,
  etapa: resp(/^etapa/i), obra: resp(/tipo de obra/i), m2: parseInt(resp(/superficie/i), 10) || null,
  dormitorios: resp(/dormitorios/i), banos: resp(/ba[ñn]os/i), planos: resp(/tiene los planos/i), cambios: resp(/qued[oó] igual/i),
  fecha: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10),
};
return [{ json: { datos, token, folioTmp, b64: Buffer.from(JSON.stringify(datos)).toString('base64') } }];""",
 ("1", "Leer resultado"): r"""const r = JSON.parse($json.stdout);
const prev = $('Preparar datos').first().json;
return [{ json: { ...prev.datos, ...r, motivo: prev.datos.etapa, token: prev.token, folioTmp: prev.folioTmp } }];""",
 ("2", "Validar y armar correo"): r"""const q = $('Aprobar (enlace)').first().json.query;
const row = $input.all().map(i => i.json).find(r => r.folio === q.folio);
if (!row || row.token !== q.t) throw new Error('Folio o token inválido');
if (row.estado !== 'por_aprobar') return [{ json: { ...row, ya: true } }];
if (!(parseFloat(String(row.uf_total).replace(',', '.')) > 0)) throw new Error('Falta fijar el precio en «Modificar»');
const validez = new Date(Date.now() + 15 * 864e5).toLocaleDateString('es-CL');
const lugar = [row.direccion, row.comuna].filter(Boolean).join(', ');
const rec = row.tramo === 'recepcion';
const FIRMA = `__FIRMA__`;
const html = `<p>Estimado propietario:</p>
<p>Junto con saludar. Le comento que revisé los antecedentes que me envió${lugar ? ' de ' + lugar : ''}, y le adjunto su diagnóstico y presupuesto para ${rec ? 'obtener la Recepción Final' : 'el diseño y el Permiso de Edificación'}.</p>
<p>${rec ? 'Ahí verá qué necesito de usted, qué incluye mi trabajo y cómo se paga.' : 'Ahí verá qué trámite le corresponde, qué papeles le faltan, cuánto cobra aproximadamente la municipalidad y qué incluye mi trabajo. La Recepción Final va aparte y se paga recién cuando la obra esté terminada.'} El presupuesto es válido hasta el ${validez}.</p>
<p><b>Para aceptar, responda este correo.</b> ${rec ? 'Le enviaré los datos para el primer pago y agendamos la visita.' : 'Le enviaré los datos para apartar su cupo con una reserva de $200.000, que ya está descontada de la Cuota 1.'}</p>
<p>${rec ? 'Mientras tanto, busque el permiso y los planos aprobados: con ellos avanzamos más rápido.' : 'Mientras tanto, un papel nos hace avanzar más rápido: el Certificado de Informaciones Previas (CIP). Se pide en la Dirección de Obras de su comuna. Si ya lo tiene, respóndame adjuntándolo.'}</p>
<p>Si tiene dudas, lo conversamos por WhatsApp o respóndame aquí mismo.</p>
<p>Saludos cordiales,</p>${FIRMA}`;
const asunto = `Su diagnóstico y presupuesto de ${rec ? 'Recepción Final' : 'Permiso de Edificación'}` + (lugar ? ' para ' + lugar : '');
return [{ json: { ...row, html, asunto, validez } }];""",
 ("3", "Qué toca hoy"): r"""const FIRMA = `<p>Saludos cordiales,</p>__FIRMA__`;
// Decide qué correo de seguimiento toca hoy a cada cliente de permiso o recepción final (días 2, 5, 9 y 15)
const PERMISO = {
 2: ['¿Le llegó bien?', n => `<p>${n}, ¿pudo abrir el presupuesto?</p><p>Las tres dudas que más me hacen:</p><ol><li>¿Sirve mi dibujo, aunque sea una idea? Sí. Con eso parto; el diseño va incluido.</li><li>¿Los derechos municipales van incluidos? No, los cobra la municipalidad aparte. En el presupuesto le puse un valor aproximado.</li><li>¿Y si la Dirección de Obras hace observaciones a mi trabajo? Las corrijo yo, sin costo adicional.</li></ol><p>¿Le queda alguna otra?</p>`],
 5: ['Los papeles que le van a pedir', n => `<p>Estimado(a) ${n}:</p><p>Le dejo una lista que preparé con los documentos que puede pedir la Dirección de Obras para un permiso. No tiene que reunirlos todos usted: le sirve para saber qué ya tiene en la casa.</p>__BOTON__<p>Si al leerla le aparece una duda sobre su caso, respóndame aquí. La leo yo.</p>`],
 9: ['Antes de llamar al constructor', n => `<p>${n}:</p><p>Un error que se repite: pedir precios a los constructores cuando todavía no hay un proyecto. Cada uno se imagina una obra distinta, y después no hay cómo comparar.</p><p>Con el diseño listo, todos cotizan lo mismo y usted sabe qué está pagando.</p><p>¿Quiere que partamos por ahí?</p>`],
 15: ['¿Cierro su carpeta?', (n, v) => `<p>${n}:</p><p>No quiero insistir. Su presupuesto vence el ${v}.</p><p>Le recuerdo que parte con una reserva de $200.000, descontada de la Cuota 1, y que el resto se paga por avance: antes de comenzar el diseño, al ingresar la carpeta y con el permiso aprobado.</p><p>¿Sigue interesado en su proyecto, o archivo su caso por ahora?</p>`],
};
const RECEPCION = {
 2: ['¿Le llegó bien?', n => `<p>${n}, ¿pudo abrir el presupuesto?</p><p>Las dos dudas que más me hacen:</p><ol><li>¿Tengo que ir a la municipalidad? No. Yo ingreso la carpeta, respondo las observaciones y retiro el certificado.</li><li>¿Y si la obra no quedó igual a los planos? Primero la comparo con lo aprobado y le digo qué hay que modificar, antes de seguir.</li></ol><p>¿Le queda alguna otra?</p>`],
 9: ['El último papel de su obra', n => `<p>${n}:</p><p>Sin Recepción Final, la ley no permite habitar ni usar la obra, aunque esté terminada. Ese papel también se lo van a pedir el día que quiera vender.</p><p>¿Partimos por comparar la obra con los planos aprobados?</p>`],
 15: ['¿Cierro su carpeta?', (n, v) => `<p>${n}:</p><p>No quiero insistir. Su presupuesto vence el ${v}.</p><p>¿Sigue interesado en obtener su Recepción Final, o archivo su caso por ahora?</p>`],
};
const out = [];
for (const it of $input.all()) {
  const r = it.json;
  if (r.estado !== 'enviado' || !r.thread_id) continue;
  const PASOS = r.tramo === 'recepcion' ? RECEPCION : PERMISO;
  const dias = Math.floor((Date.now() - new Date(r.fecha_envio)) / 864e5);
  const paso = Number(r.paso || 0);
  const toca = Object.keys(PASOS).map(Number).filter(d => d > paso && d <= dias).pop();
  const venc = new Date(new Date(r.fecha_envio).getTime() + 15 * 864e5).toLocaleDateString('es-CL');
  if (toca) out.push({ json: { ...r, accion: 'correo', dia: toca, asunto: PASOS[toca][0], html: PASOS[toca][1](String(r.nombre).trim().split(' ')[0].toLowerCase().replace(/^./, c => c.toUpperCase()), venc) + FIRMA } });
}
return out;""".replace("__BOTON__", BOTON(LISTA, "Ver la lista de documentos")),
 ("4", "Formulario HTML"): r"""const pagina = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#1f2937"><div style="max-width:540px;margin:auto;background:#fff;padding:24px;border-radius:10px">${cuerpo}</div></body></html>`;
const esc = x => x == null ? '' : String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const row = $('Validar (abrir)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const campo = (lab, name, val, tipo = 'text', extra = '') => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><input name="${name}" type="${tipo}" value="${esc(val)}" ${extra} style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:16px">`;
const sel = (lab, name, val, ops) => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><select name="${name}" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:16px">${ops.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const pide = [d.obra, d.dormitorios && d.dormitorios + ' dormitorios', d.banos && d.banos + ' baños'].filter(Boolean).join(' · ');
const cuerpo = `<h2 style="margin:0;color:#0F172A">Modificar presupuesto de permiso</h2>
<p style="color:#64748b;margin:4px 0 6px">${esc(row.folio)} · ${esc(d.direccion)}${d.comuna ? ', ' + esc(d.comuna) : ''} · ${esc(d.nombre)}<br>Pidió: ${esc(pide)}</p>
<form method="POST" action="https://n8n.arquitectochile.com/webhook/permiso-modificar-guardar">
<input type="hidden" name="folio" value="${esc(row.folio)}"><input type="hidden" name="t" value="${esc(row.token)}">
${sel('Cotizar como', 'tramo', row.tramo, [['ampliacion', 'Ampliación de una casa (0,5 UF/m², mínimo $990.000)'], ['nueva', 'Casa nueva (0,5 UF/m², mínimo $1.490.000)'], ['recepcion', 'Solo Recepción Final ($500.000)'], ['manual', 'Otra obra: fijo el valor a mano']])}
${campo('Superficie, en m²', 'm2', d.m2, 'number', 'step="1" min="0" inputmode="numeric"')}
${campo('Honorarios líquidos a mano, en pesos', 'total_clp', d.total_clp_manual, 'number', 'step="1000" min="0" inputmode="numeric"')}
<p style="color:#64748b;font-size:13px;margin:4px 0 0">Déjelo vacío para que se calcule solo con los m². Sobre 200 m², o en locales y oficinas, escríbalo usted.</p>
${campo('Dirección (calle y número)', 'direccion', d.direccion)}
${campo('Comuna', 'comuna', d.comuna)}
<label style="display:block;margin:14px 0 4px;font-weight:bold">Nota para usted (el cliente no la ve)</label>
<textarea name="nota" rows="3" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:16px"></textarea>
<button style="margin-top:18px;width:100%;background:#F97316;color:#fff;border:0;padding:13px;border-radius:6px;font-size:16px;font-weight:bold;cursor:pointer">Recalcular y enviarme el nuevo borrador</button>
<p style="color:#64748b;font-size:13px">No se envía nada al cliente: le llegará un correo nuevo para aprobar.</p></form>`;
return [{ json: { html: pagina('Modificar ' + row.folio, cuerpo) } }];""",
 ("4", "Nuevos datos"): r"""const { row, b } = $('Validar (guardar)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
Object.assign(d, {
  folio: row.folio, fecha: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), tramo: b.tramo || row.tramo,
  m2: parseInt(b.m2, 10) || null, total_clp_manual: Number(b.total_clp) || null,
  direccion: b.direccion || d.direccion, comuna: b.comuna || d.comuna,
});
return [{ json: { d, row, nota: b.nota || '', b64: Buffer.from(JSON.stringify(d)).toString('base64') } }];""",
 ("4", "Resultado"): r"""const r = JSON.parse($json.stdout);
const p = $('Nuevos datos').first().json;
return [{ json: { ...p.d, ...r, motivo: p.d.etapa, token: p.row.token, tmp: p.row.tmp, carpeta_id: p.row.carpeta_id, nota: p.nota, rev: true } }];""",
}


def transformar(k, w, nombre):
    s = json.dumps(w, ensure_ascii=False)
    for a, b in [(SHEET_REG, SHEET_PER), (CARPETA_REG, CARPETA_PER), ("/opt/n8n/datos/regularizacion", "/opt/n8n/datos/permiso"),
                 ("cotizador_regularizacion.py", "cotizador_permiso.py"), ("webhook/regularizacion-", "webhook/permiso-"),
                 ("servicio: 'regularizacion'", "servicio: 'permiso'"), ("Presupuestos Regularización", "Presupuestos Permiso"),
                 ("regularizacion-boletin", "permiso-boletin"), ("Todos los días 10:00", "Todos los días 10:10")]:
        s = s.replace(a, b)
    w = json.loads(s)
    w["name"] = nombre
    for n in w["nodes"]:
        n["id"] = str(uuid.uuid5(uuid.NAMESPACE_URL, f"permiso/{k}/{n['name']}"))
        p = n["parameters"]
        if "webhookId" in n:
            n["webhookId"] = str(uuid.uuid5(uuid.NAMESPACE_URL, f"permiso/webhook/{k}/{n['name']}"))
        if n["type"].endswith(".webhook"):
            p["path"] = p["path"].replace("regularizacion", "permiso")
        if n["type"].endswith("scheduleTrigger"):  # 10 minutos después que regularización
            for r in p["rule"]["interval"]:
                r["expression"] = {"0 10 * * 1-6": "10 10 * * 1-6"}[r["expression"]]
        if n["type"].endswith("googleSheets"):
            v = (p.get("columns") or {}).get("value") or {}
            if "derechos" in v:
                res = "Resultado" if k == "4" else "Leer resultado"
                v["derechos"] = "={{ $('" + res + "').first().json.derechos }}"
        if n["type"].endswith(".code"):
            if (k, n["name"]) in CODIGO:
                p["jsCode"] = CODIGO[(k, n["name"])].replace("__FIRMA__", FIRMA)
            elif n["name"] in ("Armar aviso", "Armar aviso (nuevo)"):
                p["jsCode"] = AVISO + p["jsCode"].split("\n}\n", 1)[1]
    return w


if __name__ == "__main__":
    for k, src, dst, nombre in ARCHIVOS:
        w = transformar(k, json.load(open(os.path.join(F, src), encoding="utf-8")), nombre)
        txt = json.dumps(w, ensure_ascii=False, indent=1)
        restos = sorted(set(re.findall(r"[^\s\"']*[Rr]egularizaci[oó]n[^\s\"']*|Ley del Mono|aval[uú]o", txt)))
        with open(os.path.join(F, dst), "w", encoding="utf-8") as f:
            f.write(txt)
        print(f"[OK] {dst} · {len(w['nodes'])} nodos" + (f" · revisar: {restos}" if restos else ""))
