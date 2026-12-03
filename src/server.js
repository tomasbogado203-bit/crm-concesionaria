import dotenv from 'dotenv';

dotenv.config();

import { motivoSecretoInvalido } from './config/env.js';

// Fail-fast: el servidor no arranca con una configuración de seguridad inválida
const motivo = motivoSecretoInvalido(process.env.JWT_SECRET);
if (motivo) {
  console.error(`[FATAL] ${motivo}. Defina un JWT_SECRET aleatorio en .env (ver .env.example).`);
  process.exit(1);
}

const { default: app } = await import('./app.js');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[INFO] Servidor CRM Concesionaria en ejecucion en http://localhost:${PORT}`);
  console.log(`[INFO] Documentacion de la API: http://localhost:${PORT}/api-docs`);
});
