import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { USUARIOS } from '../../../testing/datos';
import { preparar } from '../../../testing/pantalla';
import { Rol } from '../models/modelos';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const CLAVE = 'agora.sesion';
  const respuestaLogin = { accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600, rol: 'USUARIO' };
  let http: HttpTestingController;
  let auth: AuthService;

  function crear(rol?: Rol): void {
    http = preparar(rol);
    auth = TestBed.inject(AuthService);
  }

  function fallarLogin(status: number): void {
    auth.login('ana@foro.test', 'incorrecta').subscribe({ error: () => undefined });
    http.expectOne('/api/auth/login').flush(null, { status, statusText: 'Error' });
  }

  it('inicia sesión, consulta el perfil con el token nuevo y guarda la sesión', () => {
    crear();
    auth.login(' ANA@foro.test ', 'DemoForo2026!').subscribe();

    const login = http.expectOne('/api/auth/login');
    expect(login.request.body).toEqual({ email: 'ana@foro.test', password: 'DemoForo2026!' });
    login.flush(respuestaLogin);

    const perfil = http.expectOne('/api/usuarios/me');
    expect(perfil.request.headers.get('Authorization')).toBe('Bearer jwt');
    perfil.flush(USUARIOS.USUARIO);

    expect(auth.usuarioActual()?.nombre).toBe('Ana García');
    expect(auth.token()).toBe('jwt');
    expect(localStorage.getItem(CLAVE)).toContain('jwt');
  });

  it('usa sessionStorage cuando no se marca "Recordarme"', () => {
    crear();
    auth.login('ana@foro.test', 'DemoForo2026!', false).subscribe();
    http.expectOne('/api/auth/login').flush(respuestaLogin);
    http.expectOne('/api/usuarios/me').flush(USUARIOS.USUARIO);
    expect(localStorage.getItem(CLAVE)).toBeNull();
    expect(sessionStorage.getItem(CLAVE)).toContain('jwt');
  });

  it('bloquea el correo tras 5 intentos fallidos y lo libera al restablecer la contraseña', () => {
    crear();
    for (let i = 0; i < 5; i++) {
      expect(auth.bloqueado('ana@foro.test')).toBeFalse();
      fallarLogin(401);
    }
    expect(auth.bloqueado(' ANA@foro.test')).toBeTrue();

    auth.restablecerPassword('ana@foro.test', '123456', 'NuevaClave1!').subscribe();
    http.expectOne('/api/auth/restablecer').flush(null);
    expect(auth.bloqueado('ana@foro.test')).toBeFalse();
  });

  it('no cuenta como intento fallido un error del servidor', () => {
    crear();
    for (let i = 0; i < 5; i++) {
      fallarLogin(500);
    }
    expect(auth.bloqueado('ana@foro.test')).toBeFalse();
  });

  it('informa los privilegios del rol y los pierde al cerrar sesión', () => {
    crear('MODERADOR');
    expect(auth.puedeModerar()).toBeTrue();
    expect(auth.esAdmin()).toBeFalse();
    expect(auth.tieneRol('ADMIN', 'MODERADOR')).toBeTrue();

    auth.logout();
    expect(auth.autenticado()).toBeFalse();
    expect(auth.tieneRol('ADMIN')).toBeFalse();
    expect(auth.token()).toBeNull();
  });

  it('descarta una sesión vencida', () => {
    preparar('USUARIO');
    const vencida = { ...JSON.parse(localStorage.getItem(CLAVE)!), expira: Date.now() - 1 };
    localStorage.setItem(CLAVE, JSON.stringify(vencida));
    expect(TestBed.inject(AuthService).autenticado()).toBeFalse();
  });

  it('descarta una sesión dañada', () => {
    preparar();
    localStorage.setItem(CLAVE, '{dañado');
    expect(TestBed.inject(AuthService).autenticado()).toBeFalse();
  });

  it('actualiza el perfil sin cerrar la sesión si el correo no cambia', () => {
    crear('USUARIO');
    let cerro: boolean | undefined;
    auth.actualizarPerfil({ nombre: ' Ana María ', email: 'ana@foro.test' }).subscribe((r) => (cerro = r.cerroSesion));
    const solicitud = http.expectOne('/api/usuarios/me');
    expect(solicitud.request.body).toEqual({ nombre: 'Ana María', email: 'ana@foro.test' });
    solicitud.flush({ ...USUARIOS.USUARIO, nombre: 'Ana María' });

    expect(cerro).toBeFalse();
    expect(auth.usuarioActual()?.nombre).toBe('Ana María');
  });

  it('cierra la sesión si cambia el correo, porque el token deja de ser válido', () => {
    crear('USUARIO');
    auth.actualizarPerfil({ nombre: 'Ana', email: 'nuevo@foro.test' }).subscribe();
    http.expectOne('/api/usuarios/me').flush({ ...USUARIOS.USUARIO, email: 'nuevo@foro.test' });
    expect(auth.autenticado()).toBeFalse();
  });
});
