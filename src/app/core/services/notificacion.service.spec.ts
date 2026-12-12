import { HttpErrorResponse } from '@angular/common/http';

import { NotificacionService } from './notificacion.service';

describe('NotificacionService', () => {
  let servicio: NotificacionService;

  beforeEach(() => {
    jasmine.clock().install();
    servicio = new NotificacionService();
  });

  afterEach(() => jasmine.clock().uninstall());

  it('muestra cada tipo de mensaje y lo retira tras unos segundos', () => {
    servicio.exito('a');
    servicio.error('b');
    servicio.aviso('c');
    servicio.info('d');
    expect(servicio.notificaciones().map((n) => n.tipo)).toEqual(['success', 'danger', 'warning', 'info']);

    jasmine.clock().tick(4000);
    expect(servicio.notificaciones().map((n) => n.tipo)).toEqual(['info']);
    jasmine.clock().tick(1000);
    expect(servicio.notificaciones()).toEqual([]);
  });

  it('no repite el aviso del 401, que ya entrega el interceptor', () => {
    servicio.errorApi(new HttpErrorResponse({ status: 401 }));
    expect(servicio.notificaciones()).toEqual([]);
    servicio.errorApi(new HttpErrorResponse({ status: 409, error: { message: 'Duplicado' } }));
    expect(servicio.notificaciones()[0].mensaje).toBe('Duplicado');
  });
});
