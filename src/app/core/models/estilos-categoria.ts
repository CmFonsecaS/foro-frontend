/**
 * Ícono y color con que se muestra cada categoría.
 * Las categorías viven en Oracle; aquí solo se define su apariencia.
 */
export interface EstiloCategoria {
  icono: string;
  color: string;
}

const ESTILOS: Record<string, EstiloCategoria> = {
  tecnologia: { icono: 'bi-cpu', color: '#2563eb' },
  programacion: { icono: 'bi-code-slash', color: '#0f766e' },
  videojuegos: { icono: 'bi-controller', color: '#7c3aed' },
  educacion: { icono: 'bi-mortarboard', color: '#c2410c' },
  ciencia: { icono: 'bi-rocket-takeoff', color: '#be123c' },
  'cine y series': { icono: 'bi-film', color: '#a16207' },
  musica: { icono: 'bi-music-note-beamed', color: '#9333ea' },
  deportes: { icono: 'bi-trophy', color: '#15803d' },
  libros: { icono: 'bi-book', color: '#92400e' },
};

const COLORES = ['#1f3a5f', '#0e7490', '#4d7c0f', '#b45309', '#a21caf'];

/** Busca el estilo por nombre (sin tildes ni mayúsculas); si no existe, asigna un color fijo. */
export function estiloCategoria(nombre: string): EstiloCategoria {
  const clave = nombre
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const suma = [...clave].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return ESTILOS[clave] ?? { icono: 'bi-chat-heart', color: COLORES[suma % COLORES.length] };
}
