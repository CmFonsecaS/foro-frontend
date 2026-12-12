import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { appConfig } from '../app/app.config';
import { aUsuario } from '../app/core/api/mapeadores';
import { Rol } from '../app/core/models/modelos';
import { NotificacionService } from '../app/core/services/notificacion.service';
import { ConfirmacionService } from '../app/shared/confirmacion.service';
import { USUARIOS } from './datos';

/**
 * Prepara la aplicación con su configuración real (rutas, guards e interceptor),
 * pero con un servidor HTTP simulado. Si se indica un rol, parte con la sesión iniciada.
 */
export function preparar(rol?: Rol): HttpTestingController {
  localStorage.clear();
  sessionStorage.clear();
  if (rol) {
    const sesion = { token: `token-${rol}`, expira: Date.now() + 60_000, usuario: aUsuario(USUARIOS[rol]) };
    localStorage.setItem('agora.sesion', JSON.stringify(sesion));
  }
  TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
  return TestBed.inject(HttpTestingController);
}

/** Permite usar una página igual que una persona: leer, escribir, hacer clic y enviar formularios. */
export class Pantalla {
  private constructor(
    private readonly harness: RouterTestingHarness,
    private readonly http: HttpTestingController,
  ) {}

  static async abrir(url: string, rol?: Rol): Promise<Pantalla> {
    const http = preparar(rol);
    const pantalla = new Pantalla(await RouterTestingHarness.create(), http);
    await pantalla.harness.navigateByUrl(url);
    await pantalla.actualizar();
    return pantalla;
  }

  get raiz(): HTMLElement {
    return this.harness.fixture.nativeElement;
  }

  get texto(): string {
    return (this.raiz.textContent ?? '').replace(/\s+/g, ' ');
  }

  get url(): string {
    return TestBed.inject(Router).url;
  }

  /** Mensajes mostrados como notificación. */
  get avisos(): string {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((n) => n.mensaje)
      .join(' | ');
  }

  elemento<T extends HTMLElement = HTMLElement>(selector: string): T {
    const encontrado = this.raiz.querySelector<T>(selector);
    if (!encontrado) {
      throw new Error(`No existe "${selector}" en la página`);
    }
    return encontrado;
  }

  existeBoton(texto: string): boolean {
    return this.buscarBoton(texto) !== undefined;
  }

  async pulsar(texto: string): Promise<void> {
    const boton = this.buscarBoton(texto);
    if (!boton) {
      throw new Error(`No existe el botón "${texto}" en la página`);
    }
    boton.click();
    await this.actualizar();
  }

  /** Escribe en cada campo (selector → valor) y sale de él. */
  async escribir(valores: Record<string, string>): Promise<void> {
    for (const [selector, valor] of Object.entries(valores)) {
      const campo = this.elemento<HTMLInputElement>(selector);
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      campo.dispatchEvent(new Event('blur'));
    }
    await this.actualizar();
  }

  async elegir(selector: string, opcion: string): Promise<void> {
    const lista = this.elemento<HTMLSelectElement>(selector);
    lista.selectedIndex = [...lista.options].findIndex((o) => o.text.trim() === opcion);
    lista.dispatchEvent(new Event('change'));
    await this.actualizar();
  }

  async enviar(formulario = 'form'): Promise<void> {
    this.elemento(formulario).dispatchEvent(new Event('submit', { cancelable: true }));
    await this.actualizar();
  }

  /** Responde el modal de confirmación. */
  async confirmar(aceptar = true): Promise<void> {
    TestBed.inject(ConfirmacionService).solicitud()!.resolver(aceptar);
    await this.actualizar();
  }

  /** Responde las solicitudes pendientes al endpoint y devuelve el cuerpo enviado en la última. */
  async responder(metodo: string, url: string, cuerpo: object | null = null, estado = 200): Promise<unknown> {
    const solicitudes = this.http.match((r) => r.method === metodo && r.urlWithParams === url);
    expect(solicitudes.length).withContext(`${metodo} ${url}`).toBeGreaterThan(0);
    solicitudes.forEach((s) => s.flush(cuerpo, { status: estado, statusText: estado < 400 ? 'OK' : 'Error' }));
    await this.actualizar();
    return solicitudes.at(-1)?.request.body;
  }

  /** Comprueba que no se haya llamado al endpoint. */
  sinSolicitudes(metodo: string, url: string): void {
    expect(this.http.match((r) => r.method === metodo && r.url === url).length).withContext(`${metodo} ${url}`).toBe(0);
  }

  /** Espera a que termine la navegación hacia la ruta indicada. */
  async llegaA(url: string): Promise<void> {
    for (let i = 0; i < 200 && this.url !== url; i++) {
      await new Promise((resolver) => setTimeout(resolver, 10));
    }
    expect(this.url).toBe(url);
    await this.actualizar();
  }

  private buscarBoton(texto: string): HTMLElement | undefined {
    return [...this.raiz.querySelectorAll<HTMLElement>('button, a')].find(
      (b) => b.textContent?.trim() === texto || b.getAttribute('aria-label') === texto,
    );
  }

  /** Procesa los cambios pendientes y actualiza la vista. */
  async actualizar(): Promise<void> {
    this.harness.fixture.detectChanges();
    await new Promise((resolver) => setTimeout(resolver));
    this.harness.fixture.detectChanges();
  }
}
