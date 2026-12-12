import { HttpErrorResponse } from '@angular/common/http';

/** Convierte un error HTTP en un mensaje claro para el usuario. */
export function mensajeDeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado.';
  }
  const cuerpo = error.error as { message?: unknown; errors?: Record<string, string> } | null;
  if (cuerpo?.errors) {
    return Object.values(cuerpo.errors).join('. ');
  }
  // status 0: el propio navegador no pudo conectar (el cuerpo trae un mensaje técnico)
  if (error.status !== 0 && typeof cuerpo?.message === 'string') {
    return cuerpo.message;
  }
  if (error.status === 403) {
    return 'No tienes permisos para realizar esta acción.';
  }
  // Sin cuerpo JSON: el microservicio está detenido o no responde
  return 'No se pudo conectar con el servidor. Inténtalo nuevamente en unos minutos.';
}
