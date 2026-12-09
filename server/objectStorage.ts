import { Storage, File } from "@google-cloud/storage";
import type { Express, Request, Response } from "express";
import { randomUUID, createHmac, timingSafeEqual } from "crypto";
import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";

/**
 * Dos formas de guardar archivos, con la misma interfaz para el resto del servidor:
 *  - En Replit: su almacenamiento de objetos (Google Cloud), como hasta ahora.
 *  - En el VPS: una carpeta del disco (FILES_DIR). Se activa sola cuando FILES_DIR está definida.
 * En modo disco, subir y descargar usa enlaces firmados de corta duración que apuntan directo al
 * servidor (PUBLIC_FILES_URL), así los planos grandes no pasan por el puente de Vercel.
 */
const FILES_DIR = process.env.FILES_DIR || "";
const DISK = Boolean(FILES_DIR);
const PUBLIC_FILES_URL = (process.env.PUBLIC_FILES_URL || "").replace(/\/+$/, "");
const SIGNING_SECRET = process.env.FILES_SIGNING_SECRET || process.env.SESSION_SECRET || "";
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
const SAFE_KEY = /^(client-files|uploads)(\/[A-Za-z0-9_-]+)+$/;

export class DiskFile {
  constructor(public key: string, public fullPath: string) {}
}
export type StoredFile = File | DiskFile;

// Tipo de contenido de un archivo guardado (sirve para ponerle extensión al descargar)
export async function contentTypeOf(file: StoredFile): Promise<string> {
  if (file instanceof DiskFile) return readMeta(file.fullPath).contentType;
  try { const [m] = await file.getMetadata(); return m.contentType || "application/octet-stream"; } catch { return "application/octet-stream"; }
}

function sign(payload: string) {
  return createHmac("sha256", SIGNING_SECRET).update(payload).digest("base64url");
}
function signedUrl(method: "put" | "get", key: string, ttlSec: number, extra = "") {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const payload = `${method}|${key}|${exp}|${extra}`;
  const q = new URLSearchParams({ exp: String(exp), sig: sign(payload) });
  if (extra) q.set("dn", extra);
  return `${PUBLIC_FILES_URL}/api/files/${method}/${key}?${q.toString()}`;
}
function verify(method: "put" | "get", key: string, req: Request) {
  const exp = Number(req.query.exp);
  const sig = String(req.query.sig ?? "");
  const extra = typeof req.query.dn === "string" ? req.query.dn : "";
  if (!SIGNING_SECRET || !exp || exp < Date.now() / 1000) return false;
  const want = Buffer.from(sign(`${method}|${key}|${exp}|${extra}`));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
function diskPathFor(key: string) {
  if (!SAFE_KEY.test(key)) throw new ObjectNotFoundError();
  const full = path.resolve(FILES_DIR, key);
  if (!full.startsWith(path.resolve(FILES_DIR) + path.sep)) throw new ObjectNotFoundError();
  return full;
}
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?arquitectochile\.com$/, /^https:\/\/portal\.arquitectochile\.com$/, /^http:\/\/localhost:\d+$/];
function cors(req: Request, res: Response) {
  const o = req.headers.origin;
  if (o && ALLOWED_ORIGINS.some((r) => r.test(o))) {
    res.set({ "Access-Control-Allow-Origin": o, "Access-Control-Allow-Methods": "PUT, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" });
  }
}

/** Rutas de subida y descarga firmadas (solo en modo disco). Deben ir antes del control CSRF. */
export function registerDiskFileRoutes(app: Express) {
  if (!DISK) return;
  fs.mkdirSync(path.join(FILES_DIR, "client-files"), { recursive: true });
  fs.mkdirSync(path.join(FILES_DIR, "uploads"), { recursive: true });
  app.options("/api/files/:method/*", (req, res) => { cors(req, res); res.sendStatus(204); });

  app.put("/api/files/put/*", async (req, res) => {
    cors(req, res);
    const key = (req.params as Record<string, string>)[0];
    if (!verify("put", key, req)) return res.status(403).json({ error: "Enlace de subida vencido o inválido." });
    let full: string;
    try { full = diskPathFor(key); } catch { return res.status(400).end(); }
    if (Number(req.headers["content-length"] ?? 0) > MAX_UPLOAD_BYTES) return res.status(413).json({ error: "Archivo demasiado grande (máx. 200 MB)." });
    fs.mkdirSync(path.dirname(full), { recursive: true });
    const tmp = `${full}.part`;
    let size = 0;
    req.on("data", (c: Buffer) => { size += c.length; if (size > MAX_UPLOAD_BYTES) req.destroy(new Error("too big")); });
    try {
      await pipeline(req, fs.createWriteStream(tmp, { mode: 0o600 }));
      fs.renameSync(tmp, full);
      fs.writeFileSync(`${full}.meta.json`, JSON.stringify({ contentType: req.headers["content-type"] || "application/octet-stream", size }), { mode: 0o600 });
      res.status(200).json({ ok: true });
    } catch {
      fs.rmSync(tmp, { force: true });
      if (!res.headersSent) res.status(size > MAX_UPLOAD_BYTES ? 413 : 500).json({ error: "No se pudo guardar el archivo." });
    }
  });

  app.get("/api/files/get/*", (req, res) => {
    cors(req, res);
    const key = (req.params as Record<string, string>)[0];
    if (!verify("get", key, req)) return res.status(403).send("Enlace vencido. Vuelva a descargar desde la plataforma.");
    let full: string;
    try { full = diskPathFor(key); } catch { return res.status(404).end(); }
    if (!fs.existsSync(full)) return res.status(404).end();
    if (typeof req.query.dn === "string" && req.query.dn) res.set("Content-Disposition", req.query.dn);
    sendDisk(new DiskFile(key, full), res, 0);
  });
}

function readMeta(full: string): { contentType: string; size?: number } {
  try { return JSON.parse(fs.readFileSync(`${full}.meta.json`, "utf8")); } catch { return { contentType: "application/octet-stream" }; }
}
function sendDisk(file: DiskFile, res: Response, cacheTtlSec: number) {
  const meta = readMeta(file.fullPath);
  const stat = fs.statSync(file.fullPath);
  res.set({ "Content-Type": meta.contentType, "Content-Length": String(stat.size), "Cache-Control": `private, max-age=${cacheTtlSec}`, "X-Content-Type-Options": "nosniff" });
  const stream = fs.createReadStream(file.fullPath);
  stream.on("error", () => { if (!res.headersSent) res.status(500).end(); });
  stream.pipe(res);
}

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

// The object storage client is used to interact with the object storage service.
export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

// The object storage service is used to interact with the object storage service.
export class ObjectStorageService {
  constructor() {}

  // Gets the private object directory.
  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  // Gets the upload URL for an object entity.
  async getObjectEntityUploadURL(): Promise<string> {
    if (DISK) return signedUrl("put", `uploads/${randomUUID()}`, 900);
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const objectId = randomUUID();
    const fullPath = `${privateObjectDir}/uploads/${objectId}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with TTL
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  // Subida de archivos de clientes (planos, boletas, actas) a una carpeta privada.
  // Esta carpeta NO se sirve por la ruta pública /objects: solo el portal la entrega, con sesión.
  async getClientFileUploadURL(): Promise<{ uploadUrl: string; internalPath: string }> {
    if (DISK) {
      const id = randomUUID();
      return { uploadUrl: signedUrl("put", `client-files/${id}`, 900), internalPath: `/objects/client-files/${id}` };
    }
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error("PRIVATE_OBJECT_DIR not set.");
    }
    const objectId = randomUUID();
    const { bucketName, objectName } = parseObjectPath(`${privateObjectDir}/client-files/${objectId}`);
    const uploadUrl = await signObjectURL({ bucketName, objectName, method: "PUT", ttlSec: 900 });
    return { uploadUrl, internalPath: `/objects/client-files/${objectId}` };
  }

  // Gets a signed upload URL plus the internal serving path for blog cover images.
  async getBlogImageUploadURL(): Promise<{ uploadUrl: string; internalPath: string }> {
    if (DISK) {
      const id = randomUUID();
      return { uploadUrl: signedUrl("put", `uploads/blog/${id}`, 900), internalPath: `/objects/uploads/blog/${id}` };
    }
    const privateObjectDir = this.getPrivateObjectDir();
    const objectId = randomUUID();
    const fullPath = `${privateObjectDir}/uploads/blog/${objectId}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);
    const uploadUrl = await signObjectURL({ bucketName, objectName, method: "PUT", ttlSec: 900 });
    return { uploadUrl, internalPath: `/objects/uploads/blog/${objectId}` };
  }

  // Gets the object entity file from the object path.
  async getObjectEntityFile(objectPath: string): Promise<StoredFile> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }
    if (DISK) {
      const key = objectPath.slice("/objects/".length);
      const full = diskPathFor(key);
      if (!fs.existsSync(full)) throw new ObjectNotFoundError();
      return new DiskFile(key, full);
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  normalizeObjectEntityPath(rawPath: string): string {
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
  
    // Extract the path from the URL by removing query parameters and domain
    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;
  
    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }
  
    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }
  
    // Extract the entity ID from the path
    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  // Generates a long-lived signed GET URL for a blog cover image stored in the private bucket.
  // `internalPath` is the value stored in the DB, e.g. "/objects/uploads/blog/<uuid>".
  // Returns null when the path cannot be resolved (e.g. external http URL).
  async getSignedReadUrlForBlogImage(internalPath: string, ttlSec: number = 7 * 24 * 3600): Promise<string | null> {
    // Only handle internal /objects/ paths
    if (!internalPath || !internalPath.startsWith("/objects/")) {
      return null;
    }
    if (DISK) return `${PUBLIC_FILES_URL}${internalPath}`; // en el VPS la portada del blog se sirve por /objects/... (pública)

    // Strip leading "/objects/" to get the entity ID portion
    const entityId = internalPath.slice("/objects/".length);

    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }

    const fullPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);

    try {
      return await signObjectURL({ bucketName, objectName, method: "GET", ttlSec });
    } catch {
      return null;
    }
  }

  // Downloads an object to the response.
  async downloadObject(file: StoredFile, res: Response, cacheTtlSec: number = 3600) {
    if (file instanceof DiskFile) {
      // Archivo privado del portal: se redirige a un enlace firmado de 5 min directo al servidor
      if (PUBLIC_FILES_URL && file.key.startsWith("client-files/")) {
        const dn = String(res.getHeader("Content-Disposition") ?? "");
        res.removeHeader("Content-Disposition");
        return res.redirect(302, signedUrl("get", file.key, 300, dn));
      }
      return sendDisk(file, res, cacheTtlSec);
    }
    try {
      // Get file metadata
      const [metadata] = await file.getMetadata();
      
      // Set appropriate headers
      res.set({
        "Content-Type": metadata.contentType || "application/octet-stream",
        "Content-Length": metadata.size,
        "Cache-Control": `private, max-age=${cacheTtlSec}`,
      });

      // Stream the file to the response
      const stream = file.createReadStream();

      stream.on("error", (err) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
}): Promise<string> {
  const request = {
    bucket_name: bucketName,
    object_name: objectName,
    method,
    expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
  };
  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) {
    throw new Error(
      `Failed to sign object URL, errorcode: ${response.status}, ` +
        `make sure you're running on Replit`
    );
  }

  const { signed_url: signedURL } = await response.json();
  return signedURL;
}