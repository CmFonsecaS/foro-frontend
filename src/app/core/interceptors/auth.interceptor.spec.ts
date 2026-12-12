import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { preparar } from '../../../testing/pantalla';
import { AuthService } from '../services/auth.service';
import { NotificacionService } from '../services/notificacion.service';

describe('authInterceptor', () => {
  it('agrega el token JWT a las solicitudes con sesión', () => {
    const http = preparar('USUARIO');
    TestBed.inject(HttpClient).get('/api/usuarios/me').subscribe();
    expect(http.expectOne('/api/usuarios/me').request.headers.get('Authorization')).toBe('Bearer token-USUARIO');
  });

  it('no envía el token si no hay sesión', () => {
    const http = preparar();
    TestBed.inject(HttpClient).get('/api/foro/categorias').subscribe();
    expect(http.expectOne('/api/foro/categorias').request.headers.has('Authorization')).toBeFalse();
  });

  it('no envía el token a los endpoints de acceso', () => {
    const http = preparar('USUARIO');
    TestBed.inject(HttpClient).post('/api/auth/login', {}).subscribe();
    expect(http.expectOne('/api/auth/login').request.headers.has('Authorization')).toBeFalse();
  });

  it('cierra la sesión y vuelve al login cuando el token fue rechazado', () => {
    const http = preparar('USUARIO');
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const alFallar = jasmine.createSpy();

    TestBed.inject(HttpClient).get('/api/usuarios/me').subscribe({ error: alFallar });
    http.expectOne('/api/usuarios/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(AuthService).autenticado()).toBeFalse();
    expect(TestBed.inject(NotificacionService).notificaciones()[0].titulo).toBe('Sesión finalizada');
    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { volver: '/' } });
    expect(alFallar).toHaveBeenCalled();
  });

  it('mantiene la sesión ante otros errores', () => {
    const http = preparar('USUARIO');
    TestBed.inject(HttpClient).get('/api/usuarios').subscribe({ error: () => undefined });
    http.expectOne('/api/usuarios').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(AuthService).autenticado()).toBeTrue();
  });
});
