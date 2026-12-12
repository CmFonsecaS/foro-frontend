/**
 * MODELO (patrón MVC): estructuras de datos del Sistema de Foros en Línea.
 * Reflejan la información que entregan los microservicios.
 */

export type Rol = 'ADMIN' | 'MODERADOR' | 'USUARIO';
export type EstadoUsuario = 'ACTIVO' | 'INACTIVO';
export type EstadoContenido = 'ACTIVO' | 'BANEADO';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  estado: EstadoUsuario;
  fechaCreacion: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  /** Ícono y color son propios de la interfaz (ver estilos-categoria.ts). */
  icono: string;
  color: string;
}

export interface Publicacion {
  id: number;
  titulo: string;
  contenido: string;
  idUsuario: number;
  autor: string;
  idCategoria: number;
  categoria: string;
  colorCategoria: string;
  iconoCategoria: string;
  estado: EstadoContenido;
  fechaCreacion: string;
  cantidadComentarios: number;
}

export interface Comentario {
  id: number;
  contenido: string;
  idPublicacion: number;
  tituloPublicacion: string;
  idUsuario: number;
  autor: string;
  estado: EstadoContenido;
  fechaCreacion: string;
}

/** Publicación junto con los comentarios que puede ver el usuario. */
export interface DetallePublicacion {
  publicacion: Publicacion;
  comentarios: Comentario[];
}

export type DatosPublicacion = Pick<Publicacion, 'titulo' | 'contenido' | 'idCategoria'>;
export type DatosCategoria = Pick<Categoria, 'nombre' | 'descripcion'>;

/** Descripción legible de cada rol y sus privilegios. */
export const ROLES: Record<Rol, { nombre: string; descripcion: string; clase: string }> = {
  ADMIN: {
    nombre: 'Administrador',
    descripcion: 'Gestiona usuarios, categorías y modera todo el contenido.',
    clase: 'text-bg-danger',
  },
  MODERADOR: {
    nombre: 'Moderador',
    descripcion: 'Banea o reactiva temas y comentarios que incumplen las normas.',
    clase: 'text-bg-warning',
  },
  USUARIO: {
    nombre: 'Usuario',
    descripcion: 'Publica temas, comenta y administra su propio contenido.',
    clase: 'text-bg-primary',
  },
};
