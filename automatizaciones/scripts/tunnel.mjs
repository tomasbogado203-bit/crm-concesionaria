// npm run tunnel  (opcional)
// Publica el n8n local en tu dominio de Cloudflare (ej: https://n8n.tudominio.dev) sin abrir puertos.
// Usa un túnel administrado desde el panel de Cloudflare: el mismo token funciona en cualquier PC.
import { spawn, spawnSync } from 'node:child_process';
import { config, salir } from './config.mjs';

const cfg = config();

if (!cfg.CLOUDFLARE_TUNNEL_TOKEN) {
  salir('Falta CLOUDFLARE_TUNNEL_TOKEN en automatizaciones/.env. Ver README.md, sección "Túnel de Cloudflare".');
}

const existe = spawnSync('cloudflared', ['--version'], { shell: true, stdio: 'ignore' }).status === 0;
if (!existe) {
  salir('cloudflared no está instalado. En Windows:  winget install --id Cloudflare.cloudflared   (y abrí una terminal nueva)');
}

if (!cfg.urlPublica) {
  console.warn('[AVISO] Definí N8N_PUBLIC_URL en .env (ej: https://n8n.tudominio.dev) y reiniciá n8n para que los webhooks usen esa dirección.');
}

console.log(`[INFO] Abriendo túnel hacia ${cfg.urlLocal}${cfg.urlPublica ? ` -> ${cfg.urlPublica}` : ''}. Ctrl + C para cerrarlo.\n`);

const hijo = spawn('cloudflared', ['tunnel', '--no-autoupdate', 'run', '--token', cfg.CLOUDFLARE_TUNNEL_TOKEN], {
  shell: true,
  stdio: 'inherit',
});
hijo.on('close', (codigo) => process.exit(codigo ?? 0));
