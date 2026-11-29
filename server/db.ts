import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import pg from "pg";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import ws from "ws";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

/**
 * Dos conductores para la misma base:
 *  - PostgreSQL normal (el del VPS, o el interno de Replit): conductor "pg".
 *  - Neon en la nube: su conductor por websockets.
 * Se elige solo según la dirección de DATABASE_URL.
 */
const url = process.env.DATABASE_URL;
const isNeon = /\.neon\.tech/i.test(url);

export const pool = isNeon
  ? (() => { neonConfig.webSocketConstructor = ws; return new NeonPool({ connectionString: url }); })()
  : new pg.Pool({ connectionString: url, max: 10 });

export const db = isNeon
  ? drizzleNeon({ client: pool as NeonPool, schema })
  : drizzlePg({ client: pool as pg.Pool, schema });
