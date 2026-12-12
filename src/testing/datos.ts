import {
  CategoriaDto,
  ComentarioAdminDto,
  ComentarioForoDto,
  PublicacionAdminDto,
  PublicacionForoDto,
  UsuarioDto,
} from '../app/core/api/dto';
import { Rol } from '../app/core/models/modelos';

/** Respuestas de ejemplo con el mismo formato JSON que entregan los microservicios. */

export const USUARIOS: Record<Rol, UsuarioDto> = {
  ADMIN: {
    idUsuario: 1,
    nombre: 'Administrador Foro',
    email: 'admin@foro.test',
    rol: 'ADMIN',
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-01T10:00:00',
  },
  USUARIO: {
    idUsuario: 2,
    nombre: 'Ana García',
    email: 'ana@foro.test',
    rol: 'USUARIO',
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-02T10:00:00',
  },
  MODERADOR: {
    idUsuario: 4,
    nombre: 'Moderadora Foro',
    email: 'moderador@foro.test',
    rol: 'MODERADOR',
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-03T10:00:00',
  },
};

export const CATEGORIAS: CategoriaDto[] = [
  { idCategoria: 1, nombre: 'Tecnología', descripcion: 'Noticias y debates sobre tecnología' },
  { idCategoria: 2, nombre: 'Programación', descripcion: 'Consultas sobre lenguajes y desarrollo' },
  { idCategoria: 3, nombre: 'Cocina', descripcion: null },
];

export function publicacion(cambios: Partial<PublicacionForoDto> = {}): PublicacionForoDto {
  return {
    idPublicacion: 10,
    titulo: 'Primeros pasos con Java',
    contenido: 'Compartamos recomendaciones para aprender Java.',
    idAutor: 2,
    autor: 'Ana García',
    idCategoria: 2,
    categoria: 'Programación',
    estado: 'ACTIVO',
    cantidadComentarios: 1,
    fechaCreacion: '2026-11-10T10:00:00',
    ...cambios,
  };
}

export function comentario(cambios: Partial<ComentarioForoDto> = {}): ComentarioForoDto {
  return {
    idComentario: 20,
    idPublicacion: 10,
    tituloPublicacion: 'Primeros pasos con Java',
    contenido: 'Empieza por objetos y clases.',
    idAutor: 3,
    autor: 'Carlos Pérez',
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-11T10:00:00',
    ...cambios,
  };
}

export function publicacionAdmin(cambios: Partial<PublicacionAdminDto> = {}): PublicacionAdminDto {
  return {
    idPublicacion: 10,
    titulo: 'Primeros pasos con Java',
    contenido: 'Compartamos recomendaciones para aprender Java.',
    idUsuario: 2,
    autor: 'Ana García',
    idCategoria: 2,
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-10T10:00:00',
    ...cambios,
  };
}

export function comentarioAdmin(cambios: Partial<ComentarioAdminDto> = {}): ComentarioAdminDto {
  return {
    idComentario: 20,
    contenido: 'Empieza por objetos y clases.',
    idPublicacion: 10,
    idUsuario: 3,
    autor: 'Carlos Pérez',
    estado: 'ACTIVO',
    fechaCreacion: '2026-11-11T10:00:00',
    ...cambios,
  };
}
