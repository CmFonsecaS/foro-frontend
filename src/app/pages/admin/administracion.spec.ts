import { CATEGORIAS, comentarioAdmin, publicacion, publicacionAdmin, USUARIOS } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';
import { Rol } from '../../core/models/modelos';

const CARLOS = { ...USUARIOS.USUARIO, idUsuario: 5, nombre: 'Carlos Pérez', email: 'carlos@foro.test' };

async function responderModeracion(pantalla: Pantalla): Promise<void> {
  await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
  await pantalla.responder('GET', '/api/publicaciones', [
    publicacionAdmin(),
    publicacionAdmin({ idPublicacion: 11, titulo: 'Tema retirado', estado: 'BANEADO' }),
  ]);
  await pantalla.responder('GET', '/api/comentarios', [
    comentarioAdmin(),
    comentarioAdmin({ idComentario: 21, contenido: 'Spam', estado: 'BANEADO' }),
  ]);
}

describe('Resumen de administración', () => {
  it('muestra los totales y los usuarios por rol', async () => {
    const pantalla = await Pantalla.abrir('/admin', 'ADMIN');
    await pantalla.responder('GET', '/api/usuarios', [USUARIOS.ADMIN, USUARIOS.USUARIO, { ...CARLOS, estado: 'INACTIVO' }]);
    await responderModeracion(pantalla);
    expect(pantalla.texto).toContain('3Usuarios');
    expect(pantalla.texto).toContain('2Activos');
    expect(pantalla.texto).toContain('2Baneados');
    expect(pantalla.texto).toContain('USUARIO 2');
  });

  it('informa los errores de carga', async () => {
    const pantalla = await Pantalla.abrir('/admin/resumen', 'ADMIN');
    await pantalla.responder('GET', '/api/usuarios', { message: 'Error de usuarios' }, 500);
    expect(pantalla.avisos).toContain('Error de usuarios');
  });
});

describe('Gestión de usuarios', () => {
  async function abrir(): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/admin/usuarios', 'ADMIN');
    await pantalla.responder('GET', '/api/usuarios', [USUARIOS.ADMIN, USUARIOS.USUARIO, CARLOS]);
    await responderModeracion(pantalla);
    return pantalla;
  }
  const eliminar = (pantalla: Pantalla, fila: number) =>
    pantalla.raiz.querySelectorAll<HTMLElement>('[aria-label="Eliminar usuario"]')[fila].click();

  it('filtra por texto y rol', async () => {
    const pantalla = await abrir();
    await pantalla.escribir({ '#buscarUsuario': 'CARLOS' });
    expect(pantalla.texto).toContain('Usuarios registrados (1)');
    await pantalla.elegir('#rolFiltro', 'Administrador');
    expect(pantalla.texto).toContain('No hay usuarios que coincidan.');
  });

  it('no permite que el administrador modifique su propia cuenta', async () => {
    const pantalla = await abrir();
    expect(pantalla.elemento<HTMLInputElement>('#estado1').disabled).toBeTrue();
    expect(pantalla.elemento<HTMLSelectElement>('#rol1').disabled).toBeTrue();
  });

  it('cambia el rol de un usuario', async () => {
    const pantalla = await abrir();
    await pantalla.elegir('#rol5', 'Moderador');
    const enviado = await pantalla.responder('PATCH', '/api/usuarios/5/rol', { ...CARLOS, rol: 'MODERADOR' });
    expect(enviado).toEqual({ rol: 'MODERADOR' });
    expect(pantalla.avisos).toContain('Carlos Pérez ahora es Moderador.');
  });

  it('desactiva una cuenta y la vuelve a activar', async () => {
    const pantalla = await abrir();
    const alternar = () => pantalla.elemento('#estado5').dispatchEvent(new Event('change'));
    alternar();
    await pantalla.responder('PATCH', '/api/usuarios/5/estado', { ...CARLOS, estado: 'INACTIVO' });
    expect(pantalla.avisos).toContain('quedó inactiva');
    alternar();
    expect(await pantalla.responder('PATCH', '/api/usuarios/5/estado', CARLOS)).toEqual({ estado: 'ACTIVO' });
  });

  it('recarga la lista si el servidor rechaza un cambio', async () => {
    const pantalla = await abrir();
    await pantalla.elegir('#rol5', 'Moderador');
    await pantalla.responder('PATCH', '/api/usuarios/5/rol', { message: 'Cambio rechazado' }, 409);
    await pantalla.responder('GET', '/api/usuarios', [USUARIOS.ADMIN, CARLOS]);
    expect(pantalla.avisos).toContain('Cambio rechazado');

    pantalla.elemento('#estado5').dispatchEvent(new Event('change'));
    await pantalla.responder('PATCH', '/api/usuarios/5/estado', { message: 'Estado rechazado' }, 409);
    await pantalla.responder('GET', '/api/usuarios', { message: 'Error al recargar' }, 500);
    expect(pantalla.avisos).toContain('Error al recargar');
  });

  it('no elimina a un usuario con publicaciones', async () => {
    const pantalla = await abrir();
    eliminar(pantalla, 1);
    expect(pantalla.avisos).toContain('Desactívalo en lugar de eliminarlo');
  });

  it('elimina a un usuario sin contenido', async () => {
    const pantalla = await abrir();
    eliminar(pantalla, 2);
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/usuarios/5', { message: 'Error al eliminar' }, 500);
    expect(pantalla.avisos).toContain('Error al eliminar');

    eliminar(pantalla, 2);
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/usuarios/5', null, 204);
    expect(pantalla.texto).toContain('Usuarios registrados (2)');
  });

  it('informa los errores de carga', async () => {
    const pantalla = await Pantalla.abrir('/admin/usuarios', 'ADMIN');
    await pantalla.responder('GET', '/api/usuarios', { message: 'Error de usuarios' }, 500);
    expect(pantalla.avisos).toContain('Error de usuarios');
  });
});

describe('Gestión de categorías', () => {
  async function abrir(): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/admin/categorias', 'ADMIN');
    await pantalla.responder('GET', '/api/foro/publicaciones', [publicacion()]);
    await responderModeracion(pantalla);
    return pantalla;
  }
  const accion = async (pantalla: Pantalla, nombre: 'Editar' | 'Eliminar', fila: number) => {
    pantalla.raiz.querySelectorAll<HTMLElement>(`[aria-label="${nombre}"]`)[fila].click();
    await pantalla.actualizar();
  };

  it('valida los campos y evita nombres repetidos', async () => {
    const pantalla = await abrir();
    await pantalla.enviar();
    expect(pantalla.texto).toContain('La descripción es un campo obligatorio.');
    await pantalla.escribir({ '#nombreCat': 'programación' });
    expect(pantalla.texto).toContain('Ya existe un registro con este nombre.');
    pantalla.sinSolicitudes('POST', '/api/categorias');
  });

  it('crea una categoría', async () => {
    const pantalla = await abrir();
    await pantalla.escribir({ '#nombreCat': 'Viajes', '#descripcionCat': 'Destinos y consejos' });
    await pantalla.enviar();
    const creada = { idCategoria: 4, nombre: 'Viajes', descripcion: 'Destinos y consejos' };
    await pantalla.responder('POST', '/api/categorias', creada, 201);
    await pantalla.responder('GET', '/api/foro/categorias', [...CATEGORIAS, creada]);
    expect(pantalla.texto).toContain('Viajes');
    expect(pantalla.avisos).toContain('Categoría creada.');
    expect(pantalla.elemento<HTMLInputElement>('#nombreCat').value).toBe('');
  });

  it('edita una categoría o cancela la edición', async () => {
    const pantalla = await abrir();
    await accion(pantalla, 'Editar', 1);
    expect(pantalla.elemento<HTMLInputElement>('#nombreCat').value).toBe('Programación');
    await pantalla.pulsar('Cancelar');
    expect(pantalla.texto).toContain('Nueva categoría');

    await accion(pantalla, 'Editar', 1);
    await pantalla.enviar();
    await pantalla.responder('PUT', '/api/categorias/2', CATEGORIAS[1]);
    await pantalla.responder('GET', '/api/foro/categorias', CATEGORIAS);
    expect(pantalla.avisos).toContain('Categoría actualizada.');
  });

  it('informa si no se pudo guardar', async () => {
    const pantalla = await abrir();
    await pantalla.escribir({ '#nombreCat': 'Viajes', '#descripcionCat': 'Destinos y consejos' });
    await pantalla.enviar();
    await pantalla.responder('POST', '/api/categorias', { message: 'Nombre en uso' }, 409);
    expect(pantalla.avisos).toContain('Nombre en uso');
  });

  it('solo elimina categorías sin temas', async () => {
    const pantalla = await abrir();
    await accion(pantalla, 'Eliminar', 1);
    expect(pantalla.avisos).toContain('tiene temas asociados');

    await accion(pantalla, 'Eliminar', 2);
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/categorias/3', { message: 'No se pudo eliminar' }, 500);
    expect(pantalla.avisos).toContain('No se pudo eliminar');

    await accion(pantalla, 'Eliminar', 2);
    await pantalla.confirmar();
    await pantalla.responder('DELETE', '/api/categorias/3', null, 204);
    expect(pantalla.texto).not.toContain('Cocina');
  });

  it('informa los errores de carga', async () => {
    const pantalla = await Pantalla.abrir('/admin/categorias', 'ADMIN');
    await pantalla.responder('GET', '/api/comentarios', { message: 'Error de comentarios' }, 500);
    expect(pantalla.avisos).toContain('Error de comentarios');
  });
});

describe('Panel de moderación', () => {
  async function abrir(rol: Rol = 'MODERADOR'): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/moderacion', rol);
    await responderModeracion(pantalla);
    return pantalla;
  }

  it('muestra el resumen y filtra por estado y texto', async () => {
    const pantalla = await abrir();
    expect(pantalla.texto).toContain('Temas baneados1');
    await pantalla.elegir('#filtro', 'Baneados');
    expect(pantalla.raiz.querySelectorAll('tbody tr').length).toBe(1);
    expect(pantalla.texto).toContain('Tema retirado');
    await pantalla.escribir({ '#buscarMod': 'no existe' });
    expect(pantalla.texto).toContain('No hay temas con ese filtro.');
    await pantalla.pulsar('Comentarios');
    expect(pantalla.texto).toContain('No hay comentarios con ese filtro.');
  });

  it('banea y reactiva temas', async () => {
    const pantalla = await abrir();
    await pantalla.pulsar('Banear');
    await pantalla.confirmar(false);
    pantalla.sinSolicitudes('PATCH', '/api/publicaciones/10/banear');

    await pantalla.pulsar('Banear');
    await pantalla.confirmar();
    await pantalla.responder('PATCH', '/api/publicaciones/10/banear', publicacionAdmin({ estado: 'BANEADO' }));
    expect(pantalla.texto).toContain('Temas baneados2');
    await pantalla.pulsar('Reactivar');
    await pantalla.responder('PATCH', '/api/publicaciones/10/reactivar', publicacionAdmin());
    expect(pantalla.texto).toContain('Temas baneados1');
  });

  it('banea y reactiva comentarios', async () => {
    const pantalla = await abrir();
    await pantalla.pulsar('Comentarios');
    await pantalla.pulsar('Banear');
    await pantalla.confirmar();
    await pantalla.responder('PATCH', '/api/comentarios/20/banear', comentarioAdmin({ estado: 'BANEADO' }));
    expect(pantalla.texto).toContain('Comentarios baneados2');
    await pantalla.pulsar('Reactivar');
    await pantalla.responder('PATCH', '/api/comentarios/20/reactivar', comentarioAdmin());
    expect(pantalla.avisos).toContain('El comentario fue reactivado.');
    await pantalla.pulsar('Temas');
    expect(pantalla.texto).toContain('Primeros pasos con Java');
  });

  it('informa los errores de carga y de moderación', async () => {
    const pantalla = await abrir('ADMIN');
    await pantalla.pulsar('Reactivar');
    await pantalla.responder('PATCH', '/api/publicaciones/11/reactivar', { message: 'Error al reactivar' }, 500);
    expect(pantalla.avisos).toContain('Error al reactivar');
  });

  it('informa si no se pudo cargar el contenido', async () => {
    const pantalla = await Pantalla.abrir('/moderacion', 'MODERADOR');
    await pantalla.responder('GET', '/api/publicaciones', { message: 'Error de carga' }, 500);
    expect(pantalla.avisos).toContain('Error de carga');
    expect(pantalla.texto).not.toContain('Cargando...');
  });
});
