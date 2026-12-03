/**
 * Integración con N8N (Clase 10): el CRM avisa a N8N cuando ocurre un evento de negocio
 * y N8N se encarga de la automatización (correos de bienvenida, recordatorios, etc.).
 *
 * Reglas de diseño:
 *  - Nunca bloquea ni rompe la respuesta al usuario: el aviso se hace en segundo plano,
 *    con un límite de tiempo, y cualquier error queda solo en el log del servidor.
 *  - Cada aviso viaja con la cabecera X-CRM-Secret: el webhook de N8N la valida, así nadie
 *    que conozca la URL puede disparar correos en nombre de la concesionaria.
 *  - Si N8N_WEBHOOK_BASE_URL no está configurada, la integración queda desactivada.
 */

const TIMEOUT_MS = 3000;

export const EVENTOS_N8N = Object.freeze({
  OPORTUNIDAD_CREADA: 'crm-oportunidad-creada',
  TAREA_CREADA: 'crm-tarea-creada',
  EMAIL_CLIENTE: 'crm-email-cliente',
});

export const n8nHabilitado = () => Boolean(process.env.N8N_WEBHOOK_BASE_URL);

/**
 * Envía un evento a N8N. Devuelve una promesa que nunca se rechaza:
 * resuelve true si N8N respondió 2xx y false en cualquier otro caso.
 */
export const notificarN8n = async (evento, datos) => {
  const base = process.env.N8N_WEBHOOK_BASE_URL;
  if (!base) return false;

  const url = `${base.replace(/\/+$/, '')}/${evento}`;

  try {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CRM-Secret': process.env.N8N_WEBHOOK_SECRET || '',
      },
      body: JSON.stringify({ evento, fecha: new Date().toISOString(), ...datos }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!respuesta.ok) {
      console.error(`[N8N] El webhook ${evento} respondió ${respuesta.status}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[N8N] No se pudo notificar ${evento}: ${error.message}`);
    return false;
  }
};

export const nombreContacto = (contacto) => {
  if (!contacto) return '';
  if (contacto.tipoPersona === 'JURIDICA' || (contacto.razonSocial && !contacto.apellido)) {
    return contacto.razonSocial || contacto.nombres || '';
  }
  return `${contacto.nombres || ''} ${contacto.apellido || ''}`.trim();
};
