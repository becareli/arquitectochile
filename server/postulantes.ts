import { db } from "./db";
import { collaborators } from "@shared/schema";

/**
 * Cada postulación web a la red crea una ficha de colaborador PENDIENTE (active = false):
 * no puede entrar a la oficina, no recibe tareas ni aparece en la web hasta que se apruebe en el panel.
 * Si el correo ya tiene ficha, no se toca.
 */
export const ORIGEN_POSTULACION = "Web · Postulación de colaborador";
export const MARCA_POSTULACION = "Postulación web";

const AÑOS: Record<string, number> = { "Menos de 2": 1, "2 a 5": 2, "5 a 10": 5, "Más de 10": 10 };

export async function crearPostulante(d: {
  name: string; email?: string; phone?: string; message?: string;
  attachments?: { etiqueta: string; nombre: string; url: string }[];
}) {
  const email = (d.email ?? "").trim().toLowerCase();
  if (!email) return;
  // El mensaje llega como líneas "pregunta: respuesta"
  const respuesta = (re: RegExp) => {
    const linea = (d.message ?? "").split("\n").find((l) => re.test(l.split(":")[0]));
    return linea ? linea.slice(linea.indexOf(":") + 1).trim() : "";
  };
  const fecha = new Date().toLocaleDateString("es-CL", { timeZone: "America/Santiago" });
  const archivos = (d.attachments ?? []).map((a) => `${a.nombre}: ${a.url}`);
  await db
    .insert(collaborators)
    .values({
      name: d.name,
      email,
      phone: d.phone || null,
      specialty: respuesta(/especialidad/i) || "Por definir",
      experience: AÑOS[respuesta(/experiencia/i)] ?? 0,
      location: respuesta(/comunas|regiones/i) || "Por definir",
      description: [`${MARCA_POSTULACION} (${fecha})`, d.message, ...archivos].filter(Boolean).join("\n"),
      active: false,
    })
    .onConflictDoNothing({ target: collaborators.email });
}
