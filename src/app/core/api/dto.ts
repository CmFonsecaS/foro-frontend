import { EstadoContenido, EstadoUsuario, Rol } from '../models/modelos';

/** Respuestas JSON de los microservicios, tal como las entrega cada API. */

export interface LoginDto {
  accessToken: string;
  tokenType: string;
  /** Vigencia del token en segundos. */
  expiresIn: number;
  rol: Rol;
}

export interface RecuperacionDto {
  mensaje: string;
  /** Solo llega cuando usuarios-service simula el envío del correo. */
  codigoSimulado: string | null;
}

export interface UsuarioDto {
  idUsuario: number;
  nombre: string;
  email: string;
  rol: Rol;
  estado: EstadoUsuario;
  fechaCreacion: string | null;
}

export interface CategoriaDto {
  idCategoria: number;
  nombre: string;
  descripcion: string | null;
}

/** Publicación según foro-service. */
export interface PublicacionForoDto {
  idPublicacion: number;
  titulo: string;
  contenido: string;
  idAutor: number;
  autor: string;
  idCategoria: number;
  categoria: string;
  estado: EstadoContenido;
  cantidadComentarios: number;
  fechaCreacion: string | null;
}

/** Comentario según foro-service. */
export interface ComentarioForoDto {
  idComentario: number;
  idPublicacion: number;
  tituloPublicacion: string;
  contenido: string;
  idAutor: number;
  autor: string;
  estado: EstadoContenido;
  fechaCreacion: string | null;
}

export interface DetalleForoDto {
  publicacion: PublicacionForoDto;
  comentarios: ComentarioForoDto[];
}

/** Publicación según administracion-service. */
export interface PublicacionAdminDto {
  idPublicacion: number;
  titulo: string;
  contenido: string;
  idUsuario: number;
  autor: string | null;
  idCategoria: number;
  estado: EstadoContenido;
  fechaCreacion: string | null;
}

/** Comentario según administracion-service. */
export interface ComentarioAdminDto {
  idComentario: number;
  contenido: string;
  idPublicacion: number;
  idUsuario: number;
  autor: string | null;
  estado: EstadoContenido;
  fechaCreacion: string | null;
}
