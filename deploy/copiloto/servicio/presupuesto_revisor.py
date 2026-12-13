"""Tarifa del revisor independiente de arquitectura (Patricio Becar, MINVU 237-13).

Los precios viven en Python, nunca en el modelo: el cálculo es determinista y Patricio
siempre puede ajustar el monto antes de enviarlo (aprobar, ajustar o rechazar en Gmail).
"""
from math import ceil

BASE = 950_000                 # permiso hasta 500 m2, más boleta de honorarios
TRAMO_M2 = 500
POR_TRAMO = 150_000            # por cada 500 m2 adicionales
LIMITE_M2 = 2_500              # sobre esto no se cotiza solo: revisión manual
RECARGO_ENREDADO = 0.20        # ampliaciones o permisos anteriores, regularización
RECARGO_DESTINO = 0.20         # educación, salud u hogares
DESTINOS_CON_RECARGO = {"educacion", "salud", "hogares"}
RECEPCION_SI_REVISO = 0.60     # recepción final si Patricio revisó el permiso
INICIAL_MINIMO = 500_000


def redondear(monto: float) -> int:
    """Redondea a miles hacia arriba, como en los presupuestos de la oficina."""
    return int(ceil(monto / 1000.0) * 1000)


def calcular(superficie_m2: float, destino: str = "otro", enredado: bool = False,
             tramite: str = "permiso", reviso_permiso: bool = False) -> dict:
    if superficie_m2 <= 0:
        raise ValueError("La superficie debe ser mayor que cero.")
    destino = (destino or "otro").lower()
    desglose = [{"concepto": "Revisión base (hasta 500 m²)", "monto": BASE}]
    tramos = max(0, ceil((superficie_m2 - TRAMO_M2) / TRAMO_M2)) if superficie_m2 > TRAMO_M2 else 0
    if tramos:
        desglose.append({"concepto": f"Superficie: {tramos} tramo(s) de 500 m² adicionales", "monto": tramos * POR_TRAMO})
    subtotal = BASE + tramos * POR_TRAMO
    if enredado:
        extra = subtotal * RECARGO_ENREDADO
        desglose.append({"concepto": "Expediente con ampliaciones, permisos anteriores o regularización (+20 %)", "monto": redondear(extra)})
        subtotal += extra
    if destino in DESTINOS_CON_RECARGO:
        extra = subtotal * RECARGO_DESTINO
        desglose.append({"concepto": f"Destino {destino} (+20 %)", "monto": redondear(extra)})
        subtotal += extra
    if tramite == "recepcion":
        factor = RECEPCION_SI_REVISO if reviso_permiso else 1.0
        if factor < 1:
            desglose.append({"concepto": "Recepción final de un permiso que revisé (60 %)", "monto": -redondear(subtotal * (1 - factor))})
        subtotal *= factor
    total = redondear(subtotal)
    inicial = max(INICIAL_MINIMO, redondear(total / 2)) if total > INICIAL_MINIMO else total
    return {
        "total": total,
        "pago_inicial": inicial,
        "saldo_contra_informe": total - inicial,
        "desglose": desglose,
        "revision_manual": superficie_m2 > LIMITE_M2,
        "motivo_revision_manual": "Supera 2.500 m²: requiere categoría superior u otro revisor." if superficie_m2 > LIMITE_M2 else "",
        "notas": [
            "Valores más boleta de honorarios.",
            "No incluye courier ni gestión municipal.",
            "Incluye checklist de revisión, observaciones de una sola vez (sin goteo) y una reunión si es necesaria.",
        ],
    }
