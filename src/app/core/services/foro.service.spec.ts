import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CATEGORIAS, comentarioAdmin, publicacion, publicacionAdmin } from '../../../testing/datos';
import { preparar } from '../../../testing/pantalla';
import { aPublicacion } from '../api/mapeadores';
import { DetallePublicacion, Rol } from '../models/modelos';
import { ForoService, ordenar, OrdenPublicaciones } from './foro.service';

describe('ordenar', () => {
  const lista = [
    publicacion({ idPublicacion: 1, fechaCreacion: '2026-11-01T10:00:00', cantidadComentarios: 5 }),
    publicacion({ idPublicacion: 2, fechaCreacion: '2026-11-03T10:00:00', cantidadComentarios: 0 }),
    publicacion({ idPublicacion: 3, fechaCreacion: '2026-11-02T10:00:00', cantidadComentarios: 9 }),
  ].map(aPublicacion);
  const ids = (orden: OrdenPublicaciones) => ordenar(lista, orden).map((p) => p.id);

  it('ordena por fecha o cantidad de comentarios sin alterar la lista original', () => {
    expect(ids('recientes')).toEqual([2, 3, 1]);
    expect(ids('antiguos')).toEqual([1, 3, 2]);
    expect(ids('comentados')).toEqual([3, 1, 2]);
    expect(lista.map((p) => p.id)).toEqual([1, 2, 3]);
  });
});

describe('ForoService.verTema', () => {
  const noExiste = { status: 404, statusText: 'Not Found' };
  let http: HttpTestingController;
  let detalle: DetallePublicacion | null | undefined;
  let alFallar: jasmine.Spy;

  function ver(id: number, rol?: Rol): void {
    http = preparar(rol);
    detalle = undefined;
    alFallar = jasmine.createSpy();
    TestBed.inject(ForoService).verTema(id).subscribe({ next: (d) => (detalle = d), error: alFallar });
  }

  function responderModeracion(): void {
    http.expectOne('/api/foro/categorias').flush(CATEGORIAS);
    http.expectOne('/api/publicaciones').flush([publicacionAdmin({ estado: 'BANEADO' })]);
    http.expectOne('/api/comentarios').flush([
      comentarioAdmin({ idComentario: 22, fechaCreacion: '2026-11-12T10:00:00' }),
      comentarioAdmin({ idComentario: 21, estado: 'BANEADO' }),
      comentarioAdmin({ idComentario: 23, idPublicacion: 99 }),
    ]);
  }

  it('un moderador ve el tema baneado con todos sus comentarios en orden', () => {
    ver(10, 'MODERADOR');
    responderModeracion();
    expect(detalle?.publicacion.estado).toBe('BANEADO');
    expect(detalle?.comentarios.map((c) => c.id)).toEqual([21, 22]);
  });

  it('devuelve null al moderador si el tema no existe', () => {
    ver(77, 'MODERADOR');
    responderModeracion();
    expect(detalle).toBeNull();
  });

  it('un visitante no ve un tema baneado', () => {
    ver(10);
    http.expectOne('/api/foro/publicaciones/10').flush(null, noExiste);
    expect(detalle).toBeNull();
  });

  it('el autor puede ver su propio tema baneado', () => {
    ver(10, 'USUARIO');
    http.expectOne('/api/foro/publicaciones/10').flush(null, noExiste);
    http.expectOne('/api/foro/mis-publicaciones').flush([publicacion({ estado: 'BANEADO' })]);
    expect(detalle?.publicacion.estado).toBe('BANEADO');
  });

  it('un usuario no ve el tema baneado de otra persona', () => {
    ver(10, 'USUARIO');
    http.expectOne('/api/foro/publicaciones/10').flush(null, noExiste);
    http.expectOne('/api/foro/mis-publicaciones').flush([]);
    expect(detalle).toBeNull();
  });

  it('propaga los errores distintos de 404', () => {
    ver(10);
    http.expectOne('/api/foro/publicaciones/10').flush(null, { status: 500, statusText: 'Error' });
    expect(alFallar).toHaveBeenCalled();
    expect(detalle).toBeUndefined();
  });
});
