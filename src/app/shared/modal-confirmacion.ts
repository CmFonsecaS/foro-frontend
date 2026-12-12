import { Component, inject } from '@angular/core';

import { ConfirmacionService } from './confirmacion.service';

@Component({
  selector: 'app-modal-confirmacion',
  template: `
    @if (servicio.solicitud(); as s) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (keydown.escape)="s.resolver(false)">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content shadow">
            <div class="modal-header">
              <h2 class="modal-title fs-5">{{ s.titulo }}</h2>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="s.resolver(false)"></button>
            </div>
            <div class="modal-body"><p class="mb-0">{{ s.mensaje }}</p></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="s.resolver(false)">Cancelar</button>
              <button type="button" class="btn" [class]="s.claseAceptar" (click)="s.resolver(true)">{{ s.textoAceptar }}</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalConfirmacion {
  protected readonly servicio = inject(ConfirmacionService);
}
