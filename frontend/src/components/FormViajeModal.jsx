import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function FormViajeModal({ isOpen, onClose, onSave, viajeEditar }) {
  const [formData, setFormData] = useState({
    titulo: '',
    fechaInicio: '',
    fechaFin: '',
    presupuestoTotal: '',
    estado: 'Planificado'
  });

  const [busquedaDestino, setBusquedaDestino] = useState('');
  const [destinos, setDestinos] = useState([]);
  const [destinoSeleccionado, setDestinoSeleccionado] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (viajeEditar) {
      const tipo = viajeEditar.tipo_destino || 'localidad';

      let idDestino = null;

      if (tipo === 'localidad') idDestino = viajeEditar.id_localidad;
      if (tipo === 'provincia') idDestino = viajeEditar.id_provincia;
      if (tipo === 'lugar_turistico') idDestino = viajeEditar.id_lugar;

      setFormData({
        titulo: viajeEditar.titulo || viajeEditar.nombre || '',
        fechaInicio: viajeEditar.fechaInicio || viajeEditar.fecha_inicio || '',
        fechaFin: viajeEditar.fechaFin || viajeEditar.fecha_fin || '',
        presupuestoTotal: viajeEditar.presupuestoTotal ?? viajeEditar.presupuesto ?? '',
        estado: viajeEditar.estado || 'Planificado'
      });

      if (idDestino && viajeEditar.destino) {
        setDestinoSeleccionado({
          tipo_destino: tipo,
          id_destino: idDestino,
          destino: viajeEditar.destino,
          localidad: viajeEditar.localidad,
          provincia: viajeEditar.provincia
        });
        setBusquedaDestino(viajeEditar.destino);
      } else {
        setDestinoSeleccionado(null);
        setBusquedaDestino('');
      }
    } else {
      setFormData({
        titulo: '',
        fechaInicio: '',
        fechaFin: '',
        presupuestoTotal: '',
        estado: 'Planificado'
      });
      setDestinoSeleccionado(null);
      setBusquedaDestino('');
    }

    setDestinos([]);
    setError('');
  }, [viajeEditar, isOpen]);

  useEffect(() => {
    if (!isOpen || busquedaDestino.trim().length < 4 || destinoSeleccionado) {
      setDestinos([]);
      setBuscando(false);
      return;
    }

    const temporizador = setTimeout(async () => {
      try {
        setBuscando(true);

        const token = localStorage.getItem('token');

        const respuesta = await fetch(
          `${API_URL}/api/viajes/buscar-destinos?busqueda=${encodeURIComponent(busquedaDestino.trim())}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || 'Error al buscar destinos');
        }

        setDestinos(datos);
      } catch (error) {
        console.error('Error al buscar destinos:', error);
        setDestinos([]);
      } finally {
        setBuscando(false);
      }
    }, 300);

    return () => clearTimeout(temporizador);
  }, [busquedaDestino, destinoSeleccionado, isOpen]);

  if (!isOpen) return null;

  const formatFechaMostrar = (fechaISO) => {
    if (!fechaISO) return '';
    if (fechaISO.includes('/')) return fechaISO;
    const [year, month, day] = fechaISO.split('-');
    return `${day}/${month}/${year}`;
  };

  const formatFechaInput = (fechaEsp) => {
    if (!fechaEsp || !fechaEsp.includes('/')) return fechaEsp;
    const [day, month, year] = fechaEsp.split('/');
    return `${year}-${month}-${day}`;
  };

  const seleccionarDestino = (destino) => {
    setDestinoSeleccionado(destino);
    setBusquedaDestino(destino.destino);
    setDestinos([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.titulo.trim() || !destinoSeleccionado ||
        !formData.fechaInicio || !formData.fechaFin ||
        !formData.presupuestoTotal) {
      setError('Por favor, completá todos los campos obligatorios y seleccioná un destino.');
      return;
    }

    if (Number(formData.presupuestoTotal) <= 0) {
      setError('El presupuesto debe ser mayor a 0.');
      return;
    }

    onSave({
      ...formData,
      destino: destinoSeleccionado.destino,
      tipo_destino: destinoSeleccionado.tipo_destino,
      id_localidad: destinoSeleccionado.tipo_destino === 'localidad'
        ? destinoSeleccionado.id_destino : null,
      id_provincia: destinoSeleccionado.tipo_destino === 'provincia'
        ? destinoSeleccionado.id_destino : null,
      id_lugar: destinoSeleccionado.tipo_destino === 'lugar_turistico'
        ? destinoSeleccionado.id_destino : null,
      fechaInicio: formatFechaMostrar(formData.fechaInicio),
      fechaFin: formatFechaMostrar(formData.fechaFin),
      presupuestoTotal: Number(formData.presupuestoTotal),
      gastosActuales: viajeEditar ? viajeEditar.gastosActuales : 0,
      itinerario: viajeEditar ? viajeEditar.itinerario : [],
      gastos: viajeEditar ? viajeEditar.gastos || [] : []
    });

  };

  const nombreTipoDestino = (tipo) => {
    if (tipo === 'localidad') return 'Localidad';
    if (tipo === 'provincia') return 'Provincia';
    if (tipo === 'lugar_turistico') return 'Lugar turístico';
    return '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 sm:p-8 relative">

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-[#324851]">
            {viajeEditar ? 'Editar Viaje' : 'Nuevo Viaje'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Título del viaje
            </label>
            <input
              type="text"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              placeholder="Ej: Escapada a Mendoza"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Destino
            </label>

            <input
              type="text"
              value={busquedaDestino}
              onChange={(e) => {
                setBusquedaDestino(e.target.value);
                setDestinoSeleccionado(null);
                setError('');
              }}
              placeholder="Escribí al menos 4 letras..."
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none"
            />

            {!destinoSeleccionado && busquedaDestino.trim().length < 4 && (
              <p className="text-xs text-slate-500 mt-1">
                Ingresá al menos 4 caracteres para buscar destinos.
              </p>
            )}

            {buscando && (
              <p className="text-sm text-slate-500 mt-2">
                Buscando destinos...
              </p>
            )}

            {destinos.length > 0 && (
              <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                {destinos.map((destino) => (
                  <button
                    key={`${destino.tipo_destino}-${destino.id_destino}`}
                    type="button"
                    onClick={() => seleccionarDestino(destino)}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-b-0 transition"
                  >
                    <span className="block font-medium text-[#324851]">
                      {destino.destino}
                    </span>
                    <span className="block text-xs text-slate-500 mt-1">
                      {nombreTipoDestino(destino.tipo_destino)}
                      {destino.tipo_destino === 'lugar_turistico' &&
                        ` · ${destino.localidad}, ${destino.provincia}`}
                      {destino.tipo_destino === 'localidad' &&
                        ` · ${destino.provincia}`}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {!buscando && busquedaDestino.trim().length >= 4 &&
              !destinoSeleccionado && destinos.length === 0 && (
                <p className="text-sm text-slate-500 mt-2">
                  No se encontraron destinos.
                </p>
              )}

            {destinoSeleccionado && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-medium text-[#324851]">
                    {destinoSeleccionado.destino}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {nombreTipoDestino(destinoSeleccionado.tipo_destino)}
                    {destinoSeleccionado.tipo_destino === 'lugar_turistico' &&
                      ` · ${destinoSeleccionado.localidad}, ${destinoSeleccionado.provincia}`}
                    {destinoSeleccionado.tipo_destino === 'localidad' &&
                      ` · ${destinoSeleccionado.provincia}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDestinoSeleccionado(null);
                    setBusquedaDestino('');
                  }}
                  className="text-sm text-slate-500 hover:text-red-600 ml-3"
                >
                  Cambiar
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Fecha de inicio
              </label>
              <input
                type="date"
                value={formatFechaInput(formData.fechaInicio)}
                onChange={(e) => setFormData({ ...formData, fechaInicio: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none text-slate-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Fecha de fin
              </label>
              <input
                type="date"
                min={formatFechaInput(formData.fechaInicio)}
                value={formatFechaInput(formData.fechaFin)}
                onChange={(e) => setFormData({ ...formData, fechaFin: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none text-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Presupuesto Total ($)
              </label>
              <input
                type="number"
                min="0"
                value={formData.presupuestoTotal}
                onChange={(e) => setFormData({ ...formData, presupuestoTotal: e.target.value })}
                placeholder="350000"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Estado
              </label>
              <select
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none bg-white text-slate-700"
              >
                <option value="Planificado">Planificado</option>
                <option value="En curso">En curso</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 transition font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#86AC41] hover:bg-[#6F9635] text-white rounded-xl transition font-semibold"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
