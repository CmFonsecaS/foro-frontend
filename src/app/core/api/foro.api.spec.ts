import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { publicacion } from '../../../testing/datos';
import { preparar } from '../../../testing/pantalla';
import { ForoApi } from './foro.api';

describe('ForoApi', () => {
  let http: HttpTestingController;
  let api: ForoApi;

  beforeEach(() => {
    http = preparar();
    api = TestBed.inject(ForoApi);
  });

  it('busca sin parámetros cuando no hay filtros', () => {
    let total = 0;
    api.buscar().subscribe((lista) => (total = lista.length));
    http.expectOne('/api/foro/publicaciones').flush([publicacion()]);
    expect(total).toBe(1);
  });

  it('envía el texto sin espacios sobrantes y la categoría', () => {
    api.buscar('  java ', 2).subscribe();
    const { params } = http.expectOne((r) => r.url === '/api/foro/publicaciones').request;
    expect(params.get('q')).toBe('java');
    expect(params.get('idCategoria')).toBe('2');
  });
});
