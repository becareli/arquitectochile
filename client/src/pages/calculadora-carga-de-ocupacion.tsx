import { useLocation } from "wouter";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import "@fontsource/caveat/700.css";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Footer from "@/components/footer";
import Navigation from "@/components/navigation";
import FotoCircular from "@/components/foto-circular";
import UsoPublicoCalculator from "@/components/calculators/uso-publico-calculator";
import { useSEO } from "@/hooks/useSEO";
import muestraInforme from "@assets/muestra-informe-carga.webp";
import comoSeUsa from "@assets/como-se-usa-calculadora.webp";

const beneficios = [
  "Resultado inmediato, con la tabla oficial del art. 4.2.4 de la OGUC",
  "Separa la vivienda del equipamiento, como exige el art. 1.1.2",
  "Informe PDF con su nombre, la tabla de cálculo y los artículos",
  "Listo para reenviar a su mandante",
];

const pasos = [
  "Elija el destino de su proyecto.",
  "Ingrese la superficie existente o de ampliación.",
  "Agregue todos los destinos de su proyecto.",
  "Calcule la carga de ocupación total y obtenga su informe PDF.",
];

const preguntas = [
  {
    question: "¿Qué es la carga de ocupación?",
    answer:
      "Es el número de personas que la OGUC asume que puede ocupar un edificio. Se calcula dividiendo la superficie de cada recinto por los m² por persona que fija la tabla del art. 4.2.4 para su destino, y sumando los resultados.",
  },
  {
    question: "¿Cuándo un edificio es de uso público?",
    answer:
      "Según el art. 1.1.2 de la OGUC, es el edificio con destino de equipamiento cuya carga de ocupación total supera las 100 personas. Con exactamente 100 personas no lo es.",
  },
  {
    question: "¿Por qué la vivienda no cuenta?",
    answer:
      "Porque la definición de edificio de uso público se refiere al destino equipamiento. En un edificio mixto se suma la carga de los recintos de equipamiento (comercio, oficinas, salud, educación, etc.); la carga de las viviendas no entra en ese umbral.",
  },
  {
    question: "Si es de uso público, ¿qué cambia?",
    answer:
      "El permiso de edificación requiere el informe favorable de un revisor independiente de arquitectura (LGUC art. 116 bis). Ese informe además reduce en 30 % los derechos municipales y acorta el plazo de la DOM de 25 a 15 días hábiles (LGUC art. 118).",
  },
  {
    question: "¿El resultado es definitivo?",
    answer:
      "Es referencial. La carga definitiva depende del proyecto, de la superficie útil de cada recinto y del criterio de la DOM. Para un resultado firme, envíe su expediente a revisión.",
  },
  {
    question: "¿Tiene costo?",
    answer: "No. La calculadora es gratuita y el informe PDF también. Solo le pedimos su correo para enviarle el informe.",
  },
];

export default function CalculadoraCargaDeOcupacion() {
  const [, setLocation] = useLocation();

  useSEO({
    title: "Calculadora de carga de ocupación y edificio de uso público (OGUC 4.2.4)",
    description:
      "Calcule gratis la carga de ocupación de su proyecto con la tabla del art. 4.2.4 de la OGUC y sepa si es edificio de uso público. Reciba un informe PDF.",
    path: "/calculadora-carga-de-ocupacion",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Calculadora de carga de ocupación y edificio de uso público",
        url: "https://arquitectochile.com/calculadora-carga-de-ocupacion",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "CLP" },
        creator: { "@type": "Person", name: "Patricio Becar Elissegaray" },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: preguntas.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  });

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <Navigation />
      <style>{`.mano{font-family:'Caveat',cursive;}`}</style>

      <main>
        <section
          id="calculadora"
          className="bg-[#1D2530] py-14 text-white sm:py-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="mb-4 inline-flex rounded-full bg-[#f97316] px-4 py-1.5 text-sm font-bold text-[#1D2530]">
                  Calculadora gratuita + informe PDF
                </p>
                <h1 className="mb-5 text-3xl font-bold leading-tight text-white sm:text-5xl">
                  Calculadora de carga de ocupación: ¿su proyecto es edificio de uso público?
                </h1>
                <p className="mb-8 text-lg leading-relaxed text-slate-200 sm:text-xl">
                  Calcule la carga de ocupación con la tabla del art. 4.2.4 de la OGUC y sepa al instante si su proyecto supera las 100 personas de equipamiento. Llévese el resultado en un informe PDF con su nombre.
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {beneficios.map((b) => (
                    <li key={b} className="flex items-start gap-3 rounded-lg bg-white/10 p-3 text-base font-semibold text-white">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <figure className="mx-auto hidden w-full max-w-[300px] lg:block">
                <img
                  src={muestraInforme}
                  alt="Ejemplo del informe PDF de carga de ocupación que recibe al usar la calculadora"
                  className="w-full rotate-2 rounded-md border-4 border-white shadow-2xl"
                />
                <figcaption className="mano mt-4 text-center text-2xl text-[#FF6B5E]">Así es el informe que recibe</figcaption>
              </figure>
            </div>

            <div className="mt-14">
              <h2 className="mano mb-4 text-center text-4xl text-[#FF6B5E]">Cómo se usa, en 4 pasos</h2>
              <img
                src={comoSeUsa}
                alt="Cómo se usa la calculadora: 1 elija el destino, 2 ingrese la superficie, 3 agregue todos los destinos, 4 calcule la carga de ocupación total y obtenga su informe PDF"
                className="mx-auto hidden w-full max-w-5xl md:block"
              />
              <ol className="mano grid gap-3 text-2xl text-[#FF6B5E] md:hidden">
                {pasos.map((p, i) => (
                  <li key={p} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#FF5A4F] font-bold">
                      {i + 1}
                    </span>
                    {p}
                  </li>
                ))}
              </ol>
            </div>

            <p className="mano mt-10 text-center text-4xl text-[#FF6B5E]">Ahora pruébela usted ↓</p>
            <div className="mt-4 text-slate-800">
              <UsoPublicoCalculator onContact={() => setLocation("/formulario/revisor-independiente")} />
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr] lg:px-8">
            <FotoCircular className="max-w-[260px]" />
            <div>
              <h2 className="mb-5 text-3xl font-bold leading-tight text-[#0f172a] sm:text-4xl">
                ¿Su proyecto necesita el informe favorable? Lo reviso yo.
              </h2>
              <p className="mb-5 text-lg leading-relaxed text-slate-700">
                Soy Patricio Becar Elissegaray, arquitecto de la Universidad de Chile y revisor independiente de arquitectura inscrito en el MINVU (Rol 237-13). Fui revisor en las Direcciones de Obras de La Florida, Santiago y Peñalolén, y reviso expedientes de todo Chile.
              </p>
              <ul className="mb-7 space-y-3 text-lg text-slate-700">
                {[
                  "Cada observación con su norma: OGUC, LGUC, PRC y circulares DDU",
                  "Observaciones de una sola vez, sin goteo",
                  "Informe favorable en el formato oficial MINVU",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-3">
                    <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href="/revisor-independiente-de-arquitectura"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#f97316] px-6 text-base font-bold text-white transition hover:bg-orange-600"
                >
                  Conozca la revisión <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/formulario/revisor-independiente"
                  className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-[#0f172a] px-6 text-base font-bold text-[#0f172a] transition hover:bg-slate-50"
                >
                  Pedir presupuesto
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="mb-8 text-3xl font-bold leading-tight text-[#0f172a] sm:text-4xl">
              Preguntas frecuentes sobre la carga de ocupación
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {preguntas.map(({ question, answer }, index) => (
                <AccordionItem key={question} value={`faq-${index}`}>
                  <AccordionTrigger>
                    <h3 className="text-left text-base font-semibold">{question}</h3>
                  </AccordionTrigger>
                  <AccordionContent className="text-base leading-relaxed text-slate-700">{answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
