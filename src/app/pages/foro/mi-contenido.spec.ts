import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';

import { CATEGORIAS, comentario, publicacion } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';

const MIS_TEMAS = '/api/foro/mis-publicaciones';
const MIS_COMENTARIOS = '/api/foro/mis-comentarios';

describe('Formulario de tema', () => {
  const TEMA = { '#titulo': ' Dudas de Angular ', '#contenido': 'Quiero aprender a usar signals en Angular.' };

  it('señala los campos incompletos', async () => {
    const pantalla = await Pantalla.abrir('/temas/nuevo', 'USUARIO');
    await pantalla.enviar();
    expect(pantalla.texto).toContain('El título es un campo obligatorio.');
    expect(pantalla.texto).toContain('La categoría es un campo obligatorio.');
    expect(pantalla.avisos).toContain('Revisa los campos marcados en rojo.');
  });

  it('publica un tema con la categoría preseleccionada', async () => {
    const pantalla = await Pantalla.abrir('/temas/nuevo?categoria=2', 'USUARIO');
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    await pantalla.escribir(TEMA);
    expect(pantalla.texto).toContain('42/4000');
    await pantalla.enviar();
    const enviado = await pantalla.responder('POST', '/api/foro/publicaciones', publicacion({ idPublicacion: 30 }), 201);
    expect(enviado).toEqual({ titulo: 'Dudas de Angular', contenido: TEMA['#contenido'], idCategoria: 2 });
    await pantalla.llegaA('/temas/30');
    expect(pantalla.avisos).toContain('Tu tema ya está disponible');
  });

  it('carga un tema propio y guarda los cambios', async () => {
    const pantalla = await Pantalla.abrir('/temas/10/editar', 'USUARIO');
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    await pantalla.responder('GET', MIS_TEMAS, [publicacion()]);
    await pantalla.responder('GET', MIS_COMENTARIOS, []);
    expect(pantalla.elemento<HTMLInputElement>('#titulo').value).toBe('Primeros pasos con Java');

    await pantalla.escribir({ '#titulo': 'Java para principiantes' });
    await pantalla.enviar();
    await pantalla.responder('PUT', '/api/foro/publicaciones/10', publicacion());
    await pantalla.llegaA('/temas/10');
    expect(pantalla.avisos).toContain('Los cambios del tema fueron guardados.');
  });

  it('impide editar un tema ajeno o baneado', async () => {
    const pantalla = await Pantalla.abrir('/temas/10/editar', 'USUARIO');
    await pantalla.responder('GET', MIS_TEMAS, [publicacion({ estado: 'BANEADO' })]);
    await pantalla.responder('GET', MIS_COMENTARIOS, []);
    await pantalla.llegaA('/mis-publicaciones');
    expect(pantalla.avisos).toContain('Solo puedes editar tus propios temas activos.');
  });

  it('informa los errores al cargar y al guardar', async () => {
    const pantalla = await Pantalla.abrir('/temas/10/editar', 'USUARIO');
    await pantalla.responder('GET', MIS_TEMAS, { message: 'Error al cargar el tema' }, 500);
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    await pantalla.escribir(TEMA);
    await pantalla.elegir('#categoria', 'Cocina');
    await pantalla.enviar();
    await pantalla.responder('PUT', '/api/foro/publicaciones/10', { message: 'Error al guardar' }, 500);
    expect(pantalla.avisos).toContain('Error al cargar el tema');
    expect(pantalla.avisos).toContain('Error al guardar');
  });

  it('informa si no cargan las categorías y permite cancelar', async () => {
    const pantalla = await Pantalla.abrir('/temas/nuevo', 'USUARIO');
    await pantalla.responder('GET', '/api/foro/categorias', { message: 'Error de categorías' }, 500);
    expect(pantalla.avisos).toContain('Error de categorías');

    const volver = spyOn(TestBed.inject(Location), 'back');
    await pantalla.pulsar('Cancelar');
    expect(volver).toHaveBeenCalled();
  });
});

describe('Página de mis publicaciones', () => {
  async function abrir(temas = [publicacion(), publicacion({ idPublicacion: 11, titulo: 'Tema retirado', estado: 'BANEADO' })]) {
    const pantalla = await Pantalla.abrir('/mis-publicaciones', 'USUARIO');
    await pantalla.responder('GET', MIS_TEMAS, temas);
    await pantalla.responder('GET', MIS_COMENTARIOS, [comentario({ estado: 'BANEADO' })]);
    return pantalla;
  }

  it('lista los temas y solo permite editar los activos', async () => {
    const pantalla = await abrir();
    expect(pantalla.texto).toContain('Temas 2');
    expect(pantalla.texto).toContain('Retirado por incumplir las normas');
    expect(pantalla.raiz.querySelectorAll('[aria-label="Editar"]').length).toBe(1);
  });

  it('invita a publicar el primer tema', async () => {
    expect((await abrir([])).existeBoton('Publicar mi primer tema')).toBeTrue();
  });

  it('elimina un tema propio junto con sus comentarios', async () => {
    const pantalla = await abrir();
    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/foro/publicaciones/10', null, 204);
    expect(pantalla.texto).toContain('Temas 1');
    expect(pantalla.texto).toContain('Comentarios 0');
  });

  it('elimina un comentario propio', async () => {
    const pantalla = await abrir();
    await pantalla.pulsar('Comentarios 1');
    expect(pantalla.texto).toContain('Empieza por objetos y clases.');
    await pantalla.pulsar('Eliminar comentario');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/foro/comentarios/20', null, 204);
    expect(pantalla.texto).toContain('No has comentado aún.');
    await pantalla.pulsar('Temas 2');
    expect(pantalla.texto).toContain('Primeros pasos con Java');
  });

  it('no elimina nada si se cancela o si falla el servidor', async () => {
    const pantalla = await abrir();
    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar(false);
    pantalla.sinSolicitudes('DELETE', '/api/foro/publicaciones/10');

    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/foro/publicaciones/10', { message: 'Error al eliminar tema' }, 500);
    await pantalla.pulsar('Comentarios 1');
    await pantalla.pulsar('Eliminar comentario');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/foro/comentarios/20', { message: 'Error al eliminar comentario' }, 500);
    expect(pantalla.avisos).toContain('Error al eliminar tema');
    expect(pantalla.avisos).toContain('Error al eliminar comentario');
    expect(pantalla.texto).toContain('Temas 2');
  });

  it('informa si no se pudo cargar el contenido', async () => {
    const pantalla = await Pantalla.abrir('/mis-publicaciones', 'USUARIO');
    await pantalla.responder('GET', MIS_TEMAS, { message: 'Error de carga' }, 500);
    expect(pantalla.avisos).toContain('Error de carga');
  });
});
