import { HttpErrorResponse } from '@angular/common/http';

import { mensajeDeError } from './errores';

describe('mensajeDeError', () => {
  const http = (status: number, error: unknown = null) => new HttpErrorResponse({ status, error });

  it('une los errores de validación de cada campo', () => {
    const error = http(400, { message: 'Datos inválidos', errors: { titulo: 'Título corto', contenido: 'Contenido vacío' } });
    expect(mensajeDeError(error)).toBe('Título corto. Contenido vacío');
  });

  it('usa el mensaje que envía el microservicio', () => {
    expect(mensajeDeError(http(409, { message: 'El correo ya existe' }))).toBe('El correo ya existe');
  });

  it('explica la falta de permisos cuando el 403 llega sin cuerpo', () => {
    expect(mensajeDeError(http(403))).toContain('No tienes permisos');
  });

  it('informa que no hay conexión si el servidor no responde', () => {
    expect(mensajeDeError(http(0, { message: 'Failed to fetch' }))).toContain('No se pudo conectar');
    expect(mensajeDeError(http(504))).toContain('No se pudo conectar');
  });

  it('entrega un mensaje genérico para errores que no son HTTP', () => {
    expect(mensajeDeError(new Error('x'))).toBe('Ocurrió un error inesperado.');
  });
});
