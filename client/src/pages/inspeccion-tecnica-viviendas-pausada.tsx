import { useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Home } from "lucide-react";
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useSEO } from "@/hooks/useSEO";

// Servicio pausado (dic-2026): sin equipamiento (cámara termográfica) para ejecutarlo.
// La página original sigue en inspeccion-tecnica-viviendas.tsx, sin enlazar, para reactivarla.
export default function InspeccionTecnicaViviendasPausada() {
  useSEO({
    title: "Servicio no disponible por ahora | ArquitectoChile.com",
    description: "El servicio de inspección técnica de viviendas está pausado por ahora. Conoce los demás servicios de ArquitectoChile.com.",
    path: "/inspeccion-tecnica-viviendas",
    noindex: true,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 py-24">
        <Card className="w-full max-w-xl">
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center gap-2">
              <Home className="h-8 w-8 text-[#f97316]" />
              <h1 className="text-2xl font-bold text-gray-900">Inspección técnica de viviendas: no disponible por ahora</h1>
            </div>
            <p className="text-gray-600">
              Pausamos este servicio mientras incorporamos el equipamiento necesario para entregarlo con la calidad que esperas.
              Si necesitas orientación sobre tu vivienda o terreno, te podemos ayudar con otros servicios.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link href="/asesoria-arquitectonica-terreno">
                <Button className="w-full sm:w-auto bg-[#f97316] hover:bg-[#ea580c] text-white">Asesoría de arquitectura a domicilio</Button>
              </Link>
              <Link href="/contacto">
                <Button variant="outline" className="w-full sm:w-auto">Escríbenos</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
