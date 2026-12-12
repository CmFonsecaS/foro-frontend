import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CATEGORIAS } from '../../../testing/datos';
import { preparar } from '../../../testing/pantalla';
import { CategoriaService } from './categoria.service';

describe('CategoriaService', () => {
  let http: HttpTestingController;
  let servicio: CategoriaService;

  beforeEach(() => {
    http = preparar('ADMIN');
    servicio = TestBed.inject(CategoriaService);
    servicio.cargar().subscribe();
    http.expectOne('/api/foro/categorias').flush(CATEGORIAS);
  });

  afterEach(() => http.verify());

  it('busca por id y detecta nombres repetidos', () => {
    expect(servicio.buscarPorId(2)?.nombre).toBe('Programación');
    expect(servicio.existeNombre(' programación ')).toBeTrue();
    expect(servicio.existeNombre('programación', 2)).toBeFalse();
  });

  it('crea una categoría sin espacios sobrantes y vuelve a cargar la lista', () => {
    servicio.crear({ nombre: ' Viajes ', descripcion: ' Destinos y consejos ' }).subscribe();
    const alta = http.expectOne({ method: 'POST', url: '/api/categorias' });
    expect(alta.request.body).toEqual({ nombre: 'Viajes', descripcion: 'Destinos y consejos' });
    const creada = { idCategoria: 4, nombre: 'Viajes', descripcion: 'Destinos y consejos' };
    alta.flush(creada);
    http.expectOne('/api/foro/categorias').flush([...CATEGORIAS, creada]);
    expect(servicio.categorias().length).toBe(4);
  });

  it('elimina la categoría de la lista', () => {
    servicio.eliminar(3).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/categorias/3' }).flush(null);
    expect(servicio.categorias().map((c) => c.id)).toEqual([1, 2]);
  });
});
