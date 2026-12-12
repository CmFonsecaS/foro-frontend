import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

import { mensajeDeError } from '../api/errores';

export type TipoNotificacion = 'success' | 'danger' | 'warning' | 'info';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
}

/**
 * Servicio Singleton de notificaciones (toasts de Bootstrap).
 */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private contador = 0;
  readonly notificaciones = signal<Notificacion[]>([]);

  exito(mensaje: string, titulo = 'Listo'): void {
    this.mostrar('success', titulo, mensaje);
  }

  error(mensaje: string, titulo = 'Error'): void {
    this.mostrar('danger', titulo, mensaje);
  }

  /** Muestra el error de una solicitud HTTP. El 401 ya lo informa el interceptor. */
  errorApi(error: unknown): void {
    if (!(error instanceof HttpErrorResponse && error.status === 401)) {
      this.error(mensajeDeError(error));
    }
  }

  aviso(mensaje: string, titulo = 'Atención'): void {
    this.mostrar('warning', titulo, mensaje);
  }

  info(mensaje: string, titulo = 'Información', duracion = 5000): void {
    this.mostrar('info', titulo, mensaje, duracion);
  }

  cerrar(id: number): void {
    this.notificaciones.update((lista) => lista.filter((n) => n.id !== id));
  }

  private mostrar(tipo: TipoNotificacion, titulo: string, mensaje: string, duracion = 4000): void {
    const id = ++this.contador;
    this.notificaciones.update((lista) => [...lista, { id, tipo, titulo, mensaje }]);
    setTimeout(() => this.cerrar(id), duracion);
  }
}
