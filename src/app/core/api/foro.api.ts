import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Categoria, Comentario, DatosPublicacion, DetallePublicacion, Publicacion } from '../models/modelos';
import { CategoriaDto, ComentarioForoDto, DetalleForoDto, PublicacionForoDto } from './dto';
import { aCategoria, aComentario, aDetalle, aPublicacion } from './mapeadores';

/** Cliente HTTP de foro-service (puerto 8083): búsqueda, visualización, publicación y comentarios. */
@Injectable({ providedIn: 'root' })
export class ForoApi {
  private readonly http = inject(HttpClient);

  categorias(): Observable<Categoria[]> {
    return this.http.get<CategoriaDto[]>('/api/foro/categorias').pipe(map((lista) => lista.map(aCategoria)));
  }

  buscar(texto = '', idCategoria: number | null = null): Observable<Publicacion[]> {
    let params = new HttpParams();
    if (texto.trim()) {
      params = params.set('q', texto.trim());
    }
    if (idCategoria !== null) {
      params = params.set('idCategoria', idCategoria);
    }
    return this.http
      .get<PublicacionForoDto[]>('/api/foro/publicaciones', { params })
      .pipe(map((lista) => lista.map(aPublicacion)));
  }

  ver(id: number): Observable<DetallePublicacion> {
    return this.http.get<DetalleForoDto>(`/api/foro/publicaciones/${id}`).pipe(map(aDetalle));
  }

  misPublicaciones(): Observable<Publicacion[]> {
    return this.http
      .get<PublicacionForoDto[]>('/api/foro/mis-publicaciones')
      .pipe(map((lista) => lista.map(aPublicacion)));
  }

  misComentarios(): Observable<Comentario[]> {
    return this.http
      .get<ComentarioForoDto[]>('/api/foro/mis-comentarios')
      .pipe(map((lista) => lista.map(aComentario)));
  }

  publicar(datos: DatosPublicacion): Observable<Publicacion> {
    return this.http.post<PublicacionForoDto>('/api/foro/publicaciones', datos).pipe(map(aPublicacion));
  }

  editar(id: number, datos: DatosPublicacion): Observable<Publicacion> {
    return this.http.put<PublicacionForoDto>(`/api/foro/publicaciones/${id}`, datos).pipe(map(aPublicacion));
  }

  eliminarPublicacion(id: number): Observable<void> {
    return this.http.delete<void>(`/api/foro/publicaciones/${id}`);
  }

  comentar(idPublicacion: number, contenido: string): Observable<Comentario> {
    return this.http
      .post<ComentarioForoDto>(`/api/foro/publicaciones/${idPublicacion}/comentarios`, { contenido })
      .pipe(map(aComentario));
  }

  eliminarComentario(id: number): Observable<void> {
    return this.http.delete<void>(`/api/foro/comentarios/${id}`);
  }
}
