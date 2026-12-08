import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle, ShieldCheck, ExternalLink, Loader2 } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { AccessLayout, PrimaryButton } from "@/components/BrandUI";
import { apiRequest } from "@/lib/queryClient";

const LAST_EMAIL_KEY = "ac_portal_email";
const RESEND_SECONDS = 60;

/** Según el dominio del correo, ofrece abrir la bandeja directamente. */
function inboxFor(email: string): { label: string; url: string } | null {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (["gmail.com", "googlemail.com"].includes(domain)) return { label: "Abrir Gmail", url: "https://mail.google.com/mail/u/0/#search/from%3Aarquitectochile.com" };
  if (["outlook.com", "hotmail.com", "live.com", "outlook.cl", "hotmail.cl"].includes(domain)) return { label: "Abrir Outlook", url: "https://outlook.live.com/mail/0/" };
  if (["yahoo.com", "yahoo.es", "ymail.com"].includes(domain)) return { label: "Abrir Yahoo Mail", url: "https://mail.yahoo.com/" };
  if (["icloud.com", "me.com", "mac.com"].includes(domain)) return { label: "Abrir iCloud Mail", url: "https://www.icloud.com/mail" };
  return null;
}

function readLastEmail() {
  try { return localStorage.getItem(LAST_EMAIL_KEY) ?? ""; } catch { return ""; }
}
function saveLastEmail(v: string) {
  try { localStorage.setItem(LAST_EMAIL_KEY, v); } catch { /* sin almacenamiento: no pasa nada */ }
}

export default function PortalClienteLogin() {
  useSEO({
    title: "Iniciar Sesión | Portal Cliente - ArquitectoChile.com",
    description: "Ingresa al portal de clientes de ArquitectoChile.com para revisar el avance de tu proyecto.",
    path: "/portal-cliente/login",
    noindex: true,
  });

  const [, setLocation] = useLocation();
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState(readLastEmail);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [cooldown, setCooldown] = useState(0);
  const [googleState, setGoogleState] = useState<"loading" | "ready" | "off">("loading");
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const googleBtn = useRef<HTMLDivElement>(null);

  // 1) Si la sesión sigue abierta, el cliente pasa directo a su proyecto
  useEffect(() => {
    fetch("/api/portal/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (me?.client) setLocation(me.client.welcomeSeen ? "/portal-cliente/mi-proyecto" : "/portal-cliente/bienvenida");
        else setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [setLocation]);

  // 2) Botón "Continuar con Google" (solo si el servidor tiene Google activo)
  useEffect(() => {
    if (checking) return;
    let cancelled = false;
    fetch("/api/portal/config", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cancelled) return;
        if (!cfg?.googleClientId) return setGoogleState("off");
        const draw = () => {
          const g = (window as any).google?.accounts?.id;
          if (!g || !googleBtn.current || cancelled) return setGoogleState("off");
          g.initialize({
            client_id: cfg.googleClientId,
            ux_mode: "popup",
            use_fedcm_for_button: true,
            callback: async (resp: { credential: string }) => {
              setGoogleBusy(true);
              setGoogleError(null);
              try {
                const res = await apiRequest("POST", "/api/portal/auth/google", { credential: resp.credential });
                const data = await res.json();
                setLocation(data.prospect ? "/portal-cliente/mi-proyecto" : data.welcomeSeen ? "/portal-cliente/mi-proyecto" : "/portal-cliente/bienvenida");
              } catch (err) {
                setGoogleBusy(false);
                setGoogleError(
                  String(err).includes("403")
                    ? "Esta cuenta no tiene acceso al portal. Escríbanos y lo revisamos."
                    : "No pudimos entrar con Google. Pruebe con el enlace a su correo.",
                );
              }
            },
          });
          const width = Math.min(400, Math.max(240, googleBtn.current.offsetWidth || 400));
          g.renderButton(googleBtn.current, { theme: "outline", size: "large", shape: "pill", width, text: "continue_with", logo_alignment: "center", locale: "es" });
          setGoogleState("ready");
        };
        if ((window as any).google?.accounts?.id) return draw();
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client?hl=es";
        script.async = true;
        script.onload = draw;
        script.onerror = () => setGoogleState("off");
        document.head.appendChild(script);
      })
      .catch(() => setGoogleState("off"));
    return () => { cancelled = true; };
  }, [checking, setLocation]);

  // Cuenta regresiva del botón "Reenviar"
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendLink(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    setStatus("sending");
    try {
      await apiRequest("POST", "/api/portal/auth/request", { email: clean });
      saveLastEmail(clean);
      setEmail(clean);
      setStatus("sent");
      setCooldown(RESEND_SECONDS);
    } catch {
      setStatus("error");
    }
  }

  if (checking) {
    return (
      <AccessLayout title="Portal del cliente" intro="Verificando su sesión...">
        <div className="flex justify-center py-6"><Loader2 className="w-7 h-7 animate-spin text-[#8A94A1]" aria-label="Cargando" /></div>
      </AccessLayout>
    );
  }

  const inbox = inboxFor(email);

  return (
    <AccessLayout title="Portal del cliente" intro="Revise el avance de su proyecto, sus planos y sus pagos. ¿Primera vez? Su cuenta se crea sola al ingresar, sin contraseñas.">
      {status === "sent" ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-[#F4F7FA] p-6 text-center space-y-2" role="status">
            <CheckCircle className="w-10 h-10 text-[#15803D] mx-auto" aria-hidden="true" />
            <p className="font-semibold text-[#0F172A] m-0">Revise su correo</p>
            <p className="text-sm text-[#5B6573] m-0">
              Le enviamos a <strong className="text-[#0F172A]">{email}</strong> un botón para entrar. Vence en 20 minutos y funciona una sola vez. Si no lo ve, revise la carpeta de spam o promociones.
            </p>
          </div>
          {inbox && (
            <a href={inbox.url} target="_blank" rel="noopener noreferrer"
              className="h-[52px] rounded-full bg-[#0F172A] text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90">
              {inbox.label}<ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={() => setStatus("idle")} className="font-semibold text-[#5B6573] hover:text-[#0F172A]">Usar otro correo</button>
            <button type="button" disabled={cooldown > 0} onClick={() => sendLink()}
              className="font-semibold text-[#C2410C] disabled:text-[#8A94A1] disabled:cursor-not-allowed">
              {cooldown > 0 ? `Reenviar en ${cooldown} s` : "Reenviar enlace"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {googleState !== "off" && (
            <div className="flex flex-col gap-2">
              {/* Espacio reservado: la pantalla no salta cuando aparece el botón */}
              <div className="relative min-h-[44px] w-full">
                {googleState === "loading" && <div className="absolute inset-0 rounded-full bg-[#F1F4F7] animate-pulse" aria-hidden="true" />}
                <div ref={googleBtn} className={googleBusy ? "opacity-40 pointer-events-none" : ""} />
              </div>
              {googleBusy && <p className="text-sm text-[#5B6573] m-0 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />Ingresando...</p>}
              {googleError && <p className="text-sm text-[#991B1B] m-0" role="alert">{googleError}</p>}
              <div className="flex items-center gap-3 text-[13px] text-[#8A94A1] mt-1"><span className="flex-1 h-px bg-[#E3E8EE]" />o con su correo<span className="flex-1 h-px bg-[#E3E8EE]" /></div>
            </div>
          )}
          <form onSubmit={sendLink} className="flex flex-col gap-3">
            <label htmlFor="correo-cliente" className="text-sm font-semibold text-[#0F172A]">Correo electrónico</label>
            <input id="correo-cliente" type="email" required autoComplete="email" inputMode="email" placeholder="nombre@correo.cl" value={email} onChange={(e) => setEmail(e.target.value)}
              className="h-[50px] rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3.5 text-base text-[#0F172A] focus:outline-none focus:border-[#0F172A]" />
            {status === "error" && <p className="text-sm text-[#991B1B] m-0" role="alert">No pudimos enviar la solicitud. Inténtelo de nuevo en unos minutos.</p>}
            <PrimaryButton type="submit" disabled={status === "sending"} className="h-[52px]">{status === "sending" ? "Enviando..." : "Enviarme el enlace de ingreso"}</PrimaryButton>
          </form>
          <p className="text-[13px] text-[#5B6573] m-0 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#15803D]" aria-hidden="true" />
            Acceso seguro y sin contraseñas. Su sesión queda abierta en este equipo, así no tendrá que volver a ingresar.
          </p>
          <button type="button" onClick={() => setLocation("/contacto")} className="text-sm font-semibold text-[#C2410C] text-left">¿Prefiere hablar primero? Escríbanos</button>
        </>
      )}
    </AccessLayout>
  );
}
