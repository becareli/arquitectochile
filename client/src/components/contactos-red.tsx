import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";

/**
 * Oficina: quienes escriben para trabajar con ArquitectoChile.com, no para contratar.
 * Postulantes a la red de colaboradores y proveedores. No cuentan como leads en la cabina.
 */
type Contacto = {
  id: number; kind: "colaborador" | "proveedor"; name: string; phone: string | null; email: string | null; comuna: string | null; service: string | null;
  source: string; stage: string; notes: string | null; createdAt: string; attachments: { etiqueta: string; nombre: string; url: string }[];
  hasProfile: boolean; duplicateOf: { id: number; name: string } | null;
};
const ESTADO: Record<string, string> = { nuevo: "Sin responder", contactado: "Contactado", perdido: "Descartado" };
const wa = (phone: string) => { const d = phone.replace(/\D/g, ""); return `https://wa.me/${d.length === 9 ? `56${d}` : d}`; };
const enlace = "inline-flex h-11 items-center rounded-md border px-3 text-sm font-medium text-[#C2410C]";

export default function ContactosRed() {
  const qc = useQueryClient();
  const { data, isError } = useQuery({ queryKey: ["office-contactos"], queryFn: async () => { const r = await fetch("/api/office/admin/contactos", { credentials: "include" }); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Contacto[]>; } });
  const [abierto, setAbierto] = useState<number | null>(null);
  const [verDescartados, setVerDescartados] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (method: string, url: string, body?: unknown) => {
    try { await apiRequest(method, url, body); setError(null); } catch (e) { setError(/"error":"([^"]+)"/.exec((e as Error).message)?.[1] ?? "No se pudo completar. Intente de nuevo."); }
    qc.invalidateQueries({ queryKey: ["office-contactos"] }); qc.invalidateQueries({ queryKey: ["cabina"] });
  };
  const patch = (id: number, body: object) => run("PATCH", `/api/office/admin/leads/${id}`, body);
  const descartados = (data ?? []).filter((c) => c.stage === "perdido").length;

  const lista = (kind: Contacto["kind"], titulo: string, vacio: string) => {
    const filas = (data ?? []).filter((c) => c.kind === kind && (verDescartados || c.stage !== "perdido"));
    return (
      <Card>
        <CardHeader><CardTitle className="text-base">{titulo} ({filas.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {isError && <p className="text-gray-600">No se pudo cargar la lista. Recargue la página.</p>}
          {data && filas.length === 0 && <p className="text-gray-500">{vacio}</p>}
          {filas.map((c) => (
            <div key={c.id} className="border-b pb-3 last:border-0">
              <button type="button" className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 text-left" aria-expanded={abierto === c.id} onClick={() => setAbierto(abierto === c.id ? null : c.id)}>
                <span>
                  <span className="block font-medium">{c.name}</span>
                  <span className="block text-xs text-gray-500">{[c.comuna, c.phone, `llegó el ${new Date(c.createdAt).toLocaleDateString("es-CL")}`].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="flex flex-wrap gap-1">
                  {c.duplicateOf && <Badge variant="outline">Repetido</Badge>}
                  {c.hasProfile && <Badge variant="outline">Con perfil</Badge>}
                  <Badge className={c.stage === "nuevo" ? "bg-[#FFF1E6] text-[#9A3412] hover:bg-[#FFF1E6]" : "bg-[#EEF2F6] text-[#0F172A] hover:bg-[#EEF2F6]"}>{ESTADO[c.stage] ?? "En conversación"}</Badge>
                </span>
              </button>
              {abierto === c.id && (
                <div className="mt-2 space-y-3">
                  {c.notes && <p className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-md bg-[#F4F7FA] p-3">{c.notes}</p>}
                  {c.attachments.map((a) => <a key={a.url} className="block break-all text-[#C2410C] underline" href={a.url} target="_blank" rel="noreferrer">{a.etiqueta}: {a.nombre}</a>)}
                  {c.duplicateOf && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#FFF7ED] p-3">
                      <span>Hay otra ficha de la misma persona: <b>{c.duplicateOf.name}</b>.</span>
                      <Button variant="outline" className="h-11" onClick={() => run("POST", `/api/office/admin/leads/${c.id}/unir`, { con: c.duplicateOf!.id })}>Unir en esta ficha</Button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {c.phone && <a className={enlace} href={wa(c.phone)} target="_blank" rel="noreferrer">WhatsApp ↗</a>}
                    {c.email && <a className={enlace} href={`mailto:${c.email}`}>Correo</a>}
                    {c.stage !== "contactado" && <Button variant="outline" className="h-11" onClick={() => patch(c.id, { status: "contactado" })}>Marcar contactado</Button>}
                    {c.stage !== "perdido" && <Button variant="outline" className="h-11" onClick={() => patch(c.id, { status: "perdido" })}>Descartar</Button>}
                    <Button variant="outline" className="h-11" onClick={() => patch(c.id, { kind: "cliente" })}>Es un cliente</Button>
                    <Button variant="outline" className="h-11" onClick={() => patch(c.id, { kind: kind === "colaborador" ? "proveedor" : "colaborador" })}>{kind === "colaborador" ? "Es proveedor" : "Es postulante"}</Button>
                    <Button variant="outline" className="h-11 text-[#B91C1C]" onClick={() => { if (window.confirm(`¿Eliminar definitivamente a ${c.name}? No se puede deshacer.`)) run("DELETE", `/api/office/admin/leads/${c.id}`); }}>Eliminar</Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    );
  };

  return (
    <section className="space-y-3" aria-label="Postulantes y proveedores">
      {error && <p role="alert" className="text-sm text-[#B91C1C]">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {lista("colaborador", "Postulantes a la red", "Nadie ha postulado todavía.")}
        {lista("proveedor", "Proveedores", "Ningún proveedor ha escrito todavía.")}
      </div>
      {descartados > 0 && <label className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={verDescartados} onChange={(e) => setVerDescartados(e.target.checked)} /> Mostrar descartados ({descartados})</label>}
    </section>
  );
}
