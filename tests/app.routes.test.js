import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

describe('Pruebas de Integración de Endpoints y Seguridad (Supertest + Jest - Clase 8)', () => {
  const JWT_SECRET = process.env.JWT_SECRET;

  // Generar tokens de prueba
  const tokenVendedor = jwt.sign(
    { id: 1, email: 'vendedor@test.com', perfiles: ['VENDEDOR'] },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const tokenFacturador = jwt.sign(
    { id: 2, email: 'facturador@test.com', perfiles: ['FACTURADOR'] },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const tokenAdmin = jwt.sign(
    { id: 99, email: 'admin@test.com', perfiles: ['ADMIN'] },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  describe('1. Endpoint de Salud (Health)', () => {
    it('GET /health debe responder 200 OK y estado "ok"', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });

    it('GET / debe responder 200 y explicar que es la API', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('mensaje');
      expect(res.body.mensaje).toContain('CRM Concesionaria');
    });
  });

  describe('2. Control de Acceso: Bloqueo sin autenticación (401)', () => {
    it('GET /clientes sin token debe rechazar con 401 Unauthorized', async () => {
      const res = await request(app).get('/clientes');
      expect(res.status).toBe(401);
      expect(res.body.error).toContain('Token no proporcionado');
    });

    it('POST /facturas sin token debe rechazar con 401', async () => {
      const res = await request(app).post('/facturas').send({});
      expect(res.status).toBe(401);
    });

    it('GET /vehiculos sin token debe rechazar con 401', async () => {
      const res = await request(app).get('/vehiculos');
      expect(res.status).toBe(401);
    });

    it('GET /tareas sin token debe rechazar con 401', async () => {
      const res = await request(app).get('/tareas');
      expect(res.status).toBe(401);
    });
  });

  describe('3. Control de Acceso por Perfiles / RBAC Estricto (403)', () => {
    it('VENDEDOR no debe poder crear usuarios administrativos (POST /auth/usuarios) -> 403', async () => {
      const res = await request(app)
        .post('/auth/usuarios')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({
          nombre: 'Hacker',
          email: 'hack@test.com',
          password: 'password123',
          rol: 'ADMIN',
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Acceso denegado');
    });

    it('VENDEDOR no debe poder listar usuarios (GET /auth/usuarios) -> 403', async () => {
      const res = await request(app)
        .get('/auth/usuarios')
        .set('Authorization', `Bearer ${tokenVendedor}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Acceso denegado');
    });

    it('Cualquier intento de registro público anónimo (POST /auth/registro) debe ser denegado con 403', async () => {
      const res = await request(app).post('/auth/registro').send({
        nombre: 'Cualquiera',
        email: 'anon@test.com',
        password: 'password123',
      });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('deshabilitado');
    });

    it('VENDEDOR no debe poder emitir facturas fiscales (POST /facturas) -> 403', async () => {
      const res = await request(app)
        .post('/facturas')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({
          clienteId: 1,
          items: [{ descripcion: 'Auto', precioUnitario: 1000000 }],
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('FACTURADOR');
    });

    it('VENDEDOR no debe poder eliminar clientes físicamente/lógicamente (DELETE /clientes/:id) -> 403', async () => {
      const res = await request(app)
        .delete('/clientes/1')
        .set('Authorization', `Bearer ${tokenVendedor}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('ADMIN');
    });

    it('VENDEDOR no debe poder dar de alta vehículos de stock (POST /vehiculos) -> 403', async () => {
      const res = await request(app)
        .post('/vehiculos')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({
          vin: 'TEST123456789',
          marca: 'Ford',
          modelo: 'Focus',
          version: 'SE',
          anio: 2022,
          precioVenta: 18000000,
        });

      expect(res.status).toBe(403);
    });

    it('FACTURADOR no debe poder agendar pruebas de manejo (POST /test-drives) -> 403', async () => {
      const res = await request(app)
        .post('/test-drives')
        .set('Authorization', `Bearer ${tokenFacturador}`)
        .send({
          clienteId: 1,
          vehiculoId: 1,
          fechaHora: new Date().toISOString(),
          licenciaConducir: 'B1-1234',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('4. Validación de Esquemas y Códigos de Error (400 Zod)', () => {
    it('POST /auth/usuarios con payload inválido debe responder 400 con detalles de Zod', async () => {
      const res = await request(app)
        .post('/auth/usuarios')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          nombre: 'A',
          email: 'invalido',
          password: '123',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Error de validación');
      expect(Array.isArray(res.body.detalles)).toBe(true);
    });

    it('PATCH /oportunidades/1/etapa con etapa no enumerada debe responder 400', async () => {
      const res = await request(app)
        .patch('/oportunidades/1/etapa')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({ etapa: 'ESTADO_FANTASMA' });

      expect(res.status).toBe(400);
    });
  });

  describe('5. Salón Virtual Público (Endpoints accesibles sin autenticación)', () => {
    it('POST /vehiculos/publico/solicitud sin campos requeridos debe responder 400 sin pedir JWT', async () => {
      const res = await request(app)
        .post('/vehiculos/publico/solicitud')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Error de validación');
      expect(Array.isArray(res.body.detalles)).toBe(true);
      const camposConError = res.body.detalles.map((d) => d.campo);
      expect(camposConError).toContain('nombre');
      expect(camposConError).toContain('telefono');
      expect(camposConError).toContain('vehiculoId');
    });
  });

  describe('6. Tareas de seguimiento (RBAC y validación)', () => {
    it('GET /tareas sin token debe responder 401', async () => {
      const res = await request(app).get('/tareas');
      expect(res.status).toBe(401);
    });

    it('GET /tareas con perfil FACTURADOR debe responder 403', async () => {
      const res = await request(app).get('/tareas').set('Authorization', `Bearer ${tokenFacturador}`);
      expect(res.status).toBe(403);
    });

    it('POST /tareas sin descripción ni fecha debe responder 400', async () => {
      const res = await request(app)
        .post('/tareas')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({ descripcion: 'x' });

      expect(res.status).toBe(400);
      const campos = res.body.detalles.map((d) => d.campo);
      expect(campos).toEqual(expect.arrayContaining(['descripcion', 'fechaVencimiento']));
    });

    it('PATCH /tareas/:id/estado con estado inválido debe responder 400', async () => {
      const res = await request(app)
        .patch('/tareas/1/estado')
        .set('Authorization', `Bearer ${tokenVendedor}`)
        .send({ estado: 'ARCHIVADA' });

      expect(res.status).toBe(400);
    });
  });

  describe('7. Cabeceras de seguridad y documentación', () => {
    it('helmet agrega cabeceras de seguridad y oculta X-Powered-By', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toBeDefined();
      expect(res.headers['x-powered-by']).toBeUndefined();
    });

    it('un token firmado con el antiguo secreto de respaldo es rechazado', async () => {
      const tokenFalso = jwt.sign({ id: 1, perfiles: ['ADMIN'] }, 'secreto_default');
      const res = await request(app).get('/clientes').set('Authorization', `Bearer ${tokenFalso}`);
      expect(res.status).toBe(403);
    });

    it('GET /api-docs.json expone la especificación OpenAPI', async () => {
      const res = await request(app).get('/api-docs.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toMatch(/^3./);
      expect(Object.keys(res.body.paths)).toEqual(
        expect.arrayContaining(['/auth/login', '/clientes', '/oportunidades', '/facturas', '/tareas'])
      );
    });
  });
});
