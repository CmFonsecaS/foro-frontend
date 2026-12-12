import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, switchMap, tap, throwError } from 'rxjs';

import { UsuariosApi } from '../api/usuarios.api';
import { Rol, Usuario } from '../models/modelos';

interface Sesion {
  token: string;
  /** Momento en que vence el token (milisegundos). */
  expira: number;
  usuario: Usuario;
}

const CLAVE_SESION = 'agora.sesion';
const MAX_INTENTOS = 5;

/**
 * Servicio Singleton de autenticación contra usuarios-service (JWT).
 * Mantiene la sesión en un signal: navbar, guards y páginas reaccionan
 * automáticamente al iniciar o cerrar sesión (patrón Observer).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(UsuariosApi);

  private readonly sesion = signal<Sesion | null>(this.leerSesion());
  /** Token recién emitido, mientras se consulta el perfil durante el login. */
  private tokenPendiente: string | null = null;
  private readonly intentosFallidos = new Map<string, number>();

  readonly usuarioActual = computed<Usuario | null>(() => this.sesion()?.usuario ?? null);
  readonly autenticado = computed(() => this.usuarioActual() !== null);
  readonly rol = computed<Rol | null>(() => this.usuarioActual()?.rol ?? null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly puedeModerar = computed(() => this.rol() === 'ADMIN' || this.rol() === 'MODERADOR');

  /** Token vigente o null si no hay sesión o ya venció. */
  token(): string | null {
    if (this.tokenPendiente) {
      return this.tokenPendiente;
    }
    const sesion = this.sesion();
    return sesion && sesion.expira > Date.now() ? sesion.token : null;
  }

  /** Inicia sesión y obtiene el perfil. Con recordar, la sesión sobrevive al cierre del navegador. */
  login(email: string, password: string, recordar = true): Observable<Usuario> {
    const clave = email.trim().toLowerCase();

    return this.api.login(clave, password).pipe(
      catchError((error) => {
        if (error.status === 401) {
          this.intentosFallidos.set(clave, (this.intentosFallidos.get(clave) ?? 0) + 1);
        }
        return throwError(() => error);
      }),
      switchMap((respuesta) => {
        this.tokenPendiente = respuesta.accessToken;
        const expira = Date.now() + respuesta.expiresIn * 1000;
        return this.api.miPerfil().pipe(map((usuario) => ({ token: respuesta.accessToken, expira, usuario })));
      }),
      tap((sesion) => {
        this.intentosFallidos.delete(clave);
        this.tokenPendiente = null;
        this.guardarSesion(sesion, recordar);
      }),
      map((sesion) => sesion.usuario),
      finalize(() => (this.tokenPendiente = null)),
    );
  }

  /** Bloqueo en el navegador tras 5 intentos fallidos con el mismo correo. */
  bloqueado(email: string): boolean {
    return (this.intentosFallidos.get(email.trim().toLowerCase()) ?? 0) >= MAX_INTENTOS;
  }

  logout(): void {
    this.sesion.set(null);
    localStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_SESION);
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  // =====================================================
  // PERFIL DEL USUARIO AUTENTICADO
  // =====================================================

  /**
   * Actualiza el perfil. El JWT identifica al usuario por su correo, por lo que
   * al cambiarlo la sesión deja de ser válida y se cierra.
   */
  actualizarPerfil(datos: { nombre: string; email: string }): Observable<{ usuario: Usuario; cerroSesion: boolean }> {
    const emailAnterior = this.usuarioActual()?.email;
    return this.api.actualizarMiPerfil({ nombre: datos.nombre.trim(), email: datos.email.trim().toLowerCase() }).pipe(
      map((usuario) => {
        const cerroSesion = usuario.email !== emailAnterior;
        const sesion = this.sesion();
        if (cerroSesion) {
          this.logout();
        } else if (sesion) {
          this.guardarSesion({ ...sesion, usuario }, localStorage.getItem(CLAVE_SESION) !== null);
        }
        return { usuario, cerroSesion };
      }),
    );
  }

  cambiarPassword(actual: string, nueva: string): Observable<void> {
    return this.api.cambiarMiPassword(actual, nueva);
  }

  // =====================================================
  // RECUPERAR CONTRASEÑA
  // =====================================================

  /** Devuelve el código solo si el servidor simula el envío del correo. */
  solicitarCodigo(email: string): Observable<string | null> {
    return this.api.solicitarCodigo(email).pipe(map((respuesta) => respuesta.codigoSimulado));
  }

  restablecerPassword(email: string, codigo: string, nueva: string): Observable<void> {
    return this.api
      .restablecerPassword(email, codigo, nueva)
      .pipe(tap(() => this.intentosFallidos.delete(email.trim().toLowerCase())));
  }

  private leerSesion(): Sesion | null {
    try {
      const guardada = localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION);
      const sesion = guardada ? (JSON.parse(guardada) as Sesion) : null;
      return sesion?.token && sesion.usuario && sesion.expira > Date.now() ? sesion : null;
    } catch {
      return null;
    }
  }

  private guardarSesion(sesion: Sesion, recordar: boolean): void {
    localStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_SESION);
    (recordar ? localStorage : sessionStorage).setItem(CLAVE_SESION, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }
}
