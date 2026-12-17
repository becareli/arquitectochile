import { trackEvent } from "@/lib/analytics";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Building, DollarSign, Download, CheckCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import type { InsertCalculatorLead } from '@shared/schema';
import Navigation from "@/components/navigation";
import Footer from "@/components/footer";
import { useSEO } from "@/hooks/useSEO";

// Schema para captura de leads
const leadFormSchema = z.object({
  name: z.string().min(2, "Nombre debe tener al menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  phone: z.string().min(8, "Teléfono debe tener al menos 8 dígitos"),
  calle: z.string().min(3, "Ingresa el nombre de la calle"),
  numero: z.string().min(1, "Ingresa el número de la propiedad"),
  comuna: z.string().min(1, "Selecciona la comuna"),
  projectType: z.string().min(1, "Selecciona el tipo de proyecto"),
  budget: z.string().min(1, "Selecciona tu presupuesto"),
});

type LeadFormData = z.infer<typeof leadFormSchema>;

function CalculatorLeadForm({ onSubmit }: { onSubmit: (data: LeadFormData) => void }) {
  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      calle: "",
      numero: "",
      comuna: "",
      projectType: "",
      budget: "",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre Completo</FormLabel>
              <FormControl><Input placeholder="Tu nombre" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input placeholder="tu@email.com" type="email" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Teléfono</FormLabel>
              <FormControl><Input placeholder="+56 9 XXXX XXXX" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-3 pt-2">
          <h4 className="text-sm font-medium text-gray-900">Dirección del Proyecto</h4>
          <FormField
            control={form.control}
            name="calle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Calle</FormLabel>
                <FormControl><Input placeholder="Ej: Av. Providencia" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="numero"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número</FormLabel>
                  <FormControl><Input placeholder="1234" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comuna"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Comuna</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="las-condes">Las Condes</SelectItem>
                      <SelectItem value="providencia">Providencia</SelectItem>
                      <SelectItem value="vitacura">Vitacura</SelectItem>
                      <SelectItem value="santiago">Santiago</SelectItem>
                      <SelectItem value="nuñoa">Ñuñoa</SelectItem>
                      <SelectItem value="la-reina">La Reina</SelectItem>
                      <SelectItem value="lo-barnechea">Lo Barnechea</SelectItem>
                      <SelectItem value="la-florida">La Florida</SelectItem>
                      <SelectItem value="puente-alto">Puente Alto</SelectItem>
                      <SelectItem value="san-miguel">San Miguel</SelectItem>
                      <SelectItem value="maipú">Maipú</SelectItem>
                      <SelectItem value="peñalolén">Peñalolén</SelectItem>
                      <SelectItem value="macul">Macul</SelectItem>
                      <SelectItem value="san-joaquín">San Joaquín</SelectItem>
                      <SelectItem value="la-granja">La Granja</SelectItem>
                      <SelectItem value="otro">Otra</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
        <FormField
          control={form.control}
          name="projectType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo de Proyecto</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona tu proyecto" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="casa-nueva">Casa Nueva</SelectItem>
                  <SelectItem value="remodelacion">Remodelación</SelectItem>
                  <SelectItem value="ampliacion">Ampliación</SelectItem>
                  <SelectItem value="comercial">Proyecto Comercial</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="budget"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Presupuesto Estimado</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona tu rango" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="50-100m">$50M - $100M</SelectItem>
                  <SelectItem value="100-200m">$100M - $200M</SelectItem>
                  <SelectItem value="200-300m">$200M - $300M</SelectItem>
                  <SelectItem value="300m+">Más de $300M</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full">Obtener Cotización Personalizada</Button>
      </form>
    </Form>
  );
}

// Valores referenciales en UF por m², sin IVA. Revisar cada trimestre junto con la UF y la tabla MINVU.
const UF_REFERENCIA = 41566.06;
const UF_FECHA = "17 de diciembre de 2026";
const IVA = 0.19;
const TABLA_MINVU_C3 = 268231; // $/m², albañilería mediana, 4° trimestre 2026
const DERECHOS_OBRA_NUEVA = 0.015; // art. 130 LGUC

const NIVELES = {
  basico: { nombre: "Económico", uf: [19, 24] },
  medio: { nombre: "Medio", uf: [24, 32] },
  premium: { nombre: "Alto", uf: [40, 50] },
} as const;

type Nivel = keyof typeof NIVELES;
type Rango = [number, number];

interface CalculationResult {
  area: number;
  nivel: Nivel;
  total: Rango;
  obraConIva: Rango;
  porM2ConIva: Rango;
  construccion: Rango;
  iva: Rango;
  proyecto: Rango;
  derechos: number;
  imprevistos: Rango;
}

function calcular(area: number, nivel: Nivel): CalculationResult {
  const rango = (f: (extremo: 0 | 1) => number): Rango => [f(0), f(1)];
  const construccion = rango((i) => NIVELES[nivel].uf[i] * area * UF_REFERENCIA);
  const iva = rango((i) => construccion[i] * IVA);
  const obraConIva = rango((i) => construccion[i] + iva[i]);
  const proyecto = rango((i) => [1, 2.5][i] * area * UF_REFERENCIA);
  const derechos = area * TABLA_MINVU_C3 * DERECHOS_OBRA_NUEVA;
  const imprevistos = rango((i) => obraConIva[i] * [0.1, 0.15][i]);
  return {
    area,
    nivel,
    construccion,
    iva,
    obraConIva,
    porM2ConIva: rango((i) => obraConIva[i] / area),
    proyecto,
    derechos,
    imprevistos,
    total: rango((i) => obraConIva[i] + proyecto[i] + derechos + imprevistos[i]),
  };
}

// "$166,2 millones"; bajo un millón, pesos completos
function pesos(monto: number) {
  if (monto < 1_000_000) return `$${Math.round(monto).toLocaleString("es-CL")}`;
  return `$${(monto / 1_000_000).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: monto < 10_000_000 ? 2 : 1 })} millones`;
}

// "$166,2 a $221,6 millones"
function rangoPesos([desde, hasta]: Rango) {
  const inicio = desde >= 1_000_000 ? pesos(desde).replace(" millones", "") : pesos(desde);
  return `${inicio} a ${pesos(hasta)}`;
}

export default function CalculadoraCostos() {
  useSEO({
    title: "Calculadora de Costos de Construcción Chile | ArquitectoChile",
    description: "Calcula el costo estimado de tu proyecto de construcción o remodelación en Chile. Herramienta gratuita de presupuesto con arquitecto especialista.",
    path: "/calculadora-costos",
  });

  const [area, setArea] = useState<number>(0);
  const [finishLevel, setFinishLevel] = useState<Nivel | "">("");
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const { toast } = useToast();

  const submitLeadMutation = useMutation({
    mutationFn: async (leadData: InsertCalculatorLead) => {
      // Envía la solicitud al mismo cartero que el formulario de /contacto (api/contacto.js).
      const resumen = result
        ? `Calculó una casa de ${result.area} m², terminación ${NIVELES[result.nivel].nombre.toLowerCase()}: obra con IVA ${rangoPesos(result.obraConIva)}; cuenta total ${rangoPesos(result.total)}.`
        : '';
      const response = await fetch('/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origen: 'calculadora',
          tipo: leadData.projectType,
          direccion: `${leadData.calle} ${leadData.numero}`.trim(),
          comuna: leadData.comuna,
          presupuesto: leadData.budget,
          necesidad: `Pidió presupuesto detallado desde la calculadora de costos. ${resumen}`,
          nombre: leadData.name,
          correo: leadData.email,
          telefono: leadData.phone ?? '',
        }),
      });
      
      if (!response.ok) {
        throw new Error('Error al enviar la solicitud');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "¡Solicitud enviada!",
        description: "Te contactaremos pronto con tu presupuesto detallado",
      });
      trackEvent("generate_lead", { formulario: "calculadora" });
      setIsSubmitted(true);
      setShowLeadForm(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Hubo un problema al enviar tu solicitud. Inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  });

  const calculateCost = () => {
    if (!(area > 0) || !finishLevel) return;
    setResult(calcular(area, finishLevel));

    // Mostrar formulario de leads después del cálculo
    setTimeout(() => setShowLeadForm(true), 1500);
  };

  const onSubmitLead = async (data: LeadFormData) => {
    const leadSubmission: InsertCalculatorLead = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      calle: data.calle,
      numero: data.numero,
      comuna: data.comuna,
      projectType: data.projectType,
      budget: data.budget,
      source: 'calculadora-costos',
    };

    submitLeadMutation.mutate(leadSubmission);
  };

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary/10 rounded-full">
              <Calculator className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Calculadora de Costos de Construcción
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Estima cuánto cuesta construir tu casa nueva, con IVA y con los gastos que casi nadie suma. 
            Basado en +20 años de experiencia en el mercado chileno.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 [&>*]:min-w-0">
          {/* Formulario de Cálculo */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-primary" />
                Datos del Proyecto
              </CardTitle>
              <CardDescription>
                Ingresa los detalles de tu proyecto para obtener una estimación personalizada
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="area">Superficie de la casa (m²)</Label>
                <Input
                  id="area"
                  type="number"
                  placeholder="Ej: 120"
                  value={area || ""}
                  onChange={(e) => setArea(Number(e.target.value))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="finishLevel">Nivel de Terminaciones</Label>
                <Select value={finishLevel} onValueChange={(v) => setFinishLevel(v as Nivel)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecciona el nivel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basico">Económico (19 a 24 UF/m² + IVA)</SelectItem>
                    <SelectItem value="medio">Medio (24 a 32 UF/m² + IVA)</SelectItem>
                    <SelectItem value="premium">Alto (40 a 50 UF/m² + IVA)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={calculateCost} 
                className="w-full"
                disabled={!(area > 0) || !finishLevel}
              >
                <Calculator className="mr-2 h-4 w-4" />
                Calcular Costos
              </Button>
            </CardContent>
          </Card>

          {/* Resultados */}
          <Card className={result ? "border-primary" : ""}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Estimación de Costos
              </CardTitle>
              <CardDescription>
                Desglose detallado de los costos estimados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {result ? (
                <div className="space-y-6">
                  <div className="text-center p-6 bg-primary/5 rounded-lg">
                    <div className="text-sm text-gray-600 mb-1">Construir {result.area} m², con IVA</div>
                    <div className="text-2xl font-bold text-primary mb-2">
                      {rangoPesos(result.obraConIva)}
                    </div>
                    <div className="text-sm text-gray-600">
                      {rangoPesos(result.porM2ConIva)} por m²
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">La cuenta completa:</h4>
                    {[
                      ["Construcción, sin IVA", rangoPesos(result.construccion)],
                      ["IVA (19%)", rangoPesos(result.iva)],
                      ["Proyecto de arquitectura (1 a 2,5 UF/m²)", rangoPesos(result.proyecto)],
                      ["Derechos municipales (1,5% sobre tabla MINVU, clase C3)", pesos(result.derechos)],
                      ["Imprevistos (10% a 15%)", rangoPesos(result.imprevistos)],
                    ].map(([item, monto]) => (
                      <div key={item} className="flex justify-between gap-4 py-2 border-b text-sm">
                        <span className="text-gray-600">{item}</span>
                        <span className="font-medium text-right">{monto}</span>
                      </div>
                    ))}
                    <div className="flex justify-between gap-4 py-3 font-bold border-t-2">
                      <span>Total estimado</span>
                      <span className="text-primary text-right">{rangoPesos(result.total)}</span>
                    </div>
                  </div>

                  <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                    <p className="text-sm text-[#0f172a]">
                      <strong>Nota:</strong> Rangos de referencia para casa nueva en la zona central, con UF de
                      ${UF_REFERENCIA.toLocaleString("es-CL")} ({UF_FECHA}). No incluye terreno, cálculo estructural y otras
                      especialidades, conexiones, cierros ni muebles. El valor real depende de tu terreno y de tu proyecto.
                    </p>
                  </div>

                  <div className="mt-6 p-6 bg-gradient-to-r from-primary/5 to-orange-50 rounded-lg border border-primary/20">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">
                      ¿Quieres una cotización exacta y personalizada?
                    </h4>
                    <p className="text-gray-600 mb-4">
                      Obtén un presupuesto detallado y una consulta gratuita con nuestros arquitectos expertos.
                    </p>
                    <Button 
                      onClick={() => setShowLeadForm(true)}
                      className="w-full h-auto min-h-11 whitespace-normal bg-primary hover:bg-primary/90"
                      size="lg"
                    >
                      Obtener Presupuesto Detallado Gratis
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Calculator className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Completa los datos del proyecto para ver la estimación</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="mt-12 text-center">
          <Card className="bg-gradient-to-r from-primary/5 to-orange-50 border-primary/20">
            <CardContent className="py-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                ¿Quieres una cotización exacta y personalizada?
              </h3>
              <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                Nuestros arquitectos pueden brindarte una evaluación precisa considerando 
                tu ubicación, preferencias específicas y condiciones del terreno.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" className="bg-primary hover:bg-primary/90">
                  Solicitar Cotización Gratuita
                </Button>
                <Button variant="outline" size="lg">
                  <Download className="mr-2 h-4 w-4" />
                  Descargar Guía de Construcción
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lead Capture Modal */}
        {showLeadForm && (
          <Dialog open={showLeadForm} onOpenChange={setShowLeadForm}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>¡Excelente! Tu estimación está lista</DialogTitle>
                <DialogDescription>
                  Para enviarte el reporte detallado y brindarte asesoría personalizada,
                  necesitamos algunos datos de contacto.
                </DialogDescription>
              </DialogHeader>
              {isSubmitted ? (
                <div className="text-center py-6">
                  <CheckCircle className="h-16 w-16 text-[#f97316] mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">¡Gracias!</h3>
                  <p className="text-gray-600">
                    Hemos recibido tu información. Te contactaremos pronto con tu cotización personalizada.
                  </p>
                </div>
              ) : (
                <CalculatorLeadForm onSubmit={onSubmitLead} />
              )}
            </DialogContent>
          </Dialog>
        )}
        </div>
      </div>
      <Footer />
    </div>
  );
}