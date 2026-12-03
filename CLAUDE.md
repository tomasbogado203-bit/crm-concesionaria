# CLAUDE.md — CRM Concesionaria (Proyecto II · INCADE)

Contexto para Claude Code en cualquier PC. Proyecto de Bogado Tomás y Rodríguez Jorge. Responder en español rioplatense.

## Qué es

CRM para concesionarias de autos: contactos (Party Model), pipeline de oportunidades con matriz de transiciones, test drives, tasaciones/permutas, facturación con CAE simulado, tareas de seguimiento, showroom público y automatizaciones con n8n (Clase 10).

## Estructura

| Carpeta | Qué hay |
|---|---|
| `src/` | API Express (ES modules): `routes → controllers → services → Prisma`. Validación con Zod en `src/schemas`, RBAC en `src/middlewares/auth.middleware.js` (`requerirPerfil`, `requerirPermiso`), errores centralizados en `src/middlewares/error.middleware.js` |
| `src/config/env.js` | Validación de `JWT_SECRET` (sin valor de respaldo; `src/server.js` no arranca si falta o es débil) |
| `src/docs/swagger.js` | Única especificación OpenAPI, servida en `/api-docs` |
| `src/services/n8n.service.js` | Avisos al n8n local por webhook (`X-CRM-Secret`), nunca bloquean ni rompen la respuesta |
| `prisma/` | `schema.prisma` (19 entidades, MySQL) y `seed.js` (perfiles, menús, permisos PRG y 4 usuarios demo con `Password123`) |
| `frontend/` | React 19 + Vite + Tailwind 4. La URL de la API está fija en `frontend/src/api.js` (`http://localhost:3000`) |
| `automatizaciones/` | n8n 2.x local por npm (Node ≥ 24): `npm run setup | start | probar | tunnel`, flujos en `workflows/`. Guía en `automatizaciones/README.md` |
| `tests/` | Jest + Supertest con Prisma mockeado (`jest.unstable_mockModule`); no necesitan MySQL |
| `GUIA_PRESENTACION.md` | Preparación de la PC, guion de la demo y respuestas para la defensa oral |

## Comandos

```bash
npm run dev               # API en :3000 (nodemon)
npm test                  # usa --experimental-vm-modules; NO correr "npx jest" directo
npm run test:coverage     # cobertura sobre src/** (umbral 60%)
npx prisma db push        # crea la base y las tablas
npm run seed              # datos maestros y usuarios demo
cd frontend && npm run dev     # CRM en :5173
cd frontend && npm run lint    # oxlint
cd automatizaciones && npm run setup && npm start   # n8n en :5678
```

## Reglas del proyecto

- **Nunca commitear** `.env`, `automatizaciones/.env` (tiene la contraseña de aplicación de Gmail) ni `automatizaciones/.n8n-data/`. Tampoco `.claude/`.
- No escribir contraseñas reales en archivos: el usuario pega la contraseña de aplicación de Gmail en `automatizaciones/.env` por su cuenta.
- Mantener el patrón existente: errores de negocio con `error.statusCode`, controllers que delegan al service y pasan errores con `next(error)`, 409 para conflictos de stock o de etapa.
- Al agregar funciones a un service mockeado en `tests/controllers.test.js`, sumarlas a la lista de mocks.
- Correr `npm test` y `npm run build` del frontend antes de commitear. El CI (`.github/workflows/ci.yml`) corre ambos en cada push a `main`.
- Los archivos tienen finales de línea mixtos (CRLF/LF): preferir la herramienta Edit sobre reemplazos con scripts.

## Estado (diciembre 2026)

- Hechas las 8 correcciones de la devolución de INCADE y la Clase 10 de n8n. Se combinó el trabajo de Jorge (PR #1): quedó el módulo de Tareas propio más `GET/PATCH /tareas/:id`.
- n8n verificado con envíos reales por Gmail (bienvenida, correo al cliente y recordatorio).
- **Pendiente:** prueba de punta a punta con MySQL (crear una oportunidad desde el frontend y ver llegar la bienvenida). Se hace en la PC de la presentación.
- Pendiente opcional: actualizar `zod` a v4 (vulnerabilidad alta; cambio con ruptura), 22 advertencias de lint de React (`set-state-in-effect`), nodo IF opcional del Paso 8 de la Clase 10.
