// Documentación OpenAPI 3.0 de la API (se muestra con Swagger UI en /api-docs).
// Es un objeto JavaScript común: describe rutas, cuerpos de petición y respuestas.

const ETAPAS = ['PROSPECTO', 'TEST_DRIVE', 'NEGOCIACION', 'RESERVADO', 'GANADA', 'PERDIDA'];
const METODOS_PAGO = ['EFECTIVO', 'TRANSFERENCIA', 'CHEQUE', 'PRENDARIO', 'PERMUTA'];

const seguridad = [{ bearerAuth: [] }];

const respuesta = (descripcion) => ({ description: descripcion });

const errores = {
  400: respuesta('Datos inválidos (falla la validación con Zod)'),
  401: respuesta('Falta el token o es inválido'),
  403: respuesta('El perfil del usuario no tiene permiso para esta ruta'),
  404: respuesta('Recurso no encontrado'),
  409: respuesta('Conflicto con una regla de negocio (por ejemplo, vehículo ya reservado)'),
};

const cuerpoJson = (schema) => ({
  required: true,
  content: { 'application/json': { schema } },
});

const idEnRuta = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer' },
  description: 'ID del recurso',
};

const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CRM Concesionaria API',
    version: '1.0.0',
    description:
      'API REST del CRM de la concesionaria (Proyecto II, INCADE). ' +
      'Para probar las rutas protegidas: hacé POST /auth/login, copiá el token y ' +
      'apretá el botón "Authorize" de arriba.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Desarrollo local' }],
  tags: [
    { name: 'Auth', description: 'Login, menú por perfil y gestión de usuarios' },
    { name: 'Clientes', description: 'Contactos, fichas 360° e interacciones' },
    { name: 'Oportunidades', description: 'Pipeline de ventas con transiciones de etapa' },
    { name: 'Facturas', description: 'Facturación con CAE simulado, pagos y anulación' },
    { name: 'Tareas', description: 'Tareas de seguimiento por usuario' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    // ---------------------------------------------------------------- AUTH
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Iniciar sesión',
        description: 'Devuelve un JWT. Límite: 5 intentos cada 15 minutos.',
        requestBody: cuerpoJson({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'admin@concesionaria.com' },
            password: { type: 'string', example: 'Password123' },
          },
        }),
        responses: {
          200: respuesta('Login correcto: devuelve el token y los datos del usuario'),
          400: errores[400],
          401: respuesta('Credenciales inválidas'),
          429: respuesta('Demasiados intentos de inicio de sesión'),
        },
      },
    },
    '/auth/menu': {
      get: {
        tags: ['Auth'],
        summary: 'Menú dinámico según el perfil del usuario',
        security: seguridad,
        responses: { 200: respuesta('Menús y programas permitidos'), 401: errores[401] },
      },
    },
    '/auth/usuarios': {
      post: {
        tags: ['Auth'],
        summary: 'Crear un usuario (solo ADMIN)',
        description: 'El registro público está deshabilitado: solo un ADMIN da de alta usuarios.',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['nombre', 'email', 'password', 'rol'],
          properties: {
            nombre: { type: 'string', example: 'Laura' },
            apellido: { type: 'string', example: 'Gómez' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            sucursal: { type: 'string', example: 'Central' },
            rol: { type: 'string', enum: ['ADMIN', 'VENDEDOR', 'FACTURADOR', 'TASADOR'] },
          },
        }),
        responses: { 201: respuesta('Usuario creado'), 400: errores[400], 401: errores[401], 403: errores[403] },
      },
    },

    // ------------------------------------------------------------ CLIENTES
    '/clientes': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar clientes',
        description: 'ADMIN ve todos. VENDEDOR ve solo los clientes con los que tiene relación.',
        security: seguridad,
        responses: { 200: respuesta('Lista de clientes'), 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Clientes'],
        summary: 'Crear un cliente (ADMIN, VENDEDOR)',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['nombre', 'documento', 'telefono'],
          properties: {
            tipoPersona: { type: 'string', enum: ['FISICA', 'JURIDICA'], default: 'FISICA' },
            nombre: { type: 'string', example: 'Marcos' },
            apellido: { type: 'string', example: 'Pérez', description: 'Obligatorio si es persona física' },
            razonSocial: { type: 'string', description: 'Obligatoria si es persona jurídica' },
            documento: { type: 'string', example: '30111222' },
            email: { type: 'string', format: 'email' },
            telefono: { type: 'string', example: '3764123456' },
            estado: { type: 'string', enum: ['LEAD', 'CLIENTE', 'INACTIVO'], default: 'LEAD' },
          },
        }),
        responses: { 201: respuesta('Cliente creado'), 400: errores[400], 401: errores[401], 403: errores[403] },
      },
    },
    '/clientes/{id}': {
      get: {
        tags: ['Clientes'],
        summary: 'Ficha 360° del cliente',
        security: seguridad,
        parameters: [idEnRuta],
        responses: { 200: respuesta('Ficha del cliente con su historial'), 401: errores[401], 403: errores[403], 404: errores[404] },
      },
    },
    '/clientes/{id}/interacciones': {
      post: {
        tags: ['Clientes'],
        summary: 'Registrar una interacción con el cliente',
        security: seguridad,
        parameters: [idEnRuta],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['canal', 'resumen'],
          properties: {
            canal: { type: 'string', enum: ['WHATSAPP', 'LLAMADA', 'VISITA_SALON', 'EMAIL'] },
            resumen: { type: 'string', example: 'Consultó por financiación' },
          },
        }),
        responses: { 201: respuesta('Interacción registrada'), 400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404] },
      },
    },

    // -------------------------------------------------------- OPORTUNIDADES
    '/oportunidades': {
      get: {
        tags: ['Oportunidades'],
        summary: 'Listar oportunidades',
        description: 'ADMIN ve todas. VENDEDOR ve solo las suyas.',
        security: seguridad,
        responses: { 200: respuesta('Lista de oportunidades'), 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Oportunidades'],
        summary: 'Crear una oportunidad',
        description: 'Responde 409 si el vehículo ya fue vendido o ya está reservado.',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['clienteId', 'vehiculoId', 'montoEstimado'],
          properties: {
            clienteId: { type: 'integer', example: 1 },
            vehiculoId: { type: 'integer', example: 1 },
            montoEstimado: { type: 'number', example: 25000000 },
            etapa: { type: 'string', enum: ETAPAS, default: 'PROSPECTO' },
          },
        }),
        responses: { 201: respuesta('Oportunidad creada'), 400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404], 409: errores[409] },
      },
    },
    '/oportunidades/{id}/etapa': {
      patch: {
        tags: ['Oportunidades'],
        summary: 'Cambiar la etapa del pipeline',
        description:
          'Solo se permiten las transiciones de la matriz TRANSICIONES_PERMITIDAS; ' +
          'cualquier otra responde 409. Todo ocurre dentro de una transacción: ' +
          'RESERVADO bloquea el vehículo, GANADA lo marca VENDIDO y salir de RESERVADO lo libera.',
        security: seguridad,
        parameters: [idEnRuta],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['etapa'],
          properties: {
            etapa: { type: 'string', enum: ETAPAS },
            motivoPerdida: { type: 'string', description: 'Opcional, se usa al pasar a PERDIDA' },
          },
        }),
        responses: { 200: respuesta('Etapa actualizada'), 400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404], 409: errores[409] },
      },
    },
    '/oportunidades/{id}/senia': {
      post: {
        tags: ['Oportunidades'],
        summary: 'Registrar la seña y reservar el vehículo',
        security: seguridad,
        parameters: [idEnRuta],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['montoSenia'],
          properties: {
            montoSenia: { type: 'number', example: 500000 },
            metodoPago: { type: 'string', enum: METODOS_PAGO, default: 'TRANSFERENCIA' },
            comprobantePago: { type: 'string' },
            fechaVencimiento: { type: 'string', example: '2026-12-20T15:00:00.000Z' },
            observaciones: { type: 'string' },
          },
        }),
        responses: { 200: respuesta('Seña registrada y vehículo reservado'), 400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404], 409: errores[409] },
      },
    },

    // ------------------------------------------------------------- FACTURAS
    '/facturas': {
      get: {
        tags: ['Facturas'],
        summary: 'Listar facturas (ADMIN, FACTURADOR)',
        security: seguridad,
        responses: { 200: respuesta('Lista de facturas'), 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Facturas'],
        summary: 'Emitir una factura con CAE simulado (ADMIN, FACTURADOR)',
        description: 'Al facturar, la oportunidad pasa a GANADA y el vehículo a VENDIDO.',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['clienteId', 'items'],
          properties: {
            oportunidadId: { type: 'integer' },
            clienteId: { type: 'integer', example: 1 },
            tipoComprobante: {
              type: 'string',
              enum: ['FACTURA_A', 'FACTURA_B', 'FACTURA_C', 'RECIBO'],
              default: 'FACTURA_B',
            },
            puntoVenta: { type: 'string', default: '0001' },
            items: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['descripcion', 'precioUnitario'],
                properties: {
                  vehiculoId: { type: 'integer' },
                  descripcion: { type: 'string', example: 'Vehículo 0km' },
                  cantidad: { type: 'integer', default: 1 },
                  precioUnitario: { type: 'number', example: 25000000 },
                },
              },
            },
          },
        }),
        responses: { 201: respuesta('Factura emitida'), 400: errores[400], 401: errores[401], 403: errores[403], 409: errores[409] },
      },
    },
    '/facturas/{id}/pagos': {
      post: {
        tags: ['Facturas'],
        summary: 'Registrar un pago de la factura',
        security: seguridad,
        parameters: [idEnRuta],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['metodoPago', 'monto'],
          properties: {
            metodoPago: { type: 'string', enum: METODOS_PAGO },
            monto: { type: 'number', example: 1000000 },
            nroComprobante: { type: 'string' },
          },
        }),
        responses: { 201: respuesta('Pago registrado'), 400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404] },
      },
    },
    '/facturas/{id}/anular': {
      patch: {
        tags: ['Facturas'],
        summary: 'Anular una factura',
        security: seguridad,
        parameters: [idEnRuta],
        responses: { 200: respuesta('Factura anulada'), 401: errores[401], 403: errores[403], 404: errores[404], 409: errores[409] },
      },
    },

    // --------------------------------------------------------------- TAREAS
    '/tareas': {
      get: {
        tags: ['Tareas'],
        summary: 'Listar tareas',
        description: 'Cada usuario ve las suyas; ADMIN ve todas.',
        security: seguridad,
        responses: { 200: respuesta('Lista de tareas'), 401: errores[401] },
      },
      post: {
        tags: ['Tareas'],
        summary: 'Crear una tarea de seguimiento',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['descripcion', 'fechaVencimiento'],
          properties: {
            descripcion: { type: 'string', example: 'Llamar al cliente que probó el auto' },
            fechaVencimiento: { type: 'string', example: '2030-12-20T15:00:00.000Z' },
            clienteId: { type: 'integer', nullable: true },
          },
        }),
        responses: { 201: respuesta('Tarea creada'), 400: errores[400], 401: errores[401] },
      },
    },
    '/tareas/{id}': {
      patch: {
        tags: ['Tareas'],
        summary: 'Actualizar una tarea (por ejemplo, marcarla COMPLETADA)',
        security: seguridad,
        parameters: [idEnRuta],
        requestBody: cuerpoJson({
          type: 'object',
          properties: { estado: { type: 'string', enum: ['PENDIENTE', 'COMPLETADA'] } },
        }),
        responses: { 200: respuesta('Tarea actualizada'), 400: errores[400], 401: errores[401], 404: errores[404] },
      },
      delete: {
        tags: ['Tareas'],
        summary: 'Eliminar una tarea',
        security: seguridad,
        parameters: [idEnRuta],
        responses: { 200: respuesta('Tarea eliminada'), 401: errores[401], 404: errores[404] },
      },
    },
  },
};

export default openapiSpec;