import { inject, Injectable, signal } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';

import { AdministracionApi } from '../api/administracion.api';
import { ForoApi } from '../api/foro.api';
import { Categoria, DatosCategoria } from '../models/modelos';

/**
 * Servicio Singleton de categorías: las lee de foro-service (público)
 * y las administra con administracion-service (ADMIN).
 */
@Injectable({ providedIn: 'root' })
export class CategoriaService {
  private readonly foroApi = inject(ForoApi);
  private readonly adminApi = inject(AdministracionApi);

  private readonly lista = signal<Categoria[]>([]);
  readonly categorias = this.lista.asReadonly();

  cargar(): Observable<Categoria[]> {
    return this.foroApi.categorias().pipe(tap((categorias) => this.lista.set(categorias)));
  }

  buscarPorId(id: number): Categoria | undefined {
    return this.lista().find((c) => c.id === id);
  }

  existeNombre(nombre: string, excluirId?: number): boolean {
    const normalizado = nombre.trim().toLowerCase();
    return this.lista().some((c) => c.nombre.toLowerCase() === normalizado && c.id !== excluirId);
  }

  crear(datos: DatosCategoria): Observable<Categoria[]> {
    return this.adminApi.crearCategoria(this.limpiar(datos)).pipe(switchMap(() => this.cargar()));
  }

  actualizar(id: number, datos: DatosCategoria): Observable<Categoria[]> {
    return this.adminApi.actualizarCategoria(id, this.limpiar(datos)).pipe(switchMap(() => this.cargar()));
  }

  eliminar(id: number): Observable<void> {
    return this.adminApi
      .eliminarCategoria(id)
      .pipe(tap(() => this.lista.update((lista) => lista.filter((c) => c.id !== id))));
  }

  private limpiar(datos: DatosCategoria): DatosCategoria {
    return { nombre: datos.nombre.trim(), descripcion: datos.descripcion.trim() };
  }
}
