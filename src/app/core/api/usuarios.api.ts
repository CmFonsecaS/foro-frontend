import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { EstadoUsuario, Rol, Usuario } from '../models/modelos';
import { LoginDto, RecuperacionDto, UsuarioDto } from './dto';
import { aUsuario } from './mapeadores';

/** Cliente HTTP de usuarios-service (puerto 8081). */
@Injectable({ providedIn: 'root' })
export class UsuariosApi {
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<LoginDto> {
    return this.http.post<LoginDto>('/api/auth/login', { email, password });
  }

  solicitarCodigo(email: string): Observable<RecuperacionDto> {
    return this.http.post<RecuperacionDto>('/api/auth/recuperar', { email });
  }

  restablecerPassword(email: string, codigo: string, passwordNueva: string): Observable<void> {
    return this.http.post<void>('/api/auth/restablecer', { email, codigo, passwordNueva });
  }

  registrar(datos: { nombre: string; email: string; password: string }): Observable<Usuario> {
    return this.http.post<UsuarioDto>('/api/usuarios', datos).pipe(map(aUsuario));
  }

  miPerfil(): Observable<Usuario> {
    return this.http.get<UsuarioDto>('/api/usuarios/me').pipe(map(aUsuario));
  }

  actualizarMiPerfil(datos: { nombre: string; email: string }): Observable<Usuario> {
    return this.http.put<UsuarioDto>('/api/usuarios/me', datos).pipe(map(aUsuario));
  }

  cambiarMiPassword(passwordActual: string, passwordNueva: string): Observable<void> {
    return this.http.put<void>('/api/usuarios/me/password', { passwordActual, passwordNueva });
  }

  listar(): Observable<Usuario[]> {
    return this.http.get<UsuarioDto[]>('/api/usuarios').pipe(map((lista) => lista.map(aUsuario)));
  }

  cambiarRol(id: number, rol: Rol): Observable<Usuario> {
    return this.http.patch<UsuarioDto>(`/api/usuarios/${id}/rol`, { rol }).pipe(map(aUsuario));
  }

  cambiarEstado(id: number, estado: EstadoUsuario): Observable<Usuario> {
    return this.http.patch<UsuarioDto>(`/api/usuarios/${id}/estado`, { estado }).pipe(map(aUsuario));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`/api/usuarios/${id}`);
  }
}
