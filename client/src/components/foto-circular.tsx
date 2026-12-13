import fotoRecorte from "@assets/patricio-recorte.webp";

// Foto de Patricio sobre un círculo naranjo, con la cabeza sobresaliendo por arriba.
export default function FotoCircular({ className = "max-w-[280px]" }: { className?: string }) {
  return (
    <div className={`mx-auto mt-16 w-full ${className}`}>
      <div className="relative aspect-square">
        <div className="absolute inset-x-0 bottom-0 aspect-square rounded-full bg-[#f97316]" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-[150%] overflow-hidden rounded-b-full">
          <img
            src={fotoRecorte}
            alt="Patricio Becar Elissegaray, revisor independiente de arquitectura"
            className="absolute bottom-0 left-1/2 w-[132%] max-w-none -translate-x-1/2"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
