/** Reglas de seguimiento de los presupuestos, iguales en el servidor y en la cabina. */
export const SERVICIOS_PRESUPUESTO = ["revisor", "fusion", "subdivision", "regularizacion", "permiso", "otro"] as const;
export type ServicioPresupuesto = (typeof SERVICIOS_PRESUPUESTO)[number];
export const NOMBRE_SERVICIO: Record<ServicioPresupuesto, string> = { revisor: "Revisor independiente", fusion: "Fusión de terrenos", subdivision: "Subdivisión", regularizacion: "Regularización", permiso: "Permiso y Recepción Final", otro: "Otro servicio" };
export const VALIDEZ_DIAS: Record<ServicioPresupuesto, number> = { revisor: 7, fusion: 15, subdivision: 15, regularizacion: 15, permiso: 15, otro: 15 };

/** Días desde el envío en que actúa cada flujo automático (ver deploy/n8n/flujos). */
const AUTOMATICO: Partial<Record<ServicioPresupuesto, [number, string][]>> = {
  revisor: [[2, "Correo automático"], [3, "Llamarle"], [5, "Correo automático"], [7, "Vence"], [10, "Cierre automático"]],
  fusion: [[2, "Correo automático"], [5, "Correo automático"], [9, "Correo automático"], [15, "Correo automático"]],
  regularizacion: [[2, "Correo automático"], [5, "Correo automático"], [9, "Correo automático"], [15, "Correo automático"]],
  permiso: [[2, "Correo automático"], [5, "Correo automático"], [9, "Correo automático"], [15, "Correo automático"]],
};

const DIA = 86_400_000;
export const sumarDias = (fecha: string, dias: number) => new Date(Date.parse(`${fecha}T12:00:00Z`) + dias * DIA).toISOString().slice(0, 10);
export const diasEntre = (desde: string, hasta: string) => Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / DIA);
export const hoyChile = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" });

export type Seguimiento = { fecha: string | null; accion: string; atrasado: boolean };
type Fila = { service: string; status: string; sentDate: string; validUntil: string; automatic: boolean; followDay: number };

export function proximoPaso(b: Fila, hoy = hoyChile()): Seguimiento {
  if (b.status === "respondio") return { fecha: hoy, accion: "Contestarle", atrasado: true };
  if (b.status === "aceptado") return { fecha: null, accion: "Aceptado", atrasado: false };
  if (b.status === "no_resulto") return { fecha: null, accion: "Cerrado", atrasado: false };
  if (b.automatic) {
    const pasos = AUTOMATICO[b.service as ServicioPresupuesto];
    if (!pasos) return { fecha: null, accion: "Correos automáticos", atrasado: false };
    const paso = pasos.find(([d]) => d >= diasEntre(b.sentDate, hoy));
    return paso ? { fecha: sumarDias(b.sentDate, paso[0]), accion: paso[1], atrasado: false } : { fecha: null, accion: "Seguimiento terminado", atrasado: false };
  }
  const fecha = sumarDias(b.sentDate, b.followDay);
  const accion = b.followDay <= 2 ? "Escribirle" : b.followDay === 3 ? "Llamarle" : b.followDay === 7 ? "Recordarle la vigencia" : "Insistir o cerrar";
  return { fecha, accion, atrasado: fecha <= hoy };
}

/** Después de hacer un seguimiento: el siguiente día de la secuencia que todavía no pasa. */
export function siguienteDia(b: Pick<Fila, "sentDate" | "followDay">, hoy = hoyChile()) {
  const piso = Math.max(b.followDay, diasEntre(b.sentDate, hoy));
  return [2, 3, 7].find((d) => d > piso) ?? piso + 7;
}
