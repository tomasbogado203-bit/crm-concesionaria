// Configuración compartida por los scripts de automatizaciones.
// Lee automatizaciones/.env sin dependencias externas y arma el entorno con el que corre n8n.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RAIZ_CRM = path.resolve(RAIZ, '..');
export const CARPETA_DATOS = path.join(RAIZ, '.n8n-data');
export const N8N_BIN = path.join(RAIZ, 'node_modules', 'n8n', 'bin', 'n8n');

export const leerEnv = (archivo) => {
  if (!fs.existsSync(archivo)) return {};
  const valores = {};
  for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let valor = m[2].trim();
    if (/^(["']).*\1$/.test(valor)) valor = valor.slice(1, -1);
    else valor = valor.replace(/\s+#.*$/, '');
    valores[m[1]] = valor;
  }
  return valores;
};

export const config = () => {
  const env = { ...leerEnv(path.join(RAIZ, '.env')) };
  const puerto = Number(env.N8N_PORT || 5678);
  const urlPublica = (env.N8N_PUBLIC_URL || '').replace(/\/+$/, '');
  return {
    ...env,
    puerto,
    urlPublica,
    urlLocal: `http://localhost:${puerto}`,
    urlWebhooks: `http://localhost:${puerto}/webhook`,
  };
};

export const salir = (mensaje) => {
  console.error(`\n[ERROR] ${mensaje}\n`);
  process.exit(1);
};

export const verificarRequisitos = () => {
  const mayor = Number(process.versions.node.split('.')[0]);
  if (mayor < 24) {
    salir(`n8n necesita Node.js 24 o superior y esta PC tiene ${process.version}. Instalá Node 24 LTS desde https://nodejs.org`);
  }
  if (!fs.existsSync(N8N_BIN)) {
    salir('Falta instalar n8n. Ejecutá primero:  npm install   (dentro de la carpeta automatizaciones)');
  }
};

/** Variables de entorno con las que corre n8n: todo queda dentro de automatizaciones/.n8n-data */
export const entornoN8n = (cfg) => ({
  ...process.env,
  N8N_USER_FOLDER: CARPETA_DATOS,
  N8N_PORT: String(cfg.puerto),
  GENERIC_TIMEZONE: 'America/Argentina/Buenos_Aires',
  TZ: 'America/Argentina/Buenos_Aires',
  N8N_DIAGNOSTICS_ENABLED: 'false',
  N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
  N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS: 'false',
  // Con el túnel de Cloudflare, n8n debe anunciar la URL pública en los webhooks
  ...(cfg.urlPublica ? { WEBHOOK_URL: `${cfg.urlPublica}/`, N8N_PROXY_HOPS: '1' } : {}),
});

/** Ejecuta un comando de la CLI de n8n y devuelve su código de salida */
export const ejecutarN8n = (args, cfg, { silencioso = false } = {}) =>
  new Promise((resolve) => {
    const hijo = spawn(process.execPath, [N8N_BIN, ...args], {
      cwd: RAIZ,
      env: entornoN8n(cfg),
      stdio: silencioso ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    });
    let salida = '';
    if (silencioso) {
      hijo.stdout.on('data', (d) => (salida += d));
      hijo.stderr.on('data', (d) => (salida += d));
    }
    hijo.on('close', (codigo) => resolve({ codigo, salida }));
  });
