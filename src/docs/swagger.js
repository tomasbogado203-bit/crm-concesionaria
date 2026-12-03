/**
 * Especificación OpenAPI 3 de las rutas principales del CRM.
 * Se sirve con swagger-ui-express en GET /api-docs (ver src/app.js).
 */

const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
};

const body = (schema) => ({
  required: true,
  content: { 'application/json': { schema: typeof schema === 'string' ? ref(schema) : schema } },
});

const respuestas = (exito, extras = {}) => ({
  ...exito,
  400: { description: 'Datos inválidos (validación Zod)', content: { 'application/json': { schema: ref('Error') } } },
  401: { description: 'Token no proporcionado' },
  403: { description: 'Token inválido o perfil sin permiso' },
  ...extras,
});

const ok = (descripcion) => ({ 200: { description: descripcion } });
const creado = (descripcion) => ({ 201: { description: descripcion } });

const perfiles = (...lista) => `**Perfiles:** ${lista.join(', ')}`;

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CRM Concesionaria API',
    version: '1.0.0',
    description:
      'API REST del CRM automotriz. Todas las rutas (salvo login y showroom público) requieren un JWT ' +
      'en la cabecera `Authorization: Bearer <token>`. Obtenga el token con `POST /auth/login` y ' +
      'cárguelo con el botón **Authorize**.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Desarrollo local' }],
  tags: [
    { name: 'Auth', description: 'Autenticación, menú RBAC y gestión de personal' },
    { name: 'Clientes', description: 'Contactos (Party Model) e historial 360°' },
    { name: 'Oportunidades', description: 'Embudo comercial, transiciones de etapa y seña' },
    { name: 'Facturas', description: 'Facturación fiscal y cobranza' },
    { name: 'Tareas', description: 'Tareas de seguimiento de clientes' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          detalles: {
            type: 'array',
            items: { type: 'object', properties: { campo: { type: 'string' }, mensaje: { type: 'string' } } },
          },
        },
      },
      Login: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@concesionaria.com' },
          password: { type: 'string', example: 'Password123' },
        },
      },
      CrearUsuario: {
        type: 'object',
        required: ['nombre', 'email', 'password', 'rol'],
        properties: {
          nombre: { type: 'string', minLength: 2 },
          apellido: { type: 'string' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          sucursal: { type: 'string', default: 'Central' },
          rol: { type: 'string', enum: ['ADMIN', 'VENDEDOR', 'FACTURADOR', 'TASADOR'] },
        },
      },
      CrearCliente: {
        type: 'object',
        required: ['nombre', 'documento', 'telefono'],
        description: 'Persona física requiere apellido; persona jurídica requiere razonSocial.',
        properties: {
          tipoPersona: { type: 'string', enum: ['FISICA', 'JURIDICA'], default: 'FISICA' },
          nombre: { type: 'string', minLength: 2, example: 'Juan' },
          apellido: { type: 'string', example: 'Pérez' },
          razonSocial: { type: 'string' },
          documento: { type: 'string', minLength: 6, example: '30123456' },
          email: { type: 'string', format: 'email', example: 'juan@mail.com' },
          telefono: { type: 'string', minLength: 6, example: '3624123456' },
          estado: { type: 'string', enum: ['LEAD', 'CLIENTE', 'INACTIVO'], default: 'LEAD' },
        },
      },
      ActualizarCliente: {
        type: 'object',
        properties: {
          nombre: { type: 'string' },
          apellido: { type: 'string' },
          razonSocial: { type: 'string' },
          documento: { type: 'string' },
          email: { type: 'string', format: 'email' },
          telefono: { type: 'string' },
          direccion: { type: 'string' },
          snActivo: { type: 'boolean' },
        },
      },
      Interaccion: {
        type: 'object',
        required: ['canal', 'resumen'],
        properties: {
          canal: { type: 'string', enum: ['WHATSAPP', 'LLAMADA', 'VISITA_SALON', 'EMAIL'] },
          resumen: { type: 'string', minLength: 3 },
        },
      },
      CrearOportunidad: {
        type: 'object',
        required: ['clienteId', 'vehiculoId', 'montoEstimado'],
        properties: {
          clienteId: { type: 'integer', example: 1 },
          vehiculoId: { type: 'integer', example: 1 },
          montoEstimado: { type: 'number', example: 25000000 },
          etapa: {
            type: 'string',
            enum: ['PROSPECTO', 'TEST_DRIVE', 'NEGOCIACION', 'RESERVADO', 'GANADA', 'PERDIDA'],
            default: 'PROSPECTO',
          },
        },
      },
      CambiarEtapa: {
        type: 'object',
        required: ['etapa'],
        properties: {
          etapa: { type: 'string', enum: ['PROSPECTO', 'TEST_DRIVE', 'NEGOCIACION', 'RESERVADO', 'GANADA', 'PERDIDA'] },
          motivoPerdida: { type: 'string' },
        },
      },
      Senia: {
        type: 'object',
        required: ['montoSenia'],
        properties: {
          montoSenia: { type: 'number', example: 500000 },
          metodoPago: {
            type: 'string',
            enum: ['EFECTIVO', 'TRANSFERENCIA', 'CHEQUE', 'PRENDARIO', 'PERMUTA'],
            default: 'TRANSFERENCIA',
          },
          comprobantePago: { type: 'string' },
          fechaVencimiento: { type: 'string', format: 'date' },
          observaciones: { type: 'string' },
        },
      },
      EmitirFactura: {
        type: 'object',
        required: ['clienteId', 'items'],
        properties: {
          oportunidadId: { type: 'integer' },
          clienteId: { type: 'integer', example: 1 },
          tipoComprobante: { type: 'string', enum: ['FACTURA_A', 'FACTURA_B', 'FACTURA_C', 'RECIBO'], default: 'FACTURA_B' },
          puntoVenta: { type: 'string', default: '0001' },
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['descripcion', 'precioUnitario'],
              properties: {
                vehiculoId: { type: 'integer' },
                descripcion: { type: 'string' },
                cantidad: { type: 'integer', default: 1 },
                precioUnitario: { type: 'number' },
              },
            },
          },
        },
      },
      RegistrarPago: {
        type: 'object',
        required: ['metodoPago', 'monto'],
        properties: {
          metodoPago: { type: 'string', enum: ['EFECTIVO', 'TRANSFERENCIA', 'CHEQUE', 'PRENDARIO', 'PERMUTA'] },
          monto: { type: 'number' },
          nroComprobante: { type: 'string' },
        },
      },
      CrearTarea: {
        type: 'object',
        required: ['descripcion', 'fechaVencimiento'],
        properties: {
          descripcion: { type: 'string', minLength: 3, maxLength: 255, example: 'Llamar al cliente que probó el auto' },
          fechaVencimiento: { type: 'string', format: 'date-time', example: '2026-12-10T12:00:00.000Z' },
          clienteId: { type: 'integer', nullable: true, example: 1 },
        },
      },
      ActualizarTarea: {
        type: 'object',
        description: 'Enviar al menos un campo.',
        properties: {
          descripcion: { type: 'string', minLength: 3, maxLength: 255 },
          fechaVencimiento: { type: 'string', format: 'date-time', example: '2026-12-10T12:00:00.000Z' },
          clienteId: { type: 'integer', nullable: true },
          estado: { type: 'string', enum: ['PENDIENTE', 'COMPLETADA'] },
        },
      },
      CambiarEstadoTarea: {
        type: 'object',
        required: ['estado'],
        properties: { estado: { type: 'string', enum: ['PENDIENTE', 'COMPLETADA'] } },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Iniciar sesión y obtener un JWT',
        description: 'Público. Limitado por rate limiting ante intentos repetidos.',
        security: [],
        requestBody: body('Login'),
        responses: {
          200: { description: 'Token JWT y datos del usuario' },
          400: { description: 'Datos inválidos' },
          401: { description: 'Credenciales incorrectas' },
          429: { description: 'Demasiados intentos de login' },
        },
      },
    },
    '/auth/menu': {
      get: {
        tags: ['Auth'],
        summary: 'Menú y programas (PRG) habilitados para el usuario',
        description: perfiles('cualquier usuario autenticado'),
        responses: respuestas(ok('Menús ordenados con sus programas')),
      },
    },
    '/auth/usuarios': {
      get: {
        tags: ['Auth'],
        summary: 'Listar personal',
        description: perfiles('ADMIN'),
        responses: respuestas(ok('Listado de usuarios')),
      },
      post: {
        tags: ['Auth'],
        summary: 'Alta de usuario (el registro público está deshabilitado)',
        description: perfiles('ADMIN'),
        requestBody: body('CrearUsuario'),
        responses: respuestas(creado('Usuario creado'), { 409: { description: 'Email ya registrado' } }),
      },
    },
    '/clientes': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar clientes',
        description: `${perfiles('ADMIN', 'VENDEDOR', 'FACTURADOR')}. Un vendedor solo ve los clientes con los que operó.`,
        responses: respuestas(ok('Listado de clientes')),
      },
      post: {
        tags: ['Clientes'],
        summary: 'Alta de cliente',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('CrearCliente'),
        responses: respuestas(creado('Cliente creado')),
      },
    },
    '/clientes/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Clientes'],
        summary: 'Ficha 360° del cliente',
        description: perfiles('ADMIN', 'VENDEDOR', 'FACTURADOR'),
        responses: respuestas(ok('Ficha con interacciones, oportunidades y facturas'), {
          404: { description: 'Cliente no encontrado' },
        }),
      },
      put: {
        tags: ['Clientes'],
        summary: 'Actualizar cliente',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('ActualizarCliente'),
        responses: respuestas(ok('Cliente actualizado'), { 404: { description: 'Cliente no encontrado' } }),
      },
      delete: {
        tags: ['Clientes'],
        summary: 'Baja lógica de cliente',
        description: perfiles('ADMIN'),
        responses: respuestas(ok('Cliente dado de baja'), { 404: { description: 'Cliente no encontrado' } }),
      },
    },
    '/clientes/{id}/interacciones': {
      parameters: [idParam],
      post: {
        tags: ['Clientes'],
        summary: 'Registrar interacción (llamada, WhatsApp, visita, email)',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('Interaccion'),
        responses: respuestas(creado('Interacción registrada')),
      },
    },
    '/oportunidades': {
      get: {
        tags: ['Oportunidades'],
        summary: 'Listar oportunidades del embudo',
        description: `${perfiles('ADMIN', 'VENDEDOR')}. Un vendedor solo ve las propias.`,
        responses: respuestas(ok('Listado de oportunidades')),
      },
      post: {
        tags: ['Oportunidades'],
        summary: 'Crear oportunidad de venta',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('CrearOportunidad'),
        responses: respuestas(creado('Oportunidad creada'), {
          409: { description: 'El vehículo no está disponible' },
        }),
      },
    },
    '/oportunidades/{id}/etapa': {
      parameters: [idParam],
      patch: {
        tags: ['Oportunidades'],
        summary: 'Mover la oportunidad de etapa',
        description:
          `${perfiles('ADMIN', 'VENDEDOR')}. Valida la matriz de transiciones permitidas. ` +
          'RESERVADO bloquea el vehículo, PERDIDA lo libera.',
        requestBody: body('CambiarEtapa'),
        responses: respuestas(ok('Etapa actualizada'), {
          409: { description: 'Transición no permitida o vehículo ya reservado' },
        }),
      },
    },
    '/oportunidades/{id}/senia': {
      parameters: [idParam],
      post: {
        tags: ['Oportunidades'],
        summary: 'Registrar seña y reservar el vehículo',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('Senia'),
        responses: respuestas(creado('Seña registrada y vehículo reservado'), {
          409: { description: 'Vehículo ya reservado o vendido' },
        }),
      },
    },
    '/facturas': {
      get: {
        tags: ['Facturas'],
        summary: 'Listar facturas',
        description: `${perfiles('ADMIN', 'FACTURADOR')} · permiso FACT_VENTAS_LISTAR`,
        responses: respuestas(ok('Listado de facturas')),
      },
      post: {
        tags: ['Facturas'],
        summary: 'Emitir factura (CAE simulado)',
        description:
          `${perfiles('ADMIN', 'FACTURADOR')} · permiso FACT_VENTAS_EMITIR. ` +
          'Marca la oportunidad como GANADA y el vehículo como VENDIDO.',
        requestBody: body('EmitirFactura'),
        responses: respuestas(creado('Factura emitida'), { 409: { description: 'Vehículo ya vendido' } }),
      },
    },
    '/facturas/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Facturas'],
        summary: 'Detalle de factura',
        description: `${perfiles('ADMIN', 'FACTURADOR')} · permiso FACT_VENTAS_LISTAR`,
        responses: respuestas(ok('Factura con ítems y pagos'), { 404: { description: 'Factura no encontrada' } }),
      },
    },
    '/facturas/{id}/pagos': {
      parameters: [idParam],
      post: {
        tags: ['Facturas'],
        summary: 'Registrar cobro',
        description: `${perfiles('ADMIN', 'FACTURADOR')} · permiso COBRO_REGISTRAR`,
        requestBody: body('RegistrarPago'),
        responses: respuestas(creado('Pago registrado')),
      },
    },
    '/facturas/{id}/anular': {
      parameters: [idParam],
      patch: {
        tags: ['Facturas'],
        summary: 'Anular factura',
        description: `${perfiles('ADMIN', 'FACTURADOR')} · permiso FACT_VENTAS_ANULAR`,
        responses: respuestas(ok('Factura anulada')),
      },
    },
    '/tareas': {
      get: {
        tags: ['Tareas'],
        summary: 'Listar tareas de seguimiento',
        description: `${perfiles('ADMIN', 'VENDEDOR')}. Un vendedor solo ve las propias.`,
        parameters: [
          { name: 'estado', in: 'query', required: false, schema: { type: 'string', enum: ['PENDIENTE', 'COMPLETADA'] } },
        ],
        responses: respuestas(ok('Listado de tareas')),
      },
      post: {
        tags: ['Tareas'],
        summary: 'Crear tarea',
        description: perfiles('ADMIN', 'VENDEDOR'),
        requestBody: body('CrearTarea'),
        responses: respuestas(creado('Tarea creada'), { 404: { description: 'Cliente no encontrado' } }),
      },
    },
    '/tareas/{id}/estado': {
      parameters: [idParam],
      patch: {
        tags: ['Tareas'],
        summary: 'Completar o reabrir una tarea',
        description: perfiles('ADMIN', 'VENDEDOR (solo las propias)'),
        requestBody: body('CambiarEstadoTarea'),
        responses: respuestas(ok('Estado actualizado'), { 404: { description: 'Tarea no encontrada' } }),
      },
    },
    '/tareas/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Tareas'],
        summary: 'Obtener una tarea',
        description: perfiles('ADMIN', 'VENDEDOR (solo las propias)'),
        responses: respuestas(ok('Detalle de la tarea'), { 404: { description: 'Tarea no encontrada' } }),
      },
      patch: {
        tags: ['Tareas'],
        summary: 'Editar una tarea',
        description: perfiles('ADMIN', 'VENDEDOR (solo las propias)'),
        requestBody: body('ActualizarTarea'),
        responses: respuestas(ok('Tarea actualizada'), { 404: { description: 'Tarea no encontrada' } }),
      },
      delete: {
        tags: ['Tareas'],
        summary: 'Eliminar tarea',
        description: perfiles('ADMIN', 'VENDEDOR (solo las propias)'),
        responses: respuestas(ok('Tarea eliminada'), { 404: { description: 'Tarea no encontrada' } }),
      },
    },
  },
};
