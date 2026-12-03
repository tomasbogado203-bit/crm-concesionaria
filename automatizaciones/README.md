# Automatizaciones con N8N (Clase 10)

Este módulo corre **n8n en la PC local** y le agrega al CRM tres automatizaciones que envían correos por **Gmail**:

| Flujo | Se dispara cuando… | Qué hace |
|---|---|---|
| **Bienvenida** (Clase 10) | Se crea una oportunidad | Envía un correo de bienvenida al cliente. |
| **Recordatorio de tarea** | Se crea una tarea (a mano o automática después de un test drive) | Espera hasta las **09:00 del día del vencimiento** y le envía el recordatorio al vendedor. |
| **Correo al cliente** | El vendedor usa "Enviar correo" en Contactos | Envía el correo redactado en el CRM. |

```
 CRM (Express)                               n8n (localhost:5678)                     Gmail
 ─────────────                               ────────────────────                     ─────
 crear oportunidad ──POST + X-CRM-Secret──►  Webhook ─► Armar correo ───────────────► SMTP
 crear tarea      ──POST + X-CRM-Secret──►  Webhook ─► Calcular hora ─► Wait ──────► SMTP
 enviar correo    ──POST + X-CRM-Secret──►  Webhook ─► Armar correo ───────────────► SMTP
```

- El CRM **responde al usuario antes** de avisar a n8n, y si n8n está apagado no se rompe nada: el error queda en la consola del backend (`src/services/n8n.service.js`).
- Cada aviso viaja con la cabecera **`X-CRM-Secret`**. El webhook de n8n la valida y rechaza con **403** cualquier pedido sin la clave correcta.
- Gmail se usa por **SMTP con contraseña de aplicación**: no hace falta crear un proyecto en Google Cloud ni renovar el permiso cada 7 días.
- Todo lo de n8n (base de datos, credenciales cifradas, historial) queda en `automatizaciones/.n8n-data/`, que **no se sube a git**.

---

## Requisitos

| Requisito | Cómo verificarlo |
|---|---|
| **Node.js 24 LTS o superior** (n8n 2.x lo exige) | `node -v` → `v24.x` o más. Descarga: https://nodejs.org |
| Una cuenta de **Gmail con verificación en 2 pasos** | https://myaccount.google.com/security |
| El CRM instalado y funcionando (ver el README principal) | `npm run dev` en la raíz levanta la API |

---

## Instalación (en cualquier PC, ~10 minutos)

### 1. Crear la contraseña de aplicación de Gmail

1. Entrá a **https://myaccount.google.com/apppasswords** con la cuenta que va a enviar los correos.
   Si dice que la opción no está disponible, primero activá la **verificación en 2 pasos**.
2. Nombre de la app: `CRM n8n` → **Crear**.
3. Copiá las **16 letras** que muestra Google (los espacios no importan). Solo se muestran una vez.

### 2. Instalar n8n y configurar

```bash
cd automatizaciones
npm install
```

```bash
copy .env.example .env
```

Abrí `automatizaciones/.env` y completá:

```env
GMAIL_USER="tu_cuenta@gmail.com"
GMAIL_APP_PASSWORD="abcd efgh ijkl mnop"
EMAIL_PRUEBAS="tu_cuenta@gmail.com"     # recomendado: los usuarios demo tienen mails ficticios
RECORDATORIO_DEMO_MINUTOS=1             # para la presentación; 0 = día del vencimiento a las 09:00
```

### 3. Cargar credenciales y flujos

```bash
npm run setup
```

Este comando:
- crea en n8n la credencial de Gmail y la de la clave del webhook,
- importa y activa los tres flujos de `workflows/`,
- genera `CRM_WEBHOOK_SECRET` si no existía,
- escribe `N8N_WEBHOOK_BASE_URL` y `N8N_WEBHOOK_SECRET` en el `.env` del CRM.

Se puede volver a ejecutar cuando cambies algo del `.env`.

### 4. Levantar n8n

```bash
npm start
```

Dejá esa terminal abierta. La primera vez, abrí **http://localhost:5678** y creá la cuenta de administrador de n8n (es local, cualquier correo sirve). Ahí vas a ver los tres flujos activos.

### 5. Probar

En otra terminal, dentro de `automatizaciones`:

```bash
npm run probar
```

Manda a n8n los mismos avisos que manda el CRM, sin necesitar la base de datos, y verifica que una clave incorrecta sea rechazada:

```
  OK    recordatorio  -> 200
  OK    bienvenida    -> 200
  OK    correo        -> 200
  OK    seguridad     -> clave incorrecta respondió 403 (se espera 403)
```

La bienvenida y el correo llegan enseguida; el recordatorio, al minuto.

### 6. Conectar el CRM

Reiniciá el backend del CRM (`npm run dev` en la raíz) para que tome el `.env` actualizado. Desde ese momento:
- crear una **oportunidad** envía la bienvenida,
- crear una **tarea** programa el recordatorio,
- completar un **test drive** crea la tarea "Llamar a…" y su recordatorio,
- **Contactos → Enviar correo** envía el correo al cliente.

---

## Guion para la presentación

Orden recomendado de terminales:

| Terminal | Carpeta | Comando |
|---|---|---|
| 1 | raíz del proyecto | `npm run dev` (API) |
| 2 | `frontend` | `npm run dev` |
| 3 | `automatizaciones` | `npm start` (n8n) |

Con `EMAIL_PRUEBAS` y `RECORDATORIO_DEMO_MINUTOS=1` configurados:

1. **Bienvenida (Clase 10):** en el CRM creá una oportunidad → mostrar en n8n *Executions* la ejecución → mostrar el correo recibido.
2. **Recordatorio:** en *Tareas de Seguimiento* creá una tarea → en n8n la ejecución queda **esperando** en el nodo *Wait* → al minuto llega el correo.
3. **Seguridad:** `npm run probar` muestra que un pedido con clave incorrecta recibe 403.
4. **Resiliencia:** apagá n8n (Ctrl + C) y creá una oportunidad: el CRM responde normal y solo registra el error en la consola.

---

## Túnel de Cloudflare (opcional)

No hace falta para que funcione: el CRM y n8n corren en la misma PC y se hablan por `localhost`. El túnel sirve para publicar n8n en una dirección fija con HTTPS (por ejemplo `https://n8n.tudominio.dev`), para mostrarlo desde otro dispositivo o si más adelante el CRM se despliega en internet.

1. Agregá tu dominio a Cloudflare (plan Free) y apuntá los nameservers desde tu registrador.
2. En **Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel** elegí *Cloudflared*, nombre `crm-n8n`.
3. Copiá el **token** que aparece en el comando de instalación (lo que va después de `--token`).
4. En **Public Hostname** agregá: subdominio `n8n`, tu dominio, servicio `HTTP` → `localhost:5678`.
5. **Proteger el editor:** en **Access → Applications** creá una aplicación *Self-hosted* para `n8n.tudominio.dev` con una política que permita solo tu correo. Agregá una segunda aplicación para la ruta `n8n.tudominio.dev/webhook/*` con política **Bypass**, así los webhooks siguen funcionando (ya están protegidos por `X-CRM-Secret`).
6. En `automatizaciones/.env`:
   ```env
   CLOUDFLARE_TUNNEL_TOKEN="eyJ..."
   N8N_PUBLIC_URL="https://n8n.tudominio.dev"
   ```
7. Instalá cloudflared (una vez por PC) y abrí el túnel:
   ```bash
   winget install --id Cloudflare.cloudflared
   ```
   ```bash
   npm run tunnel
   ```

El token pertenece al túnel, no a la PC: en la PC de la presentación solo hace falta instalar cloudflared y usar el mismo `.env`.

---

## Llevarlo a otra PC

1. Cloná el repositorio (o copialo **sin** `node_modules` ni `.n8n-data`).
2. Instalá Node.js 24 LTS.
3. Seguí los pasos 2 a 6 de la instalación. Si querés reutilizar la configuración, copiá `automatizaciones/.env` por un medio privado (pendrive): **nunca lo subas a git**, contiene la contraseña de aplicación.

---

## Problemas comunes

| Síntoma | Causa | Solución |
|---|---|---|
| `n8n necesita Node.js 24 o superior` | Versión de Node vieja | Instalar Node 24 LTS |
| `npm run probar` → `sin respuesta (ECONNREFUSED)` | n8n no está corriendo | `npm start` en otra terminal |
| `npm run probar` → `404` | Flujos no importados o inactivos (recién iniciado, n8n tarda unos segundos en registrarlos; la prueba reintenta 20 s) | `npm run setup` y reiniciar n8n |
| `npm run probar` → `403` en todos | La clave del `.env` cambió y n8n tiene otra | `npm run setup` (reimporta la credencial) |
| El correo no llega y la ejecución falla con `Invalid login` / `535` | Se usó la contraseña normal de Gmail, o la de aplicación está mal copiada | Generar otra en https://myaccount.google.com/apppasswords y repetir `npm run setup` |
| El correo no llega pero la ejecución terminó bien | Filtro de spam | Revisar spam y marcar "No es spam" |
| `npm install` avisa `npm warn deprecated n8n…` o que se bloquearon *install scripts* | El paquete npm de n8n 2.x solo recibe parches de seguridad, y npm 11 bloquea scripts de dependencias | Es esperado: n8n funciona igual. No hace falta hacer nada |
| Al iniciar aparece un aviso sobre el *Python task runner* | n8n no encuentra Python (no lo usamos) | Ignorarlo: los flujos usan JavaScript |
| El CRM no avisa a n8n | El backend no tomó el `.env` nuevo | Reiniciar `npm run dev` y revisar `N8N_WEBHOOK_BASE_URL` en el `.env` del CRM |
| El recordatorio llegó aunque completé la tarea | Limitación conocida: n8n no consulta el CRM antes de enviar | Ver "Mejoras posibles" |
| Apagué la PC y no llegó un recordatorio | n8n tiene que estar encendido a la hora del aviso | Al volver a iniciar n8n, retoma las esperas pendientes |

---

## Mejoras posibles

- Antes de enviar el recordatorio, consultar al CRM si la tarea sigue pendiente (requiere que n8n pueda llegar a la API, por ejemplo con el CRM desplegado y un usuario de integración).
- Resumen diario a las 8:00 con todas las tareas del día de cada vendedor.
- Clasificar con IA los leads del showroom (idea del proyecto 3 de la guía de n8n).
