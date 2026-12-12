import { CATEGORIAS, comentario, comentarioAdmin, publicacion, publicacionAdmin, USUARIOS } from '../../../testing/datos';
import { aCategoria, aComentario, aComentarioAdmin, aDetalle, aPublicacion, aPublicacionAdmin, aUsuario } from './mapeadores';

describe('mapeadores (patrón Adapter)', () => {
  const categorias = CATEGORIAS.map(aCategoria);

  it('convierte un usuario y tolera la fecha vacía', () => {
    expect(aUsuario(USUARIOS.ADMIN).id).toBe(1);
    expect(aUsuario({ ...USUARIOS.ADMIN, fechaCreacion: null }).fechaCreacion).toBe('');
  });

  it('agrega ícono y color a la categoría', () => {
    expect(categorias[0]).toEqual({
      id: 1,
      nombre: 'Tecnología',
      descripcion: 'Noticias y debates sobre tecnología',
      icono: 'bi-cpu',
      color: '#2563eb',
    });
    expect(categorias[2].descripcion).toBe('');
  });

  it('convierte el detalle de foro-service', () => {
    const detalle = aDetalle({ publicacion: publicacion(), comentarios: [comentario()] });
    expect(detalle.publicacion.idUsuario).toBe(2);
    expect(detalle.publicacion.iconoCategoria).toBe('bi-code-slash');
    expect(detalle.comentarios[0].tituloPublicacion).toBe('Primeros pasos con Java');
  });

  it('tolera las fechas vacías en publicaciones y comentarios', () => {
    expect(aPublicacion(publicacion({ fechaCreacion: null })).fechaCreacion).toBe('');
    expect(aComentario(comentario({ fechaCreacion: null })).fechaCreacion).toBe('');
  });

  it('completa la publicación de administracion-service con categoría y comentarios activos', () => {
    const comentarios = [
      comentarioAdmin(),
      comentarioAdmin({ idComentario: 21, estado: 'BANEADO' }),
      comentarioAdmin({ idComentario: 22, idPublicacion: 99 }),
    ];
    const p = aPublicacionAdmin(publicacionAdmin(), categorias, comentarios);
    expect(p.categoria).toBe('Programación');
    expect(p.cantidadComentarios).toBe(1);
  });

  it('usa valores de respaldo si faltan el autor, la categoría o el tema', () => {
    const p = aPublicacionAdmin(publicacionAdmin({ autor: null, idCategoria: 99 }), categorias, []);
    expect(p.autor).toBe('Usuario #2');
    expect(p.categoria).toBe('Sin categoría');

    const c = aComentarioAdmin(comentarioAdmin({ autor: null }), []);
    expect(c.autor).toBe('Usuario #3');
    expect(c.tituloPublicacion).toBe('—');
    expect(aComentarioAdmin(comentarioAdmin(), [publicacionAdmin()]).tituloPublicacion).toBe('Primeros pasos con Java');
  });
});
