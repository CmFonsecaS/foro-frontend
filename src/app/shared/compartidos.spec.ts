import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';

import { preparar } from '../../testing/pantalla';
import { NotificacionService } from '../core/services/notificacion.service';
import { ConfirmacionService } from './confirmacion.service';
import { ErrorCampo } from './error-campo';
import { ModalConfirmacion } from './modal-confirmacion';
import { PluralPipe } from './plural.pipe';
import { RequisitosPassword } from './requisitos-password';
import { Toasts } from './toasts';

function crear<T>(componente: Type<T>): { fixture: ComponentFixture<T>; html: HTMLElement } {
  preparar();
  const fixture = TestBed.createComponent(componente);
  return { fixture, html: fixture.nativeElement };
}

describe('PluralPipe', () => {
  it('usa el singular solo con 1', () => {
    const pipe = new PluralPipe();
    expect(pipe.transform(1, 'tema', 'temas')).toBe('1 tema');
    expect(pipe.transform(0, 'tema', 'temas')).toBe('0 temas');
  });
});

describe('ErrorCampo', () => {
  it('aparece solo después de tocar el campo y desaparece al corregirlo', () => {
    const { fixture, html } = crear(ErrorCampo);
    const control = new FormControl('', Validators.required);
    fixture.componentRef.setInput('control', control);
    fixture.detectChanges();
    expect(html.textContent!.trim()).toBe('');

    control.markAsTouched();
    fixture.detectChanges();
    expect(html.textContent).toContain('Este campo es un campo obligatorio.');

    control.setValue('listo');
    fixture.detectChanges();
    expect(html.textContent!.trim()).toBe('');
  });

  const casos: [Record<string, unknown>, string][] = [
    [{ required: true }, 'El título es un campo obligatorio.'],
    [{ minlength: { requiredLength: 5 } }, 'Debe tener al menos 5 caracteres.'],
    [{ maxlength: { requiredLength: 9 } }, 'No puede superar 9 caracteres.'],
    [{ email: true }, 'Ingresa un correo válido'],
    [{ correoInvalido: true }, 'Ingresa un correo válido'],
    [{ soloEspacios: true }, 'No puede contener solo espacios.'],
    [{ nombreInvalido: true }, 'Solo se permiten letras'],
    [{ passwordDebil: ['numero'] }, 'no cumple los requisitos'],
    [{ edadMinima: { requerida: 13 } }, 'al menos 13 años'],
    [{ fechaInvalida: true }, 'fecha válida'],
    [{ emailDuplicado: true }, 'ya está registrado'],
    [{ nombreDuplicado: true }, 'Ya existe un registro'],
    [{ requiredTrue: true }, 'Debes aceptar'],
    [{ incorrecta: true }, 'contraseña actual no es correcta'],
    [{ pattern: true }, 'formato no es válido'],
    [{ otro: true }, 'Valor no válido.'],
  ];
  casos.forEach(([errores, esperado]) =>
    it(`traduce el error "${Object.keys(errores)[0]}"`, () => {
      const { fixture, html } = crear(ErrorCampo);
      const control = new FormControl('');
      control.setErrors(errores);
      control.markAsTouched();
      fixture.componentRef.setInput('control', control);
      fixture.componentRef.setInput('etiqueta', 'El título');
      fixture.detectChanges();
      expect(html.textContent).toContain(esperado);
    }),
  );
});

describe('RequisitosPassword', () => {
  it('actualiza la barra y las reglas cumplidas al escribir', () => {
    const { fixture, html } = crear(RequisitosPassword);
    const escribir = (valor: string | null) => {
      fixture.componentRef.setInput('valor', valor);
      fixture.detectChanges();
    };
    const barra = () => html.querySelector('.progress-bar')!.classList;
    const cumplidas = () => html.querySelectorAll('li.text-success').length;

    escribir(null);
    expect(cumplidas()).toBe(0);
    expect(barra()).toContain('bg-danger');
    escribir('demoforo1');
    expect(barra()).toContain('bg-warning');
    escribir('DemoForo2026!');
    expect(cumplidas()).toBe(7);
    expect(barra()).toContain('bg-success');
  });
});

describe('ModalConfirmacion', () => {
  it('muestra la pregunta y devuelve la respuesta elegida', async () => {
    const { fixture, html } = crear(ModalConfirmacion);
    const servicio = TestBed.inject(ConfirmacionService);
    const responder = (selector: string) => {
      const respuesta = servicio.confirmar({ titulo: 'Eliminar', mensaje: '¿Seguro?' });
      fixture.detectChanges();
      expect(html.textContent).toContain('¿Seguro?');
      html.querySelector<HTMLElement>(selector)!.click();
      fixture.detectChanges();
      expect(html.querySelector('.modal')).toBeNull();
      return respuesta;
    };
    expect(await responder('.btn-danger')).toBeTrue();
    expect(await responder('.btn-outline-secondary')).toBeFalse();
    expect(await responder('.btn-close')).toBeFalse();
  });

  it('permite personalizar el botón y se cancela con la tecla Escape', async () => {
    const { fixture, html } = crear(ModalConfirmacion);
    const respuesta = TestBed.inject(ConfirmacionService).confirmar({
      titulo: 'Banear tema',
      mensaje: '¿Banear?',
      textoAceptar: 'Banear',
      claseAceptar: 'btn-warning',
    });
    fixture.detectChanges();
    expect(html.querySelector('.btn-warning')!.textContent).toBe('Banear');
    html.querySelector('.modal')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(await respuesta).toBeFalse();
  });
});

describe('Toasts', () => {
  it('muestra las notificaciones y permite cerrarlas', () => {
    const { fixture, html } = crear(Toasts);
    const servicio = TestBed.inject(NotificacionService);
    servicio.exito('Guardado');
    servicio.error('Falló');
    fixture.detectChanges();
    expect(html.querySelectorAll('.toast').length).toBe(2);
    expect(html.querySelector('.bi-check-circle-fill')).not.toBeNull();

    html.querySelector<HTMLElement>('.btn-close')!.click();
    fixture.detectChanges();
    expect(html.textContent).not.toContain('Guardado');
    expect(html.textContent).toContain('Falló');
  });
});
