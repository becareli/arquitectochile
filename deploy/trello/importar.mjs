// Importa el tablero de Trello «Proyectos en Ejecución» a la cabina del portal.
// Uso en el servidor (como root):   bash /opt/portal/app/deploy/trello/importar.sh
// Se puede correr más de una vez: lo ya importado se reconoce por el id de la tarjeta y no se duplica.
// No borra ni modifica nada existente. Trello no se toca.
import fs from "node:fs";
import crypto from "node:crypto";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) { console.error("Falta DATABASE_URL"); process.exit(1); }
const data = JSON.parse(fs.readFileSync(new URL("./datos.json", import.meta.url), "utf8"));
const db = new pg.Client({ connectionString: url });
await db.connect();

const tag = (card) => `trello:${card}`;
const noAccess = () => `!sin-acceso-${crypto.randomBytes(12).toString("hex")}`; // no es una contraseña válida: el cliente no puede entrar
let created = { clientes: 0, proyectos: 0, hitos: 0, pagos: 0, leads: 0, omitidos: 0 };

async function projectExists(card) {
  const r = await db.query("select id from client_projects where description like $1 limit 1", [`%${tag(card)}%`]);
  return r.rows[0]?.id ?? null;
}
async function ensureClient(name, email) {
  const found = await db.query("select id from clients where email = $1", [email]);
  if (found.rows[0]) return found.rows[0].id;
  const r = await db.query("insert into clients(name, email, password, status) values ($1, $2, $3, 'inactive') returning id", [name, email, noAccess()]);
  created.clientes++;
  return r.rows[0].id;
}
async function ledger(projectId, detail) {
  await db.query("insert into project_ledger(project_id, action, role, actor_type, actor_name, detail) values ($1, 'Importado de Trello', 'Inició', 'system', 'Importación', $2)", [projectId, detail]);
}
async function addProject(p, clientId, { stage, status, progress }) {
  if (await projectExists(p.card)) { created.omitidos++; return null; }
  const r = await db.query(
    `insert into client_projects(client_id, name, description, status, progress, start_date, comuna, service_line, permit_file_number, board_stage, stage_changed_at, created_at, trello_card_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id`,
    [clientId, p.name, `${p.note ?? ""}\n[${tag(p.card)}]`.trim(), status, progress, p.start ?? p.created, p.comuna ?? null, p.line ?? null, p.file ?? null, stage, p.event?.[1] ?? p.created, p.created, p.card],
  );
  created.proyectos++;
  const id = r.rows[0].id;
  await ledger(id, `Tarjeta de Trello: ${p.name}${p.note ? ` · ${p.note}` : ""}`);
  return id;
}

await db.query("begin");
try {
  // 1) Proyectos activos: un cliente por proyecto (sin acceso al portal hasta completar sus datos)
  for (const p of data.active) {
    const clientId = await ensureClient(`Cliente · ${p.name}`, `trello-${p.card}@sin-correo.arquitectochile.com`);
    const id = await addProject(p, clientId, { stage: p.stage, status: p.stage === "pausa" ? "planning" : "permits", progress: 0 });
    if (!id) continue;
    if (p.event) {
      await db.query("insert into permit_events(project_id, kind, date, comuna, note) values ($1, $2, $3, $4, 'Importado de Trello')", [id, p.event[0], p.event[1], p.comuna ?? null]);
      await db.query("update client_projects set permit_status = $1 where id = $2", [p.event[0], id]);
      created.hitos++;
    }
    for (const pay of p.payments ?? []) {
      await db.query("insert into client_payments(project_id, description, amount, due_date, paid_date, status) values ($1, $2, $3, $4, $4, 'paid')", [id, pay.description, pay.amount, pay.paid]);
      created.pagos++;
    }
  }
  // 2) Historial: pausados y ejecutados quedan bajo un cliente «Historial (Trello)»
  const hist = await ensureClient("Historial (importado de Trello)", "historial-trello@sin-correo.arquitectochile.com");
  for (const p of data.paused) await addProject(p, hist, { stage: "pausa", status: "planning", progress: 0 });
  for (const p of data.done) await addProject(p, hist, { stage: "ejecutado", status: "completed", progress: 100 });
  // 3) Leads
  const leads = [...data.leads_new.map((l) => [l, "nuevo"]), ...data.leads_won.map((l) => [l, "ganado"]), ...data.leads_lost.map((l) => [l, "perdido"])];
  for (const [l, stage] of leads) {
    const exists = await db.query("select id from leads where message like $1 limit 1", [`%${tag(l.card)}%`]);
    if (exists.rows[0]) { created.omitidos++; continue; }
    await db.query("insert into leads(name, email, phone, source, status, message, created_at, stage_changed_at, trello_card_id) values ($1, '', '', 'Trello', $2, $3, $4, $4, $5)", [l.name, stage, `Importado de Trello [${tag(l.card)}]`, l.created, stage === "ganado" ? null : l.card]);
    created.leads++;
  }
  await db.query("commit");
  console.log("✔ Importación terminada:", created);
} catch (err) {
  await db.query("rollback");
  console.error("✖ No se importó nada (se deshizo todo):", err.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
