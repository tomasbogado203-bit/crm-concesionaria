# 🎤 Guía para la presentación — CRM Concesionaria

> Proyecto II · Programación Web · INCADE — Bogado y Rodríguez
> Esta guía sirve para preparar la PC de la presentación desde cero, cargar los datos de demo, seguir un guion de ~15 minutos y responder las preguntas de la defensa oral.

---

## 1. Qué llevar

- [ ] El repositorio: `https://github.com/tomasbogado203-bit/crm-concesionaria` (o un pendrive con una copia **sin** `node_modules`).
- [ ] En un pendrive, el archivo **`automatizaciones/.env`** (tiene la contraseña de aplicación de Gmail; **no está en git**).
- [ ] Internet en la PC de la presentación: n8n necesita salir a Gmail para enviar los correos.
- [ ] Acceso a la casilla de Gmail configurada en `EMAIL_PRUEBAS` (en el celular alcanza) para mostrar los correos que llegan.

---

## 2. Preparar la PC (hacerlo antes, ~30 minutos)

### 2.1 Programas

| Programa | Para qué | Cómo verificar |
|---|---|---|
| **Node.js 24 LTS** | Backend, frontend y n8n (n8n exige 24 o más) | `node -v` → `v24.x` |
| **Git** | Clonar el repositorio | `git --version` |
| **MySQL 8** (o XAMPP) | Base de datos | El servicio MySQL tiene que estar iniciado en el puerto 3306 |

> Con **XAMPP**: abrir el panel y apretar *Start* en MySQL. El usuario es `root` sin contraseña.

### 2.2 Clonar e instalar

```powershell
git clone https://github.com/tomasbogado203-bit/crm-concesionaria.git
```
```powershell
cd crm-concesionaria; npm install; cd frontend; npm install; cd ..\automatizaciones; npm install; cd ..
```

Los avisos de `npm warn` (scripts bloqueados, paquetes deprecados de n8n) son esperados.

### 2.3 Configurar el backend

```powershell
copy .env.example .env
```

Editar `.env` en la raíz:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `mysql://root:@localhost:3306/crm_concesionaria_db` (XAMPP) o `mysql://root:TU_PASSWORD@localhost:3306/crm_concesionaria_db` |
| `JWT_SECRET` | Uno aleatorio. Generarlo con el comando de abajo y pegarlo |

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> Si `JWT_SECRET` falta, es corto o es el valor de ejemplo, **el servidor no arranca** (es una de las correcciones de la devolución).

### 2.4 Crear la base y los usuarios demo

```powershell
npx prisma db push
```
```powershell
npm run seed
```

`db push` crea la base `crm_concesionaria_db` con las 19 tablas; el seed carga perfiles, menús, permisos y los 4 usuarios demo.

### 2.5 Configurar n8n

1. Copiar el `automatizaciones/.env` del pendrive a la carpeta `automatizaciones/` del proyecto.
2. Cargar credenciales y flujos (también escribe la conexión con n8n en el `.env` del CRM):

```powershell
cd automatizaciones; npm run setup; cd ..
```

> Si no tenés el pendrive: `copy .env.example .env` dentro de `automatizaciones`, completar `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `EMAIL_PRUEBAS` y poner `RECORDATORIO_DEMO_MINUTOS=1`. Detalle en [automatizaciones/README.md](automatizaciones/README.md).

---

## 3. Levantar todo (el día de la presentación)

Abrir **3 terminales**, en este orden, y dejarlas abiertas:

| # | Carpeta | Comando | Queda en |
|---|---|---|---|
| 1 | `automatizaciones` | `npm start` | http://localhost:5678 (n8n) |
| 2 | raíz del proyecto | `npm run dev` | http://localhost:3000 (API) · http://localhost:3000/api-docs (Swagger) |
| 3 | `frontend` | `npm run dev` | http://localhost:5173 (CRM) |

Comprobación rápida (en una 4ª terminal, dentro de `automatizaciones`):

```powershell
npm run probar
```

Tienen que salir 4 líneas `OK` y llegar 3 correos de prueba. Si da 404 al principio, n8n todavía está arrancando: la prueba reintenta sola unos 20 segundos.

> La primera vez que abrís http://localhost:5678, n8n pide crear un usuario administrador. Es **local** (no es una cuenta de n8n.io): cualquier correo y contraseña sirven.

### Usuarios demo (contraseña de todos: `Password123`)

| Perfil | Email | Qué ve |
|---|---|---|
| ADMIN | `admin@concesionaria.com` | Todo, incluida la gestión de usuarios y los costos de los vehículos |
| VENDEDOR | `carlos@concesionaria.com` | Contactos, oportunidades, test drives, tasaciones y tareas (solo los suyos) |
| FACTURADOR | `facturador@concesionaria.com` | Contactos, catálogo, facturación y cobranzas |
| TASADOR | `tasador@concesionaria.com` | Catálogo y peritaje de usados (tasaciones) |

---

## 4. Cargar datos de demo (antes de que empiece la presentación, ~10 minutos)

El seed solo crea usuarios: **el catálogo y los clientes arrancan vacíos**. Conviene dejar cargado esto para que la demo fluya:

1. **Como ADMIN** → *Catálogo de Vehículos*: dar de alta **3 o 4 vehículos** (al menos uno 0 km y uno usado), en estado `DISPONIBLE`.
2. **Como VENDEDOR (carlos)** → *Contactos*: crear **2 clientes**. A uno ponerle tu correo real como email (para ver la bienvenida llegar aunque no uses `EMAIL_PRUEBAS`).
3. **Como VENDEDOR** → *Ventas y Oportunidades*: crear **1 oportunidad** con un cliente y un vehículo, y dejarla en `NEGOCIACION`. Va a servir para reservar y facturar en vivo.
4. Verificar que llegó el correo de bienvenida de esa oportunidad.

> Dejá un vehículo **sin** usar en ninguna oportunidad: lo vas a necesitar para mostrar el bloqueo de stock.

---

## 5. Guion de la demo (~15 minutos)

Repartir los bloques entre los dos integrantes. La devolución pide que **cada uno pueda explicar cualquier parte**, así que practiquen los bloques del otro.

| Min | Bloque | Qué mostrar | Qué decir |
|---|---|---|---|
| 0–1 | **Presentación** | La pantalla de login | CRM para concesionarias: del lead a la factura. Party Model (una sola tabla `contactos` para clientes, empleados y empresas) y RBAC por perfil. |
| 1–3 | **Seguridad y roles** | Entrar como **carlos** y después como **facturador**: el menú lateral cambia | El menú lo arma el backend (`GET /auth/menu`) según el perfil; la API además rechaza con 403 lo que el perfil no puede hacer. No hay registro público: solo el ADMIN da de alta usuarios. |
| 3–4 | **Dashboard** | Entrar como **admin**: KPIs, ventas del mes, comisiones, pendientes de hoy | Las métricas salen de las oportunidades y facturas reales. |
| 4–7 | **Pipeline (Kanban)** | Crear una oportunidad nueva → **mostrar el correo de bienvenida** llegando (n8n). Arrastrar la oportunidad a `RESERVADO` | La bienvenida es la Clase 10: el CRM responde primero y avisa a n8n en segundo plano. Al reservar, el auto queda bloqueado en el catálogo. |
| 7–8 | **No vender dos veces el mismo auto** | Crear **otra** oportunidad con el **mismo vehículo** e intentar pasarla a `RESERVADO` → error 409 | Se valida dentro de una transacción contra la matriz de etapas y el estado del vehículo (ver sección 6). |
| 8–10 | **Test drive → tarea → recordatorio** | *Pruebas de Manejo*: agendar y registrar el feedback como completado → *Tareas de Seguimiento*: aparece "Llamar a … para seguimiento del test drive" → en n8n *Executions* la ejecución queda **esperando** → al minuto llega el recordatorio | La tarea se crea sola al completar el test drive. n8n la recibe y espera hasta la hora del aviso (en la demo, 1 minuto; en uso real, 09:00 del día del vencimiento). |
| 10–11 | **Tasación y permuta** | Como **vendedor**: solicitar la tasación del usado del cliente → como **tasador**: cargar el peritaje de 4 puntos y aprobar → el usado aparece en el catálogo | Al aprobar, entra al stock con su costo de toma. |
| 11–13 | **Facturación** | Como **facturador**: emitir la factura de la oportunidad reservada y registrar un pago | Al facturar, la oportunidad pasa a `GANADA` y el vehículo a `VENDIDO`. CAE de AFIP simulado. |
| 13–14 | **Showroom público** | Botón *Explorar Catálogo* en el login: buscar, filtrar, pedir un test drive | Es la cara pública: las solicitudes entran al CRM como leads. |
| 14–15 | **Calidad** | Swagger en `/api-docs`, la pestaña *Actions* de GitHub en verde y `npm test` | 195 pruebas, ~87% de cobertura medida sobre todo `src/`, CI en cada push. |

### Demo de resiliencia (si sobra tiempo)

Cortar n8n (Ctrl + C en la terminal 1) y crear una oportunidad: el CRM responde normal y solo deja un aviso en la consola del backend. Volver a levantar n8n con `npm start`.

---

## 6. Defensa oral: lo que la devolución dice que van a preguntar

### 6.1 "Mostrar el pipeline de oportunidades y sus transiciones"

- La matriz está en `TRANSICIONES_PERMITIDAS`, en [src/services/oportunidad.service.js](src/services/oportunidad.service.js):

| Desde | Puede pasar a |
|---|---|
| `PROSPECTO` | `TEST_DRIVE`, `NEGOCIACION`, `RESERVADO`, `PERDIDA` |
| `TEST_DRIVE` | `NEGOCIACION`, `RESERVADO`, `PERDIDA`, `PROSPECTO` |
| `NEGOCIACION` | `TEST_DRIVE`, `RESERVADO`, `GANADA`, `PERDIDA` |
| `RESERVADO` | `GANADA`, `PERDIDA`, `NEGOCIACION` |
| `GANADA` | ninguna (etapa final) |
| `PERDIDA` | `PROSPECTO`, `NEGOCIACION` (reapertura) |

- Un cambio que no está en la matriz responde **409 Conflict**.
- Cada cambio se guarda en la tabla `transiciones_etapa` y todo corre dentro de `prisma.$transaction`: si algo falla, no queda nada a medias.

### 6.2 "Cómo se calcula quién ve qué cliente"

- En [src/services/cliente.service.js](src/services/cliente.service.js), `relacionUsuarioCliente`: un **VENDEDOR** solo ve a los clientes con los que tiene alguna relación — una **oportunidad**, una **interacción**, una **factura** o una **tasación** suya.
- El **ADMIN** ve todos. La misma idea se aplica a oportunidades y tareas (cada vendedor ve las suyas).

### 6.3 "Cómo se evita vender dos veces el mismo auto"

Tres capas, en [src/services/oportunidad.service.js](src/services/oportunidad.service.js) y [src/services/factura.service.js](src/services/factura.service.js):

1. **Al reservar:** si el vehículo está `VENDIDO`, o `RESERVADO` por **otra** oportunidad, responde 409. Si no, lo marca `RESERVADO`.
2. **Al perder o retroceder** una oportunidad reservada, el vehículo vuelve a `DISPONIBLE`.
3. **Al facturar:** si el vehículo ya está `VENDIDO`, responde 409; si no, lo marca `VENDIDO` y la oportunidad pasa a `GANADA`.

Todo dentro de una transacción, para que dos pedidos simultáneos no dejen el stock inconsistente.

### 6.4 "Qué prueban sus tests"

`npm test` → **195 pruebas en 17 suites** (Jest + Supertest, Prisma simulado: no necesitan MySQL).

| Archivo | Qué prueba |
|---|---|
| `tests/crm-transiciones.test.js` | La matriz de etapas y los 409 |
| `tests/rbac.matrix.test.js` | Qué perfil puede usar cada ruta |
| `tests/app.routes.test.js` | Rutas reales con Supertest: 401 sin token, 403 por perfil, registro cerrado |
| `tests/auth.middleware.test.js` | Validación del JWT y de perfiles |
| `tests/env.config.test.js` | Que el servidor rechace un `JWT_SECRET` ausente o débil |
| `tests/schemas.test.js` | Las validaciones Zod de cada formulario |
| `tests/services/*.test.js` | La lógica de negocio: reservas, facturación, tasaciones, test drives, visibilidad de clientes, tareas y avisos a n8n |
| `tests/controllers.test.js` | Que cada controller responda el código HTTP correcto y pase los errores al manejador |
| `tests/error.middleware.test.js` | Que en producción no se muestren detalles internos y que la base caída dé 503 |

Cobertura: **~87% de sentencias** medida sobre **todo `src/`** (antes era 94% pero sin services ni controllers).

---

## 7. Correcciones de la devolución: cómo quedó cada una

| # | Pedido | Qué se hizo | Dónde |
|---|---|---|---|
| 1 | Sacar `'secreto_default'` | Sin valor de respaldo; el servidor no arranca si `JWT_SECRET` falta, es corto o es de ejemplo | `src/config/env.js`, `src/server.js` |
| 2 | Helmet y `.env.example` | `helmet()` activo; `.env.example` con valores claramente falsos | `src/app.js`, `.env.example` |
| 3 | Hash del seed | El seed genera el hash con bcrypt al ejecutarse, así siempre coincide con `Password123` | `prisma/seed.js` |
| 4 | README desactualizado | CORS por lista, URL real del repo, 19 entidades y tabla de endpoints con perfiles | `README.md` |
| 5 | Cobertura real | Se mide sobre `src/**` (services y controllers incluidos) | `jest.config.js` |
| 6 | Tabla Tarea sin usar | Se conectó: pantalla, API completa, tarea automática post test drive y recordatorio por n8n | `src/services/tarea.service.js`, `frontend/src/views/TareasView.jsx` |
| 7 | Swagger | Documentación en `/api-docs` con auth, clientes, oportunidades, facturas y tareas | `src/docs/swagger.js` |
| 8 | Autoría | Cada integrante commitea con su propio usuario. Los commits viejos de "Desarrollador INCADE" siguen en el historial (no se reescribe) | — |
| Bonus | CI | GitHub Actions corre pruebas y build del frontend en cada push | `.github/workflows/ci.yml` |

**Clase 10 (n8n):** webhook probado solo, nodo de Gmail con datos dinámicos, conectado al controller de oportunidades, sin bloquear la respuesta y con manejo de errores. Detalle en [automatizaciones/README.md](automatizaciones/README.md).

---

## 8. Si algo falla en vivo

| Qué pasa | Qué hacer |
|---|---|
| El login dice *"La base de datos no está disponible"* | MySQL está apagado: iniciarlo (XAMPP → Start) y reintentar |
| El backend se cierra con `[FATAL] ... JWT_SECRET` | Falta o es débil: generar uno (sección 2.3) |
| `npm run dev` dice que el puerto 3000 o 5173 está en uso | Quedó otra instancia abierta: cerrar esa terminal o reiniciar la PC |
| No llega la bienvenida | Mirar n8n → *Executions*. Si no hay ejecución, n8n está apagado o el backend no tomó el `.env` (reiniciar `npm run dev`). Si hay error `Invalid login`, la contraseña de aplicación es incorrecta: `npm run setup` de nuevo con la correcta |
| El correo tarda | Gmail a veces demora unos segundos; revisar **spam** |
| No hay internet | Mostrar igual la ejecución en n8n *Executions* (el flujo corre aunque el correo no salga) |
| El catálogo público aparece vacío | Faltan vehículos `DISPONIBLE` (sección 4) |
| Algo se rompió y no hay tiempo | Mostrar Swagger (`/api-docs`) y `npm test`: no dependen de la base |

---

## 9. Comandos de referencia

```powershell
npm test
```
```powershell
npm run test:coverage
```
```powershell
npx prisma studio
```

`prisma studio` abre una vista de la base en el navegador: sirve para mostrar que la oportunidad, la tarea o la factura quedaron guardadas.
