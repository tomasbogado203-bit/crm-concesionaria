// npm start  -> levanta n8n con la configuración del proyecto (datos en automatizaciones/.n8n-data)
import { config, verificarRequisitos, ejecutarN8n } from './config.mjs';

verificarRequisitos();
const cfg = config();

console.log(`
[INFO] Iniciando n8n...
  Editor:    ${cfg.urlLocal}
  Webhooks:  ${cfg.urlWebhooks}/<flujo>${cfg.urlPublica ? `\n  Público:   ${cfg.urlPublica} (túnel de Cloudflare: ejecutá npm run tunnel en otra terminal)` : ''}

  Dejá esta terminal abierta: si la cerrás, n8n se apaga y no salen los recordatorios.
  Para detenerlo: Ctrl + C
`);

const { codigo } = await ejecutarN8n(['start'], cfg);
process.exit(codigo ?? 0);
