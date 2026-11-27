import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import Home from '../pages/Home';
import Login from '../pages/Login';
import Registro from '../pages/Registro';
import DetalleLugar from "../pages/DetalleLugar";
import Clima from "../pages/Clima";
import MisViajes from '../pages/MisViajes';
import DetalleViaje from '../pages/DetalleViaje';
import Favoritos from '../pages/Favoritos';
import Perfil from '../pages/Perfil';

// PROTEGER RUTAS PRIVADAS
function RutaPrivada({ usuario, cargandoSesion, children }) {
  if (cargandoSesion) {
    return <p className="text-center">Verificando sesión...</p>;
  }

  return usuario ? children : <Navigate to="/login" replace />;
}

function AppRoutes({ usuario = null, setUsuario, cargandoSesion }) {
  return (
    <Routes>
      {/* LANDING PAGE */}
      <Route
        path="/"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : usuario ? (
            <Navigate to="/home" replace />
          ) : (
            <LandingPage />
          )
        }
      />

      {/* LOGIN */}
      <Route
        path="/login"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : usuario ? (
            <Navigate to="/home" replace />
          ) : (
            <Login setUsuario={setUsuario} />
          )
        }
      />

      {/* REGISTRO */}
      <Route
        path="/registro"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : usuario ? (
            <Navigate to="/home" replace />
          ) : (
            <Registro setUsuario={setUsuario} />
          )
        }
      />

      {/* HOME */}
      <Route
        path="/home"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : (
            <Home />
          )
        }
      />

      {/* DETALLE DE LUGAR */}
      <Route
        path="/detalle-lugar"
        element={
          <RutaPrivada usuario={usuario} cargandoSesion={cargandoSesion}>
            <DetalleLugar />
          </RutaPrivada>
        }
      />

      {/* DETALLE DE PROVINCIA */}
      <Route
        path="/provincia/:id"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : (
            <DetalleLugar />
          )
        }
      />

      {/* DETALLE DE LOCALIDAD */}
      <Route
        path="/localidad/:id"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : (
            <DetalleLugar />
          )
        }
      />

      {/* CLIMA */}
      <Route
        path="/clima"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : (
            <Clima />
          )
        }
      />

      {/* MIS VIAJES */}
      <Route
        path="/mis-viajes"
        element={
          <RutaPrivada usuario={usuario} cargandoSesion={cargandoSesion}>
            <MisViajes />
          </RutaPrivada>
        }
      />

      <Route
        path="/mis-viajes/:id"
        element={
          <RutaPrivada usuario={usuario} cargandoSesion={cargandoSesion}>
            <DetalleViaje />
          </RutaPrivada>
        }
      />

      {/* FAVORITOS */}
      <Route
        path="/favoritos"
        element={
          <RutaPrivada usuario={usuario} cargandoSesion={cargandoSesion}>
            <Favoritos />
          </RutaPrivada>
        }
      />

      {/* PERFIL */}
      <Route
        path="/perfil"
        element={
          <RutaPrivada usuario={usuario} cargandoSesion={cargandoSesion}>
            <Perfil usuario={usuario} />
          </RutaPrivada>
        }
      />

      {/* DESTINO */}
      <Route
        path="/destino/:id"
        element={
          cargandoSesion ? (
            <p className="text-center">Verificando sesión...</p>
          ) : (
            <DetalleLugar />
          )
        }
      />
    </Routes>
  );
}

export default AppRoutes;


