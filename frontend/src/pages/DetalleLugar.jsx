import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const iconoMarcador = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function DetalleLugar() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const tipo = location.pathname.startsWith("/provincia/")
    ? "provincia"
    : location.pathname.startsWith("/localidad/")
    ? "localidad"
    : "lugar_turistico";

  const [lugar, setLugar] = useState(null);
  const [cargandoLugar, setCargandoLugar] = useState(true);
  const [errorLugar, setErrorLugar] = useState("");

  const [modalItinerario, setModalItinerario] = useState(false);
  const [viajes, setViajes] = useState([]);
  const [viajeSeleccionado, setViajeSeleccionado] = useState(null);
  const [esVisitado, setEsVisitado] = useState(false);
  const [marcandoVisitado, setMarcandoVisitado] = useState(false);
  const [yaReseñado, setYaReseñado] = useState(false);
  const [modalReseña, setModalReseña] = useState(false);
  const [puntuacion, setPuntuacion] = useState(5);
  const [comentario, setComentario] = useState("");
  const [imagenes, setImagenes] = useState([]);
  const [publicandoResena, setPublicandoResena] = useState(false);
  const [mensajeResena, setMensajeResena] = useState("");
  const [errorResena, setErrorResena] = useState(false);
  const [esFavorito, setEsFavorito] = useState(false);
  const [modalTodasResenas, setModalTodasResenas] = useState(false);

  const [resenas, setResenas] = useState([]);
  const [valoracion, setValoracion] = useState(null);
  const [paginacion, setPaginacion] = useState(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargandoResenas, setCargandoResenas] = useState(false);
  const [errorResenas, setErrorResenas] = useState("");
  const [imagenAmpliada, setImagenAmpliada] = useState(null);

  // CONSULTAR DATOS SEGÚN EL TIPO
  useEffect(() => {
    const consultarDetalle = async () => {
      try {
        setCargandoLugar(true);
        setErrorLugar("");

        let url = "";

        if (tipo === "provincia") {
          url = `${API_URL}/api/lugares/provincia/${id}`;
        } else if (tipo === "localidad") {
          url = `${API_URL}/api/lugares/localidad/${id}`;
        } else {
          url = `${API_URL}/api/lugares/${id}`;
        }

        const respuesta = await fetch(url);
        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || "Error al consultar el destino");
        }

        setLugar(datos);
      } catch (error) {
        setErrorLugar(error.message);
      } finally {
        setCargandoLugar(false);
      }
    };

    if (id) {
      consultarDetalle();
    }
  }, [id, tipo]);

  // CARGAR VIAJES
  const cargarViajes = () => {
    const viajesGuardados = localStorage.getItem("viajes");

    if (viajesGuardados) {
      setViajes(JSON.parse(viajesGuardados));
    }
  };

  // CARGAR RESEÑAS Y VALORACIÓN
  useEffect(() => {
    if (id && tipo === "lugar_turistico") {
      cargarResenas(1);
    }
  }, [id, tipo]);

  // VERIFICAR FAVORITO EN LA BASE DE DATOS
  useEffect(() => {
    const verificarFavorito = async () => {
      if (!lugar || tipo !== "lugar_turistico") {
        setEsFavorito(false);
        return;
      }

      try {
        const token = localStorage.getItem("token");

        const respuesta = await fetch(
          `${API_URL}/api/favoritos`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || "Error al consultar favoritos.");
        }

        const favoritoExiste = (datos.favoritos || []).some(
          (favorito) =>
            Number(favorito.id_lugar) === Number(lugar.id_lugar)
        );

        setEsFavorito(favoritoExiste);
      } catch (error) {
        console.error("Error al verificar el favorito:", error);
        setEsFavorito(false);
      }
    };

    verificarFavorito();
  }, [lugar, tipo]);

  // VERIFICAR SI FUE VISITADO EN LA BASE DE DATOS
  useEffect(() => {
    const verificarVisitado = async () => {
      if (!lugar || tipo !== "lugar_turistico") {
        setEsVisitado(false);
        return;
      }

      try {
        const token = localStorage.getItem("token");

        const respuesta = await fetch(
          `${API_URL}/api/visitados`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            datos.mensaje || "Error al consultar los lugares visitados."
          );
        }

        const lugarVisitado = (datos.lugaresVisitados || []).some(
          (item) =>
            Number(item.id_lugar) === Number(lugar.id_lugar)
        );

        setEsVisitado(lugarVisitado);
      } catch (error) {
        console.error("Error al verificar el lugar visitado:", error);
        setEsVisitado(false);
      }
    };

    verificarVisitado();
  }, [lugar, tipo]);

  // VERIFICAR SI YA PUBLICÓ UNA RESEÑA
  useEffect(() => {
    const verificarResena = async () => {
      try {
        const token = localStorage.getItem("token");

        const respuesta = await fetch(
          `${API_URL}/api/resenas`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || "Error al consultar las reseñas.");
        }

        const existeResena = datos.resenas.some(
          (resena) => Number(resena.id_lugar) === Number(id)
        );

        setYaReseñado(existeResena);
      } catch (error) {
        console.error("Error al verificar la reseña:", error);
      }
    };

    if (id && tipo === "lugar_turistico") {
      verificarResena();
    }
  }, [id, tipo]);

  // CONSULTAR RESEÑAS
  const cargarResenas = async (pagina = 1) => {
    try {
      setCargandoResenas(true);
      setErrorResenas("");

      const token = localStorage.getItem("token");

      const respuesta = await fetch(
        `${API_URL}/api/resenas/lugar/${id}?pagina=${pagina}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "Error al cargar las reseñas");
      }

      setResenas(datos.resenas);
      setValoracion(
        datos.valoracion?.valoracion_promedio ?? null
      );
      setPaginacion(datos.paginacion);
      setPaginaActual(pagina);
    } catch (error) {
      setErrorResenas(error.message);
    } finally {
      setCargandoResenas(false);
    }
  };

  // SELECCIONAR IMÁGENES PARA LA RESEÑA
  const seleccionarImagenes = async (e) => {
    const archivos = Array.from(e.target.files || []);

    if (imagenes.length + archivos.length > 3) {
      setMensajeResena("Podés seleccionar un máximo de 3 imágenes.");
      setErrorResena(true);
      e.target.value = "";
      return;
    }

    const tiposPermitidos = ["image/jpeg", "image/png", "image/webp"];

    for (const archivo of archivos) {
      if (!tiposPermitidos.includes(archivo.type)) {
        setMensajeResena("Solo se permiten imágenes JPG, PNG o WebP.");
        setErrorResena(true);
        e.target.value = "";
        return;
      }

      if (archivo.size > 5 * 1024 * 1024) {
        setMensajeResena("Cada imagen puede pesar como máximo 5 MB.");
        setErrorResena(true);
        e.target.value = "";
        return;
      }
    }

    const nuevasImagenes = await Promise.all(
      archivos.map((archivo) => {
        return new Promise((resolve) => {
          const lector = new FileReader();

          lector.onload = () => {
            resolve({
              archivo,
              vistaPrevia: lector.result
            });
          };

          lector.readAsDataURL(archivo);
        });
      })
    );

    setImagenes((anteriores) => [...anteriores, ...nuevasImagenes]);

    setMensajeResena("");
    setErrorResena(false);
    e.target.value = "";
  };

  // ELIMINAR UNA IMAGEN SELECCIONADA
  const eliminarImagenSeleccionada = (indice) => {
    setImagenes((anteriores) =>
      anteriores.filter((_, index) => index !== indice)
    );
  };

  // CAMBIAR FAVORITO EN LA BASE DE DATOS
  const cambiarFavorito = async () => {
    if (!lugar || tipo !== "lugar_turistico") return;

    try {
      const token = localStorage.getItem("token");

      const respuesta = await fetch(
        `${API_URL}/api/favoritos/${lugar.id_lugar}`,
        {
          method: esFavorito ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || "No se pudo actualizar el favorito."
        );
      }

      setEsFavorito(!esFavorito);
    } catch (error) {
      console.error("Error al cambiar favorito:", error);
      alert(error.message);
    }
  };

  // ABRIR MODAL PARA MARCAR COMO VISITADO
  const marcarComoVisitado = () => {
    if (!lugar || esVisitado) return;

    setMensajeResena("");
    setErrorResena(false);
    setModalReseña(true);
  };

  // PUBLICAR RESEÑA
  const publicarResena = async () => {
    setMensajeResena("");
    setErrorResena(false);

    if (!comentario.trim()) {
      setMensajeResena("Escribí un comentario antes de publicar.");
      setErrorResena(true);
      return;
    }

    try {
      setPublicandoResena(true);

      const token = localStorage.getItem("token");

      const formulario = new FormData();

      formulario.append("puntuacion", puntuacion);
      formulario.append("comentario", comentario.trim());

      imagenes.forEach((imagen) => {
        formulario.append("imagenes", imagen.archivo);
      });

      const respuesta = await fetch(
        `${API_URL}/api/resenas/${id}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formulario
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || "No se pudo publicar la reseña."
        );
      }

      setYaReseñado(true);
      await cargarResenas(1);
      setEsVisitado(true);
      setComentario("");
      setPuntuacion(5);
      setImagenes([]);
      setModalReseña(false);

      setMensajeResena("Reseña publicada correctamente.");

      setTimeout(() => {
        setMensajeResena("");
      }, 3000);

      setErrorResena(false);
    } catch (error) {
      setMensajeResena(error.message);
      setErrorResena(true);
    } finally {
      setPublicandoResena(false);
    }
  };

  // ESTADOS DE CARGA Y ERROR
  if (cargandoLugar) {
    return (
      <div className="min-h-[75vh] bg-[#F7F9F8] -mx-4 -mt-4 flex items-center justify-center">
        <p className="text-[#34675C] font-medium">
          Cargando destino...
        </p>
      </div>
    );
  }

  if (errorLugar || !lugar) {
    return (
      <div className="min-h-[75vh] bg-[#F7F9F8] -mx-4 -mt-4 p-8 text-center">
        <p className="text-red-600">
          {errorLugar || "No se encontró el destino."}
        </p>

        <button
          onClick={() => navigate(-1)}
          className="mt-5 px-5 py-3 rounded-xl bg-[#34675C] text-white font-semibold"
        >
          Volver
        </button>
      </div>
    );
  }

  // VISTA PROVINCIA Y LOCALIDAD
  if (tipo === "provincia" || tipo === "localidad") {
    const nombre = lugar.nombre;
    const provincia = tipo === "localidad" ? lugar.provincia : lugar.nombre;

    const latitud = Number(lugar.latitud);
    const longitud = Number(lugar.longitud);

    const tieneCoordenadas =
      lugar.latitud !== null &&
      lugar.latitud !== undefined &&
      lugar.longitud !== null &&
      lugar.longitud !== undefined &&
      Number.isFinite(latitud) &&
      Number.isFinite(longitud);

    return (
      <div className="min-h-[75vh] bg-[#F7F9F8] -mx-4 -mt-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">

          {/* VOLVER */}
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 mb-6 px-3.5 py-2 rounded-xl bg-white border border-[#7DA3A1]/30 text-[#324851] text-sm font-semibold hover:bg-[#34675C] hover:text-white shadow-sm transition group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
              className="w-4 h-4 transition-transform group-hover:-translate-x-1"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
              />
            </svg>
            Volver
          </button>

          {/* IMAGEN PRINCIPAL */}
          <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden">
            <img
              src={
                tipo === "localidad" && lugar.imagen_url
                  ? lugar.imagen_url
                  : "/images/lugares/sinfoto.jpg"
              }
              alt={nombre}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/images/lugares/sinfoto.jpg";
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#263832]/80 via-transparent to-transparent" />

            <div className="absolute bottom-0 left-0 p-6 sm:p-8">
              <p className="text-white/90 text-sm font-medium mb-2">
                {tipo === "provincia" ? "Argentina" : `${provincia}, Argentina`}
              </p>

              <h1 className="text-3xl sm:text-4xl font-bold text-white">
                {nombre}
              </h1>

              <span className="inline-block mt-3 bg-white/20 text-white border border-white/40 px-4 py-1.5 rounded-full text-sm">
                {tipo === "provincia" ? "Provincia" : "Localidad"}
              </span>
            </div>
          </div>

          {/* INFORMACIÓN PRINCIPAL */}
          <div className="grid lg:grid-cols-3 gap-8 mt-10">

            {/* DESCRIPCIÓN */}
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold text-[#324851] mb-4">
                Sobre este destino
              </h2>

              <p className="text-[#46565A] leading-relaxed">
                {tipo === "provincia"
                  ? `Explorá ${nombre}, Argentina. Desde ViajAR podés buscar localidades y lugares turísticos para conocer sus atractivos y organizar tus viajes.`
                  : `${nombre} se encuentra en ${provincia}, Argentina. Desde ViajAR podés explorar lugares turísticos de la zona y consultar el clima para planificar tu visita.`}
              </p>

              <button
                onClick={() => navigate("/home")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#86AC41] px-5 py-3 font-semibold text-white hover:bg-[#6F9635] transition"
              >
                Explorar destinos
              </button>
            </div>

            {/* CLIMA */}
            {tipo === "localidad" && (
              <div className="bg-white rounded-2xl border border-[#7DA3A1] p-6 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C] mb-4">
                  Consultar clima
                </p>

                <p className="text-[#46565A] leading-relaxed">
                  Consultá el pronóstico meteorológico para planificar tu visita.
                </p>

                <button
                  onClick={() =>
                    navigate("/clima", {
                      state: {
                        lugar: nombre,
                        localidad: `${nombre}, ${provincia}, Argentina`,
                        latitud: lugar.latitud,
                        longitud: lugar.longitud
                      }
                    })
                  }
                  className="mt-5 w-full rounded-xl bg-[#86AC41] px-4 py-3 font-semibold text-white hover:bg-[#6F9635] transition"
                >
                  Consultar clima
                </button>
              </div>
            )}
          </div>

          {/* UBICACIÓN Y MAPA */}
          <div className="mt-10">
            <h2 className="text-2xl font-bold text-[#324851] mb-5">
              Ubicación
            </h2>

            <div className="grid md:grid-cols-2 gap-6 items-stretch">

              {/* INFORMACIÓN */}
              <div className="bg-white rounded-2xl border border-[#7DA3A1] p-6">
                <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C] mb-3">
                  ¿Dónde está?
                </p>

                <p className="text-lg font-medium text-[#324851]">
                  {nombre}
                </p>

                <p className="text-[#46565A] mt-1">
                  {tipo === "provincia"
                    ? "Argentina"
                    : `${provincia}, Argentina`}
                </p>
              </div>

              {/* MAPA */}
              {tieneCoordenadas ? (
                <div className="h-64 rounded-2xl overflow-hidden border border-[#7DA3A3] shadow-sm">
                  <MapContainer
                    center={[latitud, longitud]}
                    zoom={tipo === "provincia" ? 7 : 12}
                    className="h-full w-full"
                  >
                    <TileLayer
                      attribution="&copy; OpenStreetMap contributors"
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <Marker position={[latitud, longitud]} icon={iconoMarcador}>
                      <Popup>
                        {nombre}
                      </Popup>
                    </Marker>
                  </MapContainer>
                </div>
              ) : (
                <div className="h-64 rounded-2xl border border-[#7DA3A1] bg-white flex items-center justify-center p-6 text-center">
                  <p className="text-[#46565A]">
                    Este destino no tiene coordenadas registradas.
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  }

  // VISTA LUGAR TURÍSTICO
  const nombreLugar = lugar.nombre;
  const localidad = lugar.localidad;
  const provincia = lugar.provincia;
  const descripcion = lugar.descripcion;
  const entorno = lugar.entorno;
  const latitud = Number(lugar.latitud);
  const longitud = Number(lugar.longitud);
  const tieneCoordenadas =
    lugar.latitud !== null &&
    lugar.longitud !== null &&
    Number.isFinite(latitud) &&
    Number.isFinite(longitud);

  return (
    <div className="min-h-[75vh] bg-[#F7F9F8] -mx-4 -mt-4 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">

        {/* VOLVER */}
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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
            />
          </svg>
          <span>Volver</span>
        </button>

        {/* IMAGEN PRINCIPAL */}
        <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden">

          <button
            type="button"
            onClick={cambiarFavorito}
            className="absolute top-5 right-5 z-10 w-11 h-11 rounded-full bg-white/95 shadow-md flex items-center justify-center text-[#34675C] hover:bg-white transition"
            title={esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
            aria-label={esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill={esFavorito ? "currentColor" : "none"}
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733C11.285 4.876 9.623 3.75 7.688 3.75 5.099 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
              />
            </svg>
          </button>

          <img
            src={lugar.imagen_url || "/images/lugares/sinfoto.jpg"}
            alt={nombreLugar}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/images/lugares/sinfoto.jpg";
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#263832]/70 via-transparent to-transparent" />

          <div className="absolute bottom-0 left-0 p-6 sm:p-8">
            <p className="text-white/90 text-sm font-medium mb-1">
              {localidad}, {provincia}, Argentina
            </p>

            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              {nombreLugar}
            </h2>

            {valoracion !== null && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[#86AC41] tracking-wide">
                  ★
                </span>

                <span className="text-white/90 text-sm">
                  {valoracion}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* INFORMACIÓN PRINCIPAL */}
        <div className="grid lg:grid-cols-3 gap-8 mt-10">

          {/* DESCRIPCIÓN */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold text-[#324851] mb-4">
              Sobre este lugar
            </h2>

            <p className="text-[#46565A] leading-relaxed">
              {descripcion || "Este lugar turístico no cuenta con una descripción registrada."}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">

              <button
                onClick={() => {
                  cargarViajes();
                  setModalItinerario(true);
                }}
                className="px-5 py-3 rounded-xl bg-[#86AC41] text-white font-semibold hover:bg-[#6F9635] transition"
              >
                Agregar a mi itinerario
              </button>

              {!esVisitado ? (
                <button
                  type="button"
                  onClick={marcarComoVisitado}
                  disabled={marcandoVisitado}
                  className="px-5 py-3 rounded-xl bg-white border border-[#7DA3A1]/50 text-[#34675C] font-semibold hover:bg-[#34675C] hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {marcandoVisitado ? "Registrando..." : "Marcar como visitado"}
                </button>
              ) : yaReseñado ? (
                <button
                  type="button"
                  disabled
                  className="px-5 py-3 rounded-xl bg-[#E6E6E6] text-[#34675C] font-semibold cursor-default"
                >
                  Lugar visitado - Reseña publicada
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMensajeResena("");
                    setErrorResena(false);
                    setModalReseña(true);
                  }}
                  className="px-5 py-3 rounded-xl bg-[#34675C] text-white font-semibold hover:bg-[#2B574E] transition"
                >
                  Lugar visitado - Escribir reseña
                </button>
              )}
            </div>

            {mensajeResena && !modalReseña && (
              <p
                role="status"
                className={`mt-3 text-sm font-medium ${
                  errorResena ? "text-red-600" : "text-[#34675C]"
                }`}
              >
                {mensajeResena}
              </p>
            )}
          </div>

          {/* CLIMA */}
          <div className="bg-white rounded-2xl border border-[#7DA3A1] p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C] mb-4">
              Consultar clima
            </p>

            <p className="text-[#46565A] leading-relaxed">
              Consultá el pronóstico meteorológico para planificar tu visita.
            </p>

            <button
              onClick={() =>
                navigate("/clima", {
                  state: {
                    lugar: nombreLugar,
                    localidad: localidad,
                    id_lugar: lugar.id_lugar,
                    latitud: lugar.latitud,
                    longitud: lugar.longitud
                  }
                })
              }
              className="mt-5 w-full rounded-xl bg-[#86AC41] px-4 py-3 font-semibold text-white hover:bg-[#6F9635] transition"
            >
              Consultar clima
            </button>
          </div>
        </div>

        {/* ENTORNO */}
        <div className="mt-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C] mb-2">
            Entorno
          </p>

          <span className="inline-block bg-white border border-[#7DA3A1] text-[#34675C] px-4 py-2 rounded-full">
            {entorno || "No especificado"}
          </span>
        </div>

        {/* RESEÑAS */}
        <div className="mt-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C]">
                Comunidad ViajAR
              </p>

              <h2 className="text-2xl font-bold text-[#324851] mt-1">
                Experiencias de otros viajeros
              </h2>
            </div>

            <button
              onClick={() => setModalTodasResenas(true)}
              className="text-[#34675C] font-medium hover:text-[#86AC41] transition"
            >
              Ver todas las reseñas →
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#7DA3A1] p-6 shadow-sm">
            <p className="text-[#46565A]">
              Consultá las reseñas de la comunidad para conocer las experiencias
              de otros viajeros.
            </p>
          </div>
        </div>

        {/* UBICACIÓN */}
        <div className="mt-10">
          <h2 className="text-2xl font-bold text-[#324851] mb-5">
            Ubicación
          </h2>

          <div className="grid md:grid-cols-2 gap-6 items-stretch">
            <div className="bg-white rounded-2xl border border-[#7DA3A1] p-6">
              <p className="text-sm font-semibold uppercase tracking-widest text-[#34675C] mb-3">
                ¿Dónde está?
              </p>

              <p className="text-lg font-medium text-[#324851]">
                {localidad || "Localidad no registrada"}
              </p>

              <p className="text-[#46565A] mt-1">
                {provincia || "Provincia no registrada"}, Argentina
              </p>

              {lugar.direccion && (
                <p className="text-[#46565A] mt-4 leading-relaxed">
                  {lugar.direccion}
                </p>
              )}
            </div>

            {tieneCoordenadas ? (
              <div className="h-64 rounded-2xl overflow-hidden border border-[#7DA3A1] shadow-sm">
                <MapContainer
                  center={[latitud, longitud]}
                  zoom={14}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution="&copy; OpenStreetMap contributors"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <Marker position={[latitud, longitud]} icon={iconoMarcador}>
                    <Popup>
                      {nombreLugar}
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            ) : (
              <div className="h-64 rounded-2xl border border-[#7DA3A1] bg-white flex items-center justify-center p-6 text-center">
                <p className="text-[#46565A]">
                  Este lugar no tiene coordenadas registradas.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* MODAL: AGREGAR A ITINERARIO */}
        {modalItinerario && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[85vh] overflow-y-auto border border-slate-200 shadow-xl">
              <h3 className="text-xl font-bold text-[#324851] mb-2">
                Agregar a mi itinerario
              </h3>

              <p className="text-sm text-[#46565A] mb-5">
                Seleccioná el viaje al que querés agregar este lugar.
              </p>

              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  Mis viajes
                </p>

                {viajeSeleccionado ? (
                  <div className="space-y-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <p className="font-semibold text-[#324851]">
                        {viajeSeleccionado.titulo}
                      </p>

                      <p className="text-sm text-slate-500 mt-1">
                        Seleccioná el día para agregar este lugar.
                      </p>
                    </div>

                    {viajeSeleccionado.itinerario?.map((dia, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setModalItinerario(false);
                          setViajeSeleccionado(null);

                          navigate(`/mis-viajes/${viajeSeleccionado.id}`, {
                            state: {
                              actividadPendiente: {
                                diaIndex: index,
                                descripcion: nombreLugar,
                                categoria: "Excursión"
                              }
                            }
                          });
                        }}
                        className="w-full text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-[#86AC41] hover:bg-[#F7F9F8] transition"
                      >
                        <p className="font-semibold text-[#324851]">
                          Día {dia.dia}
                        </p>

                        <p className="text-sm text-slate-500 mt-1">
                          {dia.fecha}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : viajes.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No tenés viajes creados todavía.
                  </p>
                ) : (
                  viajes.map((viaje) => (
                    <div
                      key={viaje.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                    >
                      <p className="font-semibold text-[#324851]">
                        {viaje.titulo}
                      </p>

                      <p className="text-sm text-slate-500 mt-1">
                        {viaje.destino}
                      </p>

                      <button
                        onClick={() => setViajeSeleccionado(viaje)}
                        className="mt-3 w-full px-4 py-2 bg-[#86AC41] text-white rounded-xl font-semibold hover:bg-[#6F9635] transition"
                      >
                        Seleccionar
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setModalItinerario(false);
                    setViajeSeleccionado(null);
                  }}
                  className="px-4 py-2 text-slate-600"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: ESCRIBIR RESEÑA */}
        {modalReseña && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[85vh] overflow-y-auto border border-slate-200 shadow-xl">
              <h3 className="text-xl font-bold text-[#324851] mb-1">
                Escribir reseña
              </h3>

              <p className="text-sm text-[#46565A] mb-5">
                Compartí tu experiencia en {nombreLugar}.
              </p>

              <div className="mb-5">
                <label className="block text-sm font-semibold text-[#324851] mb-2">
                  ¿Cómo calificás tu experiencia?
                </label>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((estrella) => (
                    <button
                      key={estrella}
                      type="button"
                      onClick={() => setPuntuacion(estrella)}
                      className={`text-3xl transition ${
                        estrella <= puntuacion
                          ? "text-[#86AC41]"
                          : "text-slate-300"
                      }`}
                      aria-label={`${estrella} estrellas`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <label
                  htmlFor="comentario"
                  className="block text-sm font-semibold text-[#324851] mb-2"
                >
                  Comentario
                </label>

                <textarea
                  id="comentario"
                  value={comentario}
                  onChange={(e) => {
                    setComentario(e.target.value);
                    setMensajeResena("");
                    setErrorResena(false);
                  }}
                  placeholder="Contanos qué te pareció el lugar..."
                  rows="4"
                  className="w-full px-4 py-3 rounded-xl border border-[#7DA3A1]/40 focus:outline-none focus:ring-2 focus:ring-[#86AC41]/40 resize-none text-sm"
                />
              </div>

              {/* IMÁGENES DE LA RESEÑA */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-[#324851] mb-2">
                  Agregar fotografías (opcional)
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={seleccionarImagenes}
                  disabled={publicandoResena || imagenes.length >= 3}
                  className="w-full text-sm text-[#46565A] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#34675C] file:text-white file:font-semibold hover:file:bg-[#2B574E]"
                />

                {imagenes.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    {imagenes.map((imagen, index) => (
                      <div key={index} className="relative">
                        <img
                          src={imagen.vistaPrevia}
                          alt={`Vista previa ${index + 1}`}
                          className="w-full h-24 object-cover rounded-xl"
                        />

                        <button
                          type="button"
                          onClick={() => eliminarImagenSeleccionada(index)}
                          disabled={publicandoResena}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-gray-600 shadow-sm flex items-center justify-center text-lg font-medium hover:bg-white hover:text-gray-900 transition disabled:opacity-50"
                          aria-label="Eliminar imagen"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {mensajeResena && modalReseña && (
                <p
                  role="alert"
                  className={`mb-4 text-sm font-medium ${
                    errorResena ? "text-red-600" : "text-[#34675C]"
                  }`}
                >
                  {mensajeResena}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={publicandoResena}
                  onClick={() => {
                    setModalReseña(false);
                    setComentario("");
                    setPuntuacion(5);
                    setImagenes([]);
                    setMensajeResena("");
                    setErrorResena(false);
                  }}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800 transition disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  disabled={publicandoResena}
                  onClick={publicarResena}
                  className="px-4 py-2 bg-[#86AC41] hover:bg-[#6F9635] text-white rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {publicandoResena ? "Publicando..." : "Publicar reseña"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: TODAS LAS RESEÑAS */}
        {modalTodasResenas && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white w-full max-w-2xl max-h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">

              {/* ENCABEZADO */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#7DA3A1]/30">
                <div>
                  <h2 className="text-2xl font-semibold text-[#324851]">
                    Reseñas de viajeros
                  </h2>

                  <p className="text-sm text-[#46565A] mt-1">
                    Experiencias compartidas por otros viajeros
                  </p>
                </div>

                <button
                  onClick={() => setModalTodasResenas(false)}
                  className="text-[#46565A] hover:text-[#324851] text-2xl transition"
                >
                  &times;
                </button>
              </div>

              {/* CONTENIDO */}
              <div className="overflow-y-auto p-6 space-y-5">
                {cargandoResenas ? (
                  <p className="text-center text-[#46565A]">
                    Cargando reseñas...
                  </p>
                ) : errorResenas ? (
                  <p className="text-center text-red-600">
                    {errorResenas}
                  </p>
                ) : resenas.length === 0 ? (
                  <p className="text-center text-[#46565A]">
                    Este lugar todavía no tiene reseñas.
                  </p>
                ) : (
                  <>
                    {valoracion !== null && (
                      <div className="bg-[#F7F9F8] rounded-2xl p-5">
                        <p className="text-sm text-[#46565A]">
                          Valoración promedio
                        </p>

                        <p className="text-3xl font-bold text-[#324851] mt-2">
                          {valoracion}
                        </p>

                        <p className="text-sm text-[#46565A] mt-1">
                          {paginacion?.totalResenas || 0} reseñas
                        </p>
                      </div>
                    )}

                    {resenas.map((resena) => (
                      <div
                        key={resena.id_resena}
                        className="border border-[#7DA3A1]/30 rounded-2xl p-5"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <h3 className="font-semibold text-[#324851]">
                              {resena.usuario}
                            </h3>

                            <p className="text-xs text-[#46565A]">
                              {new Date(resena.fecha_creacion).toLocaleDateString("es-AR")}
                            </p>
                          </div>

                          <span className="text-[#86AC41]">
                            {"★".repeat(resena.puntuacion)}
                            {"☆".repeat(5 - resena.puntuacion)}
                          </span>
                        </div>

                        <p className="text-[#46565A] mt-3 text-sm leading-relaxed">
                          {resena.comentario || "Sin comentario."}
                        </p>

                        {/* FOTOGRAFÍAS DE LA RESEÑA */}
                        {resena.imagenes && resena.imagenes.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                            {resena.imagenes.map((imagen) => (
                            <button
                              key={imagen.id_foto}
                              type="button"
                              onClick={() => setImagenAmpliada(imagen.url_foto)}
                              className="block w-full cursor-zoom-in"
                              aria-label="Ampliar fotografía"
                            >
                              <img
                                src={imagen.url_foto}
                                alt="Fotografía de la reseña"
                                className="w-full h-32 object-cover rounded-xl hover:opacity-90 transition"
                                loading="lazy"
                              />
                            </button>
                          ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}

                {paginacion && paginacion.totalPaginas > 1 && (
                  <div className="flex justify-center items-center gap-4 pt-3">
                    <button
                      disabled={paginaActual === 1 || cargandoResenas}
                      onClick={() => cargarResenas(paginaActual - 1)}
                      className="w-8 h-8 rounded-md bg-[#34675C] text-white text-lg font-semibold disabled:opacity-40"
                    >
                      &lt;
                    </button>

                    <span className="text-sm text-[#46565A]">
                      Página {paginacion.paginaActual} de {paginacion.totalPaginas}
                    </span>

                    <button
                      disabled={
                        paginaActual === paginacion.totalPaginas ||
                        cargandoResenas
                      }
                      onClick={() => cargarResenas(paginaActual + 1)}
                      className="w-8 h-8 rounded-md bg-[#34675C] text-white text-lg font-semibold disabled:opacity-40"
                    >
                      &gt;
                    </button>
                  </div>
                )}
              </div>

              {/* PIE */}
              <div className="px-6 py-4 border-t border-[#7DA3A1]/30 flex justify-end">
                <button
                  onClick={() => setModalTodasResenas(false)}
                  className="bg-[#34675C] hover:bg-[#324851] text-white px-6 py-2.5 rounded-xl transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: IMAGEN AMPLIADA */}
        {imagenAmpliada && (
          <div
            className="fixed inset-0 z-[10000] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setImagenAmpliada(null)}
          >
            <button
              type="button"
              onClick={() => setImagenAmpliada(null)}
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white text-2xl flex items-center justify-center leading-none hover:bg-white/25 transition"
              aria-label="Cerrar imagen"
            >
              ×
            </button>

            <img
              src={imagenAmpliada}
              alt="Fotografía ampliada de la reseña"
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default DetalleLugar;
