import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, tap, throwError } from 'rxjs';

import { AdministracionApi } from '../api/administracion.api';
import { ForoApi } from '../api/foro.api';
import { aComentarioAdmin, aPublicacionAdmin } from '../api/mapeadores';
import { Comentario, DatosPublicacion, DetallePublicacion, EstadoContenido, Publicacion } from '../models/modelos';
import { AuthService } from './auth.service';
import { CategoriaService } from './categoria.service';

export type OrdenPublicaciones = 'recientes' | 'antiguos' | 'comentados';

/** Ordena una copia de la lista según el criterio elegido. */
export function ordenar(lista: Publicacion[], orden: OrdenPublicaciones): Publicacion[] {
  const copia = [...lista];
  switch (orden) {
    case 'antiguos':
      return copia.sort((a, b) => a.fechaCreacion.localeCompare(b.fechaCreacion));
    case 'comentados':
      return copia.sort((a, b) => b.cantidadComentarios - a.cantidadComentarios);
    default:
      return copia.sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion));
  }
}

/**
 * Patrón FACADE: reúne foro-service (usuarios) y administracion-service (moderación)
 * y guarda los resultados en listas reactivas que consumen las páginas.
 */
@Injectable({ providedIn: 'root' })
export class ForoService {
  private readonly foroApi = inject(ForoApi);
  private readonly adminApi = inject(AdministracionApi);
  private readonly auth = inject(AuthService);
  private readonly categorias = inject(CategoriaService);

  private readonly listaActivas = signal<Publicacion[]>([]);
  private readonly listaMias = signal<Publicacion[]>([]);
  private readonly listaMisComentarios = signal<Comentario[]>([]);
  private readonly listaPublicaciones = signal<Publicacion[]>([]);
  private readonly listaComentarios = signal<Comentario[]>([]);

  /** Temas visibles en el foro. */
  readonly publicacionesActivas = this.listaActivas.asReadonly();
  /** Contenido del usuario autenticado (incluye lo baneado). */
  readonly misPublicaciones = this.listaMias.asReadonly();
  readonly misComentarios = this.listaMisComentarios.asReadonly();
  /** Todo el contenido, para moderación y administración. */
  readonly publicaciones = this.listaPublicaciones.asReadonly();
  readonly comentarios = this.listaComentarios.asReadonly();

  readonly estadisticas = computed(() => ({
    publicaciones: this.publicaciones().length,
    publicacionesBaneadas: this.publicaciones().filter((p) => p.estado === 'BANEADO').length,
    comentarios: this.comentarios().length,
    comentariosBaneados: this.comentarios().filter((c) => c.estado === 'BANEADO').length,
  }));

  // =====================================================
  // CARGA DE LISTAS
  // =====================================================

  /** Categorías y temas activos (páginas públicas). */
  cargarPortada(): Observable<unknown> {
    return forkJoin([
      this.categorias.cargar(),
      this.foroApi.buscar().pipe(tap((lista) => this.listaActivas.set(ordenar(lista, 'recientes')))),
    ]);
  }

  cargarMiContenido(): Observable<unknown> {
    return forkJoin([
      this.foroApi.misPublicaciones().pipe(tap((lista) => this.listaMias.set(lista))),
      this.foroApi.misComentarios().pipe(tap((lista) => this.listaMisComentarios.set(lista))),
    ]);
  }

  /** Todo el contenido del foro (ADMIN y MODERADOR). */
  cargarModeracion(): Observable<unknown> {
    return forkJoin([this.categorias.cargar(), this.adminApi.publicaciones(), this.adminApi.comentarios()]).pipe(
      tap(([categorias, publicaciones, comentarios]) => {
        this.listaPublicaciones.set(
          ordenar(
            publicaciones.map((p) => aPublicacionAdmin(p, categorias, comentarios)),
            'recientes',
          ),
        );
        this.listaComentarios.set(
          comentarios
            .map((c) => aComentarioAdmin(c, publicaciones))
            .sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion)),
        );
      }),
    );
  }

  // =====================================================
  // BÚSQUEDA Y VISUALIZACIÓN
  // =====================================================

  buscar(texto: string, idCategoria: number | null): Observable<Publicacion[]> {
    return this.foroApi.buscar(texto, idCategoria);
  }

  /**
   * Detalle de un tema, o null si no existe o no está disponible.
   * Los moderadores también ven lo baneado; un autor puede ver su propio tema baneado.
   */
  verTema(id: number): Observable<DetallePublicacion | null> {
    if (this.auth.puedeModerar()) {
      return this.cargarModeracion().pipe(map(() => this.detalleModeracion(id)));
    }
    return this.foroApi.ver(id).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 404) {
          return throwError(() => error);
        }
        return this.auth.autenticado() ? this.detallePropio(id) : of(null);
      }),
    );
  }

  contarPorCategoria(idCategoria: number): number {
    return this.publicacionesActivas().filter((p) => p.idCategoria === idCategoria).length;
  }

  // =====================================================
  // PUBLICAR Y COMENTAR (USUARIOS)
  // =====================================================

  publicar(datos: DatosPublicacion): Observable<Publicacion> {
    return this.foroApi.publicar(this.limpiar(datos));
  }

  editar(id: number, datos: DatosPublicacion): Observable<Publicacion> {
    return this.foroApi.editar(id, this.limpiar(datos));
  }

  eliminarPublicacion(id: number): Observable<void> {
    return this.foroApi.eliminarPublicacion(id).pipe(
      tap(() => {
        this.listaMias.update((lista) => lista.filter((p) => p.id !== id));
        this.listaMisComentarios.update((lista) => lista.filter((c) => c.idPublicacion !== id));
      }),
    );
  }

  comentar(idPublicacion: number, contenido: string): Observable<Comentario> {
    return this.foroApi.comentar(idPublicacion, contenido.trim());
  }

  eliminarComentario(id: number): Observable<void> {
    return this.foroApi
      .eliminarComentario(id)
      .pipe(tap(() => this.listaMisComentarios.update((lista) => lista.filter((c) => c.id !== id))));
  }

  // =====================================================
  // MODERACIÓN (ADMIN Y MODERADOR)
  // =====================================================

  moderarPublicacion(id: number, estado: EstadoContenido): Observable<unknown> {
    return this.adminApi.moderarPublicacion(id, estado).pipe(
      tap((r) => this.listaPublicaciones.update((lista) => cambiarEstado(lista, id, r.estado))),
    );
  }

  moderarComentario(id: number, estado: EstadoContenido): Observable<unknown> {
    return this.adminApi.moderarComentario(id, estado).pipe(
      tap((r) => this.listaComentarios.update((lista) => cambiarEstado(lista, id, r.estado))),
    );
  }

  tienePublicaciones(idCategoria: number): boolean {
    return this.publicaciones().some((p) => p.idCategoria === idCategoria);
  }

  tieneContenido(idUsuario: number): boolean {
    return (
      this.publicaciones().some((p) => p.idUsuario === idUsuario) ||
      this.comentarios().some((c) => c.idUsuario === idUsuario)
    );
  }

  private detalleModeracion(id: number): DetallePublicacion | null {
    const publicacion = this.publicaciones().find((p) => p.id === id);
    if (!publicacion) {
      return null;
    }
    const comentarios = this.comentarios()
      .filter((c) => c.idPublicacion === id)
      .sort((a, b) => a.fechaCreacion.localeCompare(b.fechaCreacion));
    return { publicacion, comentarios };
  }

  private detallePropio(id: number): Observable<DetallePublicacion | null> {
    return this.foroApi.misPublicaciones().pipe(
      map((lista) => {
        const publicacion = lista.find((p) => p.id === id);
        return publicacion ? { publicacion, comentarios: [] } : null;
      }),
    );
  }

  private limpiar(datos: DatosPublicacion): DatosPublicacion {
    return { titulo: datos.titulo.trim(), contenido: datos.contenido.trim(), idCategoria: datos.idCategoria };
  }
}

function cambiarEstado<T extends { id: number; estado: EstadoContenido }>(
  lista: T[],
  id: number,
  estado: EstadoContenido,
): T[] {
  return lista.map((item) => (item.id === id ? { ...item, estado } : item));
}
