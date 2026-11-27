import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function porcentajeGastoColor(porcentaje) {
  if (porcentaje > 90) return 'bg-red-500';
  if (porcentaje > 75) return 'bg-amber-500';
  return 'bg-[#86AC41]';
}

function obtenerFechaLocal(fecha) {
  if (!fecha) return '';
  return String(fecha).slice(0, 10);
}

function generarDias(fechaInicio, fechaFin) {
  const dias = [];
  const inicio = new Date(`${obtenerFechaLocal(fechaInicio)}T00:00:00`);
  const fin = new Date(`${obtenerFechaLocal(fechaFin)}T00:00:00`);

  if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) return dias;

  const actual = new Date(inicio);
  let numeroDia = 1;

  while (actual <= fin) {
    const fecha = [
      actual.getFullYear(),
      String(actual.getMonth() + 1).padStart(2, '0'),
      String(actual.getDate()).padStart(2, '0')
    ].join('-');

    dias.push({
      dia: numeroDia,
      fecha,
      actividades: []
    });

    actual.setDate(actual.getDate() + 1);
    numeroDia++;
  }

  return dias;
}

function obtenerHora(observaciones) {
  const coincidencia = observaciones?.match(/Hora=(\d{2}:\d{2})/);
  return coincidencia ? coincidencia[1] : '12:00';
}

function obtenerObservaciones(hora) {
  return `Hora=${hora || '12:00'}`;
}

function formatearFecha(fecha) {
  if (!fecha) return '';
  const [anio, mes, dia] = obtenerFechaLocal(fecha).split('-');
  return `${dia}/${mes}/${anio}`;
}

function obtenerRegistroItinerario(resultado) {
  return resultado?.itinerario || resultado?.data || resultado;
}

export default function DetalleViaje() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const actividadPendiente = location.state?.actividadPendiente;

  const token = localStorage.getItem('token');

  const [viaje, setViaje] = useState(null);
  const [lugares, setLugares] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busquedaLugar, setBusquedaLugar] = useState('');
  const [resultadosLugares, setResultadosLugares] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [pestanaActiva, setPestanaActiva] = useState('itinerario');
  const [modalActividad, setModalActividad] = useState(false);
  const [modalGasto, setModalGasto] = useState(false);
  const [modalFinalizar, setModalFinalizar] = useState(false);

  const [actividadAEditar, setActividadAEditar] = useState(null);
  const [actividadAEliminar, setActividadAEliminar] = useState(null);
  const [gastoAEditar, setGastoAEditar] = useState(null);
  const [gastoAEliminar, setGastoAEliminar] = useState(null);

  const [nuevaActividad, setNuevaActividad] = useState({
    diaIndex: 0,
    hora: '',
    id_lugar: '',
    categoria: '',
    costo: ''
  });

  const [nuevoGasto, setNuevoGasto] = useState({
    concepto: '',
    categoria: '',
    monto: '',
    fecha: ''
  });

  // REALIZAR PETICIONES AL BACKEND
  const realizarPeticion = async (url, opciones = {}) => {
    const respuesta = await fetch(`${API_URL}${url}`, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...opciones.headers
      }
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
      throw new Error(datos.mensaje || 'Ocurrió un error al realizar la operación');
    }

    return datos;
  };

  // CARGAR VIAJE, ITINERARIO, GASTOS, LUGARES Y CATEGORÍAS
  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError('');

      const [
        datosViaje,
        datosItinerario,
        datosGastos,
        datosLugares,
        datosCategorias
      ] = await Promise.all([
        realizarPeticion(`/api/viajes/${id}`),
        realizarPeticion(`/api/itinerarios/viaje/${id}`),
        realizarPeticion(`/api/gastos/viaje/${id}`),
        fetch(`${API_URL}/api/lugares`).then(async (respuesta) => {
          if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los lugares turísticos');
          }
          return respuesta.json();
        }),
        realizarPeticion('/api/gastos/categorias')
      ]);

      const dias = generarDias(
        datosViaje.fecha_inicio,
        datosViaje.fecha_fin
      );

      const gastos = (datosGastos.gastos || []).map((gasto) => ({
        id: gasto.id_gasto,
        id_categoria: gasto.id_categoria,
        id_itinerario: gasto.id_itinerario,
        concepto: gasto.descripcion || 'Gasto sin descripción',
        categoria: gasto.categoria,
        monto: Number(gasto.monto),
        fecha: obtenerFechaLocal(gasto.fecha_gasto)
      }));

      (Array.isArray(datosItinerario) ? datosItinerario : []).forEach((item) => {
        const fecha = obtenerFechaLocal(item.fecha_visita);
        const indiceDia = dias.findIndex((dia) => dia.fecha === fecha);

        if (indiceDia === -1) return;

        const gastoAsociado = gastos.find(
          (gasto) => Number(gasto.id_itinerario) === Number(item.id_itinerario)
        );

        dias[indiceDia].actividades.push({
          id: item.id_itinerario,
          id_lugar: item.id_lugar,
          hora: obtenerHora(item.observaciones),
          descripcion: item.lugar,
          id_categoria: item.id_categoria,
          categoria: item.categoria,
          costo: gastoAsociado ? gastoAsociado.monto : 0
        });
      });

      setViaje({
        id: datosViaje.id_viaje,
        id_localidad: datosViaje.id_localidad,
        id_provincia: datosViaje.id_provincia,
        id_lugar: datosViaje.id_lugar,
        tipo_destino: datosViaje.tipo_destino,
        titulo: datosViaje.nombre,
        destino: datosViaje.destino,
        localidad: datosViaje.localidad,
        provincia: datosViaje.provincia,
        fechaInicio: obtenerFechaLocal(datosViaje.fecha_inicio),
        fechaFin: obtenerFechaLocal(datosViaje.fecha_fin),
        presupuestoTotal: Number(datosViaje.presupuesto) || 0,
        estado: datosViaje.estado,
        itinerario: dias,
        gastos
      });

      setLugares(datosLugares);
      setCategorias(datosCategorias.categorias || []);

    } catch (error) {
      console.error('Error al cargar el detalle del viaje:', error);
      setError(error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [id]);

  // BUSCAR LUGARES TURÍSTICOS A PARTIR DE 4 LETRAS
  useEffect(() => {
    const texto = busquedaLugar.trim();

    if (texto.length < 4) {
      setResultadosLugares([]);
      return;
    }

    let cancelado = false;

    const temporizador = setTimeout(async () => {
      try {
        const respuesta = await fetch(
          `${API_URL}/api/lugares/buscar?busqueda=${encodeURIComponent(texto)}`
        );

        if (!respuesta.ok) {
          throw new Error('No se pudieron buscar los lugares turísticos.');
        }

        const datos = await respuesta.json();

        if (!cancelado) {
          setResultadosLugares(
              Array.isArray(datos)
                ? datos.filter((item) => item.tipo === 'lugar_turistico')
                : []
          );
        }
      } catch (error) {
        console.error('Error al buscar lugares:', error);

        if (!cancelado) {
          setResultadosLugares([]);
        }
      }
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [busquedaLugar]);

  // ABRIR EL MODAL SI SE LLEGA DESDE UNA ACTIVIDAD PENDIENTE
  useEffect(() => {
    if (!actividadPendiente || !viaje || viaje.estado === 'Finalizado') return;

    const lugarEncontrado = lugares.find(
      (lugar) =>
        lugar.nombre?.toLowerCase() ===
        actividadPendiente.descripcion?.toLowerCase()
    );

    setNuevaActividad({
      diaIndex: actividadPendiente.diaIndex ?? 0,
      hora: '',
      id_lugar: lugarEncontrado ? String(lugarEncontrado.id_lugar) : '',
      categoria: String(
        categorias.find((categoria) => categoria.nombre === 'Excursión')?.id_categoria ||
        categorias[0]?.id_categoria ||
        ''
      ),
      costo: ''
    });

    setBusquedaLugar(lugarEncontrado?.nombre || actividadPendiente.descripcion || '');
    setResultadosLugares([]);
    setModalActividad(true);
  }, [actividadPendiente, viaje, lugares, categorias]);

  const totalGastado = viaje
    ? viaje.gastos.reduce((acc, gasto) => acc + Number(gasto.monto), 0)
    : 0;

  const saldoRestante = viaje
    ? viaje.presupuestoTotal - totalGastado
    : 0;

  const porcentajeEjecutado = viaje?.presupuestoTotal > 0
    ? Math.min(Math.round((totalGastado / viaje.presupuestoTotal) * 100), 100)
    : 0;

  // SELECCIONAR UN LUGAR DE LOS RESULTADOS
  const seleccionarLugar = (lugar) => {
      setNuevaActividad({
        ...nuevaActividad,
        id_lugar: String(lugar.id)
      });

      setBusquedaLugar(
        `${lugar.nombre}${lugar.localidad ? ` - ${lugar.localidad}` : ''}`
      );

      setResultadosLugares([]);
  };

  // FINALIZAR VIAJE
  const finalizarViaje = async () => {
    try {
      await realizarPeticion(`/api/viajes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          id_localidad: viaje.id_localidad,
          id_provincia: viaje.id_provincia,
          id_lugar: viaje.id_lugar,
          tipo_destino: viaje.tipo_destino,
          nombre: viaje.titulo,
          fecha_inicio: viaje.fechaInicio,
          fecha_fin: viaje.fechaFin,
          presupuesto: viaje.presupuestoTotal,
          estado: 'Finalizado'
        })
      });

      setModalFinalizar(false);
      await cargarDatos();

    } catch (error) {
      setError(error.message);
    }
  };

  // AGREGAR O EDITAR ACTIVIDAD
  const handleAgregarActividad = async (e) => {
    e.preventDefault();

    if (viaje.estado === 'Finalizado') return;

    if (!nuevaActividad.id_lugar || !nuevaActividad.categoria) {
      setError('Seleccioná un lugar turístico y una categoría.');
      return;
    }

    const diaObj = viaje.itinerario[nuevaActividad.diaIndex];

    if (!diaObj) {
      setError('Seleccioná un día válido para la actividad.');
      return;
    }

    try {
      setError('');

      const costo = Number(nuevaActividad.costo) || 0;

      const datosItinerario = {
        id_lugar: Number(nuevaActividad.id_lugar),
        id_categoria: Number(nuevaActividad.categoria),
        fecha_visita: diaObj.fecha,
        estado_visita: 'Planificada',
        observaciones: obtenerObservaciones(nuevaActividad.hora)
      };

      let idItinerario;

      if (actividadAEditar) {
        const resultado = await realizarPeticion(
          `/api/itinerarios/${actividadAEditar.id}`,
          {
            method: 'PUT',
            body: JSON.stringify(datosItinerario)
          }
        );

        const registro = obtenerRegistroItinerario(resultado);
        idItinerario = registro?.id_itinerario || actividadAEditar.id;
      } else {
        const resultado = await realizarPeticion(
          `/api/itinerarios/viaje/${id}`,
          {
            method: 'POST',
            body: JSON.stringify(datosItinerario)
          }
        );

        const registro = obtenerRegistroItinerario(resultado);
        idItinerario = registro?.id_itinerario;
      }

      if (!idItinerario) {
        throw new Error('No se pudo obtener el identificador de la actividad guardada.');
      }

      const gastoAsociado = viaje.gastos.find(
        (gasto) =>
          Number(gasto.id_itinerario) === Number(idItinerario)
      );

      const lugarSeleccionado = lugares.find(
        (lugar) => Number(lugar.id_lugar) === Number(nuevaActividad.id_lugar)
      );

      // CREAR, ACTUALIZAR O ELIMINAR EL GASTO ASOCIADO
      if (costo > 0 && gastoAsociado) {
        await realizarPeticion(
          `/api/gastos/viaje/${id}/${gastoAsociado.id}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              id_categoria: Number(nuevaActividad.categoria),
              id_itinerario: Number(idItinerario),
              descripcion: lugarSeleccionado?.nombre || 'Actividad',
              monto: costo,
              fecha_gasto: diaObj.fecha
            })
          }
        );
      } else if (costo > 0 && !gastoAsociado) {
        await realizarPeticion(`/api/gastos/viaje/${id}`, {
          method: 'POST',
          body: JSON.stringify({
            id_categoria: Number(nuevaActividad.categoria),
            id_itinerario: Number(idItinerario),
            descripcion: lugarSeleccionado?.nombre || 'Actividad',
            monto: costo,
            fecha_gasto: diaObj.fecha
          })
        });
      } else if (costo === 0 && gastoAsociado) {
        await realizarPeticion(
          `/api/gastos/viaje/${id}/${gastoAsociado.id}`,
          { method: 'DELETE' }
        );
      }

      setActividadAEditar(null);
      setModalActividad(false);
      setBusquedaLugar('');
      setResultadosLugares([]);

      setNuevaActividad({
        diaIndex: 0,
        hora: '',
        id_lugar: '',
        categoria: String(categorias[0]?.id_categoria || ''),
        costo: ''
      });

      await cargarDatos();

    } catch (error) {
      console.error('Error al guardar la actividad:', error);
      setError(error.message);
      await cargarDatos();
    }
  };

  // ELIMINAR ACTIVIDAD Y SU GASTO ASOCIADO
  const handleEliminarActividad = async (actividadId) => {
    try {
      setError('');

      const gastoAsociado = viaje.gastos.find(
        (gasto) => Number(gasto.id_itinerario) === Number(actividadId)
      );

      if (gastoAsociado) {
        await realizarPeticion(
          `/api/gastos/viaje/${id}/${gastoAsociado.id}`,
          { method: 'DELETE' }
        );
      }

      await realizarPeticion(`/api/itinerarios/${actividadId}`, {
        method: 'DELETE'
      });

      setActividadAEliminar(null);
      await cargarDatos();

    } catch (error) {
      setError(error.message);
      await cargarDatos();
    }
  };

  // ELIMINAR GASTO
  const handleEliminarGasto = async (gastoId) => {
    try {
      setError('');

      await realizarPeticion(`/api/gastos/viaje/${id}/${gastoId}`, {
        method: 'DELETE'
      });

      setGastoAEliminar(null);
      await cargarDatos();

    } catch (error) {
      setError(error.message);
    }
  };

  // AGREGAR O EDITAR GASTO
  const handleAgregarGasto = async (e) => {
    e.preventDefault();

    if (viaje.estado === 'Finalizado') return;

    if (
      !nuevoGasto.concepto.trim() ||
      !nuevoGasto.monto ||
      !nuevoGasto.categoria ||
      !nuevoGasto.fecha
    ) {
      setError('Completá el concepto, la categoría, la fecha y el monto.');
      return;
    }

    try {
      setError('');

      const datosGasto = {
        id_categoria: Number(nuevoGasto.categoria),
        descripcion: nuevoGasto.concepto,
        monto: Number(nuevoGasto.monto),
        fecha_gasto: nuevoGasto.fecha
      };

      // Si el gasto pertenece a una actividad, se conserva su relación.
      if (gastoAEditar?.id_itinerario) {
        datosGasto.id_itinerario = gastoAEditar.id_itinerario;
      }

      if (gastoAEditar) {
        await realizarPeticion(
          `/api/gastos/viaje/${id}/${gastoAEditar.id}`,
          {
            method: 'PUT',
            body: JSON.stringify(datosGasto)
          }
        );
      } else {
        await realizarPeticion(`/api/gastos/viaje/${id}`, {
          method: 'POST',
          body: JSON.stringify(datosGasto)
        });
      }

      setGastoAEditar(null);
      setModalGasto(false);
      setNuevoGasto({
        concepto: '',
        categoria: String(categorias[0]?.id_categoria || ''),
        monto: '',
        fecha: viaje.fechaInicio
      });

      await cargarDatos();

    } catch (error) {
      setError(error.message);
    }
  };

  if (cargando) {
    return (
      <div className="p-8 text-center">
        <p className="text-[#324851]">Cargando detalle del viaje...</p>
      </div>
    );
  }

  if (!viaje) {
    return (
      <div className="p-8 text-center">
        <p className="text-[#324851]">
          {error || 'No se encontró el viaje.'}
        </p>
        <Link to="/mis-viajes" className="text-[#34675C] underline">
          Volver a Mis Viajes
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* BOTÓN VOLVER */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 mb-6 px-3.5 py-2 rounded-xl bg-white border border-[#7DA3A1]/30 text-[#324851] text-sm font-semibold hover:bg-[#34675C] hover:text-white hover:border-[#34675C] shadow-sm hover:shadow transition-all duration-200 group"
        aria-label="Volver"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2.5"
          stroke="currentColor"
          className="w-4 h-4 transition-transform group-hover:-translate-x-1"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        <span>Volver</span>
      </button>

      {/* MENSAJE DE ERROR */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex justify-between items-center">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="font-bold ml-3"
          >
            ×
          </button>
        </div>
      )}

      {/* RESUMEN DEL VIAJE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#7DA3A1]/15 text-[#34675C]">
              {viaje.estado}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              {formatearFecha(viaje.fechaInicio)} - {formatearFecha(viaje.fechaFin)}
            </span>
          </div>

          <h1 className="text-3xl font-bold text-[#324851] mb-1">
            {viaje.titulo}
          </h1>

          <p className="text-slate-500 text-sm flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4 text-[#86AC41]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            {viaje.destino}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 min-w-[260px]">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Presupuesto ejecutado</span>
            <span className="font-bold text-[#324851]">{porcentajeEjecutado}%</span>
          </div>

          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
            <div
              className={`h-full transition-all duration-300 ${porcentajeGastoColor(porcentajeEjecutado)}`}
              style={{ width: `${porcentajeEjecutado}%` }}
            />
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-600">
              Gastado: <strong>${totalGastado.toLocaleString('es-AR')}</strong>
            </span>
            <span className="text-slate-600">
              Total: <strong>${viaje.presupuestoTotal.toLocaleString('es-AR')}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              navigate('/clima', {
                state: {
                  lugar: viaje.destino,
                  localidad: viaje.localidad || viaje.destino,
                  fechaDesde: viaje.fechaInicio,
                  fechaHasta: viaje.fechaFin
                }
              })
            }
            className="px-5 py-3 rounded-xl bg-[#86AC41] text-white font-semibold hover:bg-[#6F9635] transition"
          >
            Consultar clima
          </button>

          {viaje.estado !== 'Finalizado' && (
            <button
              type="button"
              onClick={() => setModalFinalizar(true)}
              className="px-5 py-3 rounded-xl bg-[#34675C] text-white font-semibold hover:bg-[#2B574E] transition"
            >
              Finalizar viaje
            </button>
          )}
        </div>
      </div>

      {/* PESTAÑAS */}
      <div className="flex border-b border-slate-200 gap-8">
        <button
          onClick={() => setPestanaActiva('itinerario')}
          className={`pb-4 text-base font-bold transition relative ${
            pestanaActiva === 'itinerario'
              ? 'text-[#34675C] border-b-2 border-[#34675C]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Itinerario Diario
        </button>

        <button
          onClick={() => setPestanaActiva('presupuesto')}
          className={`pb-4 text-base font-bold transition relative ${
            pestanaActiva === 'presupuesto'
              ? 'text-[#34675C] border-b-2 border-[#34675C]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Control de Presupuesto
        </button>
      </div>

      {/* PESTAÑA ITINERARIO */}
      {pestanaActiva === 'itinerario' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-[#324851]">
              Cronograma de días
            </h2>

            {viaje.estado !== 'Finalizado' && (
              <button
                type="button"
                onClick={() => {
                  setActividadAEditar(null);
                  setBusquedaLugar('');
                  setResultadosLugares([]);

                  setNuevaActividad({
                    diaIndex: 0,
                    hora: '',
                    id_lugar: '',
                    categoria: String(
                      categorias.find((categoria) => categoria.nombre === 'Excursión')?.id_categoria ||
                      categorias[0]?.id_categoria ||
                      ''
                    ),
                    costo: ''
                  });

                  setModalActividad(true);
                }}
                className="bg-[#86AC41] hover:bg-[#6F9635] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                + Agregar Actividad
              </button>
            )}
          </div>

          {viaje.itinerario.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
              <p className="text-slate-500 text-sm">
                Todavía no hay días cargados para este viaje.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {viaje.itinerario.map((diaObj, idx) => (
                <div
                  key={diaObj.fecha}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <h3 className="text-lg font-bold text-[#324851]">
                      Día {diaObj.dia}{' '}
                      <span className="text-sm font-normal text-slate-500">
                        ({formatearFecha(diaObj.fecha)})
                      </span>
                    </h3>

                    <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">
                      {diaObj.actividades.length} actividades
                    </span>
                  </div>

                  {diaObj.actividades.length === 0 ? (
                    <p className="text-slate-400 text-sm italic">
                      No hay actividades planificadas para este día.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {diaObj.actividades.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-[#34675C] bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                              {act.hora}
                            </span>

                            <span className="text-slate-700 text-sm font-medium">
                              {act.descripcion}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 bg-white px-2.5 py-1 rounded-full border border-slate-200">
                              {act.categoria}
                            </span>

                            {viaje.estado !== 'Finalizado' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActividadAEditar({
                                      ...act,
                                      diaIndex: idx
                                    });

                                    setNuevaActividad({
                                      diaIndex: idx,
                                      hora: act.hora,
                                      id_lugar: String(act.id_lugar),
                                      categoria: String(act.id_categoria),
                                      costo: act.costo || ''
                                    });

                                    setBusquedaLugar(act.descripcion || '');
                                    setResultadosLugares([]);
                                    setModalActividad(true);
                                  }}
                                  className="text-slate-400 hover:text-[#34675C] p-1 transition"
                                  title="Editar actividad"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 7.125 16.875 4.5" />
                                  </svg>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setActividadAEliminar({
                                      id: act.id,
                                      diaIndex: idx
                                    })
                                  }
                                  className="text-slate-400 hover:text-red-500 p-1 transition"
                                  title="Eliminar actividad"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.682-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0C9.91 2.834 9 3.818 9 5v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                  </svg>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA PRESUPUESTO */}
      {pestanaActiva === 'presupuesto' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-[#324851]">
              Desglose de Gastos
            </h2>

            {viaje.estado !== 'Finalizado' && (
              <button
                type="button"
                onClick={() => {
                  setGastoAEditar(null);
                  setNuevoGasto({
                    concepto: '',
                    categoria: String(categorias[0]?.id_categoria || ''),
                    monto: '',
                    fecha: viaje.fechaInicio
                  });
                  setModalGasto(true);
                }}
                className="bg-[#86AC41] hover:bg-[#6F9635] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                + Registrar Gasto
              </button>
            )}
          </div>

          {/* MÉTRICAS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-medium block mb-1">
                Presupuesto Total
              </span>
              <span className="text-2xl font-extrabold text-[#324851]">
                ${viaje.presupuestoTotal.toLocaleString('es-AR')}
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-medium block mb-1">
                Total Gastado
              </span>
              <span className="text-2xl font-extrabold text-amber-600">
                ${totalGastado.toLocaleString('es-AR')}
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-medium block mb-1">
                Saldo Disponible
              </span>
              <span className={`text-2xl font-extrabold ${saldoRestante < 0 ? 'text-red-600' : 'text-[#86AC41]'}`}>
                ${saldoRestante.toLocaleString('es-AR')}
              </span>
            </div>
          </div>

          {/* TABLA DE GASTOS */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                    <th className="p-4">Concepto</th>
                    <th className="p-4">Categoría</th>
                    <th className="p-4">Fecha</th>
                    <th className="p-4 text-right">Monto</th>
                    <th className="p-4 text-right">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {viaje.gastos.map((gasto) => (
                    <tr key={gasto.id} className="hover:bg-slate-50/50 transition">
                      <td className="p-4 font-medium text-[#324851]">
                        {gasto.concepto}
                      </td>

                      <td className="p-4">
                        <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                          {gasto.categoria}
                        </span>
                      </td>

                      <td className="p-4 text-slate-500">
                        {formatearFecha(gasto.fecha)}
                      </td>

                      <td className="p-4 text-right font-bold text-[#324851]">
                        ${gasto.monto.toLocaleString('es-AR')}
                      </td>

                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          {viaje.estado !== 'Finalizado' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setGastoAEditar(gasto);
                                  setNuevoGasto({
                                    concepto: gasto.concepto,
                                    categoria: String(gasto.id_categoria),
                                    monto: gasto.monto,
                                    fecha: gasto.fecha
                                  });
                                  setModalGasto(true);
                                }}
                                className="text-slate-400 hover:text-[#34675C] p-1 transition"
                                title="Editar gasto"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 7.125 16.875 4.5" />
                                </svg>
                              </button>

                              <button
                                type="button"
                                onClick={() => setGastoAEliminar(gasto)}
                                className="text-slate-400 hover:text-red-500 p-1 transition"
                                title="Eliminar gasto"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.682-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0C9.91 2.834 9 3.818 9 5v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {viaje.gastos.length === 0 && (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-400">
                        Todavía no hay gastos registrados para este viaje.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FINALIZAR */}
      {modalFinalizar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <h3 className="text-xl font-bold text-[#324851] mb-2">
              ¿Finalizar viaje?
            </h3>

            <p className="text-sm text-slate-500 mb-6">
              Una vez finalizado, no podrás modificar las actividades ni los gastos de este viaje.
              ¿Querés continuar?
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalFinalizar(false)}
                className="px-4 py-2 text-slate-600 hover:text-slate-800"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={finalizarViaje}
                className="px-4 py-2 bg-[#34675C] hover:bg-[#2B574E] text-white rounded-xl font-semibold transition"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ACTIVIDAD */}
      {modalActividad && viaje.estado !== 'Finalizado' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-[#324851]">
              {actividadAEditar ? 'Editar Actividad' : 'Agregar Actividad'}
            </h3>

            <form onSubmit={handleAgregarActividad} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Día
                </label>

                <select
                  value={nuevaActividad.diaIndex}
                  onChange={(e) =>
                    setNuevaActividad({
                      ...nuevaActividad,
                      diaIndex: Number(e.target.value)
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                >
                  {viaje.itinerario.map((dia, indice) => (
                    <option key={dia.fecha} value={indice}>
                      Día {dia.dia} ({formatearFecha(dia.fecha)})
                    </option>
                  ))}
                </select>
              </div>

              {/* BUSCADOR DE LUGAR TURÍSTICO */}
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Lugar turístico
                </label>

                <input
                  type="text"
                  value={busquedaLugar}
                  onChange={(e) => {
                    setBusquedaLugar(e.target.value);
                    setNuevaActividad({
                      ...nuevaActividad,
                      id_lugar: ''
                    });
                  }}
                  placeholder="Escribí al menos 4 letras..."
                  className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none"
                  autoComplete="off"
                  required
                />

                {busquedaLugar.trim().length > 0 && busquedaLugar.trim().length < 4 && (
                  <p className="text-xs text-slate-500 mt-1">
                    Escribí al menos 4 letras para buscar.
                  </p>
                )}

                {resultadosLugares.length > 0 && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                    {resultadosLugares.map((lugar) => (
                      <button
                        key={lugar.id}
                        type="button"
                        onClick={() => seleccionarLugar(lugar)}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                      >
                        <span className="block text-sm font-medium text-[#324851]">
                          {lugar.nombre}
                        </span>

                        <span className="block text-xs text-slate-500">
                          {[lugar.localidad, lugar.provincia].filter(Boolean).join(', ')}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {busquedaLugar.trim().length >= 4 &&
                  resultadosLugares.length === 0 &&
                  !nuevaActividad.id_lugar && (
                    <p className="text-xs text-slate-500 mt-1">
                      No se encontraron lugares. Probá con otro nombre.
                    </p>
                  )}

                {nuevaActividad.id_lugar && (
                  <p className="text-xs text-[#34675C] mt-1">
                    Lugar seleccionado correctamente.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hora
                </label>

                <input
                  type="time"
                  value={nuevaActividad.hora}
                  onChange={(e) =>
                    setNuevaActividad({
                      ...nuevaActividad,
                      hora: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Categoría
                </label>

                <select
                  value={nuevaActividad.categoria}
                  onChange={(e) =>
                    setNuevaActividad({
                      ...nuevaActividad,
                      categoria: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categorias.map((categoria) => (
                    <option
                      key={categoria.id_categoria}
                      value={categoria.id_categoria}
                    >
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Costo ($)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={nuevaActividad.costo}
                  onChange={(e) =>
                    setNuevaActividad({
                      ...nuevaActividad,
                      costo: e.target.value
                    })
                  }
                  placeholder="Ej: 25000"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#86AC41] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalActividad(false);
                    setActividadAEditar(null);
                    setBusquedaLugar('');
                    setResultadosLugares([]);
                  }}
                  className="px-4 py-2 text-slate-600"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={!nuevaActividad.id_lugar}
                  className="px-4 py-2 bg-[#86AC41] text-white rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GASTO */}
      {modalGasto && viaje.estado !== 'Finalizado' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4">
            <h3 className="text-xl font-bold text-[#324851]">
              {gastoAEditar ? 'Editar Gasto' : 'Registrar Gasto'}
            </h3>

            <form onSubmit={handleAgregarGasto} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Concepto
                </label>

                <input
                  type="text"
                  placeholder="Ej: Alquiler de auto"
                  value={nuevoGasto.concepto}
                  onChange={(e) =>
                    setNuevoGasto({
                      ...nuevoGasto,
                      concepto: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Categoría
                </label>

                <select
                  value={nuevoGasto.categoria}
                  onChange={(e) =>
                    setNuevoGasto({
                      ...nuevoGasto,
                      categoria: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categorias.map((categoria) => (
                    <option
                      key={categoria.id_categoria}
                      value={categoria.id_categoria}
                    >
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Fecha
                </label>

                <input
                  type="date"
                  min={viaje.fechaInicio}
                  max={viaje.fechaFin}
                  value={nuevoGasto.fecha}
                  onChange={(e) =>
                    setNuevoGasto({
                      ...nuevoGasto,
                      fecha: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Monto ($)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="15000"
                  value={nuevoGasto.monto}
                  onChange={(e) =>
                    setNuevoGasto({
                      ...nuevoGasto,
                      monto: e.target.value
                    })
                  }
                  className="w-full px-4 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalGasto(false);
                    setGastoAEditar(null);
                  }}
                  className="px-4 py-2 text-slate-600"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-[#86AC41] text-white rounded-xl font-semibold"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR ACTIVIDAD */}
      {actividadAEliminar && viaje.estado !== 'Finalizado' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <h3 className="text-xl font-bold text-[#324851] mb-2">
              ¿Eliminar actividad?
            </h3>

            <p className="text-sm text-slate-500 mb-6">
              Esta actividad se eliminará del itinerario. Si tiene un costo asociado,
              también se eliminará del presupuesto.
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActividadAEliminar(null)}
                className="px-4 py-2 text-slate-600 hover:text-slate-800"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => handleEliminarActividad(actividadAEliminar.id)}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR GASTO */}
      {gastoAEliminar && viaje.estado !== 'Finalizado' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <h3 className="text-xl font-bold text-[#324851] mb-2">
              ¿Eliminar gasto?
            </h3>

            <p className="text-sm text-slate-500 mb-6">
              Este gasto se eliminará del presupuesto.
              {gastoAEliminar.id_itinerario &&
                ' La actividad asociada permanecerá en el itinerario, pero sin costo asociado.'}
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setGastoAEliminar(null)}
                className="px-4 py-2 text-slate-600 hover:text-slate-800"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => handleEliminarGasto(gastoAEliminar.id)}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
