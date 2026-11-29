// Agrega a la base del portal SOLO lo que falta (tablas, columnas, restricciones) según el esquema del código.
// Nunca borra tablas, columnas ni datos, y nunca cambia el tipo de una columna existente.
// Uso: node deploy/sincronizar.mjs <URL base real> <URL base temporal con el esquema nuevo>
import pg from "pg";
import { execFileSync } from "node:child_process";

const [realUrl, tmpUrl] = process.argv.slice(2);
const real = new pg.Client({ connectionString: realUrl });
const tmp = new pg.Client({ connectionString: tmpUrl });
await real.connect(); await tmp.connect();

const tablesQ = `select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'`;
const colsQ = `select c.relname t, a.attname col, format_type(a.atttypid,a.atttypmod) typ, a.attnotnull nn, pg_get_expr(d.adbin,d.adrelid) def
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
  left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
  where n.nspname='public' and c.relkind='r' and a.attnum>0 and not a.attisdropped`;
const consQ = `select c.relname t, k.conname name, pg_get_constraintdef(k.oid) def, k.contype
  from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and k.contype in ('u','f','c')`;

const realTables = new Set((await real.query(tablesQ)).rows.map((r) => r.table_name));
const tmpTables = (await tmp.query(tablesQ)).rows.map((r) => r.table_name);
const newTables = tmpTables.filter((t) => !realTables.has(t));
let n = 0;
const run = async (sql, label) => {
  try { await real.query(sql); n++; console.log("  + " + label); }
  catch (e) { console.log("  · omitido (" + label + "): " + e.message); }
};

// 1. Tablas nuevas: se copian completas (con sus secuencias y restricciones) desde la base temporal
if (newTables.length) {
  console.log("Tablas nuevas:");
  const args = ["--schema-only", "--no-owner", "--no-acl", tmpUrl];
  for (const t of newTables) args.push("-t", `public.${t}`, "-t", `public.${t}_*seq`);
  const sql = execFileSync("pg_dump", args, { encoding: "utf8", maxBuffer: 50e6 })
    .split("\n").filter((l) => !/^\\(restrict|unrestrict)/.test(l)).join("\n");
  // Las FK hacia tablas existentes van al final del dump; si alguna falla, el resto sigue.
  const stmts = sql.split(/;\s*\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("--") || /\n/.test(s));
  for (const s of stmts) {
    const body = s.split("\n").filter((l) => !l.startsWith("--")).join("\n").trim();
    if (!body || /^SET |^SELECT pg_catalog.set_config/.test(body)) continue;
    await run(body, body.split("\n")[0].slice(0, 90));
  }
}

// 2. Columnas nuevas en tablas existentes
const realCols = new Map();
for (const r of (await real.query(colsQ)).rows) realCols.set(`${r.t}.${r.col}`, r);
const tmpCols = (await tmp.query(colsQ)).rows;
console.log("Columnas nuevas:");
for (const c of tmpCols) {
  if (!realTables.has(c.t) || realCols.has(`${c.t}.${c.col}`)) continue;
  const def = c.def && !/nextval\(/.test(c.def) ? ` default ${c.def}` : "";
  const nn = c.nn && def ? " not null" : "";
  await run(`alter table "${c.t}" add column if not exists "${c.col}" ${c.typ}${def}${nn}`, `${c.t}.${c.col}`);
}

// 3. Columnas antiguas que el código ya no usa: solo se les quita la obligación (NOT NULL), los datos quedan
const tmpColSet = new Set(tmpCols.map((c) => `${c.t}.${c.col}`));
for (const [k, r] of realCols) {
  if (tmpTables.includes(r.t) && !tmpColSet.has(k) && r.nn && !r.def) {
    await run(`alter table "${r.t}" alter column "${r.col}" drop not null`, `${k} ya no obligatoria`);
  }
}

// 4. Restricciones nuevas (únicas, claves foráneas) en tablas existentes
const realCons = new Set((await real.query(consQ)).rows.map((r) => `${r.t}.${r.name}`));
console.log("Restricciones nuevas:");
for (const k of (await tmp.query(consQ)).rows) {
  if (!realTables.has(k.t) || realCons.has(`${k.t}.${k.name}`)) continue;
  await run(`alter table "${k.t}" add constraint "${k.name}" ${k.def}`, `${k.t}.${k.name}`);
}

console.log(`\n✔ Sincronización terminada: ${n} cambios aplicados. Nada fue borrado.`);
await real.end(); await tmp.end();
