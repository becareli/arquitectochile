import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { AccessLayout, PrimaryButton } from "@/components/BrandUI";
import { apiRequest } from "@/lib/queryClient";

export default function PortalClienteLogin() {
  useSEO({
    title: "Iniciar Sesión | Portal Cliente - ArquitectoChile.com",
    description: "Ingresa al portal de clientes de ArquitectoChile.com para revisar el avance de tu proyecto.",
    path: "/portal-cliente/login",
    noindex: true,
  });

  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [gReady, setGReady] = useState(false);
  const googleBtn = useRef<HTMLDivElement>(null);

  // Botón "Continuar con Google": solo aparece si el servidor tiene el acceso con Google activo
  useEffect(() => {
    let cancelled = false;
    fetch("/api/portal/config", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cancelled || !cfg?.googleClientId) return;
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.onload = () => {
          const g = (window as any).google?.accounts?.id;
          if (!g || !googleBtn.current) return;
          g.initialize({
            client_id: cfg.googleClientId,
            callback: async (resp: { credential: string }) => {
              try {
                const res = await apiRequest("POST", "/api/portal/auth/google", { credential: resp.credential });
                const data = await res.json();
                setLocation(data.welcomeSeen ? "/portal-cliente/mi-proyecto" : "/portal-cliente/bienvenida");
              } catch (err) {
                const msg = String(err).includes("403")
                  ? "Ese correo de Google no está registrado como cliente. Escríbanos y lo invitamos."
                  : "No pudimos entrar con Google. Prueba con el enlace por correo.";
                setGoogleError(msg);
              }
            },
          });
          g.renderButton(googleBtn.current, { theme: "outline", size: "large", width: 320, text: "continue_with", locale: "es" });
          setGReady(true);
        };
        document.head.appendChild(script);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [setLocation]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await apiRequest("POST", "/api/portal/auth/request", { email });
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <AccessLayout title="Portal del cliente" intro="Revise el avance de su proyecto, sus planos y sus pagos. Ingrese con Google o con un enlace a su correo, sin contraseñas.">
      {status === "sent" ? (
        <div className="rounded-2xl bg-[#F4F7FA] p-6 text-center space-y-2">
          <CheckCircle className="w-10 h-10 text-[#15803D] mx-auto" aria-hidden="true" />
          <p className="font-semibold text-[#1D2530]">Revise su correo</p>
          <p className="text-sm text-[#5B6573]">Si {email} está registrado, le enviamos un botón para entrar. Vence en 20 minutos y funciona una sola vez.</p>
        </div>
      ) : (
        <>
          <div ref={googleBtn} />
          {googleError && <p className="text-sm text-[#991B1B]">{googleError}</p>}
          {gReady && <div className="flex items-center gap-3 text-[13px] text-[#8A94A1]"><span className="flex-1 h-px bg-[#E3E8EE]" />o con su correo<span className="flex-1 h-px bg-[#E3E8EE]" /></div>}
          <form onSubmit={submit} className="flex flex-col gap-3">
            <label htmlFor="correo-cliente" className="text-sm font-semibold text-[#1D2530]">Correo electrónico</label>
            <input id="correo-cliente" type="email" required autoComplete="email" placeholder="nombre@correo.cl" value={email} onChange={(e) => setEmail(e.target.value)}
              className="h-[50px] rounded-[10px] border-[1.5px] border-[#D5DCE4] px-3.5 text-base text-[#1D2530] focus:outline-none focus:border-[#1D2530]" />
            {status === "error" && <p className="text-sm text-[#991B1B] m-0">No pudimos enviar la solicitud. Inténtelo de nuevo en unos minutos.</p>}
            <PrimaryButton type="submit" disabled={status === "sending"} className="h-[52px]">{status === "sending" ? "Enviando..." : "Enviarme el enlace de ingreso"}</PrimaryButton>
          </form>
          <button type="button" onClick={() => setLocation("/contacto")} className="text-sm font-semibold text-[#C2410C] text-left">¿Aún no es cliente? Escríbanos</button>
        </>
      )}
    </AccessLayout>
  );
}
