import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { useSEO } from "@/hooks/useSEO";
import { getRouteSeoFallback } from "@/lib/route-seo";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import AdminDashboard from "@/pages/admin-dashboard";
import CRMDashboard from "@/pages/crm-dashboard";
import CRMAdminDashboardNew from "@/pages/crm-admin-dashboard-new";
import ClientPortal from "@/pages/client-portal";
import ServiciosADomicilio from "@/pages/servicios-a-domicilio";
import Colaboradores from "@/pages/colaboradores";
import PortalClienteLogin from "@/pages/portal-cliente-login";
import PortalClienteAcceso from "@/pages/portal-cliente-acceso";
import PortalClienteMiProyecto from "@/pages/portal-cliente-mi-proyecto";
import PortalClienteBienvenida from "@/pages/portal-cliente-bienvenida";
import Oficina from "@/pages/oficina";
import OficinaAcceso from "@/pages/oficina-acceso";
import Recomendado from "@/pages/recomendado";
import AdminPortal from "@/pages/admin-portal";
import RevisorIndependienteDeArquitectura from "@/pages/revisor-independiente-de-arquitectura";
import ReacondicionamientoTermicoViviendas from "@/pages/reacondicionamiento-termico-viviendas";
import RegularizacionViviendasLaFlorida from "@/pages/regularizacion-viviendas-la-florida";
import SistemaEIFS from "@/pages/sistema-eifs";
import CalculadoraCostos from "@/pages/calculadora-costos";
import CalculadoraCargaDeOcupacion from "@/pages/calculadora-carga-de-ocupacion";
import Revista from "@/pages/revista";
import AvisoLegal from "@/pages/aviso-legal";
import PoliticaPrivacidad from "@/pages/politica-privacidad";
import PoliticaCookies from "@/pages/politica-cookies";
import Gracias from "@/pages/gracias";
import AsesoriaArquitectonicaTerreno from "@/pages/asesoria-arquitectonica-terreno";
import Contacto from "@/pages/contacto";
import ObrasMenoresEmpresas from "@/pages/obras-menores-empresas";
import CasosDeExito from "@/pages/casos-de-exito";
import AntesDeConstruir, { AntesDeConstruirAgenda } from "@/pages/antes-de-construir";
import NotFound from "@/pages/not-found";
import CookieConsent from "@/components/cookie-consent";
import FloatingContact from "@/components/floating-contact";
import { initAnalytics } from "@/lib/analytics";

// Medición: se activa solo en el navegador y solo con permiso de cookies.
if (typeof window !== "undefined") initAnalytics();
import AdminGate from "@/components/AdminGate";
import FormularioServicio from "@/pages/formulario-servicio";
import Blog from "@/pages/blog";
import BlogPost from "@/pages/blog-post";
import AdminBlog from "@/pages/admin-blog";
import AdminBlogEditor from "@/pages/admin-blog-editor";

function RouteMetadataContent({ options }: { options: NonNullable<ReturnType<typeof getRouteSeoFallback>> }) {
  useSEO(options);
  return null;
}

function RouteMetadata() {
  const [location] = useLocation();
  const fallback = getRouteSeoFallback(location);
  return fallback ? <RouteMetadataContent options={fallback} /> : null;
}

// Páginas estáticas (.html) que sirve Vercel en arquitectochile.com. En otro host
// (portal.arquitectochile.com) no existen: se envía al sitio principal en vez de
// recargarse a sí mismo sin fin.
function irAPaginaEstatica(ruta: string) {
  if (typeof window === "undefined") return null;
  if (window.location.hostname.startsWith("portal.")) {
    window.location.replace("https://www.arquitectochile.com" + ruta);
  } else {
    window.location.replace(ruta);
  }
  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/admin">
        {() => (
          <AdminGate>
            <AdminDashboard />
          </AdminGate>
        )}
      </Route>
      <Route path="/crm">
        {() => (
          <AdminGate>
            <CRMDashboard />
          </AdminGate>
        )}
      </Route>
      <Route path="/crm-admin">
        {() => (
          <AdminGate>
            <CRMAdminDashboardNew />
          </AdminGate>
        )}
      </Route>
      <Route path="/crm-admin-dashboard">
        {() => (
          <AdminGate>
            <CRMAdminDashboardNew />
          </AdminGate>
        )}
      </Route>
      <Route path="/portal-cliente" component={ClientPortal} />
      <Route path="/servicios-a-domicilio" component={ServiciosADomicilio} />
      <Route path="/asesoria-arquitectonica-terreno" component={AsesoriaArquitectonicaTerreno} />
      {/* Regularización: página de venta estática (public/regularizacion-inmuebles.html) */}
      <Route path="/regularizacion-inmuebles">{() => irAPaginaEstatica("/regularizacion-inmuebles")}</Route>
      <Route path="/colaboradores" component={Colaboradores} />
      <Route path="/portal-cliente/login" component={PortalClienteLogin} />
      {/* La demo con datos ficticios se retiró: la presentación muestra el portal real */}
      <Route path="/portal-cliente/demo">{() => <Redirect to="/portal-cliente" />}</Route>
      <Route path="/portal-cliente/acceso" component={PortalClienteAcceso} />
      <Route path="/portal-cliente/mi-proyecto" component={PortalClienteMiProyecto} />
      <Route path="/portal-cliente/bienvenida" component={PortalClienteBienvenida} />
      <Route path="/oficina" component={Oficina} />
      <Route path="/oficina/acceso" component={OficinaAcceso} />
      <Route path="/recomendado/:code" component={Recomendado} />
      <Route path="/admin/portal">
        {() => (
          <AdminGate>
            <AdminPortal />
          </AdminGate>
        )}
      </Route>
      <Route path="/revisor-independiente-de-arquitectura" component={RevisorIndependienteDeArquitectura} />
      {/* Diseño: página de venta estática (public/diseno-arquitectura.html); la URL antigua redirige con 301 */}
      <Route path="/diseno-arquitectura">{() => irAPaginaEstatica("/diseno-arquitectura")}</Route>
      <Route path="/disenemos-tus-nuevos-espacios">{() => irAPaginaEstatica("/diseno-arquitectura")}</Route>
      {/* Fusión: página de venta estática (public/fusion-de-terrenos.html) */}
      <Route path="/fusion-de-terrenos">{() => irAPaginaEstatica("/fusion-de-terrenos")}</Route>
      <Route path="/fusion-terrenos-urbanos">{() => irAPaginaEstatica("/fusion-de-terrenos")}</Route>
      {/* Tasación: página de venta estática (public/tasacion-viviendas-urbanas.html) */}
      <Route path="/tasacion-viviendas-urbanas">{() => irAPaginaEstatica("/tasacion-viviendas-urbanas")}</Route>
      {/* Subdivisión: página de venta estática (public/diagnostico-subdivision.html) */}
      <Route path="/subdivision">{() => irAPaginaEstatica("/subdivision")}</Route>
      <Route path="/subdivision-terrenos-urbanos">{() => irAPaginaEstatica("/subdivision")}</Route>
      <Route path="/reacondicionamiento-termico-viviendas" component={ReacondicionamientoTermicoViviendas} />
      <Route path="/regularizacion-viviendas-la-florida" component={RegularizacionViviendasLaFlorida} />
      <Route path="/sistema-eifs" component={SistemaEIFS} />
      {/* Permiso y recepción final: página de venta estática (public/permiso-edificacion-recepcion-final.html) */}
      <Route path="/permiso-edificacion-recepcion-final">{() => irAPaginaEstatica("/permiso-edificacion-recepcion-final")}</Route>
      <Route path="/calculadora-costos" component={CalculadoraCostos} />
      <Route path="/calculadora-carga-de-ocupacion" component={CalculadoraCargaDeOcupacion} />
      <Route path="/revista" component={Revista} />
      <Route path="/aviso-legal" component={AvisoLegal} />
      <Route path="/politica-privacidad" component={PoliticaPrivacidad} />
      <Route path="/politica-cookies" component={PoliticaCookies} />
      <Route path="/gracias" component={Gracias} />
      <Route path="/contacto" component={Contacto} />
      <Route path="/obras-menores-empresas" component={ObrasMenoresEmpresas} />
      <Route path="/casos-de-exito" component={CasosDeExito} />
      <Route path="/antes-de-construir" component={AntesDeConstruir} />
      <Route path="/antes-de-construir/agenda" component={AntesDeConstruirAgenda} />
      <Route path="/formulario/colaboradores">
        {() => <FormularioServicio clave="colaboradores" />}
      </Route>
      <Route path="/formulario/asesoria-domicilio">
        {() => <FormularioServicio clave="asesoria-domicilio" />}
      </Route>
      <Route path="/formulario/diseno-arquitectura">
        {() => <FormularioServicio clave="diseno-arquitectura" />}
      </Route>
      <Route path="/formulario/regularizacion">
        {() => <FormularioServicio clave="regularizacion" />}
      </Route>
      <Route path="/formulario/revisor-independiente">
        {() => <FormularioServicio clave="revisor-independiente" />}
      </Route>
      <Route path="/formulario/contacto">
        {() => <Redirect to="/contacto" />}
      </Route>
      <Route path="/blog" component={Blog} />
      <Route path="/blog/:slug" component={BlogPost} />
      <Route path="/admin/blog/new">
        {() => (
          <AdminGate>
            <AdminBlogEditor />
          </AdminGate>
        )}
      </Route>
      <Route path="/admin/blog/:id/edit">
        {() => (
          <AdminGate>
            <AdminBlogEditor />
          </AdminGate>
        )}
      </Route>
      <Route path="/admin/blog">
        {() => (
          <AdminGate>
            <AdminBlog />
          </AdminGate>
        )}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <RouteMetadata />
        <Router />
        <FloatingContact />
        <CookieConsent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
