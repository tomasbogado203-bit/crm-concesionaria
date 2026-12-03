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

## 🔒 Seguridad

- **Registro público deshabilitado**: `POST /auth/registro` responde 403; solo un ADMIN crea usuarios (`POST /auth/usuarios`).
- **JWT + bcrypt**: contraseñas con hash y sesión sin estado. El servidor **no arranca** si `JWT_SECRET` falta o tiene menos de 32 caracteres (no existe un secreto por defecto en el código).
- **Helmet**: cabeceras de seguridad HTTP.
- **Rate limit** en el login: 5 intentos cada 15 minutos.
- **CORS** restringido a una lista de orígenes (`CORS_ORIGIN`).
- **Zod** valida el cuerpo de cada petición y un manejador de errores central no expone detalles internos.
- Las credenciales reales van solo en `.env`, que está en `.gitignore`.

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
| **Tareas de seguimiento** | Recordatorios por usuario (por ejemplo, "llamar al cliente que probó el auto"), con alta, listado, edición y baja. | Todos los usuarios autenticados |

---

## 🛠️ Stack Tecnológico

### Backend
- **Node.js** (v20+ / ES Modules)
- **Express.js** (API REST modular: rutas → controladores → servicios → Prisma)
- **Prisma ORM** (Modelado relacional con **19 entidades**)
- **MySQL** (Base de datos relacional)
- **Zod** (Validación de esquemas y payloads de entrada)
- **JWT + Bcrypt** (Autenticación sin estado y hash de contraseñas)
- **Helmet** y **express-rate-limit** (seguridad)
- **Jest + Supertest** (pruebas)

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
Copiá `.env.example` a `.env` en la raíz del proyecto y completá tus valores:
```env
PORT=3000
DATABASE_URL="mysql://TU_USUARIO:TU_PASSWORD@localhost:3306/crm_concesionaria_db"
JWT_SECRET="CAMBIAR_por_un_texto_aleatorio_de_32_o_mas_caracteres"
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173,http://localhost:5174"
```
`CORS_ORIGIN` es una lista de orígenes separados por coma. `JWT_SECRET` debe tener al menos 32 caracteres; para generar uno:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Instalar dependencias
```bash
# Dependencias del Backend
npm install

# Dependencias del Frontend
cd frontend
npm install
cd ..
```

### 4. Sincronizar Base de Datos y Cargar Datos Maestros
Asegurate de tener MySQL iniciado (puerto 3306). Luego ejecutá:
```bash
# Crear las 19 entidades y relaciones en MySQL
npx prisma db push

# Cargar roles, perfiles, menú dinámico, permisos PRG, vehículos y usuarios de prueba
node prisma/seed.js
```

### 5. Iniciar Servidores de Desarrollo
En una terminal:
```bash
# Iniciar API Backend en http://localhost:3000
npm run dev
```

En otra terminal:
```bash
# Iniciar Frontend Web en http://localhost:5173
cd frontend
npm run dev
```

Abrí tu navegador en **`http://localhost:5173`**.

---

## 🔑 Credenciales de Demostración

Credenciales para las cuentas de demostración:

| Perfil | Email | Contraseña | Capacidades |
|---|---|---|---|
| **Vendedor** | `carlos@concesionaria.com` | `Password123` | Leads, Kanban, Catálogo, Test Drives y Tasaciones. |
| **Facturador** | `facturador@concesionaria.com` | `Password123` | Emisión fiscal de facturas, cobranzas multimedio y recibos. |
| **Administrador** | `admin@concesionaria.com` | `Password123` | Control total del sistema y configuración de seguridad. |

Las tres cuentas se crean o actualizan al ejecutar `node prisma/seed.js`. En cada ejecución, el seed restablece sus contraseñas a `Password123`; cambiá esas credenciales antes de usar datos reales.

---

## 🌐 Endpoints de la API

Todas las rutas (salvo las marcadas como públicas) requieren el header `Authorization: Bearer <token>`. El perfil **ADMIN** tiene acceso a todas las rutas protegidas por perfil.

| Método | Ruta | Perfiles que pueden usarla | Descripción |
|---|---|---|---|
| POST | `/auth/login` | Público | Inicia sesión y devuelve el JWT |
| POST | `/auth/registro` | Público (responde 403) | Registro público deshabilitado |
| GET | `/auth/menu` | Cualquier usuario autenticado | Menú dinámico según el perfil |
| GET | `/auth/usuarios` | ADMIN | Lista usuarios |
| POST | `/auth/usuarios` | ADMIN | Crea un usuario con su perfil |
| PATCH | `/auth/usuarios/:id/estado` | ADMIN | Activa o desactiva un usuario |
| GET | `/clientes` | ADMIN, VENDEDOR, FACTURADOR | Lista clientes (el vendedor ve los suyos) |
| POST | `/clientes` | ADMIN, VENDEDOR | Crea un cliente |
| GET | `/clientes/:id` | ADMIN, VENDEDOR, FACTURADOR | Ficha 360° del cliente |
| PUT | `/clientes/:id` | ADMIN, VENDEDOR | Actualiza un cliente |
| DELETE | `/clientes/:id` | ADMIN | Elimina un cliente |
| POST | `/clientes/:id/interacciones` | ADMIN, VENDEDOR | Registra una interacción |
| POST | `/clientes/:id/enviar-correo` | ADMIN, VENDEDOR | Envía un correo al cliente |
| GET | `/vehiculos/publico` | Público | Catálogo público |
| POST | `/vehiculos/publico/solicitud` | Público | Solicitud de contacto desde el catálogo |
| GET | `/vehiculos`, `/vehiculos/:id` | ADMIN, VENDEDOR, FACTURADOR, TASADOR | Lista / detalle de vehículos |
| POST | `/vehiculos` | ADMIN, TASADOR | Alta de vehículo |
| PUT | `/vehiculos/:id` | ADMIN | Actualiza un vehículo |
| GET | `/oportunidades` | ADMIN, VENDEDOR | Lista oportunidades (el vendedor ve las suyas) |
| POST | `/oportunidades` | ADMIN, VENDEDOR | Crea una oportunidad |
| PATCH | `/oportunidades/:id/etapa` | ADMIN, VENDEDOR | Cambia de etapa (matriz de transiciones, 409 si no es válida) |
| POST | `/oportunidades/:id/senia` | ADMIN, VENDEDOR | Registra seña y reserva el vehículo |
| GET | `/test-drives` | ADMIN, VENDEDOR | Lista pruebas de manejo |
| POST | `/test-drives` | ADMIN, VENDEDOR | Agenda una prueba de manejo |
| PATCH | `/test-drives/:id/feedback` | ADMIN, VENDEDOR | Registra el feedback |
| GET | `/tasaciones` | ADMIN, TASADOR, VENDEDOR | Lista tasaciones |
| POST | `/tasaciones` | ADMIN, VENDEDOR, TASADOR | Solicita una tasación |
| PATCH | `/tasaciones/:id/peritaje` | ADMIN, TASADOR | Carga el peritaje técnico |
| PATCH | `/tasaciones/:id/resolver` | ADMIN, TASADOR | Aprueba o rechaza la tasación |
| GET | `/facturas`, `/facturas/:id` | ADMIN, FACTURADOR | Lista / detalle de facturas |
| POST | `/facturas` | ADMIN, FACTURADOR | Emite una factura (CAE simulado) |
| POST | `/facturas/:id/pagos` | ADMIN, FACTURADOR | Registra un pago |
| PATCH | `/facturas/:id/anular` | ADMIN, FACTURADOR | Anula una factura |
| GET | `/tareas`, `/tareas/:id` | Cualquier usuario autenticado | Lista / detalle (el usuario ve las suyas; ADMIN todas) |
| POST | `/tareas` | Cualquier usuario autenticado | Crea una tarea |
| PATCH | `/tareas/:id` | Cualquier usuario autenticado | Actualiza una tarea |
| DELETE | `/tareas/:id` | Cualquier usuario autenticado | Elimina una tarea |

---

## 🧪 Pruebas automatizadas

El proyecto tiene **113 pruebas** (Jest + Supertest) repartidas en 12 suites: rutas, middlewares de autenticación y RBAC, esquemas Zod, servicios de negocio y la matriz de transiciones del pipeline.

```bash
npm test                # corre las pruebas
npm run test:coverage   # corre las pruebas con informe de cobertura
```

Cobertura medida sobre todo `src/` (sin `server.js`): **≈ 64 % de sentencias, 57 % de ramas, 55 % de funciones y 65 % de líneas**. Las rutas y los esquemas están al 100 %, los servicios (lógica de negocio) rondan el 75 % y el pipeline de oportunidades llega al 87 %. Los controladores tienen poca cobertura directa porque las pruebas apuntan a los servicios y a las rutas.

---

## 📋 Gestor de tareas desde Postman

La tabla `tareas` está conectada a la API (`/tareas`) con alta, listado, consulta, edición y baja. Iniciá el backend (`npm run dev`) y creá estas solicitudes en Postman. La API está disponible en `http://localhost:3000`.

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
7. **Eliminar tarea** — `DELETE /tareas/1`

Los usuarios normales solo pueden consultar y administrar sus propias tareas; ADMIN puede ver y administrar todas. Los estados permitidos son `PENDIENTE` y `COMPLETADA`.

---

## 👥 Autores
- **Proyecto II — INCADE**
- Bogado Tomás y Rodríguez Jorge — Desarrollo de Sistemas / Aplicaciones Comerciales