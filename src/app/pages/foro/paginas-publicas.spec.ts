import { CATEGORIAS, publicacion } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';

const TEMAS = '/api/foro/publicaciones';
const LISTA_CATEGORIAS = '/api/foro/categorias';

describe('Página de inicio', () => {
  it('muestra categorías, temas recientes y estadísticas', async () => {
    const pantalla = await Pantalla.abrir('/');
    expect(pantalla.texto).toContain('Cargando...');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.responder('GET', TEMAS, [
      publicacion(),
      publicacion({ idPublicacion: 11, titulo: 'Novedades de Angular', idAutor: 3, cantidadComentarios: 4 }),
    ]);
    expect(pantalla.texto).not.toContain('Cargando...');
    expect(pantalla.texto).toContain('Novedades de Angular');
    expect(pantalla.texto).toContain('2Autores');
    expect(pantalla.texto).toContain('3Categorías');
    expect(pantalla.texto).toContain('5Comentarios');
    expect(pantalla.existeBoton('Únete gratis')).toBeTrue();
  });

  it('invita a publicar si hay sesión', async () => {
    const pantalla = await Pantalla.abrir('/', 'USUARIO');
    expect(pantalla.existeBoton('Publicar un tema')).toBeTrue();
  });

  it('informa si el foro no responde', async () => {
    const pantalla = await Pantalla.abrir('/');
    await pantalla.responder('GET', TEMAS, null, 503);
    expect(pantalla.avisos).toContain('No se pudo conectar');
    expect(pantalla.texto).not.toContain('Cargando...');
  });
});

describe('Página de categorías', () => {
  it('lista las categorías con su cantidad de temas', async () => {
    const pantalla = await Pantalla.abrir('/categorias');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.responder('GET', TEMAS, [publicacion()]);
    expect(pantalla.raiz.querySelectorAll('.tarjeta-categoria').length).toBe(3);
    expect(pantalla.texto).toContain('1 tema');
    expect(pantalla.texto).toContain('0 temas');
  });

  it('informa los errores de carga', async () => {
    const pantalla = await Pantalla.abrir('/categorias');
    await pantalla.responder('GET', LISTA_CATEGORIAS, { message: 'Base de datos no disponible' }, 500);
    expect(pantalla.avisos).toContain('Base de datos no disponible');
  });
});

describe('Páginas informativas', () => {
  it('muestra las normas del foro', async () => {
    expect((await Pantalla.abrir('/normas')).elemento('h1').textContent).toContain('ormas');
  });

  it('muestra un aviso si la ruta no existe', async () => {
    const pantalla = await Pantalla.abrir('/ruta-inexistente');
    expect(pantalla.raiz.querySelector('a[href="/"]')).not.toBeNull();
  });
});

describe('Página de búsqueda', () => {
  const ocho = Array.from({ length: 8 }, (_, i) =>
    publicacion({
      idPublicacion: i + 1,
      titulo: `Tema ${i + 1}`,
      fechaCreacion: `2026-11-0${i + 1}T10:00:00`,
      cantidadComentarios: i === 3 ? 9 : 0,
    }),
  );
  const primerTitulo = (pantalla: Pantalla) => pantalla.elemento('.card-title').textContent?.trim();

  it('ordena y pagina los resultados', async () => {
    const pantalla = await Pantalla.abrir('/buscar');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.responder('GET', TEMAS, ocho);
    expect(pantalla.texto).toContain('8 temas encontrados');
    expect(primerTitulo(pantalla)).toBe('Tema 8');
    expect(pantalla.raiz.querySelectorAll('app-tarjeta-publicacion').length).toBe(6);

    await pantalla.pulsar('Siguiente');
    expect(pantalla.raiz.querySelectorAll('app-tarjeta-publicacion').length).toBe(2);
    await pantalla.pulsar('Anterior');
    await pantalla.pulsar('2');
    expect(primerTitulo(pantalla)).toBe('Tema 2');

    await pantalla.elegir('#orden', 'Más antiguos');
    expect(primerTitulo(pantalla)).toBe('Tema 1');
    await pantalla.elegir('#orden', 'Más comentados');
    expect(primerTitulo(pantalla)).toBe('Tema 4');
  });

  it('consulta al servidor con el texto buscado', async () => {
    const pantalla = await Pantalla.abrir('/buscar');
    await pantalla.responder('GET', TEMAS, ocho);
    await pantalla.escribir({ '#texto': ' java ' });
    await pantalla.enviar();
    await pantalla.llegaA('/buscar?q=java');
    await pantalla.responder('GET', `${TEMAS}?q=java`, [publicacion()]);
    expect(pantalla.texto).toContain('1 tema encontrado para "java"');
  });

  it('filtra por categoría y vuelve a mostrar todas', async () => {
    const pantalla = await Pantalla.abrir('/buscar?q=java');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.elegir('#categoria', 'Programación');
    await pantalla.llegaA('/categorias/2?q=java');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.responder('GET', `${TEMAS}?q=java&idCategoria=2`, [publicacion()]);
    expect(pantalla.elemento('h1').textContent).toContain('Programación');
    await pantalla.elegir('#categoria', 'Todas');
    await pantalla.llegaA('/buscar?q=java');
  });

  it('propone publicar si no hay resultados y hay sesión', async () => {
    const pantalla = await Pantalla.abrir('/categorias/2', 'USUARIO');
    await pantalla.responder('GET', LISTA_CATEGORIAS, CATEGORIAS);
    await pantalla.responder('GET', `${TEMAS}?idCategoria=2`, []);
    expect(pantalla.texto).toContain('No encontramos temas');
    expect(pantalla.existeBoton('Sé el primero en publicar')).toBeTrue();
    expect(pantalla.elemento('a.btn-acento').getAttribute('href')).toBe('/temas/nuevo?categoria=2');
  });

  it('informa los errores y deja de cargar', async () => {
    const pantalla = await Pantalla.abrir('/buscar');
    await pantalla.responder('GET', LISTA_CATEGORIAS, { message: 'Error de categorías' }, 500);
    await pantalla.responder('GET', TEMAS, { message: 'Error de búsqueda' }, 500);
    expect(pantalla.avisos).toContain('Error de categorías');
    expect(pantalla.avisos).toContain('Error de búsqueda');
    expect(pantalla.texto).toContain('No encontramos temas');
  });
});
