import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api';
import { CheckCircle2, Circle, ListTodo, Plus, Trash2, User, X, AlertCircle } from 'lucide-react';

const FILTROS = [
  { valor: 'PENDIENTE', etiqueta: 'Pendientes' },
  { valor: 'COMPLETADA', etiqueta: 'Completadas' },
  { valor: 'TODAS', etiqueta: 'Todas' },
];

const nombreCliente = (cliente) =>
  cliente ? cliente.razonSocial || `${cliente.nombres || ''} ${cliente.apellido || ''}`.trim() : null;

const inicioDelDia = (fecha) => {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const estadoVencimiento = (tarea) => {
  if (tarea.estado === 'COMPLETADA') return null;
  const hoy = inicioDelDia(new Date());
  const vence = inicioDelDia(tarea.fechaVencimiento);
  if (vence < hoy) return { texto: 'Vencida', clase: 'bg-rose-50 text-rose-700 border-rose-100' };
  if (vence === hoy) return { texto: 'Vence hoy', clase: 'bg-amber-50 text-amber-700 border-amber-100' };
  return null;
};

export const TareasView = () => {
  const [tareas, setTareas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [filtro, setFiltro] = useState('PENDIENTE');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [descripcion, setDescripcion] = useState('');
  const [fechaVencimiento, setFechaVencimiento] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState('');

  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError('');
      const [lista, clis] = await Promise.all([
        apiFetch('/tareas'),
        apiFetch('/clientes').catch(() => []),
      ]);
      setTareas(lista);
      setClientes(clis);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las tareas');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const tareasFiltradas = useMemo(
    () => (filtro === 'TODAS' ? tareas : tareas.filter((t) => t.estado === filtro)),
    [tareas, filtro]
  );

  const pendientes = tareas.filter((t) => t.estado === 'PENDIENTE').length;

  const cerrarModal = () => {
    setModalAbierto(false);
    setDescripcion('');
    setFechaVencimiento('');
    setClienteId('');
    setErrorForm('');
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setErrorForm('');
    setGuardando(true);
    try {
      await apiFetch('/tareas', {
        method: 'POST',
        body: JSON.stringify({
          descripcion: descripcion.trim(),
          fechaVencimiento: new Date(`${fechaVencimiento}T12:00:00`).toISOString(),
          ...(clienteId ? { clienteId: Number(clienteId) } : {}),
        }),
      });
      cerrarModal();
      cargarDatos();
    } catch (err) {
      setErrorForm(err.message || 'Error al crear la tarea');
    } finally {
      setGuardando(false);
    }
  };

  const alternarEstado = async (tarea) => {
    const estado = tarea.estado === 'PENDIENTE' ? 'COMPLETADA' : 'PENDIENTE';
    try {
      await apiFetch(`/tareas/${tarea.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) });
      setTareas((prev) => prev.map((t) => (t.id === tarea.id ? { ...t, estado } : t)));
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la tarea');
    }
  };

  const eliminar = async (tarea) => {
    if (!window.confirm('¿Eliminar esta tarea?')) return;
    try {
      await apiFetch(`/tareas/${tarea.id}`, { method: 'DELETE' });
      setTareas((prev) => prev.filter((t) => t.id !== tarea.id));
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la tarea');
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Tareas de Seguimiento</h1>
          <p className="text-xs text-gray-500">
            {pendientes} pendiente(s). Las tareas "llamar al cliente" se generan solas al completar un test drive.
          </p>
        </div>
        <button
          onClick={() => setModalAbierto(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#18181b] hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva tarea
        </button>
      </div>

      <div className="flex gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            onClick={() => setFiltro(f.valor)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              filtro === f.valor
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded-xl p-3">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="bg-white border border-gray-200/80 rounded-2xl shadow-xs divide-y divide-gray-100">
        {cargando ? (
          <p className="p-6 text-sm text-gray-500">Cargando tareas...</p>
        ) : tareasFiltradas.length === 0 ? (
          <div className="p-10 flex flex-col items-center text-center text-gray-500 gap-2">
            <ListTodo className="w-8 h-8 text-gray-300" />
            <p className="text-sm">No hay tareas en esta vista.</p>
          </div>
        ) : (
          tareasFiltradas.map((tarea) => {
            const aviso = estadoVencimiento(tarea);
            const completada = tarea.estado === 'COMPLETADA';
            const cliente = nombreCliente(tarea.cliente);
            return (
              <div key={tarea.id} className="flex items-start gap-3 p-4">
                <button
                  onClick={() => alternarEstado(tarea)}
                  title={completada ? 'Marcar como pendiente' : 'Marcar como completada'}
                  className="mt-0.5 cursor-pointer"
                >
                  {completada ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300 hover:text-gray-500" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${completada ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                    {tarea.descripcion}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                    <span>Vence {new Date(tarea.fechaVencimiento).toLocaleDateString('es-AR')}</span>
                    {cliente && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> {cliente}
                        {tarea.cliente?.telefono ? ` · ${tarea.cliente.telefono}` : ''}
                      </span>
                    )}
                    {tarea.usuario?.nombreUsuario && <span>· {tarea.usuario.nombreUsuario}</span>}
                    {aviso && (
                      <span className={`px-2 py-0.5 rounded-md border font-semibold ${aviso.clase}`}>{aviso.texto}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => eliminar(tarea)}
                  title="Eliminar tarea"
                  className="text-gray-300 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {modalAbierto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCrear} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">Nueva tarea</h2>
              <button type="button" onClick={cerrarModal} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-700">Descripción</span>
              <input
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                required
                minLength={3}
                maxLength={255}
                placeholder="Ej: Llamar al cliente para confirmar la seña"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-700">Vence el</span>
              <input
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-700">Cliente (opcional)</span>
              <select
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-900/10"
              >
                <option value="">Sin cliente asociado</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {nombreCliente(c)}
                  </option>
                ))}
              </select>
            </label>

            {errorForm && <p className="text-xs text-rose-600">{errorForm}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={cerrarModal}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="px-4 py-2 bg-[#18181b] hover:bg-black disabled:opacity-60 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                {guardando ? 'Guardando...' : 'Crear tarea'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
