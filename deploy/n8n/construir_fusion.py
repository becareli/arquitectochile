#!/usr/bin/env python3
"""Genera los 5 flujos de FUSIÓN a partir de los de subdivisión (12 a 16).

Uso: python3 construir_fusion.py   (desde deploy/n8n)

Cambia: nombres, rutas de webhook, planillas, carpeta de Drive, etiqueta de Gmail,
cotizador (cotizador_fusion.py) y todos los textos y cálculos propios de fusión.
Los IDs de nodos y webhooks se regeneran para no chocar con subdivisión.
"""
import json
import os
import re
import uuid

AQUI = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(AQUI, "flujos")

SHEET_SUB, GID_SUB = "1pn_KJ5KCbzhoRcvjjQgkct6h4zhFQbefOyis8mrHGBk", "1057799722"
GUIA_SUB, GID_GUIA_SUB = "114nDVTNqgsXvPAKHkfXvymdWITB63_mdZ0ECa7zVQvw", "1061187070"
SHEET_FUS = "1DyWvA1-eZqCCjhiNnNs_IQ6YGrg7FHfDyZC06NOIfh8"   # Fusión · Presupuestos
GUIA_FUS = "11Ieh3BIuiXiGrVSdTaaAX1GyZeHF69wNPpp0gwVNZ7E"    # Fusión · Guía
GID_FUS, GID_GUIA_FUS = "1872411854", "1325459191"
CARPETA_SUB, CARPETA_FUS = "1oXl6pkJDBFvYNomUC0VKt4As1uhlswQe", "1KPxWpijvjrMNho1ckZIGrfL8sKs_zwYV"

COLS = {SHEET_FUS: ["folio", "fecha", "nombre", "correo", "telefono", "comuna", "n_predios", "segmento", "uf_total", "derechos",
                    "huella", "token", "pdf_id", "estado", "paso", "thread_id", "fecha_envio", "direccion", "tmp", "carpeta_id"],
        GUIA_FUS: ["nombre", "correo", "comuna", "fecha", "paso", "estado", "m2_antes", "m2_despues"]}

ARCHIVOS = [("1-diagnostico.json", "12-fusion-diagnostico.json", "Fusión 1 · Diagnóstico y borrador"),
            ("2-aprobar-y-verificar.json", "13-fusion-aprobar-y-verificar.json", "Fusión 2 · Aprobar, enviar y verificar"),
            ("3-seguimiento.json", "14-fusion-seguimiento.json", "Fusión 3 · Seguimiento diario"),
            ("4-guia.json", "15-fusion-guia.json", "Fusión 4 · Guía y sus correos"),
            ("5-modificar-rechazar.json", "16-fusion-modificar-rechazar.json", "Fusión 5 · Modificar o rechazar")]

# ---------------------------------------------------------------- textos y código propios de fusión
FIRMA = ('<table cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#334155;line-height:1.55"><tr><td style="padding-right:14px;vertical-align:middle"><img src="https://arquitectochile.com/images/firma-patricio.png" width="92" height="105" alt="Patricio Becar" style="display:block;border:0"></td><td style="border-left:3px solid #4CAF50;padding-left:14px;vertical-align:middle"><b style="font-size:15px;color:#0F172A">Patricio Becar Elissegaray</b><br>Arquitecto U. de Chile · desde 1999<br><b style="color:#1d6fa5">Revisor Independiente de Arquitectura</b> · MINVU N° 237-13<br><a href="tel:+56979316827" style="color:#334155;text-decoration:none">+56 9 7931 6827</a> · <a href="https://www.arquitectochile.com/" style="color:#1d6fa5;font-weight:bold;text-decoration:none">ArquitectoChile.com</a><br><a href="https://maps.google.com/?q=Vicu%C3%B1a+Mackenna+Poniente+7735,+La+Florida,+Santiago,+Chile" style="color:#64748b;text-decoration:none">Vicuña Mackenna Poniente N° 7735, Santiago, Chile</a></td></tr></table>')

AVISO = r"""function aviso(d) {
  const base = 'https://n8n.arquitectochile.com/webhook/';
  const q = `folio=${encodeURIComponent(d.folio)}&t=${d.token}`;
  const lugar = [d.direccion, d.comuna].filter(Boolean).join(', ');
  const al = d.alertas || [];
  const SEG = { propietario: '🏠 PROPIETARIO', constructor: '🏘 CONSTRUCTOR', inmobiliaria: '🏢 INMOBILIARIA' };
  const seg = SEG[d.segmento] || '🏠 PROPIETARIO';
  const DUENO = { persona: 'Una persona', sociedad: 'Una sociedad', sucesion: 'Una sucesión', distintos: '⚠ Dueños distintos' };
  const CONS = { ninguna: 'No hay', con_permiso: 'Con permiso y recepción', sin_permiso: '⚠ Sin permiso', no_sabe: 'No sabe' };
  const btn = (h, t, bg) => `<a href="${h}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 18px;border-radius:6px;margin:0 8px 8px 0">${t}</a>`;
  const fila = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#64748b">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>`;
  const caja = al.length
    ? `<div style="background:#FEF2F2;border-left:4px solid #DC2626;padding:10px 14px;margin:0 0 14px"><b style="color:#B91C1C">⚠ Revisar con cuidado antes de aprobar</b><br>${al.map(a => '• ' + a).join('<br>')}</div>`
    : `<div style="background:#F0FDF4;border-left:4px solid #16A34A;padding:10px 14px;margin:0 0 14px"><b style="color:#15803D">Sin alertas automáticas.</b> Igual revise el CIP y el dominio adjuntos.</div>`;
  const dirs = (d.direcciones || []).filter(Boolean).join('<br>') || d.direccion;
  const calc = d.calc_m2_antes ? `${d.calc_m2_antes} → ${d.calc_m2_despues} m² (calculadora)` : '—';
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1f2937;max-width:640px">
<h2 style="margin:0 0 2px;color:#0F172A">${lugar}</h2>
<div style="color:#64748b;margin:0 0 14px">Folio ${d.folio} · Fusión · ${seg} · ${d.rev ? 'Presupuesto modificado' : 'Solicitud nueva'}</div>
${caja}
<table style="border-collapse:collapse;margin:0 0 14px">${fila('Cliente', d.nombre)}${fila('Correo', d.correo)}${fila('WhatsApp', d.telefono || '—')}${fila('Predios', `${d.n_predios}<br>${dirs}`)}${fila('Dueño', DUENO[d.dueno] || '—')}${fila('Construcciones', CONS[d.construcciones] || '—')}${fila('Constructibilidad', calc)}${fila('Honorarios', d.uf_total + ' UF')}</table>
${d.nota ? `<p><b>Su nota:</b> ${d.nota}</p>` : ''}
<p>📎 Adjunto el presupuesto tal como lo recibirá el cliente${d.rev ? '' : ' y los documentos que subió'}.${d.carpeta_id ? ` <a href="https://drive.google.com/drive/folders/${d.carpeta_id}">Abrir la carpeta en Drive</a>` : ''}</p>
<p style="color:#64748b">Antes de aprobar, revise en el CIP de cada predio: zona, incentivos normativos (ahí no aplica el art. 63), afectación a utilidad pública, y que el dominio quede a un solo nombre.</p>
<div style="margin-top:16px">${btn(base + 'fusion-aprobar?' + q, '✅ Aprobar y enviar', '#16A34A')}${btn(base + 'fusion-modificar?' + q, '✏️ Modificar', '#F97316')}${btn(base + 'fusion-rechazar?' + q, '✖ Rechazar', '#64748B')}</div>
</div>`;
  const asunto = `[Por aprobar · Fusión${al.length ? ' · ⚠ REVISAR' : ''}] ${lugar} · ${d.nombre} · ${seg}`;
  return { html, asunto };
}
"""

CODIGO = {
 ("1", "Revisar archivos"): r"""// Revisa cada archivo: tipo real (no solo el nombre) y tamaño. Descarta lo demás. En fusión los documentos son opcionales.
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
const tiene_cip = Object.keys(ok).some(k => /^cip/i.test(k));
if (!b.correo || !b.nombre) return [];                      // sin datos de contacto no hay diagnóstico
return [{ json: { body: b, rechazados, tiene_cip }, binary: ok }];""",
 ("1", "Preparar datos"): r"""// Convierte el formulario en los datos del cotizador de fusión
const b = $json.body || $json;
const folioTmp = 'tmp' + Date.now();
const token = [...Array(24)].map(() => Math.random().toString(36)[2]).join('');
const direcciones = [1, 2, 3, 4].map(i => String(b['direccion_' + i] || '').trim()).filter(Boolean);
const datos = {
  nombre: b.nombre, correo: b.correo, telefono: b.telefono,
  direccion: direcciones[0] || String(b.direccion || '').split(',')[0], direcciones, comuna: b.comuna,
  n_predios: Number(b.n_predios || 2), segmento: b.segmento || 'propietario', dueno: b.dueno || '',
  construcciones: b.construcciones || 'no_sabe', tiene_cip: !!$json.tiene_cip,
  calc_m2_antes: Number(b.calc_m2_antes || 0) || null, calc_m2_despues: Number(b.calc_m2_despues || 0) || null,
  fecha: new Date().toISOString().slice(0, 10),
};
return [{ json: { datos, token, folioTmp, b64: Buffer.from(JSON.stringify(datos)).toString('base64') }, binary: $binary }];""",
 ("1", "Leer resultado"): r"""const r = JSON.parse($json.stdout);
const prev = $('Preparar datos').first().json;
return [{ json: { ...prev.datos, ...r, token: prev.token, folioTmp: prev.folioTmp,
  aprobar: `https://n8n.arquitectochile.com/webhook/fusion-aprobar?folio=${r.folio}&t=${prev.token}`,
  estado_auto: r.automatico ? 'AUTOMÁTICO' : 'REVISIÓN PERSONAL',
  alertas_txt: (r.alertas || []).map(a => '• ' + a).join('<br>') || 'Sin alertas' } }];""",
 ("1", "Separar archivos del cliente"): r"""// Un ítem por archivo del formulario (CIP, dominio, plano)
const bins = $('Revisar archivos').first().binary || {};
const folder = $('Carpeta en Drive').first().json.id;
return Object.entries(bins).map(([k, v]) => ({ json: { campo: k, folder }, binary: { file: v } }));""",
 ("2", "Validar y armar correo"): r"""const q = $('Aprobar (enlace)').first().json.query;
const row = $input.all().map(i => i.json).find(r => r.folio === q.folio);
if (!row || row.token !== q.t) throw new Error('Folio o token inválido');
if (row.estado !== 'por_aprobar') return [{ json: { ...row, ya: true } }];
const validez = new Date(Date.now() + 15 * 864e5).toLocaleDateString('es-CL');
const lugar = [row.direccion, row.comuna].filter(Boolean).join(', ');
const saludo = ['constructor', 'inmobiliaria'].includes(row.segmento) ? 'Estimados:' : 'Estimado propietario:';
const FIRMA = `__FIRMA__`;
const html = `<p>${saludo}</p>
<p>Junto con saludar. Le comento que revisé los antecedentes de sus predios en ${lugar} y la fusión es factible de tramitar.</p>
<p>Le adjunto el diagnóstico y presupuesto, válido hasta el ${validez}. A la municipalidad solo se paga una cuota de ahorro CORVI, un monto bajo; el resto lo explica el documento.</p>
<p><b>Para aceptar, responda este correo.</b> ${Number(row.uf_total) >= 14 ? "Le enviaré los datos para apartar su cupo con una reserva de $200.000, que ya está descontada de la Cuota 1." : "Le enviaré los datos de pago."}</p>
<p>Si tiene dudas, lo conversamos por WhatsApp o respóndame aquí mismo.</p>
<p>Saludos cordiales,</p>${FIRMA}`;
const asunto = 'Su diagnóstico y presupuesto de fusión' + (lugar ? ' para ' + lugar : '');
return [{ json: { ...row, html, asunto, validez } }];""",
 ("3", "Qué toca hoy"): r"""const FIRMA = `<p>Saludos cordiales,</p>__FIRMA__`;
// Decide qué correo de seguimiento toca hoy a cada cliente de fusión (días 2, 5, 9 y 15)
const PASOS = {
 2: ['¿Le llegó bien?', n => `<p>${n}, ¿pudo abrir el presupuesto?</p><p>Las tres dudas que más me hacen:</p><ol><li>A la municipalidad solo se paga una cuota de ahorro CORVI, un monto bajo.</li><li>Usted no va a la DOM: yo ingreso el expediente y respondo las observaciones.</li><li>El rol único en el SII también lo pedimos nosotros.</li></ol><p>¿Le queda alguna otra?</p>`],
 5: ['Tres lotes, un solo predio', n => `<p>Estimado(a) ${n}:</p><p>Le cuento un caso. En el centro de Santiago unimos tres lotes de 218, 192 y 194 m² en un solo predio de 605 m².</p><p>Ingresamos en enero, la DOM hizo observaciones, las respondimos, y en mayo la fusión quedó aprobada. Desde ahí el terreno funciona como uno solo, con un solo rol.</p><p>Su caso se parece más de lo que cree.</p><p>Para que lo decida con calma, le dejo mi guía: cuándo conviene fusionar, cuándo es mejor frenar y cómo es el trámite.</p><p style="margin:18px 0"><a href="https://arquitectochile.com/guias/guia-fusion-de-terrenos.pdf" style="background:#F97316;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;display:inline-block">Descargar la guía en PDF (6 páginas)</a></p>`],
 9: ['El 30% que casi nadie revisa', n => `<p>${n}:</p><p>El artículo 63 de la Ley General de Urbanismo sube en un 30% el coeficiente de constructibilidad del predio fusionado.</p><p>Pero no es automático: la altura y la densidad siguen mandando, y en zonas con incentivos normativos del Plan Regulador no aplica. Por eso lo reviso en su CIP antes de prometerle nada.</p><p>¿Quiere que veamos cuánto le suma a su terreno?</p>`],
 15: ['¿Cierro su carpeta?', (n, v) => `<p>${n}:</p><p>No quiero insistir. Su presupuesto vence el ${v}.</p><p>Le recuerdo que parte con una reserva de $200.000 y que el resto se paga en tres cuotas: antes de comenzar, al ingresar a la DOM y con la resolución.</p><p>¿Sigue interesado en fusionar, o archivo su caso por ahora? Si lo archivo, le enviaré una vez al mes un correo corto con ideas útiles sobre su terreno.</p>`],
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
return out;""",
 ("4", "Datos"): r"""const b = $json.body || $json;
return [{ json: { nombre: String(b.nombre || '').trim(), correo: String(b.correo || '').trim().toLowerCase(), comuna: b.comuna || '',
  fecha: new Date().toISOString().slice(0, 10), paso: 0, estado: 'activo',
  m2_antes: b.m2_antes || '', m2_despues: b.m2_despues || '' } }];""",
 ("4", "Qué correo toca"): r"""const FIRMA = `<p>Saludos cordiales,</p>__FIRMA__`;
const hola = n => n ? `Hola ${n}:` : 'Hola:';
const D = {
 2: ['El documento que decide todo', n => `<p>${hola(n)}</p><p>De todos los papeles de una fusión, uno decide si le conviene: el Certificado de Informaciones Previas (CIP) de cada predio.</p><p>Ahí aparece el coeficiente de constructibilidad, la altura y si su zona tiene incentivos normativos. Lo entrega la Dirección de Obras de su comuna; muchas lo dan en línea.</p><p>¿Ya lo tiene?</p>`],
 4: ['Un solo dueño', n => `<p>${hola(n)}</p><p>La regla que más casos detiene: para fusionar, todos los lotes deben estar a nombre de un mismo dueño. Una persona, una sociedad o una sucesión.</p><p>Si hoy están a nombres distintos, primero se ordena la propiedad. Es más simple de lo que parece, pero hay que hacerlo antes de ingresar a la DOM.</p>`],
 7: ['¿Vemos su caso?', n => `<p>${hola(n)}</p><p>Si quiere saber si su terreno califica, cuánto le suma el 30% y cuánto cuesta, cuénteme de sus predios aquí: <a href="https://arquitectochile.com/fusion-de-terrenos#diagnostico">evaluar mi terreno</a>.</p><p>Le respondo con un diagnóstico y presupuesto personalizado, sin costo. Y si no le conviene fusionar, se lo digo con franqueza.</p>`],
};
const out = [];
for (const it of $input.all()) {
  const r = it.json; if (r.estado !== 'activo') continue;
  const dias = Math.floor((Date.now() - new Date(r.fecha)) / 864e5), paso = Number(r.paso || 0);
  const toca = Object.keys(D).map(Number).filter(d => d > paso && d <= dias).pop();
  if (toca) out.push({ json: { ...r, dia: toca, asunto: D[toca][0], html: D[toca][1](String(r.nombre || '').split(' ')[0]) + FIRMA } });
}
return out;""",
 ("5", "Formulario HTML"): r"""const pagina = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head><body style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#1f2937"><div style="max-width:540px;margin:auto;background:#fff;padding:24px;border-radius:10px">${cuerpo}</div></body></html>`;
const esc = x => x == null ? '' : String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const row = $('Validar (abrir)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const campo = (lab, name, val, extra = '') => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><input name="${name}" type="number" value="${esc(val)}" ${extra} style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px">`;
const sel = (lab, name, val, ops) => `<label style="display:block;margin:14px 0 4px;font-weight:bold">${lab}</label><select name="${name}" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px">${ops.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const cuerpo = `<h2 style="margin:0;color:#0F172A">Modificar presupuesto de fusión</h2>
<p style="color:#64748b;margin:4px 0 6px">${esc(row.folio)} · ${esc(d.direccion)}, ${esc(d.comuna)} · ${esc(d.nombre)}</p>
<form method="POST" action="https://n8n.arquitectochile.com/webhook/fusion-modificar-guardar">
<input type="hidden" name="folio" value="${esc(row.folio)}"><input type="hidden" name="t" value="${esc(row.token)}">
${sel('Segmento', 'segmento', d.segmento === 'no_sabe' ? 'propietario' : d.segmento, [['propietario', 'Propietario'], ['constructor', 'Constructor'], ['inmobiliaria', 'Inmobiliaria']])}
${campo('Número de predios', 'n_predios', d.n_predios, 'min="2" step="1"')}
${sel('Construcciones', 'construcciones', d.construcciones, [['ninguna', 'No hay'], ['con_permiso', 'Con permiso y recepción (+8 UF)'], ['sin_permiso', 'Sin permiso'], ['no_sabe', 'No sabe']])}
${campo('Honorarios (UF)', 'uf_total', row.uf_total, 'step="0.5" min="0"')}
<p style="color:#64748b;font-size:13px;margin:4px 0 0">Cámbielo para fijar sus honorarios a mano (por ejemplo, 0,3%–0,5% del valor del paño para una inmobiliaria). Si lo deja igual, se recalcula con la tarifa del segmento.</p>
${campo('Topografía: costo del topógrafo en pesos (se suma un 25 % de coordinación; 0 = sin topografía)', 'topografia_clp', d.topografia_clp || 0, 'step="1000" min="0"')}
<label style="display:block;margin:14px 0 4px;font-weight:bold">Nota para usted (el cliente no la ve)</label>
<textarea name="nota" rows="3" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:6px"></textarea>
<button style="margin-top:18px;width:100%;background:#F97316;color:#fff;border:0;padding:13px;border-radius:6px;font-size:16px;font-weight:bold;cursor:pointer">Recalcular y enviarme el nuevo borrador</button>
<p style="color:#64748b;font-size:13px">No se envía nada al cliente: le llegará un correo nuevo para aprobar.</p></form>`;
return [{ json: { html: pagina('Modificar ' + row.folio, cuerpo) } }];""",
 ("5", "Nuevos datos"): r"""const { row, b } = $('Validar (guardar)').first().json;
const d = JSON.parse((await this.helpers.getBinaryDataBuffer(0, 'data')).toString('utf8'));
const num = x => (x === '' || x == null) ? null : Number(x);
Object.assign(d, {
  folio: row.folio, fecha: new Date().toISOString().slice(0, 10),
  n_predios: num(b.n_predios) || d.n_predios,
  segmento: b.segmento || d.segmento,
  construcciones: b.construcciones || d.construcciones,
  topografia_clp: num(b.topografia_clp) != null ? num(b.topografia_clp) : (d.topografia_clp || 0),
  // Honorarios: si cambió el valor del formulario, queda fijo; si no, se mantiene lo anterior
  uf_total_manual: (num(b.uf_total) != null && num(b.uf_total) !== Number(row.uf_total)) ? num(b.uf_total) : (d.uf_total_manual || null),
});
return [{ json: { d, row, nota: b.nota || '', b64: Buffer.from(JSON.stringify(d)).toString('base64') } }];""",
}

GUIA_HTML = ("=<p>{{ $('Datos').first().json.nombre ? 'Hola ' + $('Datos').first().json.nombre.split(' ')[0] + ':' : 'Hola:' }}</p>"
             "<p>Aquí tiene la guía <b>«¿Le conviene fusionar? 5 casos en que sí y 3 en que no»</b>.</p>"
             "<p style='margin:18px 0'><a href='https://arquitectochile.com/guias/guia-fusion-de-terrenos.pdf' style='background:#F97316;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;display:inline-block'>Descargar la guía en PDF (6 páginas)</a></p><p>Este es el resumen:</p>"
             "<p><b>Sí conviene cuando…</b></p><ol>"
             "<li>Quiere construir algo que no cabe en un solo lote.</li>"
             "<li>Compró el sitio del lado y quiere un solo rol y un solo proyecto.</li>"
             "<li>Necesita un acceso por otra calle o pasaje.</li>"
             "<li>Quiere vender a una inmobiliaria: un paño más grande y con más constructibilidad vale más.</li>"
             "<li>Su CIP no tiene incentivos normativos: ahí el art. 63 sube un 30% el coeficiente de constructibilidad.</li></ol>"
             "<p><b>No conviene (o hay que ordenarlo antes) cuando…</b></p><ol>"
             "<li>Los lotes tienen dueños distintos: deben quedar a un solo nombre.</li>"
             "<li>Uno es comercial y el otro habitacional: las contribuciones suben al destino más caro.</li>"
             "<li>Uno está urbanizado y el otro no: el predio completo puede quedar con urbanización pendiente.</li></ol>"
             "<p>Y una advertencia: si después quiere separarlos, subdividir es más difícil que fusionar.</p>"
             "<p>¿Quiere que vea su caso? <a href='https://arquitectochile.com/fusion-de-terrenos#diagnostico'>Evalúe su terreno sin costo</a> o respóndame este correo; lo leo yo.</p>"
             "<p>Saludos cordiales,</p>" + FIRMA.replace('"', "\\\""))


def esquema(cols):
    return [{"id": h, "displayName": h, "required": False, "defaultMatch": False, "display": True,
             "type": "string", "canBeUsedToMatch": True} for h in cols]


def transformar(n_flujo, w, nombre):
    w["name"] = nombre
    s = json.dumps(w, ensure_ascii=False)
    for a, b in [(SHEET_SUB, SHEET_FUS), (GUIA_SUB, GUIA_FUS), (f'"value": "{GID_SUB}"', f'"value": "{GID_FUS}"'),
                 (f'"value": "{GID_GUIA_SUB}"', f'"value": "{GID_GUIA_FUS}"'), (CARPETA_SUB, CARPETA_FUS),
                 ("/opt/n8n/datos/subdivision", "/opt/n8n/datos/fusion"), ("/opt/cotizador/cotizador.py", "/opt/cotizador/cotizador_fusion.py"),
                 ("webhook/subdivision-", "webhook/fusion-"), ("'subdivision-", "'fusion-"),
                 ("Presupuestos Subdivisión", "Presupuestos Fusión"), ("subdivision-boletin", "fusion-boletin")]:
        s = s.replace(a, b)
    w = json.loads(s)
    for n in w["nodes"]:
        n["id"] = str(uuid.uuid4())
        p = n["parameters"]
        if "webhookId" in n:
            n["webhookId"] = str(uuid.uuid4())
        if n["type"].endswith("webhook"):
            p["path"] = {"subdivision": "fusion", "guia-subdivision": "guia-fusion"}.get(p["path"], p["path"].replace("subdivision", "fusion"))
        if n["type"].endswith("scheduleTrigger"):  # 10 minutos después que subdivisión
            for r in p["rule"]["interval"]:
                r["expression"] = {"40 9 * * 1-6": "50 9 * * 1-6", "10 10 * * *": "20 10 * * *"}.get(r["expression"], r["expression"])
            n["name"] = n["name"].replace("09:40", "09:50").replace("10:10", "10:20")
        if n["type"].endswith("googleSheets"):
            doc = p["documentId"]["value"]
            cols = next((c for k, c in COLS.items() if k in doc), None)
            colp = p.get("columns")
            if colp is not None and cols:
                colp["schema"] = esquema(cols)
                v = colp.get("value", {})
                if "n_lotes" in v:
                    v.pop("n_lotes")
                    res = "Resultado" if n_flujo == "5" else "Leer resultado"  # nombre del nodo en cada flujo
                    v["n_predios"] = "={{ $('" + res + "').first().json.n_predios }}"
                    v["segmento"] = "={{ $('" + res + "').first().json.segmento }}"
                    v["derechos"] = "0"
        if n["type"].endswith("code"):
            clave = (n_flujo, n["name"])
            if clave in CODIGO:
                p["jsCode"] = CODIGO[clave].replace("__FIRMA__", FIRMA)
            elif n["name"] in ("Armar aviso", "Armar aviso (nuevo)"):
                cola = p["jsCode"].split("\n}\n", 1)[1]
                p["jsCode"] = AVISO + cola
        if n["type"].endswith("gmail") and n["name"] == "Enviar guía":
            p["subject"] = "Su guía: ¿le conviene fusionar sus terrenos?"
            p["message"] = GUIA_HTML.replace('\\"', '"')
        if n["type"].endswith("respondToWebhook") and n["name"] == "Respuesta (ya enviado)":
            pass
    # Renombrar el disparador horario también en las conexiones
    s = json.dumps(w, ensure_ascii=False).replace("Todos los días 09:40", "Todos los días 09:50").replace("Todos los días 10:10", "Todos los días 10:20")
    return json.loads(s)


if __name__ == "__main__":
    for i, (src, dst, nombre) in enumerate(ARCHIVOS, 1):
        w = transformar(str(i), json.load(open(os.path.join(F, src), encoding="utf-8")), nombre)
        txt = json.dumps(w, ensure_ascii=False, indent=1)
        restos = sorted(set(re.findall(r"[Ss]ubdivisi[oó]n[\w-]*", txt)))
        json.dump(w, open(os.path.join(F, dst), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"[OK] {dst} · {nombre}" + (f" · revisar: {restos}" if restos else ""))
