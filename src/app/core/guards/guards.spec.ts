import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { Pantalla, preparar } from '../../../testing/pantalla';
import { rolGuard } from './guards';

describe('guards de rutas', () => {
  it('authGuard envía al login y recuerda la página solicitada', async () => {
    const pantalla = await Pantalla.abrir('/mis-publicaciones');
    expect(pantalla.url).toBe('/login?volver=%2Fmis-publicaciones');
    expect(pantalla.avisos).toContain('Debes iniciar sesión');
  });

  it('authGuard permite el paso con sesión', async () => {
    expect((await Pantalla.abrir('/perfil', 'USUARIO')).url).toBe('/perfil');
  });

  it('rolGuard impide que un usuario entre a moderación', async () => {
    const pantalla = await Pantalla.abrir('/moderacion', 'USUARIO');
    expect(pantalla.url).toBe('/');
    expect(pantalla.avisos).toContain('No tienes permisos');
  });

  it('rolGuard impide que un moderador entre a administración', async () => {
    expect((await Pantalla.abrir('/admin', 'MODERADOR')).url).toBe('/');
  });

  it('rolGuard permite moderar al MODERADOR', async () => {
    expect((await Pantalla.abrir('/moderacion', 'MODERADOR')).url).toBe('/moderacion');
  });

  it('rolGuard permite administrar al ADMIN', async () => {
    expect((await Pantalla.abrir('/admin', 'ADMIN')).url).toBe('/admin/resumen');
  });

  it('rolGuard envía al login si no hay sesión', () => {
    preparar();
    const ruta = { data: {} } as unknown as ActivatedRouteSnapshot;
    const destino = TestBed.runInInjectionContext(() => rolGuard(ruta, {} as RouterStateSnapshot)) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(destino)).toBe('/login');
  });

  it('invitadoGuard evita volver al login con la sesión iniciada', async () => {
    expect((await Pantalla.abrir('/login', 'USUARIO')).url).toBe('/');
  });
});
