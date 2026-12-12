import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Categoria, DatosCategoria, EstadoContenido } from '../models/modelos';
import { CategoriaDto, ComentarioAdminDto, PublicacionAdminDto } from './dto';
import { aCategoria } from './mapeadores';

const accion = (estado: EstadoContenido) => (estado === 'BANEADO' ? 'banear' : 'reactivar');

/** Cliente HTTP de administracion-service (puerto 8082): moderación y CRUD de categorías. */
@Injectable({ providedIn: 'root' })
export class AdministracionApi {
  private readonly http = inject(HttpClient);

  publicaciones(): Observable<PublicacionAdminDto[]> {
    return this.http.get<PublicacionAdminDto[]>('/api/publicaciones');
  }

  comentarios(): Observable<ComentarioAdminDto[]> {
    return this.http.get<ComentarioAdminDto[]>('/api/comentarios');
  }

  moderarPublicacion(id: number, estado: EstadoContenido): Observable<PublicacionAdminDto> {
    return this.http.patch<PublicacionAdminDto>(`/api/publicaciones/${id}/${accion(estado)}`, null);
  }

  moderarComentario(id: number, estado: EstadoContenido): Observable<ComentarioAdminDto> {
    return this.http.patch<ComentarioAdminDto>(`/api/comentarios/${id}/${accion(estado)}`, null);
  }

  crearCategoria(datos: DatosCategoria): Observable<Categoria> {
    return this.http.post<CategoriaDto>('/api/categorias', datos).pipe(map(aCategoria));
  }

  actualizarCategoria(id: number, datos: DatosCategoria): Observable<Categoria> {
    return this.http.put<CategoriaDto>(`/api/categorias/${id}`, datos).pipe(map(aCategoria));
  }

  eliminarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`/api/categorias/${id}`);
  }
}
