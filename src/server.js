import dotenv from 'dotenv';

dotenv.config();

import app from './app.js';

const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('[ERROR] JWT_SECRET falta o es débil (mínimo 32 caracteres).');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`[INFO] Servidor CRM Concesionaria en ejecucion en http://localhost:${PORT}`);
  console.log(`[INFO] Endpoints disponibles:`);
  console.log(`   - POST /auth/registro`);
  console.log(`   - POST /auth/login`);
  console.log(`   - GET  /clientes`);
  console.log(`   - POST /clientes`);
  console.log(`   - GET  /tareas`);
  console.log(`   - POST /tareas`);
});
