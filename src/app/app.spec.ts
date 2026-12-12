import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { preparar } from '../testing/pantalla';
import { App } from './app';
import { Rol } from './core/models/modelos';
import { AuthService } from './core/services/auth.service';

describe('App (barra de navegación y pie de página)', () => {
  let fixture: ComponentFixture<App>;
  let html: HTMLElement;

  function crear(rol?: Rol): string {
    preparar(rol);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    html = fixture.nativeElement;
    return html.querySelector('nav')!.textContent!;
  }

  it('ofrece acceso y registro a los visitantes', () => {
    const menu = crear();
    expect(menu).toContain('Iniciar sesión');
    expect(menu).toContain('Registrarse');
    expect(menu).not.toContain('Moderación');
    expect(html.querySelector('footer')!.textContent).toContain(String(new Date().getFullYear()));
  });

  it('oculta la moderación a un usuario común', () => {
    const menu = crear('USUARIO');
    expect(menu).toContain('Ana García');
    expect(menu).not.toContain('Moderación');
  });

  it('muestra solo la moderación al moderador', () => {
    const menu = crear('MODERADOR');
    expect(menu).toContain('Moderación');
    expect(menu).not.toContain('Administración');
  });

  it('muestra la administración al administrador', () => {
    expect(crear('ADMIN')).toContain('Administración');
  });

  it('abre y cierra el menú en pantallas pequeñas', () => {
    crear();
    const menu = html.querySelector('#menuPrincipal')!;
    html.querySelector<HTMLElement>('.navbar-toggler')!.click();
    fixture.detectChanges();
    expect(menu.classList).toContain('show');
    html.querySelector<HTMLElement>('.navbar-brand')!.click();
    fixture.detectChanges();
    expect(menu.classList).not.toContain('show');
  });

  it('busca temas desde la barra', async () => {
    crear();
    await fixture.whenStable(); // ngModel registra el campo de forma asíncrona
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const campo = html.querySelector<HTMLInputElement>('input[type=search]')!;
    const enviar = () => html.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    enviar();
    expect(navegar).toHaveBeenCalledWith(['/buscar'], { queryParams: {} });
    campo.value = ' java ';
    campo.dispatchEvent(new Event('input'));
    enviar();
    expect(navegar).toHaveBeenCalledWith(['/buscar'], { queryParams: { q: 'java' } });
  });

  it('cierra la sesión', () => {
    crear('USUARIO');
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    html.querySelector<HTMLElement>('.dropdown-item.text-danger')!.click();
    expect(TestBed.inject(AuthService).autenticado()).toBeFalse();
    expect(navegar).toHaveBeenCalledWith(['/']);
  });
});
