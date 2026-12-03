// npm run probar
// Prueba los flujos sin necesitar el CRM ni la base de datos: manda a n8n los mismos avisos que
// manda el backend. Requiere n8n corriendo (npm start en otra terminal).
//   npm run probar                 -> prueba los tres flujos
//   npm run probar -- recordatorio -> solo el recordatorio de tarea
import { config } from './config.mjs';

const cfg = config();
const destino = process.argv[2] || 'todos';
const secreto = cfg.CRM_WEBHOOK_SECRET;
const correoPrueba = cfg.EMAIL_PRUEBAS || cfg.GMAIL_USER;

if (!secreto) {
  console.error('\n[ERROR] Falta CRM_WEBHOOK_SECRET en automatizaciones/.env. Ejecutá primero: npm run setup\n');
  process.exit(1);
}

// Recién iniciado, n8n responde antes de terminar de registrar los webhooks (404 durante unos segundos)
const enviar = async (evento, datos, clave = secreto, intentos = 10) => {
  const estado = await enviarUnaVez(evento, datos, clave);
  if (estado === 404 && intentos > 1) {
    await new Promise((resolver) => setTimeout(resolver, 2000));
    return enviar(evento, datos, clave, intentos - 1);
  }
  return estado;
};

const enviarUnaVez = async (evento, datos, clave) => {
  try {
    const res = await fetch(`${cfg.urlWebhooks}/${evento}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CRM-Secret': clave },
      body: JSON.stringify({ evento, fecha: new Date().toISOString(), ...datos }),
      signal: AbortSignal.timeout(5000),
    });
    return res.status;
  } catch (error) {
    return `sin respuesta (${error.cause?.code || error.message})`;
  }
};

const pruebas = {
  recordatorio: () =>
    enviar('crm-tarea-creada', {
      tareaId: 999,
      descripcion: 'Llamar a Ana Gómez para seguimiento del test drive del Toyota Corolla',
      fechaVencimiento: new Date().toISOString(), // vence hoy: el recordatorio sale en ~1 minuto
      vendedor: { nombre: 'Carlos Vendedor', email: correoPrueba },
      cliente: { nombre: 'Ana Gómez', telefono: '3624 123456', email: 'ana@example.com' },
    }),
  bienvenida: () =>
    enviar('crm-oportunidad-creada', {
      oportunidadId: 999,
      nombreCliente: 'Ana Gómez',
      emailCliente: correoPrueba,
      telefonoCliente: '3624 123456',
      montoEstimado: 25000000,
      etapa: 'PROSPECTO',
      vehiculo: 'Toyota Corolla (2024)',
    }),
  correo: () =>
    enviar('crm-email-cliente', {
      clienteId: 999,
      nombreCliente: 'Ana Gómez',
      emailCliente: correoPrueba,
      asunto: 'Prueba de correo desde el CRM',
      mensaje: 'Hola Ana,\nte confirmamos el turno para la prueba de manejo del sábado a las 10 h.',
      remitente: 'carlos',
    }),
};

console.log(`\n[INFO] Probando contra ${cfg.urlWebhooks}  (los correos van a ${correoPrueba})\n`);

for (const [nombre, prueba] of Object.entries(pruebas)) {
  if (destino !== 'todos' && destino !== nombre) continue;
  const estado = await prueba();
  const ok = estado === 200;
  console.log(`  ${ok ? 'OK   ' : 'FALLO'} ${nombre.padEnd(13)} -> ${estado}`);
  if (estado === 404) console.log('        El flujo no está activo o n8n no lo registró. Revisá npm run setup y que n8n esté corriendo.');
}

// Seguridad: un aviso con una clave incorrecta debe ser rechazado
const rechazo = await enviar('crm-tarea-creada', {}, 'clave-incorrecta');
console.log(`  ${rechazo === 403 ? 'OK   ' : 'FALLO'} ${'seguridad'.padEnd(13)} -> clave incorrecta respondió ${rechazo} (se espera 403)`);

console.log(`
Revisá ${correoPrueba} (y la carpeta de spam). El recordatorio llega en ~1 minuto porque la tarea
de prueba vence hoy; la bienvenida y el correo al cliente llegan enseguida.
Cada ejecución queda registrada en ${cfg.urlLocal} -> Executions.
`);
