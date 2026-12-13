"""LA VENTANILLA HTTP: un endpoint por funcionalidad, sin lógica de negocio.

Arranque (siempre desde la raíz del repositorio):
    uvicorn servicio.main:app --reload
Documentación: http://127.0.0.1:8000/docs
"""
import hmac
import os
from typing import Literal

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

from servicio import pdf_presupuesto_revisor, presupuesto_revisor

from servicio import config, logica, respaldo
from servicio.errores import registrar
from servicio.esquemas import (
    Borrador, Consulta, Decision, ErrorRespuesta, Precalificacion, ResultadoDecision,
    ResultadoPrecalificacion,
)

app = FastAPI(
    title="Copiloto de pre-revisión de ArquitectoChile",
    version="0.1.0",
    description=(
        "Responde consultas sobre edificios de uso público e informe favorable del Revisor "
        "Independiente, con la norma citada. Nada llega al cliente sin la aprobación del arquitecto."
    ),
)


@app.middleware("http")
async def exigir_clave(request: Request, call_next):
    """En el VPS todo, salvo /salud, exige la cabecera X-API-Key (la guarda n8n como credencial).
    Si COPILOTO_API_KEY no está definida, el servicio queda cerrado (falla segura)."""
    if request.url.path == "/salud":
        return await call_next(request)
    esperada = os.environ.get("COPILOTO_API_KEY", "")
    recibida = request.headers.get("x-api-key", "")
    if not esperada or not hmac.compare_digest(esperada, recibida):
        return JSONResponse(status_code=401, content={"detalle": "Falta la clave de acceso o no es válida."})
    return await call_next(request)


registrar(app)  # un único formato de error para 404, 405, 422, 503 y 500 (ver servicio/errores.py)

# Errores que el servicio puede devolver; cada endpoint declara solo los que le corresponden.
ERRORES = {
    404: {"model": ErrorRespuesta, "description": "El recurso no existe."},
    422: {"model": ErrorRespuesta, "description": "Entrada inválida."},
    503: {"model": ErrorRespuesta, "description": "El modelo o el índice no pudieron responder ahora."},
}


@app.get("/salud", tags=["sistema"], summary="Comprobar el servicio",
         responses={503: {"description": "No hay un modelo disponible: el estado es error y el cuerpo dice el motivo."}})
def salud():
    """Dice si el servicio vive y QUE modelo atiende (simulado, respaldo o real), sin revelar jamas la clave.

    Si el modelo pedido no esta disponible y no se permitio el respaldo responde 503: asi el control de
    salud de Docker marca el contenedor como no sano y nadie ejecuta creyendo que hay un modelo."""
    datos = {"entorno": config.entorno(), "modelo": config.estado_modelo()}
    try:
        activo = respaldo.elegir_modelo().nombre
    except respaldo.ModeloNoDisponible as error:
        return JSONResponse({"estado": "error", "modelo_activo": "ninguno", "motivo": str(error), **datos},
                            status_code=503)
    return {"estado": "ok", "modelo_activo": activo, **datos}


@app.post("/consultas", response_model=Borrador, tags=["consultas"], summary="Consultar la norma",
          responses={422: ERRORES[422], 503: ERRORES[503]})
def consultar(consulta: Consulta):
    """Devuelve un borrador con la norma citada y su estado de verificación.

    Si no hay cita válida o el contexto no es confiable, la consulta se deriva al
    arquitecto y no se genera borrador. Con el modelo simulado no se deriva por falta de
    cobertura: una pregunta fuera de tema recibe igual un borrador con una cita (LIM-01).
    """
    return logica.responder(consulta.pregunta)


@app.post("/precalificaciones", response_model=ResultadoPrecalificacion, tags=["precalificaciones"],
          summary="Calcular carga de ocupación y uso público",
          responses={422: ERRORES[422]})
def precalificar(precalificacion: Precalificacion):
    """Calcula en Python, con la tabla del Art. 4.2.4 de la OGUC, la carga de ocupación,
    si el proyecto es edificio de uso público y si el informe favorable es obligatorio."""
    return logica.precalificar(precalificacion.sectores)


@app.post("/aprobaciones", response_model=ResultadoDecision, tags=["aprobaciones"],
          summary="Aprobar o rechazar un borrador",
          responses={404: ERRORES[404], 422: ERRORES[422]})
def decidir(decision: Decision):
    """Registra la decisión del arquitecto sobre un borrador pendiente. Solo un borrador
    aprobado queda en bandeja_salida/ listo para enviar al cliente. Un folio ya resuelto
    responde 404, igual que uno que no existe."""
    return logica.decidir(decision.trace_id, decision.decision)


class SolicitudPresupuesto(BaseModel):
    superficie_m2: float = Field(gt=0, le=200_000, description="Superficie total del proyecto a revisar, en m².")
    destino: Literal["comercio", "oficinas", "educacion", "salud", "hogares", "otro"] = "otro"
    enredado: bool = Field(False, description="Ampliaciones o permisos anteriores, o regularización.")
    tramite: Literal["permiso", "recepcion"] = "permiso"
    reviso_permiso: bool = Field(False, description="Solo recepción: si Patricio revisó el permiso.")


@app.post("/presupuestos-revisor", tags=["presupuestos"], summary="Presupuesto del revisor independiente",
          responses={422: ERRORES[422]})
def presupuestar(solicitud: SolicitudPresupuesto):
    """Calcula el presupuesto con la tarifa de la oficina. Es un borrador: Patricio lo aprueba o ajusta."""
    return presupuesto_revisor.calcular(**solicitud.model_dump())


class LineaDesglose(BaseModel):
    concepto: str = Field(max_length=120)
    monto: float


class DatosPdfPresupuesto(BaseModel):
    folio: str = Field(max_length=40)
    codigo: str = Field(max_length=40, description="Código de verificación que va en el QR.")
    fecha: str | None = Field(None, description="Fecha de emisión (AAAA-MM-DD). Por defecto, hoy.")
    validez_dias: int = Field(15, ge=1, le=90)
    nombre: str = Field("", max_length=120)
    proyecto: str = Field("", max_length=160)
    direccion: str = Field("", max_length=160)
    comuna: str = Field("", max_length=80)
    destino: str = Field("", max_length=80)
    superficie_m2: float | None = None
    tramite: str = Field("Permiso de edificación", max_length=80)
    total: float = Field(gt=0)
    inicial: int | None = None
    desglose: list[LineaDesglose] = []
    nota: str = Field("", max_length=600)
    ajustado: bool = False


@app.post("/presupuestos-revisor/pdf", tags=["presupuestos"], summary="Presupuesto formal en PDF",
          response_class=Response, responses={200: {"content": {"application/pdf": {}}}, 422: ERRORES[422]})
def presupuesto_pdf(datos: DatosPdfPresupuesto):
    """Genera el presupuesto en PDF (una página, con firma y QR de verificación) para adjuntarlo al correo."""
    pdf = pdf_presupuesto_revisor.generar(datos.model_dump())
    nombre = f"Presupuesto {datos.folio} ArquitectoChile.pdf"
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{nombre}"'})
