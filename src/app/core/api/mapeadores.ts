import { estiloCategoria } from '../models/estilos-categoria';
import { Categoria, Comentario, DetallePublicacion, Publicacion, Usuario } from '../models/modelos';
import {
  CategoriaDto,
  ComentarioAdminDto,
  ComentarioForoDto,
  DetalleForoDto,
  PublicacionAdminDto,
  PublicacionForoDto,
  UsuarioDto,
} from './dto';

/**
 * Patrón ADAPTER: traduce las respuestas de los microservicios al modelo de la aplicación.
 * foro-service y administracion-service describen el mismo contenido con campos distintos.
 */

export function aUsuario(d: UsuarioDto): Usuario {
  return {
    id: d.idUsuario,
    nombre: d.nombre,
    email: d.email,
    rol: d.rol,
    estado: d.estado,
    fechaCreacion: d.fechaCreacion ?? '',
  };
}

export function aCategoria(d: CategoriaDto): Categoria {
  return { id: d.idCategoria, nombre: d.nombre, descripcion: d.descripcion ?? '', ...estiloCategoria(d.nombre) };
}

export function aPublicacion(d: PublicacionForoDto): Publicacion {
  const estilo = estiloCategoria(d.categoria);
  return {
    id: d.idPublicacion,
    titulo: d.titulo,
    contenido: d.contenido,
    idUsuario: d.idAutor,
    autor: d.autor,
    idCategoria: d.idCategoria,
    categoria: d.categoria,
    colorCategoria: estilo.color,
    iconoCategoria: estilo.icono,
    estado: d.estado,
    fechaCreacion: d.fechaCreacion ?? '',
    cantidadComentarios: d.cantidadComentarios,
  };
}

export function aComentario(d: ComentarioForoDto): Comentario {
  return {
    id: d.idComentario,
    contenido: d.contenido,
    idPublicacion: d.idPublicacion,
    tituloPublicacion: d.tituloPublicacion,
    idUsuario: d.idAutor,
    autor: d.autor,
    estado: d.estado,
    fechaCreacion: d.fechaCreacion ?? '',
  };
}

export function aDetalle(d: DetalleForoDto): DetallePublicacion {
  return { publicacion: aPublicacion(d.publicacion), comentarios: d.comentarios.map(aComentario) };
}

/** administracion-service entrega solo el id de la categoría y no cuenta los comentarios. */
export function aPublicacionAdmin(
  d: PublicacionAdminDto,
  categorias: Categoria[],
  comentarios: ComentarioAdminDto[],
): Publicacion {
  const categoria = categorias.find((c) => c.id === d.idCategoria);
  return aPublicacion({
    ...d,
    idAutor: d.idUsuario,
    autor: d.autor ?? `Usuario #${d.idUsuario}`,
    categoria: categoria?.nombre ?? 'Sin categoría',
    cantidadComentarios: comentarios.filter((c) => c.idPublicacion === d.idPublicacion && c.estado === 'ACTIVO').length,
  });
}

export function aComentarioAdmin(d: ComentarioAdminDto, publicaciones: PublicacionAdminDto[]): Comentario {
  return aComentario({
    ...d,
    idAutor: d.idUsuario,
    autor: d.autor ?? `Usuario #${d.idUsuario}`,
    tituloPublicacion: publicaciones.find((p) => p.idPublicacion === d.idPublicacion)?.titulo ?? '—',
  });
}
