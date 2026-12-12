import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { UsuariosApi } from '../api/usuarios.api';
import { EstadoUsuario, Rol, Usuario } from '../models/modelos';

/**
 * Servicio Singleton de usuarios: registro público y gestión por parte del ADMIN.
 */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly api = inject(UsuariosApi);

  private readonly lista = signal<Usuario[]>([]);
  readonly usuarios = this.lista.asReadonly();
  readonly activos = computed(() => this.lista().filter((u) => u.estado === 'ACTIVO').length);

  /** Vacía la lista y la vuelve a pedir, para que la vista descarte cambios no guardados. */
  cargar(): Observable<Usuario[]> {
    this.lista.set([]);
    return this.api.listar().pipe(tap((usuarios) => this.lista.set(usuarios)));
  }

  registrar(datos: { nombre: string; email: string; password: string }): Observable<Usuario> {
    return this.api.registrar({
      nombre: datos.nombre.trim(),
      email: datos.email.trim().toLowerCase(),
      password: datos.password,
    });
  }

  cambiarRol(id: number, rol: Rol): Observable<Usuario> {
    return this.api.cambiarRol(id, rol).pipe(tap((u) => this.reemplazar(u)));
  }

  cambiarEstado(id: number, estado: EstadoUsuario): Observable<Usuario> {
    return this.api.cambiarEstado(id, estado).pipe(tap((u) => this.reemplazar(u)));
  }

  eliminar(id: number): Observable<void> {
    return this.api.eliminar(id).pipe(tap(() => this.lista.update((lista) => lista.filter((u) => u.id !== id))));
  }

  private reemplazar(usuario: Usuario): void {
    this.lista.update((lista) => lista.map((u) => (u.id === usuario.id ? usuario : u)));
  }
}
