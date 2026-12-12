import { Rol } from '../../core/models/modelos';
import { CATEGORIAS, comentario, comentarioAdmin, publicacion, publicacionAdmin } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';

const DETALLE = '/api/foro/publicaciones/10';

describe('Página de detalle de un tema', () => {
  async function abrir(rol?: Rol, comentarios = [comentario()]): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/temas/10', rol);
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    await pantalla.responder('GET', '/api/foro/publicaciones', [
      publicacion(),
      publicacion({ idPublicacion: 11, titulo: 'Colecciones en Java' }),
    ]);
    await pantalla.responder('GET', DETALLE, { publicacion: publicacion(), comentarios });
    return pantalla;
  }

  async function abrirModerando(
    rol: Rol,
    tema: Parameters<typeof publicacionAdmin>[0] = {},
    coment: Parameters<typeof comentarioAdmin>[0] = {},
  ): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/temas/10', rol);
    await pantalla.responder('GET', '/api/foro/publicaciones', [publicacion()]);
    await responderModeracion(pantalla, tema, coment);
    return pantalla;
  }

  async function responderModeracion(
    pantalla: Pantalla,
    tema: Parameters<typeof publicacionAdmin>[0] = {},
    coment: Parameters<typeof comentarioAdmin>[0] = {},
  ): Promise<void> {
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    await pantalla.responder('GET', '/api/publicaciones', [publicacionAdmin(tema)]);
    await pantalla.responder('GET', '/api/comentarios', [comentarioAdmin(coment)]);
  }

  it('muestra el tema, sus comentarios y otros temas de la categoría', async () => {
    const pantalla = await abrir();
    expect(pantalla.elemento('h1').textContent).toBe('Primeros pasos con Java');
    expect(pantalla.texto).toContain('Empieza por objetos y clases.');
    expect(pantalla.texto).toContain('2 temas publicados');
    expect(pantalla.texto).toContain('Colecciones en Java');
    expect(pantalla.texto).toContain('para comentar');
    expect(pantalla.existeBoton('Eliminar')).toBeFalse();
  });

  it('avisa si el tema no está disponible', async () => {
    const pantalla = await Pantalla.abrir('/temas/10');
    expect(pantalla.texto).toContain('Cargando...');
    await pantalla.responder('GET', DETALLE, null, 404);
    expect(pantalla.texto).toContain('Tema no disponible');
  });

  it('informa los errores del servidor', async () => {
    const pantalla = await Pantalla.abrir('/temas/10');
    await pantalla.responder('GET', '/api/foro/publicaciones', { message: 'Error al listar' }, 500);
    await pantalla.responder('GET', DETALLE, { message: 'Error al consultar' }, 500);
    expect(pantalla.avisos).toContain('Error al listar');
    expect(pantalla.avisos).toContain('Error al consultar');
  });

  it('publica un comentario y actualiza la conversación', async () => {
    const pantalla = await abrir('USUARIO', []);
    expect(pantalla.texto).toContain('Aún no hay comentarios');
    await pantalla.enviar();
    expect(pantalla.texto).toContain('El comentario es un campo obligatorio.');

    await pantalla.escribir({ '#comentario': ' Muy útil ' });
    expect(pantalla.texto).toContain('10/1000');
    await pantalla.enviar();
    const enviado = await pantalla.responder('POST', `${DETALLE}/comentarios`, comentario(), 201);
    expect(enviado).toEqual({ contenido: 'Muy útil' });
    await pantalla.responder('GET', DETALLE, {
      publicacion: publicacion(),
      comentarios: [comentario({ contenido: 'Muy útil', idAutor: 2 })],
    });
    expect(pantalla.texto).toContain('Comentarios (1)');
    expect(pantalla.avisos).toContain('Tu comentario fue publicado.');
  });

  it('conserva el texto si no se pudo comentar', async () => {
    const pantalla = await abrir('USUARIO');
    await pantalla.escribir({ '#comentario': 'Hola a todos' });
    await pantalla.enviar();
    await pantalla.responder('POST', `${DETALLE}/comentarios`, { message: 'No disponible' }, 500);
    expect(pantalla.avisos).toContain('No disponible');
    expect(pantalla.elemento<HTMLTextAreaElement>('#comentario').value).toBe('Hola a todos');
  });

  it('el autor elimina su tema después de confirmar', async () => {
    const pantalla = await abrir('USUARIO');
    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar(false);
    pantalla.sinSolicitudes('DELETE', DETALLE);

    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', DETALLE, null, 204);
    await pantalla.llegaA('/mis-publicaciones');
    expect(pantalla.avisos).toContain('El tema fue eliminado.');
  });

  it('informa si no se pudo eliminar el tema', async () => {
    const pantalla = await abrir('USUARIO');
    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', DETALLE, { message: 'No se pudo eliminar' }, 500);
    expect(pantalla.avisos).toContain('No se pudo eliminar');
  });

  it('el usuario elimina su propio comentario', async () => {
    const pantalla = await abrir('USUARIO', [comentario({ idAutor: 2 })]);
    await pantalla.pulsar('Eliminar comentario');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/foro/comentarios/20', null, 204);
    expect(pantalla.avisos).toContain('Comentario eliminado.');
  });

  it('el moderador banea el tema y un comentario, pero no los elimina', async () => {
    const pantalla = await abrirModerando('MODERADOR');
    expect(pantalla.existeBoton('Eliminar')).toBeFalse();

    await pantalla.pulsar('Banear tema');
    await pantalla.confirmar();
    await pantalla.responder('PATCH', '/api/publicaciones/10/banear', publicacionAdmin({ estado: 'BANEADO' }));
    await responderModeracion(pantalla, { estado: 'BANEADO' });
    expect(pantalla.texto).toContain('Tema baneado.');

    await pantalla.pulsar('Banear comentario');
    await pantalla.confirmar();
    await pantalla.responder('PATCH', '/api/comentarios/20/banear', comentarioAdmin({ estado: 'BANEADO' }));
    expect(pantalla.avisos).toContain('El comentario fue baneado.');
  });

  it('el moderador reactiva el contenido baneado', async () => {
    const pantalla = await abrirModerando('MODERADOR', { estado: 'BANEADO' }, { estado: 'BANEADO' });
    await pantalla.pulsar('Reactivar');
    await pantalla.responder('PATCH', '/api/publicaciones/10/reactivar', publicacionAdmin());
    await pantalla.pulsar('Reactivar comentario');
    await pantalla.responder('PATCH', '/api/comentarios/20/reactivar', comentarioAdmin());
    expect(pantalla.avisos).toContain('El tema vuelve a estar visible.');
    expect(pantalla.avisos).toContain('El comentario vuelve a estar visible.');
  });

  it('el administrador elimina un tema ajeno y vuelve al inicio', async () => {
    const pantalla = await abrirModerando('ADMIN');
    await pantalla.pulsar('Eliminar');
    await pantalla.confirmar();
    await pantalla.responder('DELETE', DETALLE, null, 204);
    await pantalla.llegaA('/');
  });

  it('informa si falla una acción de moderación', async () => {
    const pantalla = await abrirModerando('MODERADOR');
    await pantalla.pulsar('Banear tema');
    await pantalla.confirmar();
    await pantalla.responder('PATCH', '/api/publicaciones/10/banear', null, 403);
    expect(pantalla.avisos).toContain('No tienes permisos');
  });
});
