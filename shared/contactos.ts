/**
 * Quién escribe: un cliente que quiere contratar, alguien que postula a la red de colaboradores
 * o un proveedor que ofrece sus servicios. Solo los clientes van al tablero de leads y a sus cifras;
 * los demás se ven en Oficina.
 *
 * El tipo guardado a mano (leads.kind) manda siempre. Si está vacío, se deduce con las reglas de abajo.
 * Ante la duda es "cliente": es peor esconder a un cliente que ver a un proveedor de más.
 */
export const TIPOS = ["cliente", "colaborador", "proveedor"] as const;
export type Tipo = (typeof TIPOS)[number];
export const TIPO_LABEL: Record<Tipo, string> = { cliente: "Cliente", colaborador: "Postulante", proveedor: "Proveedor" };

type Datos = { kind?: string | null; source?: string | null; helpType?: string | null; message?: string | null };

const POSTULA = /postulaci[oó]n (de colaborador|a la red)|red de colaboradores/i;
const OFRECE = /\b(es|soy|somos)\s+(una?\s+)?proveedor(a|es|as)?\b/i;

export function tipoDe(l: Datos): Tipo {
  if (TIPOS.includes(l.kind as Tipo)) return l.kind as Tipo;
  const etiqueta = `${l.source ?? ""} ${l.helpType ?? ""}`;
  if (POSTULA.test(etiqueta)) return "colaborador";
  // El CRM de WhatsApp usa una sola etiqueta para ambos: decide el mensaje
  if (/colaborador o proveedor/i.test(etiqueta)) return POSTULA.test(l.message ?? "") ? "colaborador" : "proveedor";
  if (/^\s*proveedor(a|es)?\s*$/i.test(l.helpType ?? "")) return "proveedor";
  // Sin servicio definido, vale lo que anotó el asistente de WhatsApp
  if (sinServicio(l.helpType)) {
    if (POSTULA.test(l.message ?? "")) return "colaborador";
    if (OFRECE.test(l.message ?? "")) return "proveedor";
  }
  return "cliente";
}

export const sinServicio = (s?: string | null) => !s?.trim() || /^sin definir$/i.test(s.trim());

/** Teléfono comparable: los últimos 9 dígitos ("+56 9 0000 0001" y "900000001" son el mismo). */
export function telefonoClave(t?: string | null): string | null {
  const d = (t ?? "").replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : null;
}
const correoClave = (c?: string | null) => (c ?? "").trim().toLowerCase() || null;

type Contacto = Datos & { email?: string | null; phone?: string | null };

/** ¿Son la misma persona? Mismo correo, o mismo teléfono sin correos distintos. */
export function mismaPersona(a: Contacto, b: Contacto): boolean {
  const ca = correoClave(a.email), cb = correoClave(b.email);
  if (ca && cb) return ca === cb;
  const ta = telefonoClave(a.phone);
  return ta !== null && ta === telefonoClave(b.phone);
}

/**
 * ¿El contacto que llega completa la ficha `prev` o merece una nueva?
 * Regla: misma persona y mismo tipo. Excepción, solo entre mensajes de WhatsApp: el primer mensaje
 * puede no decir quién es, y recién el segundo aclara que ofrece servicios o postula.
 */
export function completaFicha(prev: Contacto & { status?: string | null }, nuevo: Contacto): boolean {
  if (!mismaPersona(prev, nuevo)) return false;
  const tp = tipoDe(prev), tn = tipoDe(nuevo);
  if (tp === tn) return true;
  const wsp = (c: Contacto) => /^whatsapp/i.test(c.source ?? "");
  if (tn === "cliente") return wsp(nuevo) && sinServicio(nuevo.helpType); // "gracias, quedo atenta" de un postulante
  return !prev.kind && wsp(prev) && wsp(nuevo) && sinServicio(prev.helpType) && (prev.status === "nuevo" || prev.status === "new");
}
