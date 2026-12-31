// Acceso de SOLO LECTURA para Nod (agente operativo del VPS).
// Entrega los leads recientes del portal para el "Resumen diario de leads".
//
// Clave en /opt/portal/.env del VPS:
//   NOD_READ_KEY = clave larga y aleatoria (distinta de LEADS_INTAKE_KEY)
// Nod la envía en la cabecera  x-nod-key.
// Si la clave no está definida, el endpoint responde 401 y no expone nada.
// Solo hay GET: Nod no puede crear, modificar ni borrar leads.

import crypto from "node:crypto";
import type { Express } from "express";
import { desc, gte, or } from "drizzle-orm";
import { db } from "./db";
import { leads } from "@shared/schema";
import { tipoDe } from "@shared/contactos";

const HORA = 3_600_000;

function claveValida(dada: string): boolean {
  const clave = process.env.NOD_READ_KEY;
  if (!clave || dada.length !== clave.length) return false;
  return crypto.timingSafeEqual(Buffer.from(dada), Buffer.from(clave));
}

export function registerNodReadRoutes(app: Express) {
  // GET /api/office/nod/leads?hours=24   (por defecto 24 h; máximo 168 h = 7 días)
  app.get("/api/office/nod/leads", async (req, res) => {
    if (!claveValida(String(req.headers["x-nod-key"] ?? ""))) {
      return res.status(401).json({ error: "No autorizado." });
    }
    const pedidas = Number(req.query.hours ?? 24);
    const horas = Number.isFinite(pedidas) ? Math.min(Math.max(pedidas, 1), 168) : 24;
    const desde = new Date(Date.now() - horas * HORA);

    // Leads nuevos o con actividad reciente (un lead existente que vuelve a escribir cuenta).
    const filas = await db.select().from(leads)
      .where(or(gte(leads.createdAt, desde), gte(leads.lastActivity, desde)))
      .orderBy(desc(leads.createdAt))
      .limit(100);

    // Solo los campos que el resumen necesita. No se entregan adjuntos ni datos de seguimiento interno.
    res.json({
      generado: new Date().toISOString(),
      horas,
      total: filas.length,
      leads: filas.map((l) => ({
        id: l.id,
        tipo: tipoDe(l), // cliente, colaborador o proveedor
        nombre: l.name,
        correo: l.email,
        telefono: l.phone,
        comuna: l.comuna,
        servicio: l.helpType,
        origen: l.source,
        etapa: l.status,
        mensaje: l.message,
        proximaAccion: l.nextAction,
        creado: l.createdAt,
        ultimaActividad: l.lastActivity,
        tieneAdjuntos: Array.isArray(l.attachments) && l.attachments.length > 0,
      })),
    });
  });
}
