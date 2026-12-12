import { Component } from '@angular/core';

/** Indicador mostrado mientras se espera la respuesta de un microservicio. */
@Component({
  selector: 'app-cargando',
  template: `
    <div class="text-center py-5">
      <div class="spinner-border texto-primario" role="status"><span class="visually-hidden">Cargando...</span></div>
    </div>
  `,
})
export class Cargando {}
