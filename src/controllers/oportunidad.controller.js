import * as oportunidadService from '../services/oportunidad.service.js';
import { notificarN8n, nombreContacto, EVENTOS_N8N } from '../services/n8n.service.js';

export const listar = async (req, res, next) => {
  try {
    const esAdmin = req.user?.perfiles?.includes('ADMIN');
    const lista = await oportunidadService.listarOportunidades(req.user.id, esAdmin);
    res.status(200).json(lista);
  } catch (error) {
    next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const nueva = await oportunidadService.crearOportunidad(req.body, req.user.id);

    // 1. Respondo al usuario YA, no espero a N8N (Paso 6 - Clase 10).
    res.status(201).json({
      mensaje: 'Oportunidad creada exitosamente',
      oportunidad: nueva,
    });

    // 2. Aviso a N8N en segundo plano: no se espera la respuesta y si falla no rompe nada.
    void notificarN8n(EVENTOS_N8N.OPORTUNIDAD_CREADA, {
      oportunidadId: nueva.id,
      nombreCliente: nombreContacto(nueva.cliente) || 'Cliente',
      emailCliente: nueva.cliente?.email || '',
      telefonoCliente: nueva.cliente?.telefono || '',
      montoEstimado: nueva.montoEstimado,
      etapa: nueva.etapa,
      vehiculo: nueva.vehiculo ? `${nueva.vehiculo.marca} ${nueva.vehiculo.modelo} (${nueva.vehiculo.anio})` : null,
    });
  } catch (error) {
    next(error);
  }
};

export const cambiarEtapa = async (req, res, next) => {
  try {
    const esAdmin = req.user?.perfiles?.includes('ADMIN');
    const { etapa, motivoPerdida } = req.body;
    const actualizada = await oportunidadService.cambiarEtapa(
      req.params.id,
      etapa,
      req.user.id,
      esAdmin,
      motivoPerdida
    );
    res.status(200).json({
      mensaje: `Oportunidad actualizada a etapa ${etapa}`,
      oportunidad: actualizada,
    });
  } catch (error) {
    next(error);
  }
};

export const registrarSenia = async (req, res, next) => {
  try {
    const esAdmin = req.user?.perfiles?.includes('ADMIN');
    const actualizada = await oportunidadService.registrarSenia(
      req.params.id,
      req.body,
      req.user.id,
      esAdmin
    );
    res.status(200).json({
      mensaje: 'Seña y reserva de unidad registradas con éxito',
      oportunidad: actualizada,
    });
  } catch (error) {
    next(error);
  }
};
