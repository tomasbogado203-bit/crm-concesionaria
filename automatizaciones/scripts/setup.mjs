// npm run setup
// Carga en n8n las credenciales (Gmail + clave del webhook) y los flujos del CRM a partir de .env,
// y deja configurado el .env del CRM para que le avise a n8n. Se puede ejecutar las veces que haga
// falta: vuelve a importar todo con los valores actuales del .env.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { RAIZ, RAIZ_CRM, CARPETA_DATOS, config, salir, verificarRequisitos, ejecutarN8n } from './config.mjs';

verificarRequisitos();
const cfg = config();

// 1. Validar .env --------------------------------------------------------------------------
if (!fs.existsSync(path.join(RAIZ, '.env'))) {
  salir('No existe automatizaciones/.env. Copiá .env.example a .env y completalo (ver README.md).');
}

const faltantes = ['GMAIL_USER', 'GMAIL_APP_PASSWORD'].filter((k) => !cfg[k] || /^TU_|REEMPLAZAR/i.test(cfg[k]));
if (faltantes.length) salir(`Completá en automatizaciones/.env: ${faltantes.join(', ')}`);

const appPassword = cfg.GMAIL_APP_PASSWORD.replace(/\s+/g, '');
if (appPassword.length !== 16) {
  salir('GMAIL_APP_PASSWORD debe ser la contraseña de aplicación de 16 letras que genera Google (no la contraseña normal de Gmail).');
}

let secreto = cfg.CRM_WEBHOOK_SECRET;
if (!secreto || secreto.length < 24 || /REEMPLAZAR/i.test(secreto)) {
  secreto = crypto.randomBytes(24).toString('hex');
  actualizarEnv(path.join(RAIZ, '.env'), { CRM_WEBHOOK_SECRET: secreto });
  console.log('[OK] Se generó una clave aleatoria para los webhooks (CRM_WEBHOOK_SECRET).');
}

const reemplazos = {
  __GMAIL_USER__: cfg.GMAIL_USER,
  __EMAIL_PRUEBAS__: cfg.EMAIL_PRUEBAS || '',
  __RECORDATORIO_DEMO_MINUTOS__: String(Number(cfg.RECORDATORIO_DEMO_MINUTOS) || 0),
};

// 2. Archivos temporales con credenciales y flujos ya completados ----------------------------
const temporal = path.join(CARPETA_DATOS, 'importar');
fs.rmSync(temporal, { recursive: true, force: true });
fs.mkdirSync(path.join(temporal, 'workflows'), { recursive: true });

const credenciales = [
  {
    id: 'crmWebhookClave1',
    name: 'CRM - Clave del webhook',
    type: 'httpHeaderAuth',
    data: { name: 'X-CRM-Secret', value: secreto },
  },
  {
    id: 'crmGmailSmtp0001',
    name: 'Gmail SMTP (contraseña de aplicación)',
    type: 'smtp',
    data: { user: cfg.GMAIL_USER, password: appPassword, host: 'smtp.gmail.com', port: 465, secure: true },
  },
];
const archivoCredenciales = path.join(temporal, 'credenciales.json');
fs.writeFileSync(archivoCredenciales, JSON.stringify(credenciales, null, 2));

const escaparJson = (valor) => JSON.stringify(valor).slice(1, -1);
for (const archivo of fs.readdirSync(path.join(RAIZ, 'workflows')).filter((f) => f.endsWith('.json'))) {
  let contenido = fs.readFileSync(path.join(RAIZ, 'workflows', archivo), 'utf8');
  for (const [marca, valor] of Object.entries(reemplazos)) {
    contenido = contenido.split(marca).join(escaparJson(valor));
  }
  fs.writeFileSync(path.join(temporal, 'workflows', archivo), contenido);
}

// 3. Importar en n8n --------------------------------------------------------------------------
console.log('\n[INFO] Importando credenciales en n8n...');
let r = await ejecutarN8n(['import:credentials', `--input=${archivoCredenciales}`], cfg, { silencioso: true });
fs.rmSync(archivoCredenciales, { force: true }); // no dejar secretos en texto plano en disco
if (r.codigo !== 0) {
  fs.rmSync(temporal, { recursive: true, force: true });
  salir(`No se pudieron importar las credenciales:\n${r.salida}`);
}

console.log('[INFO] Importando flujos...');
r = await ejecutarN8n(['import:workflow', '--separate', `--input=${path.join(temporal, 'workflows')}`], cfg, { silencioso: true });
if (r.codigo !== 0) {
  fs.rmSync(temporal, { recursive: true, force: true });
  salir(`No se pudieron importar los flujos:\n${r.salida}`);
}

console.log('[INFO] Activando flujos...');
const ids = ['crmRecordatorio1', 'crmBienvenida001', 'crmCorreoClient1'];
for (const id of ids) {
  r = await ejecutarN8n(['publish:workflow', `--id=${id}`], cfg, { silencioso: true });
  if (r.codigo !== 0) {
    r = await ejecutarN8n(['update:workflow', `--id=${id}`, '--active=true'], cfg, { silencioso: true });
  }
  if (r.codigo !== 0) console.warn(`[AVISO] No se pudo activar ${id} desde la consola: activalo a mano en el editor.\n${r.salida}`);
}
fs.rmSync(temporal, { recursive: true, force: true });

// 4. Configurar el CRM para que avise a n8n ---------------------------------------------------
const envCrm = path.join(RAIZ_CRM, '.env');
if (fs.existsSync(envCrm)) {
  actualizarEnv(envCrm, { N8N_WEBHOOK_BASE_URL: cfg.urlWebhooks, N8N_WEBHOOK_SECRET: secreto });
  console.log('[OK] .env del CRM actualizado con N8N_WEBHOOK_BASE_URL y N8N_WEBHOOK_SECRET.');
} else {
  console.log('\n[AVISO] No encontré el .env del CRM. Agregale estas dos líneas cuando lo crees:');
  console.log(`  N8N_WEBHOOK_BASE_URL="${cfg.urlWebhooks}"`);
  console.log(`  N8N_WEBHOOK_SECRET="${secreto}"`);
}

console.log(`
[OK] Listo. Próximos pasos:
  1. npm start            -> levanta n8n en ${cfg.urlLocal}
  2. Reiniciá el backend del CRM para que tome el .env nuevo
  3. npm run probar       -> manda avisos de prueba y te llega el correo
${cfg.EMAIL_PRUEBAS ? `\n  Modo pruebas: TODOS los correos van a ${cfg.EMAIL_PRUEBAS}` : ''}${
  Number(cfg.RECORDATORIO_DEMO_MINUTOS) > 0
    ? `\n  Modo presentación: los recordatorios llegan ${cfg.RECORDATORIO_DEMO_MINUTOS} min después de crear la tarea`
    : ''
}
`);

function actualizarEnv(archivo, valores) {
  let contenido = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8') : '';
  const salto = contenido.includes('\r\n') ? '\r\n' : '\n';
  for (const [clave, valor] of Object.entries(valores)) {
    const linea = `${clave}="${valor}"`;
    const regex = new RegExp(`^${clave}=.*$`, 'm');
    if (regex.test(contenido)) contenido = contenido.replace(regex, linea);
    else contenido += `${contenido && !contenido.endsWith(salto) ? salto : ''}${linea}${salto}`;
  }
  fs.writeFileSync(archivo, contenido);
}
