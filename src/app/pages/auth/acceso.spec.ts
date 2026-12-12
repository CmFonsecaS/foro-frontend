import { USUARIOS } from '../../../testing/datos';
import { Pantalla } from '../../../testing/pantalla';

const LOGIN = { accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600, rol: 'USUARIO' };

describe('Página de inicio de sesión', () => {
  it('exige completar los campos antes de llamar al servidor', async () => {
    const pantalla = await Pantalla.abrir('/login');
    await pantalla.enviar();
    expect(pantalla.texto).toContain('El correo es un campo obligatorio.');
    expect(pantalla.texto).toContain('La contraseña es un campo obligatorio.');
    pantalla.sinSolicitudes('POST', '/api/auth/login');
  });

  it('ingresa con una cuenta de demostración y vuelve a la página solicitada', async () => {
    const pantalla = await Pantalla.abrir('/login?volver=%2Fcategorias');
    await pantalla.pulsar('Usuario: ana@foro.test');
    await pantalla.enviar();
    const enviado = await pantalla.responder('POST', '/api/auth/login', LOGIN);
    expect(enviado).toEqual({ email: 'ana@foro.test', password: 'DemoForo2026!' });
    await pantalla.responder('GET', '/api/usuarios/me', USUARIOS.USUARIO);
    await pantalla.llegaA('/categorias');
    expect(pantalla.avisos).toContain('Hola, Ana García.');
  });

  it('muestra u oculta la contraseña', async () => {
    const pantalla = await Pantalla.abrir('/login');
    const tipo = () => pantalla.elemento<HTMLInputElement>('#password').type;
    await pantalla.pulsar('Mostrar contraseña');
    expect(tipo()).toBe('text');
    await pantalla.pulsar('Ocultar contraseña');
    expect(tipo()).toBe('password');
  });

  it('avisa si las credenciales son incorrectas y bloquea tras 5 intentos', async () => {
    const pantalla = await Pantalla.abrir('/login');
    for (let i = 0; i < 5; i++) {
      await pantalla.escribir({ '#email': 'ana@foro.test', '#password': 'incorrecta' });
      await pantalla.enviar();
      await pantalla.responder('POST', '/api/auth/login', null, 401);
      expect(pantalla.texto).toContain('Correo o contraseña incorrectos');
      expect(pantalla.elemento<HTMLInputElement>('#password').value).toBe('');
    }
    await pantalla.escribir({ '#password': 'incorrecta' });
    await pantalla.enviar();
    expect(pantalla.texto).toContain('Demasiados intentos fallidos');
    pantalla.sinSolicitudes('POST', '/api/auth/login');
  });

  it('informa si el microservicio no responde', async () => {
    const pantalla = await Pantalla.abrir('/login');
    await pantalla.pulsar('Admin: admin@foro.test');
    await pantalla.enviar();
    await pantalla.responder('POST', '/api/auth/login', null, 504);
    expect(pantalla.texto).toContain('No se pudo conectar con el servidor');
  });
});

describe('Página de registro', () => {
  const DATOS = {
    '#nombre': 'Eva Soto',
    '#email': 'eva@foro.test',
    '#fechaNacimiento': '2000-05-20',
    '#password': 'ClaveSegura1!',
    '#confirmacion': 'ClaveSegura1!',
  };

  async function completar(cambios: Partial<typeof DATOS> = {}): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/registro');
    await pantalla.escribir({ ...DATOS, ...cambios });
    pantalla.elemento('#terminos').click();
    await pantalla.enviar();
    return pantalla;
  }

  it('señala los campos incompletos y las normas sin aceptar', async () => {
    const pantalla = await Pantalla.abrir('/registro');
    await pantalla.enviar();
    expect(pantalla.texto).toContain('El nombre es un campo obligatorio.');
    expect(pantalla.texto).toContain('Debes aceptar las normas');
    expect(pantalla.avisos).toContain('Revisa los campos marcados en rojo.');
  });

  it('rechaza contraseñas distintas y menores de 13 años', async () => {
    const pantalla = await completar({
      '#confirmacion': 'OtraClave1!',
      '#fechaNacimiento': `${new Date().getFullYear() - 5}-01-01`,
    });
    expect(pantalla.texto).toContain('Las contraseñas no coinciden.');
    expect(pantalla.texto).toContain('Debes tener al menos 13 años.');
    pantalla.sinSolicitudes('POST', '/api/usuarios');
  });

  it('crea la cuenta e inicia la sesión', async () => {
    const pantalla = await completar();
    const enviado = await pantalla.responder('POST', '/api/usuarios', USUARIOS.USUARIO, 201);
    expect(enviado).toEqual({ nombre: 'Eva Soto', email: 'eva@foro.test', password: 'ClaveSegura1!' });
    await pantalla.responder('POST', '/api/auth/login', LOGIN);
    await pantalla.responder('GET', '/api/usuarios/me', USUARIOS.USUARIO);
    await pantalla.llegaA('/');
    expect(pantalla.avisos).toContain('Tu cuenta fue creada');
  });

  it('marca el correo si ya está registrado', async () => {
    const pantalla = await completar();
    await pantalla.responder('POST', '/api/usuarios', { message: 'Duplicado' }, 409);
    expect(pantalla.texto).toContain('Este correo ya está registrado.');
  });

  it('muestra el mensaje del servidor ante otro error', async () => {
    const pantalla = await completar();
    await pantalla.responder('POST', '/api/usuarios', { message: 'Datos no válidos' }, 400);
    expect(pantalla.avisos).toContain('Datos no válidos');
  });

  it('muestra la contraseña al presionar el ojo', async () => {
    const pantalla = await Pantalla.abrir('/registro');
    await pantalla.pulsar('Mostrar u ocultar contraseña');
    expect(pantalla.elemento<HTMLInputElement>('#password').type).toBe('text');
  });
});

describe('Página de recuperar contraseña', () => {
  async function pedirCodigo(codigoSimulado: string | null = '123456'): Promise<Pantalla> {
    const pantalla = await Pantalla.abrir('/recuperar');
    await pantalla.escribir({ '#email': ' ANA@foro.test ' });
    await pantalla.enviar();
    const enviado = await pantalla.responder('POST', '/api/auth/recuperar', { mensaje: 'ok', codigoSimulado });
    expect(enviado).toEqual({ email: 'ana@foro.test' });
    return pantalla;
  }

  async function definirPassword(pantalla: Pantalla): Promise<void> {
    await pantalla.escribir({ '#codigo': '123456' });
    await pantalla.enviar();
    await pantalla.escribir({ '#nueva': 'NuevaClave1!', '#confirmar': 'NuevaClave1!' });
    await pantalla.enviar();
  }

  it('valida cada paso antes de continuar', async () => {
    const pantalla = await Pantalla.abrir('/recuperar');
    await pantalla.enviar();
    expect(pantalla.texto).toContain('El correo es un campo obligatorio.');

    await pantalla.escribir({ '#email': 'ana@foro.test' });
    await pantalla.enviar();
    await pantalla.responder('POST', '/api/auth/recuperar', { mensaje: 'ok', codigoSimulado: null });
    expect(pantalla.texto).not.toContain('Correo simulado');
    await pantalla.escribir({ '#codigo': '12ab' });
    await pantalla.enviar();
    expect(pantalla.texto).toContain('Debe tener al menos 6 caracteres.');

    await pantalla.escribir({ '#codigo': '123456' });
    await pantalla.enviar();
    await pantalla.escribir({ '#nueva': 'NuevaClave1!', '#confirmar': 'distinta' });
    await pantalla.enviar();
    expect(pantalla.texto).toContain('Las contraseñas no coinciden.');
    pantalla.sinSolicitudes('POST', '/api/auth/restablecer');
  });

  it('cambia la contraseña con el código recibido', async () => {
    const pantalla = await pedirCodigo();
    expect(pantalla.texto).toContain('tu código es 123456');
    await definirPassword(pantalla);
    const enviado = await pantalla.responder('POST', '/api/auth/restablecer', null, 204);
    expect(enviado).toEqual({ email: 'ana@foro.test', codigo: '123456', passwordNueva: 'NuevaClave1!' });
    await pantalla.llegaA('/login');
    expect(pantalla.avisos).toContain('Ya puedes iniciar sesión');
  });

  it('vuelve a pedir el código si no es válido', async () => {
    const pantalla = await pedirCodigo();
    await definirPassword(pantalla);
    await pantalla.responder('POST', '/api/auth/restablecer', { message: 'Código inválido' }, 400);
    expect(pantalla.avisos).toContain('El código no es válido o expiró');
    expect(pantalla.raiz.querySelector('#codigo')).not.toBeNull();

    await pantalla.pulsar('Volver');
    expect(pantalla.raiz.querySelector('#email')).not.toBeNull();
  });

  it('informa los errores del servidor en ambos pasos', async () => {
    const pantalla = await pedirCodigo();
    await definirPassword(pantalla);
    await pantalla.responder('POST', '/api/auth/restablecer', { message: 'Error al guardar' }, 500);
    expect(pantalla.avisos).toContain('Error al guardar');
  });

  it('informa si no se pudo solicitar el código', async () => {
    const pantalla = await Pantalla.abrir('/recuperar');
    await pantalla.escribir({ '#email': 'ana@foro.test' });
    await pantalla.enviar();
    await pantalla.responder('POST', '/api/auth/recuperar', null, 503);
    expect(pantalla.avisos).toContain('No se pudo conectar');
  });
});
