import { useMemo, useState } from "react";
import { Check, Copy, FileDown, Linkedin, MessageCircle, Plus, Trash2, Users } from "lucide-react";
import { aBase64, crearInformePdf } from "@/lib/informe-carga-pdf";
import logoPdf from "@assets/logo-arquitectochile-pdf.png";

// Tabla de carga de ocupación, OGUC art. 4.2.4 (m² por persona).
// Misma tabla que usa el copiloto (src/carga_ocupacion.py).
type Destino = { id: string; label: string; m2: number; vivienda?: boolean };
type Grupo = { grupo: string; destinos: Destino[] };

const TABLA: Grupo[] = [
  {
    grupo: "Vivienda (no es equipamiento)",
    destinos: [
      { id: "vivienda_hasta_60", label: "Vivienda, unidades hasta 60 m²", m2: 15, vivienda: true },
      { id: "vivienda_60_140", label: "Vivienda, unidades de 60 a 140 m²", m2: 20, vivienda: true },
      { id: "vivienda_mas_140", label: "Vivienda, unidades sobre 140 m²", m2: 30, vivienda: true },
    ],
  },
  {
    grupo: "Oficinas y comercio",
    destinos: [
      { id: "oficinas", label: "Oficinas", m2: 10 },
      { id: "comercio_bajo", label: "Comercio, sala de venta (niveles -1, 1 y 2)", m2: 3 },
      { id: "comercio_otros", label: "Comercio, sala de venta (otros pisos)", m2: 5 },
      { id: "super_publico", label: "Supermercado, área de público", m2: 3 },
      { id: "super_trastienda", label: "Supermercado, trastienda", m2: 15 },
      { id: "mercado_publico", label: "Mercado o feria, área de público", m2: 1 },
      { id: "mercado_puestos", label: "Mercado o feria, puestos de venta", m2: 4 },
      { id: "mall_locales_acceso", label: "Mall, locales en nivel de acceso", m2: 10 },
      { id: "mall_pasillos_acceso", label: "Mall, pasillos en nivel de acceso", m2: 5 },
      { id: "mall_locales_otros", label: "Mall, locales en otros niveles", m2: 14 },
      { id: "mall_pasillos_otros", label: "Mall, pasillos en otros niveles", m2: 7 },
      { id: "mall_patio_comidas", label: "Mall, patio de comidas (área con mesas)", m2: 1 },
    ],
  },
  {
    grupo: "Educación",
    destinos: [
      { id: "edu_salones", label: "Salones y auditorios", m2: 0.5 },
      { id: "edu_multiple", label: "Uso múltiple y casino", m2: 1 },
      { id: "edu_salas", label: "Salas de clase", m2: 1.5 },
      { id: "edu_camarines", label: "Camarines y gimnasios", m2: 4 },
      { id: "edu_talleres", label: "Talleres, laboratorios y bibliotecas", m2: 5 },
      { id: "edu_oficinas", label: "Oficinas administrativas", m2: 7 },
      { id: "edu_cocina", label: "Cocina", m2: 15 },
    ],
  },
  {
    grupo: "Salud",
    destinos: [
      { id: "salud_ambulatorio", label: "Hospital o clínica, ambulatorio y diagnóstico", m2: 6 },
      { id: "salud_habitaciones", label: "Hospital o clínica, habitaciones", m2: 8 },
      { id: "salud_oficinas", label: "Hospital o clínica, oficinas", m2: 10 },
      { id: "salud_internos", label: "Hospital o clínica, tratamiento de internos", m2: 20 },
      { id: "consultorio_espera", label: "Consultorio, salas de espera", m2: 0.8 },
      { id: "consultorio_consultas", label: "Consultorio, consultas", m2: 3 },
    ],
  },
  {
    grupo: "Otros destinos",
    destinos: [
      { id: "espectaculos_pie", label: "Espectáculos, espectadores de pie", m2: 0.25 },
      { id: "capillas_discotecas", label: "Capillas y discotecas", m2: 0.5 },
      { id: "reuniones", label: "Salones de reuniones", m2: 0.8 },
      { id: "bares", label: "Bares, cafeterías y pubs (área de público)", m2: 1 },
      { id: "restaurantes", label: "Restaurantes, comedores y salones de juego", m2: 1.5 },
      { id: "exposicion", label: "Salas de exposición", m2: 3 },
      { id: "hogar_ninos", label: "Hogares de niños", m2: 3 },
      { id: "gimnasios", label: "Gimnasios y academias de danza", m2: 4 },
      { id: "hogar_ancianos", label: "Hogares de ancianos", m2: 6 },
      { id: "estacionamientos", label: "Estacionamientos", m2: 16 },
      { id: "hoteles", label: "Hoteles", m2: 18 },
      { id: "bodegas", label: "Bodegas y archivos", m2: 40 },
    ],
  },
];

const DESTINOS: Record<string, Destino> = Object.fromEntries(
  TABLA.flatMap((g) => g.destinos).map((d) => [d.id, d]),
);

const UMBRAL = 100; // OGUC art. 1.1.2: más de 100 personas
const PAGE_URL = "https://arquitectochile.com/calculadora-carga-de-ocupacion";

type Sector = { key: number; destino: string; superficie: string };

const fmt = (n: number) => n.toLocaleString("es-CL", { maximumFractionDigits: 1 });

export default function UsoPublicoCalculator({ onContact }: { onContact: () => void }) {
  const [sectores, setSectores] = useState<Sector[]>([{ key: 1, destino: "", superficie: "" }]);
  const [nextKey, setNextKey] = useState(2);
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [lead, setLead] = useState({ nombre: "", correo: "", proyecto: "", comuna: "", empresa_web: "" });
  const [consiente, setConsiente] = useState(false);
  const [envio, setEnvio] = useState<"" | "enviando" | "listo" | "error">("");
  const [errorLead, setErrorLead] = useState("");

  const filas = useMemo(
    () =>
      sectores
        .map((s) => {
          const d = DESTINOS[s.destino];
          const sup = parseFloat(s.superficie.replace(",", "."));
          if (!d || !(sup > 0)) return null;
          return { ...s, d, sup, personas: sup / d.m2 };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null),
    [sectores],
  );

  const total = filas.reduce((a, f) => a + f.personas, 0);
  const equipamiento = filas.filter((f) => !f.d.vivienda).reduce((a, f) => a + f.personas, 0);
  const usoPublico = equipamiento > UMBRAL;
  const casoLimite = equipamiento >= 90 && equipamiento <= UMBRAL; // bajo el umbral, pero cerca
  const destinoDudoso = filas.some((f) => ["hoteles", "hogar_ninos", "hogar_ancianos"].includes(f.destino));
  const avisos = [
    casoLimite &&
      "Caso límite: la carga está muy cerca de las 100 personas. Si la superficie útil o el destino de algún recinto cambia, el proyecto puede pasar a ser de uso público y el informe sería obligatorio; conviene revisarlo con los planos.",
    destinoDudoso &&
      "Hoteles y hogares se cuentan aquí como equipamiento. Según el proyecto, la DOM podría interpretarlo distinto: conviene confirmarlo.",
  ].filter(Boolean) as string[];

  const actualizar = (key: number, campo: "destino" | "superficie", valor: string) => {
    setSectores((prev) => prev.map((s) => (s.key === key ? { ...s, [campo]: valor } : s)));
    setMostrar(false);
    setError("");
  };

  const agregar = () => {
    setSectores((prev) => [...prev, { key: nextKey, destino: "", superficie: "" }]);
    setNextKey((k) => k + 1);
    setMostrar(false);
  };

  const quitar = (key: number) => {
    setSectores((prev) => (prev.length > 1 ? prev.filter((s) => s.key !== key) : prev));
    setMostrar(false);
  };

  const calcular = () => {
    if (filas.length === 0 || filas.length !== sectores.length) {
      setError("Elija el destino e ingrese una superficie mayor que cero en cada sector.");
      return;
    }
    setError("");
    setMostrar(true);
  };

  const textoCompartir =
    "¿Su proyecto es edificio de uso público? Calcule la carga de ocupación según la OGUC y sepa si necesita informe de revisor independiente de arquitectura:";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(PAGE_URL);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  const enviarInforme = async () => {
    if (!lead.nombre.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.correo.trim())) {
      setErrorLead("Escriba su nombre y un correo válido para recibir el informe.");
      return;
    }
    if (!consiente) {
      setErrorLead("Marque la casilla de autorización para poder enviarle el informe.");
      return;
    }
    setErrorLead("");
    setEnvio("enviando");
    try {
      const bytes = await crearInformePdf(
        {
          proyecto: lead.proyecto.trim(),
          comuna: lead.comuna.trim(),
          arquitecto: lead.nombre.trim(),
          filas: filas.map((f) => ({ destino: f.d.label, m2: f.sup, m2PorPersona: f.d.m2, personas: f.personas, vivienda: !!f.d.vivienda })),
          equipamiento,
          total,
          usoPublico,
          avisos,
        },
        logoPdf,
      );
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Informe carga de ocupacion - ArquitectoChile.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      const res = await fetch("/api/formulario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          servicio: "calculadora-uso-publico",
          nombre: lead.nombre.trim(),
          correo: lead.correo.trim(),
          empresa_web: lead.empresa_web,
          respuestas: [
            { p: "Proyecto", r: lead.proyecto.trim() },
            { p: "Comuna", r: lead.comuna.trim() },
            { p: "Resultado", r: `${usoPublico ? "ES" : "NO es"} edificio de uso público · equipamiento ${fmt(equipamiento)} personas · total ${fmt(total)} personas` },
            { p: "Caso límite o destino dudoso", r: avisos.length ? "Sí: revisar" : "" },
            { p: "Autorización de datos", r: `Aceptada el ${new Date().toLocaleString("es-CL")}` },
            { p: "Sectores", r: filas.map((f) => `${f.d.label}: ${fmt(f.sup)} m² → ${fmt(f.personas)} personas`).join("\n") },
          ],
          pdf: aBase64(bytes),
        }),
      });
      setEnvio(res.ok ? "listo" : "error");
    } catch {
      setEnvio("error");
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg sm:p-8">
      <div className="space-y-4">
        {sectores.map((s, i) => (
          <div key={s.key} className="grid gap-3 sm:grid-cols-[1fr_160px_44px] sm:items-end">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Sector {i + 1}: destino</span>
              <select
                value={s.destino}
                onChange={(e) => actualizar(s.key, "destino", e.target.value)}
                className="h-12 w-full rounded-md border border-slate-300 bg-white px-3 text-base text-slate-800 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-[#f97316]/30"
              >
                <option value="">Elija un destino…</option>
                {TABLA.map((g) => (
                  <optgroup key={g.grupo} label={g.grupo}>
                    {g.destinos.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} ({fmt(d.m2)} m²/persona)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Superficie (m²)</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={s.superficie}
                onChange={(e) => actualizar(s.key, "superficie", e.target.value)}
                placeholder="Ej.: 250"
                className="h-12 w-full rounded-md border border-slate-300 px-3 text-base text-slate-800 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-[#f97316]/30"
              />
            </label>
            {sectores.length > 1 ? (
            <button
              type="button"
              onClick={() => quitar(s.key)}
              disabled={sectores.length === 1}
              aria-label={`Quitar sector ${i + 1}`}
              className="flex h-12 w-11 items-center justify-center rounded-md border border-slate-300 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
            ) : (
              <span className="hidden sm:block" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={agregar}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-slate-300 px-5 font-semibold text-[#0f172a] transition hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Agregar otro destino
        </button>
        <button
          type="button"
          onClick={calcular}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#0f172a] px-6 font-bold text-white transition hover:bg-slate-800"
        >
          <Users className="h-4 w-4" aria-hidden="true" /> Calcular carga de ocupación
        </button>
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-red-700">{error}</p>}

      {mostrar && (
        <div className="mt-8 space-y-6" aria-live="polite">
          <div
            className={`rounded-xl border-2 p-5 sm:p-6 ${
              usoPublico ? "border-[#f97316] bg-orange-50" : "border-slate-300 bg-slate-50"
            }`}
          >
            <p className="text-sm font-bold uppercase tracking-wide text-slate-600">Resultado</p>
            <p className="mt-1 text-2xl font-bold leading-tight text-[#0f172a] sm:text-3xl">
              {casoLimite
                ? "No es edificio de uso público, pero está en el límite"
                : usoPublico
                  ? "Su proyecto es edificio de uso público"
                  : "Su proyecto no es edificio de uso público"}
            </p>
            <p className="mt-3 text-lg leading-relaxed text-slate-700">
              Carga de ocupación de equipamiento: <strong>{fmt(equipamiento)} personas</strong>
              {total !== equipamiento && <> (total con vivienda: {fmt(total)} personas)</>}. El umbral es más de {UMBRAL}{" "}
              personas en destino de equipamiento (OGUC art. 1.1.2).
            </p>
            <p className="mt-3 text-lg leading-relaxed text-slate-700">
              {usoPublico ? (
                <>
                  El informe favorable de <strong>revisor independiente de arquitectura es obligatorio</strong> para el
                  permiso (LGUC art. 116 bis).
                </>
              ) : (
                <>
                  El informe de revisor independiente de arquitectura es <strong>voluntario</strong>, pero conviene: la DOM
                  debe pronunciarse en 15 días hábiles en vez de 25 (LGUC art. 118) y los derechos municipales bajan un
                  30 % (LGUC art. 116 bis).
                </>
              )}
            </p>
            {total !== equipamiento && (
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                La vivienda no es equipamiento: su carga no cuenta para definir el edificio de uso público, aunque el total
                supere las 100 personas.
              </p>
            )}
          </div>

          {avisos.map((a) => (
            <p key={a} className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-base font-semibold leading-relaxed text-amber-900">
              {a}
            </p>
          ))}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-base">
              <thead>
                <tr className="border-b border-slate-300 text-sm text-slate-600">
                  <th className="py-2 pr-3 font-semibold">Destino</th>
                  <th className="py-2 pr-3 text-right font-semibold">m²</th>
                  <th className="py-2 pr-3 text-right font-semibold">m²/persona</th>
                  <th className="py-2 text-right font-semibold">Personas</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.key} className="border-b border-slate-100">
                    <td className="py-2 pr-3">
                      {f.d.label}
                      {f.d.vivienda && <span className="ml-2 text-sm text-slate-500">(no cuenta)</span>}
                    </td>
                    <td className="py-2 pr-3 text-right">{fmt(f.sup)}</td>
                    <td className="py-2 pr-3 text-right">{fmt(f.d.m2)}</td>
                    <td className="py-2 text-right font-semibold">{fmt(f.personas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm leading-relaxed text-slate-500">
            Cálculo referencial con la tabla del art. 4.2.4 de la OGUC. La carga definitiva depende de su proyecto, de la
            superficie útil de cada recinto y del criterio de la DOM. Hoteles y hogares se cuentan como equipamiento.
          </p>

          <div className="rounded-xl border-2 border-[#1D2530] bg-white p-5 sm:p-6">
            <p className="text-xl font-bold text-[#0f172a]">Reciba este resultado como informe PDF</p>
            <p className="mt-1 text-base leading-relaxed text-slate-600">
              Con su nombre, la tabla de cálculo, los artículos y lo que gana el proyecto con el informe favorable. Listo para reenviarlo a su mandante.
            </p>
            {envio === "listo" ? (
              <p className="mt-4 rounded-lg bg-emerald-50 p-4 font-semibold text-emerald-800">
                Listo: el informe se descargó y le llegó una copia a {lead.correo}. Revise también la carpeta de spam.
              </p>
            ) : (
              <>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {([
                    ["nombre", "Su nombre", "Ej.: Arq. María Pérez", "text"],
                    ["correo", "Su correo", "nombre@correo.cl", "email"],
                    ["proyecto", "Proyecto o dirección (opcional)", "Ej.: Centro médico, Av. Ejemplo 1234", "text"],
                    ["comuna", "Comuna (opcional)", "Ej.: Talcahuano", "text"],
                  ] as const).map(([campo, etiqueta, ph, tipo]) => (
                    <label key={campo} className="block">
                      <span className="mb-1 block text-sm font-semibold text-slate-700">{etiqueta}</span>
                      <input
                        type={tipo}
                        value={lead[campo]}
                        placeholder={ph}
                        onChange={(e) => { setLead((l) => ({ ...l, [campo]: e.target.value })); setErrorLead(""); }}
                        className="h-12 w-full rounded-md border border-slate-300 px-3 text-base text-slate-800 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-[#f97316]/30"
                      />
                    </label>
                  ))}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={lead.empresa_web}
                    onChange={(e) => setLead((l) => ({ ...l, empresa_web: e.target.value }))}
                    className="hidden"
                  />
                </div>
                <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                  <input
                    type="checkbox"
                    checked={consiente}
                    onChange={(e) => { setConsiente(e.target.checked); setErrorLead(""); }}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#f97316]"
                  />
                  <span>
                    Autorizo a ArquitectoChile.com a usar mis datos para enviarme este informe y algunos correos relacionados. Puedo darme de baja cuando quiera.{" "}
                    <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#c2410c] underline">
                      Política de privacidad
                    </a>
                  </span>
                </label>
                <button
                  type="button"
                  onClick={enviarInforme}
                  disabled={envio === "enviando"}
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#f97316] px-6 text-base font-bold text-white transition hover:bg-orange-600 disabled:opacity-60 sm:w-auto"
                >
                  <FileDown className="h-5 w-5" aria-hidden="true" />
                  {envio === "enviando" ? "Preparando su informe…" : "Descargar mi informe PDF gratis"}
                </button>
                {errorLead && <p className="mt-2 text-sm font-semibold text-red-700">{errorLead}</p>}
                {envio === "error" && (
                  <p className="mt-2 text-sm font-semibold text-red-700">
                    El informe se descargó, pero no pudimos enviarle la copia por correo. Escríbanos a contacto@arquitectochile.com.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onContact}
              className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-[#0f172a] px-6 text-base font-bold text-[#0f172a] transition hover:bg-slate-50"
            >
              {usoPublico ? "Quiero cotizar mi informe favorable" : "Quiero que revisen mi expediente"}
            </button>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">¿Le sirvió? Compártala con un colega:</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${textoCompartir} ${PAGE_URL}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-semibold text-[#0f172a] hover:bg-slate-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(PAGE_URL)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-semibold text-[#0f172a] hover:bg-slate-50"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" /> LinkedIn
              </a>
              <button
                type="button"
                onClick={copiar}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-semibold text-[#0f172a] hover:bg-slate-50"
              >
                {copiado ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copiado ? "Enlace copiado" : "Copiar enlace"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
