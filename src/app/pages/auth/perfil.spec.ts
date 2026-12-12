import { comentario, publicacion, USUARIOS } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';

describe('Página de perfil', () => {
  const DATOS = 'form:has(#nombre)';
  const PASSWORD = 'form:has(#actual)';
  let pantalla: Pantalla;

  beforeEach(async () => {
    pantalla = await Pantalla.abrir('/perfil', 'USUARIO');
  });

  it('muestra los datos y el resumen de participación', async () => {
    await pantalla.responder('GET', '/api/foro/mis-publicaciones', [publicacion(), publicacion({ idPublicacion: 11 })]);
    await pantalla.responder('GET', '/api/foro/mis-comentarios', [comentario()]);
    expect(pantalla.texto).toContain('ana@foro.test');
    expect(pantalla.texto).toContain('2Temas');
    expect(pantalla.texto).toContain('1Comentarios');
    expect(pantalla.elemento<HTMLInputElement>('#nombre').value).toBe('Ana García');
  });

  it('informa si no se pudo cargar la participación', async () => {
    await pantalla.responder('GET', '/api/foro/mis-publicaciones', { message: 'Sin conexión a la base' }, 500);
    expect(pantalla.avisos).toContain('Sin conexión a la base');
  });

  it('guarda el nombre nuevo', async () => {
    await pantalla.escribir({ '#nombre': 'Ana María' });
    await pantalla.enviar(DATOS);
    await pantalla.responder('PUT', '/api/usuarios/me', { ...USUARIOS.USUARIO, nombre: 'Ana María' });
    expect(pantalla.elemento('h1').textContent).toBe('Ana María');
    expect(pantalla.avisos).toContain('Tus datos fueron actualizados.');
  });

  it('descarta los cambios sin guardar', async () => {
    await pantalla.escribir({ '#nombre': 'Otro nombre' });
    await pantalla.pulsar('Descartar cambios');
    expect(pantalla.elemento<HTMLInputElement>('#nombre').value).toBe('Ana García');
  });

  it('pide iniciar sesión nuevamente si cambia el correo', async () => {
    await pantalla.escribir({ '#email': 'nueva@foro.test' });
    await pantalla.enviar(DATOS);
    await pantalla.responder('PUT', '/api/usuarios/me', { ...USUARIOS.USUARIO, email: 'nueva@foro.test' });
    await pantalla.llegaA('/login');
    expect(pantalla.avisos).toContain('inicia sesión con la nueva dirección');
  });

  it('no envía datos inválidos y marca el correo duplicado', async () => {
    await pantalla.escribir({ '#nombre': 'A1' });
    await pantalla.enviar(DATOS);
    pantalla.sinSolicitudes('PUT', '/api/usuarios/me');

    await pantalla.escribir({ '#nombre': 'Ana', '#email': 'admin@foro.test' });
    await pantalla.enviar(DATOS);
    await pantalla.responder('PUT', '/api/usuarios/me', { message: 'Duplicado' }, 409);
    expect(pantalla.texto).toContain('Este correo ya está registrado.');
  });

  it('muestra otros errores al guardar el perfil', async () => {
    await pantalla.escribir({ '#nombre': 'Ana María' });
    await pantalla.enviar(DATOS);
    await pantalla.responder('PUT', '/api/usuarios/me', { message: 'No disponible' }, 500);
    expect(pantalla.avisos).toContain('No disponible');
  });

  describe('cambio de contraseña', () => {
    const cambiar = async (actual: string, nueva: string) => {
      await pantalla.escribir({ '#actual': actual, '#nueva': nueva, '#confirmacion': nueva });
      await pantalla.enviar(PASSWORD);
    };

    it('exige completar los campos', async () => {
      await pantalla.enviar(PASSWORD);
      expect(pantalla.texto).toContain('La contraseña actual es un campo obligatorio.');
    });

    it('rechaza repetir la contraseña actual', async () => {
      await cambiar('DemoForo2026!', 'DemoForo2026!');
      expect(pantalla.avisos).toContain('debe ser distinta de la actual');
      pantalla.sinSolicitudes('PUT', '/api/usuarios/me/password');
    });

    it('actualiza la contraseña y limpia el formulario', async () => {
      await cambiar('DemoForo2026!', 'NuevaClave1!');
      const enviado = await pantalla.responder('PUT', '/api/usuarios/me/password', null, 204);
      expect(enviado).toEqual({ passwordActual: 'DemoForo2026!', passwordNueva: 'NuevaClave1!' });
      expect(pantalla.elemento<HTMLInputElement>('#actual').value).toBe('');
      expect(pantalla.avisos).toContain('Tu contraseña fue actualizada.');
    });

    it('señala la contraseña actual incorrecta', async () => {
      await cambiar('incorrecta', 'NuevaClave1!');
      await pantalla.responder('PUT', '/api/usuarios/me/password', { message: 'x' }, 400);
      expect(pantalla.texto).toContain('La contraseña actual no es correcta.');
    });

    it('muestra otros errores del servidor', async () => {
      await cambiar('DemoForo2026!', 'NuevaClave1!');
      await pantalla.responder('PUT', '/api/usuarios/me/password', { message: 'No disponible' }, 500);
      expect(pantalla.avisos).toContain('No disponible');
    });
  });
});
