# 🚗 CRM Concesionaria Oficial — Sistema de Gestión Comercial Automotriz
> **Proyecto II — INCADE**  
> Solución integral para concesionarias oficiales de vehículos 0km y usados, basada en el **Party Model unificado** y control de acceso por roles (**RBAC estricto**).

---

## 📋 Descripción del Proyecto

Este CRM automotriz fue diseñado e implementado para digitalizar y automatizar el ciclo de vida comercial completo de una concesionaria:
desde la captación del lead y la prueba de manejo (Test Drive), pasando por la cotización y permuta del auto usado del cliente, hasta la facturación fiscal oficial (con CAE de AFIP simulado) y cobranza multimedio (efectivo, banco, crédito prendario y permutas).

---

## 🏛️ Arquitectura y Modelo de la Cátedra (INCADE)

El sistema implementa con rigor académico la arquitectura definida en la cátedra:

1. **Party Model Unificado (`contactos` ➔ `usuarios`)**:
   - Una única entidad central `contactos` gestiona tanto a personas físicas (DNI) como jurídicas (CUIT).
   - Relación `1 a (0..1)` con `usuarios`: solo aquellos contactos que sean empleados o administradores poseen credenciales de acceso al sistema.
   - Clasificación mediante relación N:M (`contactos_roles`: Cliente, Proveedor, Empleado).

2. **Matriz de Seguridad RBAC Dinámica (`Perfil ➔ Menú ➔ Programa PRG`)**:
   - Cada perfil (`VENDEDOR`, `FACTURADOR`, `TASADOR`, `ADMIN`) tiene asignados menús y programas de acción específicos en la tabla `perfiles_menus_prg`.
   - **Menú reactivo en el frontend**: El sidebar y los accesos de la interfaz se construyen dinámicamente según la respuesta del backend (`GET /auth/menu`), impidiendo accesos no autorizados a nivel API y UI.

3. **Reglas de Negocio Automatizadas**:
   - **Pipeline con matriz de transiciones**: una oportunidad solo puede pasar entre etapas permitidas (`PROSPECTO`, `TEST_DRIVE`, `NEGOCIACION`, `RESERVADO`, `GANADA`, `PERDIDA`). Una transición no permitida responde **409 Conflict**. Cada cambio se registra en `transiciones_etapa` y se ejecuta dentro de una transacción (`$transaction`).
   - **Bloqueo de Stock en Pipeline**: Cuando una oportunidad avanza a etapa `RESERVADO`, el vehículo queda bloqueado en el catálogo para evitar ventas duplicadas (reservar un vehículo ya reservado o vendido responde **409**).
   - **Liberación de Stock**: Si la oportunidad sale de `RESERVADO` (por ejemplo, pasa a `PERDIDA`), el vehículo se libera automáticamente quedando `DISPONIBLE`.
   - **Facturación y Salida**: Al emitir la factura fiscal, la oportunidad pasa a `GANADA` y el vehículo a `VENDIDO`.
   - **Toma de Permutas a Catálogo**: Al aprobar el peritaje técnico de un vehículo usado, se incorpora directamente al inventario de vehículos con su costo de toma y margen comercial de reventa.
   - **Historial 360° de Contactos**: Cada test drive, interacción, llamada o peritaje se audita en la cronología de `interacciones` del cliente.
   - **Visibilidad por usuario**: un VENDEDOR ve solo los clientes y oportunidades con los que tiene relación (oportunidades, interacciones, facturas o tasaciones propias); el ADMIN ve todo.

---

## 📦 Módulos del Sistema

| Módulo | Descripción | Perfiles Principales |
|---|---|---|
| **Dashboard** | Métricas comerciales en tiempo real, KPIs de stock, oportunidades activas y facturación. | Todos |
| **Contactos** | Gestión unificada de personas físicas y empresas con ficha 360° y cronología de interacciones. | Vendedor, Admin |
| **Catálogo de Vehículos** | Gestión de unidades 0km y usados. Control estricto de visibilidad de costos de compra según perfil. | Todos |
| **Ventas y Oportunidades** | Embudo comercial en tablero Kanban drag-and-drop con bloqueo automático de vehículos. | Vendedor, Admin |
| **Pruebas de Manejo (Test Drives)** | Agendamiento de pruebas, control de licencias de conducir y registro de feedback con calificación (★). | Vendedor, Admin |
| **Tasaciones y Permutas** | Inspección técnica de usados de 4 puntos (carrocería, pintura, motor, neumáticos) e ingreso automático a stock. | Tasador, Vendedor, Admin |
| **Facturación y Caja** | Emisión de Facturas A/B/C y Recibos con CAE AFIP simulado, y caja multimedio (efectivo, permuta, prendario, transferencias). | Facturador, Admin |
| **Tareas de Seguimiento** | Recordatorios con vencimiento (alta, listado, edición, completar y baja); se generan automáticamente al completar un test drive. | Vendedor, Admin |

---

## 🛠️ Stack Tecnológico

### Backend
- **Node.js** (v20+ / ES Modules)
- **Express.js** (API REST modular: rutas → controladores → servicios → Prisma)
- **Prisma ORM** (Modelado relacional con **19 entidades**)
- **MySQL** (Base de datos relacional)
- **Zod** (Validación de esquemas y payloads de entrada)
- **JWT + Bcrypt** (Autenticación sin estado y hash de contraseñas)
- **Helmet** y **express-rate-limit** (Cabeceras HTTP de seguridad y límite de intentos de login)
- **Swagger UI** (Documentación interactiva OpenAPI 3 en `/api-docs`)
- **Jest + Supertest** (Pruebas unitarias y de integración)
- **n8n** (Automatizaciones: correos de bienvenida y recordatorios por Gmail)

### Frontend
- **React 19**
- **Vite** (Bundler ultrarrápido)
- **Tailwind CSS v4** (Diseño moderno, responsivo y modo oscuro corporativo)
- **Lucide Icons** (Iconografía limpia y estandarizada)

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar el repositorio
```bash
git clone https://github.com/tomasbogado203-bit/crm-concesionaria.git
cd crm-concesionaria
```

### 2. Configurar variables de entorno
Copiar `.env.example` a `.env` y completar los valores:
```env
PORT=3000
DATABASE_URL="mysql://TU_USUARIO:TU_PASSWORD@localhost:3306/crm_concesionaria_db"
JWT_SECRET="REEMPLAZAR_POR_SECRETO_ALEATORIO"
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173,http://localhost:5174"
```

- **`JWT_SECRET` es obligatorio.** No existe valor de respaldo en el código: si falta, tiene menos de 32 caracteres o es un valor de ejemplo, **el servidor no arranca** (ver `src/config/env.js`). Generar uno aleatorio con:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- **`CORS_ORIGIN`** es una lista de orígenes permitidos separados por coma (no se usa `*`).

### 3. Instalar dependencias
```bash
# Backend
npm install

# Frontend
cd frontend
npm install
cd ..
```

### 4. Sincronizar Base de Datos y Cargar Datos Maestros
Con MySQL iniciado (puerto 3306):
```bash
# Crear las 19 entidades y sus relaciones en MySQL
npx prisma db push

# Cargar roles, perfiles, menú dinámico, permisos PRG y usuarios de demostración
npm run seed
```

### 5. Iniciar Servidores de Desarrollo
```bash
# API Backend en http://localhost:3000  (documentación en http://localhost:3000/api-docs)
npm run dev
```

```bash
# Frontend Web en http://localhost:5173
cd frontend
npm run dev
```

---

## 🔑 Credenciales de Demostración

El seed crea un usuario por perfil. El hash de la contraseña se genera con bcrypt al ejecutar el seed, por lo que siempre coincide con la contraseña documentada; si el usuario ya existía, el seed le restablece la contraseña.

| Perfil | Email | Contraseña | Capacidades |
|---|---|---|---|
| **Administrador** | `admin@concesionaria.com` | `Password123` | Control total del sistema y gestión de personal. |
| **Vendedor** | `carlos@concesionaria.com` | `Password123` | Contactos, Kanban, Catálogo, Test Drives, Tasaciones y Tareas. |
| **Facturador** | `facturador@concesionaria.com` | `Password123` | Facturación fiscal, cobranzas multimedio y recibos. |
| **Tasador** | `tasador@concesionaria.com` | `Password123` | Peritaje de usados y alta de vehículos tomados en permuta. |

> Son credenciales exclusivas para el entorno de desarrollo. Nunca deben existir en una base de producción.

---

## 🔒 Seguridad

| Control | Implementación |
|---|---|
| Autenticación | JWT firmado con `JWT_SECRET` obligatorio (sin valor de respaldo, validación al arrancar) y expiración de 8 h. |
| Contraseñas | Hash con bcrypt. |
| Autorización | RBAC por perfil (`requerirPerfil`) y por programa PRG (`requerirPermiso`), más control de propiedad en los services (un vendedor solo ve sus clientes, oportunidades y tareas). |
| Registro | `POST /auth/registro` deshabilitado (403). Solo un ADMIN da de alta usuarios. |
| Fuerza bruta | Rate limiting en login: 5 intentos cada 15 minutos. |
| Cabeceras HTTP | `helmet` (CSP, HSTS, X-Frame-Options, X-Content-Type-Options) y sin `X-Powered-By`. |
| CORS | Lista blanca de orígenes desde `CORS_ORIGIN`. |
| Validación | Zod en todos los payloads de entrada. |
| Errores | Manejador central: en producción no expone detalles internos de errores 500. |

---

## 📡 Endpoints de la API

Documentación interactiva (Swagger / OpenAPI 3) en **`http://localhost:3000/api-docs`** con las rutas de auth, clientes, oportunidades, facturas y tareas. La especificación en JSON está en `/api-docs.json`.

Todas las rutas requieren `Authorization: Bearer <token>`, salvo las marcadas como **Público**. ADMIN tiene acceso a todas las rutas protegidas.

| Método | Ruta | Perfiles | Descripción |
|---|---|---|---|
| POST | `/auth/login` | Público | Inicia sesión y devuelve el JWT. |
| POST | `/auth/registro` | Público | Deshabilitado: responde 403. |
| GET | `/auth/menu` | Cualquier usuario autenticado | Menú y programas PRG del usuario. |
| GET | `/auth/usuarios` | ADMIN | Lista el personal. |
| POST | `/auth/usuarios` | ADMIN | Alta de usuario con perfil. |
| PATCH | `/auth/usuarios/:id/estado` | ADMIN | Activa o desactiva un usuario. |
| GET | `/clientes` | ADMIN, VENDEDOR, FACTURADOR | Lista clientes (el vendedor ve solo los propios). |
| POST | `/clientes` | ADMIN, VENDEDOR | Alta de cliente. |
| GET | `/clientes/:id` | ADMIN, VENDEDOR, FACTURADOR | Ficha 360° del cliente. |
| PUT | `/clientes/:id` | ADMIN, VENDEDOR | Modifica un cliente. |
| DELETE | `/clientes/:id` | ADMIN | Baja lógica. |
| POST | `/clientes/:id/interacciones` | ADMIN, VENDEDOR | Registra llamada, WhatsApp, visita o email. |
| POST | `/clientes/:id/enviar-correo` | ADMIN, VENDEDOR | Envía un correo al cliente. |
| GET | `/vehiculos/publico` | Público | Catálogo del showroom público. |
| POST | `/vehiculos/publico/solicitud` | Público | Consulta de un visitante (genera lead). |
| GET | `/vehiculos` | ADMIN, VENDEDOR, FACTURADOR, TASADOR | Stock (los costos solo los ve ADMIN). |
| GET | `/vehiculos/:id` | ADMIN, VENDEDOR, FACTURADOR, TASADOR | Detalle de un vehículo. |
| POST | `/vehiculos` | ADMIN, TASADOR | Alta de vehículo. |
| PUT | `/vehiculos/:id` | ADMIN | Modifica precio o estado. |
| GET | `/oportunidades` | ADMIN, VENDEDOR | Embudo comercial (el vendedor ve solo las propias). |
| POST | `/oportunidades` | ADMIN, VENDEDOR | Crea una oportunidad. |
| PATCH | `/oportunidades/:id/etapa` | ADMIN, VENDEDOR | Cambia de etapa según la matriz de transiciones (409 si no está permitida). |
| POST | `/oportunidades/:id/senia` | ADMIN, VENDEDOR | Registra la seña y reserva el vehículo. |
| GET | `/test-drives` | ADMIN, VENDEDOR | Lista pruebas de manejo. |
| POST | `/test-drives` | ADMIN, VENDEDOR | Agenda una prueba. |
| PATCH | `/test-drives/:id/feedback` | ADMIN, VENDEDOR | Carga el resultado; si se completa, crea la tarea de seguimiento. |
| GET | `/tasaciones` | ADMIN, TASADOR, VENDEDOR | Lista tasaciones. |
| POST | `/tasaciones` | ADMIN, VENDEDOR, TASADOR | Solicita una tasación. |
| PATCH | `/tasaciones/:id/peritaje` | ADMIN, TASADOR | Carga la inspección de 4 puntos. |
| PATCH | `/tasaciones/:id/resolver` | ADMIN, TASADOR | Aprueba (ingresa a stock) o rechaza. |
| GET | `/facturas` | ADMIN, FACTURADOR | Lista facturas. |
| GET | `/facturas/:id` | ADMIN, FACTURADOR | Detalle con ítems y pagos. |
| POST | `/facturas` | ADMIN, FACTURADOR | Emite la factura: oportunidad GANADA y vehículo VENDIDO. |
| POST | `/facturas/:id/pagos` | ADMIN, FACTURADOR | Registra un cobro. |
| PATCH | `/facturas/:id/anular` | ADMIN, FACTURADOR | Anula la factura. |
| GET | `/tareas` | ADMIN, VENDEDOR | Lista tareas (filtro `?estado=PENDIENTE`; el vendedor ve solo las propias). |
| POST | `/tareas` | ADMIN, VENDEDOR | Crea una tarea de seguimiento. |
| GET | `/tareas/:id` | ADMIN, VENDEDOR (dueño) | Detalle de una tarea. |
| PATCH | `/tareas/:id` | ADMIN, VENDEDOR (dueño) | Edita descripción, vencimiento, cliente o estado. |
| PATCH | `/tareas/:id/estado` | ADMIN, VENDEDOR (dueño) | Marca como COMPLETADA o PENDIENTE. |
| DELETE | `/tareas/:id` | ADMIN, VENDEDOR (dueño) | Elimina la tarea. |

---

## ✅ Tareas de Seguimiento (decisión de diseño)

La entidad `Tarea` estaba en el modelo pero sin uso. **Se decidió conectarla en lugar de eliminarla**, porque el dashboard ya prometía "tareas y pendientes del día" y el seguimiento post test drive es una necesidad real del vendedor:

- **Alta manual y listado** en la pantalla *Tareas de Seguimiento*, con filtro por estado, aviso de vencidas y vinculación opcional a un cliente.
- **Alta automática:** al completar un test drive se crea la tarea *"Llamar a {cliente} para seguimiento del test drive del {vehículo}"* con vencimiento a 2 días.
- **Dashboard:** el panel *Qué tengo que hacer hoy* muestra las tareas pendientes del usuario.
- **Seguridad:** el vendedor solo ve y modifica sus propias tareas; ADMIN ve todas.

---

## ⚡ Automatizaciones con N8N (Clase 10)

El CRM le avisa a **n8n** cada vez que ocurre un evento de negocio, y n8n envía los correos por Gmail. La integración está en `src/services/n8n.service.js` y los flujos, scripts y guía completa en **[automatizaciones/README.md](automatizaciones/README.md)**.

| Evento del CRM | Webhook de n8n | Automatización |
|---|---|---|
| Se crea una oportunidad | `crm-oportunidad-creada` | Correo de bienvenida al cliente (Clase 10). |
| Se crea una tarea (manual o post test drive) | `crm-tarea-creada` | Recordatorio al vendedor a las 09:00 del día del vencimiento. |
| Contactos → Enviar correo | `crm-email-cliente` | Envía el correo redactado por el vendedor. |

- El CRM **responde al usuario antes** de avisar a n8n; si n8n está apagado, la operación se completa igual y el error queda en el log.
- Cada aviso lleva la cabecera `X-CRM-Secret`; n8n rechaza con 403 los pedidos sin la clave correcta.
- Si `N8N_WEBHOOK_BASE_URL` está vacía, la integración queda desactivada.

Puesta en marcha rápida:

```bash
cd automatizaciones
npm install
copy .env.example .env      # completar Gmail y contraseña de aplicación
npm run setup               # importa credenciales y flujos, configura el .env del CRM
npm start                   # n8n en http://localhost:5678
npm run probar              # envía avisos de prueba
```

---

## 🧪 Pruebas y Cobertura

```bash
npm test                # 193 pruebas (Jest + Supertest)
npm run test:coverage   # reporte en coverage/lcov-report/index.html
```

La cobertura se mide sobre **todo `src/`**, incluidos services y controllers, donde está la lógica de negocio. Solo se excluye `src/server.js`, el punto de entrada que levanta el puerto. El umbral mínimo es 60% en sentencias, ramas, funciones y líneas.

| Métrica | Cobertura |
|---|---|
| Sentencias | 87,0% |
| Ramas | 68,9% |
| Funciones | 91,2% |
| Líneas | 88,3% |

Además, cada push y pull request a `main` corre las pruebas en GitHub Actions (`.github/workflows/ci.yml`).

---

## 📋 Gestor de tareas desde Postman

La tabla `tareas` está conectada a la API (`/tareas`) con alta, listado, consulta, edición, cambio de estado y baja. Iniciá el backend (`npm run dev`) y creá estas solicitudes en Postman. La API está disponible en `http://localhost:3000`.

1. **Iniciar sesión** — `POST /auth/login`, Body → raw → JSON:
   ```json
   {
     "email": "admin@concesionaria.com",
     "password": "Password123"
   }
   ```
   Copiá el campo `token` de la respuesta.
2. Para las demás solicitudes, en la pestaña **Authorization** seleccioná **Bearer Token** y pegá ese token.
3. **Listar tareas** — `GET /tareas`
4. **Crear tarea** — `POST /tareas`, Body → raw → JSON:
   ```json
   {
     "descripcion": "Llamar al cliente por la cotización",
     "fechaVencimiento": "2030-12-20T15:00:00.000Z",
     "clienteId": null
   }
   ```
   `clienteId` es opcional; si se envía, debe ser el ID de un contacto activo.
5. **Ver una tarea** — `GET /tareas/1`
6. **Actualizar tarea** — `PATCH /tareas/1`, por ejemplo:
   ```json
   {
     "estado": "COMPLETADA"
   }
   ```
7. **Completar o reabrir** — `PATCH /tareas/1/estado` con `{ "estado": "COMPLETADA" }` (es lo que usa la pantalla del CRM).
8. **Eliminar tarea** — `DELETE /tareas/1`

Las rutas de tareas son para los perfiles ADMIN y VENDEDOR. El vendedor solo puede consultar y administrar sus propias tareas (403 si intenta operar sobre una ajena); ADMIN puede ver y administrar todas. La fecha debe ser ISO 8601 con zona horaria. Los estados permitidos son `PENDIENTE` y `COMPLETADA`.

---

## 👥 Autores
- **Proyecto II — INCADE**
- Bogado Tomás y Rodríguez Jorge — Desarrollo de Sistemas / Aplicaciones Comerciales