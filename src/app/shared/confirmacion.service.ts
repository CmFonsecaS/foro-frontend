import { Injectable, signal } from '@angular/core';

export interface SolicitudConfirmacion {
  titulo: string;
  mensaje: string;
  textoAceptar: string;
  claseAceptar: string;
  resolver: (aceptado: boolean) => void;
}

/**
 * Servicio Singleton que abre el modal de confirmación y devuelve una promesa.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  readonly solicitud = signal<SolicitudConfirmacion | null>(null);

  confirmar(opciones: {
    titulo: string;
    mensaje: string;
    textoAceptar?: string;
    claseAceptar?: string;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      this.solicitud.set({
        titulo: opciones.titulo,
        mensaje: opciones.mensaje,
        textoAceptar: opciones.textoAceptar ?? 'Confirmar',
        claseAceptar: opciones.claseAceptar ?? 'btn-danger',
        resolver: (aceptado) => {
          this.solicitud.set(null);
          resolve(aceptado);
        },
      });
    });
  }
}
