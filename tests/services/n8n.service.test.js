import { jest } from '@jest/globals';
import { notificarN8n, n8nHabilitado, nombreContacto, EVENTOS_N8N } from '../../src/services/n8n.service.js';
import { armarAvisoTarea } from '../../src/services/tarea.service.js';

describe('Integración N8N - avisos firmados en segundo plano', () => {
  const fetchOriginal = global.fetch;
  let errorLog;

  beforeEach(() => {
    process.env.N8N_WEBHOOK_BASE_URL = 'http://localhost:5678/webhook/';
    process.env.N8N_WEBHOOK_SECRET = 'secreto-compartido-de-prueba';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    delete process.env.N8N_WEBHOOK_BASE_URL;
    delete process.env.N8N_WEBHOOK_SECRET;
    global.fetch = fetchOriginal;
    errorLog.mockRestore();
  });

  it('queda desactivada si no hay URL base configurada', async () => {
    delete process.env.N8N_WEBHOOK_BASE_URL;
    expect(n8nHabilitado()).toBe(false);
    expect(await notificarN8n(EVENTOS_N8N.TAREA_CREADA, {})).toBe(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('envía el evento a la URL correcta con la cabecera X-CRM-Secret', async () => {
    const ok = await notificarN8n(EVENTOS_N8N.TAREA_CREADA, { tareaId: 7 });

    expect(ok).toBe(true);
    const [url, opciones] = global.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:5678/webhook/crm-tarea-creada');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers['X-CRM-Secret']).toBe('secreto-compartido-de-prueba');
    expect(opciones.signal).toBeDefined();

    const cuerpo = JSON.parse(opciones.body);
    expect(cuerpo).toMatchObject({ evento: 'crm-tarea-creada', tareaId: 7 });
    expect(Date.parse(cuerpo.fecha)).not.toBeNaN();
  });

  it('nunca lanza si N8N está caído: devuelve false y lo registra en el log', async () => {
    global.fetch.mockRejectedValue(new Error('connect ECONNREFUSED'));
    await expect(notificarN8n(EVENTOS_N8N.OPORTUNIDAD_CREADA, {})).resolves.toBe(false);
    expect(errorLog).toHaveBeenCalled();
  });

  it('devuelve false si N8N rechaza el aviso (por ejemplo, secreto incorrecto)', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 403 });
    await expect(notificarN8n(EVENTOS_N8N.EMAIL_CLIENTE, {})).resolves.toBe(false);
  });

  it('nombreContacto distingue persona física y jurídica', () => {
    expect(nombreContacto({ nombres: 'Ana', apellido: 'Gómez' })).toBe('Ana Gómez');
    expect(nombreContacto({ tipoPersona: 'JURIDICA', nombres: 'X', razonSocial: 'Autos SA' })).toBe('Autos SA');
    expect(nombreContacto(null)).toBe('');
  });

  it('armarAvisoTarea incluye vendedor, cliente y vencimiento en ISO', () => {
    const aviso = armarAvisoTarea({
      id: 3,
      descripcion: 'Llamar al cliente',
      fechaVencimiento: new Date('2026-12-10T12:00:00.000Z'),
      usuario: { nombreUsuario: 'carlos', mail: 'carlos@concesionaria.com', contacto: { nombres: 'Carlos', apellido: 'Vendedor' } },
      cliente: { nombres: 'Ana', apellido: 'Gómez', telefono: '3624123456', email: 'ana@mail.com' },
    });

    expect(aviso).toEqual({
      tareaId: 3,
      descripcion: 'Llamar al cliente',
      fechaVencimiento: '2026-12-10T12:00:00.000Z',
      vendedor: { nombre: 'Carlos Vendedor', email: 'carlos@concesionaria.com' },
      cliente: { nombre: 'Ana Gómez', telefono: '3624123456', email: 'ana@mail.com' },
    });
  });
});
