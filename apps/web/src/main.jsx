import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { getToken, getUser, esOperador } from './api.js';
import Shell from './shell/Shell.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Bienvenida from './pages/Bienvenida.jsx';
import Panel from './pages/inicio/Panel.jsx';
import Pasos from './pages/inicio/Pasos.jsx';
import Registros from './pages/Registros.jsx';
import Proceso from './pages/operacion/Proceso.jsx';
import Rutinas from './pages/operacion/Rutinas.jsx';
import Tratamientos from './pages/operacion/Tratamientos.jsx';
import Remitos from './pages/comercial/Remitos.jsx';
import Afip from './pages/comercial/Afip.jsx';
import Contabilidad from './pages/comercial/Contabilidad.jsx';
import Presupuestos from './pages/comercial/Presupuestos.jsx';
import { ImportarOdoo } from './pages/plataforma/ImportarOdoo.jsx';
import Compras from './pages/comercial/Compras.jsx';
import Stock from './pages/comercial/Stock.jsx';
import Contratos from './pages/comercial/Contratos.jsx';
import Convenio from './pages/comercial/Convenio.jsx';
import { ClientesYProveedores, BalanceYCaja } from './pages/comercial/Extras.jsx';
import Indicadores from './pages/resultados/Indicadores.jsx';
import Retiros from './pages/Retiros.jsx';
import Certificados from './pages/Certificados.jsx';
import Facturacion from './pages/Facturacion.jsx';
import Materiales from './pages/Materiales.jsx';
import Ingresos from './pages/Ingresos.jsx';
import Ventas from './pages/Ventas.jsx';
import Configuracion from './pages/Configuracion.jsx';
import Seguridad from './pages/Seguridad.jsx';
import Normativa from './pages/Normativa.jsx';
import Sustentabilidad from './pages/resultados/Sustentabilidad.jsx';
import Matriz from './pages/cumplimiento/Matriz.jsx';
import Autodiagnostico from './pages/cumplimiento/Autodiagnostico.jsx';
import Snigei from './pages/cumplimiento/Snigei.jsx';
import Obligaciones from './pages/cumplimiento/Obligaciones.jsx';
import DDJJReciclar from './pages/cumplimiento/DDJJReciclar.jsx';
import Consumos from './pages/sustentabilidad/Consumos.jsx';
import HuellaCarbono from './pages/sustentabilidad/HuellaCarbono.jsx';
import Flota from './pages/sustentabilidad/Flota.jsx';
import Demo from './pages/Demo.jsx';
import Productividad from './pages/Productividad.jsx';
import Agenda from './pages/Agenda.jsx';
import Clasificar from './pages/Clasificar.jsx';
import Recuperadores from './pages/Recuperadores.jsx';
import PortalPedidos from './pages/portal/Pedidos.jsx';
import VerificarCertificado from './pages/VerificarCertificado.jsx';
import RecibirManifiesto from './pages/RecibirManifiesto.jsx';
import Manifiestos from './pages/operacion/Manifiestos.jsx';
import Identificacion from './pages/operacion/Identificacion.jsx';
import Destruccion from './pages/operacion/Destruccion.jsx';
import Acopio from './pages/operacion/Acopio.jsx';
import EntregarPunto from './pages/EntregarPunto.jsx';
import Reacondicionamiento from './pages/operacion/Reacondicionamiento.jsx';
import EPR from './pages/comercial/EPR.jsx';
import Trazabilidad from './pages/comercial/Trazabilidad.jsx';
import TrazabilidadPublica from './pages/TrazabilidadPublica.jsx';
import PortalInicio from './pages/portal/Inicio.jsx';
import PortalRetiros from './pages/portal/Retiros.jsx';
import PortalCertificados from './pages/portal/Certificados.jsx';
import PortalFacturas from './pages/portal/Facturas.jsx';
import PortalInforme from './pages/portal/Informe.jsx';
import PortalUsuarios from './pages/portal/Usuarios.jsx';
import PortalShell from './pages/portal/PortalShell.jsx';
import Plataforma from './pages/plataforma/Plataforma.jsx';
import Landing from './pages/Landing.jsx';
import LandingOrganizaciones from './pages/LandingOrganizaciones.jsx';
const DondeVa = lazy(() => import('./pages/publico/DondeVa.jsx'));
const SumarComercio = lazy(() => import('./pages/publico/SumarComercio.jsx'));
const Terminos = lazy(() => import('./pages/publico/Legal.jsx').then((m) => ({ default: m.Terminos })));
const Privacidad = lazy(() => import('./pages/publico/Legal.jsx').then((m) => ({ default: m.Privacidad })));
const Impacto = lazy(() => import('./pages/publico/Impacto.jsx'));
const Ecolonias = lazy(() => import('./pages/publico/Ecolonias.jsx'));
const Constancia = lazy(() => import('./pages/publico/Constancia.jsx'));
const Preguntas = lazy(() => import('./pages/publico/Preguntas.jsx'));
const Ciudad = lazy(() => import('./pages/publico/Ciudad.jsx'));
const Caja = lazy(() => import('./pages/Caja.jsx'));
const Recorrido = lazy(() => import('./pages/Recorrido.jsx'));
const Reporte = lazy(() => import('./pages/publico/Reporte.jsx'));
const CalculadoraEmpresa = lazy(() => import('./pages/publico/CalculadoraEmpresa.jsx'));
const PedirRetiro = lazy(() => import('./pages/publico/PedirRetiro.jsx'));
import PrimerIngreso from './pages/PrimerIngreso.jsx';
import Register from './pages/Register.jsx';
import RegisterVecino from './pages/RegisterVecino.jsx';
import Vecino from './pages/Vecino.jsx';
import CalculadoraCarbono from './pages/CalculadoraCarbono.jsx';
import Ayuda from './pages/Ayuda.jsx';
import EstadoPag from './pages/Estado.jsx';
import './styles.css';
import './shell.css';

/** Exige sesión y que el tipo de organización corresponda a la zona (gestión, portal o plataforma). */
function Zona({ portal, children }) {
  const user = getUser();
  if (!getToken() || !user) return <Navigate to="/login" replace />;
  if (user.debeCambiarPassword && !location.pathname.startsWith('/primera-vez')) return <Navigate to="/primera-vez" replace />;
  if (user.organizacion?.rol === 'plataforma') return <Navigate to="/plataforma" replace />;
  if (user.organizacion?.rol === 'vecino') return <Navigate to="/vecino" replace />;
  if (!portal && !esOperador(user)) return <Navigate to="/portal" replace />;
  if (portal && esOperador(user)) return <Navigate to="/panel" replace />;
  if (!portal) return children;
  return <PortalShell />;
}

/**
 * Puerta a la zona de vecinos. Tiene que ser un componente: si la condición se evalúa al armar las rutas,
 * queda fija desde que carga la página y, después de ingresar o registrarse, devuelve al login.
 */
function GateVecino({ children }) {
  const user = getUser();
  if (!getToken() || user?.organizacion?.rol !== 'vecino') return <Navigate to="/login" replace />;
  return children;
}

/** Puerta a la administración de la plataforma. */
function GateAdmin({ children }) {
  const user = getUser();
  if (!getToken() || user?.organizacion?.rol !== 'plataforma') return <Navigate to="/login" replace />;
  return children;
}

/** Rutas anteriores → nuevas (enlaces guardados y links internos de las pantallas existentes). */
const ANTERIORES = {
  '/retiros': '/operacion/retiros',
  '/ingresos': '/operacion/planta',
  '/agenda': '/operacion/agenda',
  '/recuperadores': '/operacion/recuperadores',
  '/productividad': '/operacion/productividad',
  '/seguridad': '/operacion/seguridad',
  '/ventas': '/comercial/ventas',
  '/clientes': '/comercial/clientes',
  '/materiales': '/comercial/materiales',
  '/facturacion': '/comercial/facturacion',
  '/balance': '/comercial/balance',
  '/certificados': '/cumplimiento/certificados',
  '/normativa': '/cumplimiento',
  '/clasificar': '/cumplimiento/clasificar',
};
function Redirigir({ a }) {
  const { search } = useLocation();
  return <Navigate to={`${a}${search}`} replace />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/organizaciones" element={<LandingOrganizaciones />} />
        <Route path="/donde-va" element={<Suspense fallback={null}><DondeVa /></Suspense>} />
        <Route path="/sumar-comercio" element={<Suspense fallback={null}><SumarComercio /></Suspense>} />
        <Route path="/terminos" element={<Suspense fallback={null}><Terminos /></Suspense>} />
        <Route path="/privacidad" element={<Suspense fallback={null}><Privacidad /></Suspense>} />
        <Route path="/impacto" element={<Suspense fallback={null}><Impacto /></Suspense>} />
        <Route path="/ecolonias" element={<Suspense fallback={null}><Ecolonias /></Suspense>} />
        <Route path="/constancia/:codigo" element={<Suspense fallback={null}><Constancia /></Suspense>} />
        <Route path="/preguntas-frecuentes" element={<Suspense fallback={null}><Preguntas /></Suspense>} />
        <Route path="/caja/:token" element={<Suspense fallback={null}><Caja /></Suspense>} />
        <Route path="/recorrido/:token" element={<Suspense fallback={null}><Recorrido /></Suspense>} />
        <Route path="/reporte/:token" element={<Suspense fallback={null}><Reporte /></Suspense>} />
        <Route path="/pedir-retiro" element={<Suspense fallback={null}><PedirRetiro /></Suspense>} />
        <Route path="/calculadora-empresa" element={<Suspense fallback={null}><CalculadoraEmpresa /></Suspense>} />
        <Route path="/parana" element={<Suspense fallback={null}><Ciudad ciudad="parana" /></Suspense>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register-vecino" element={<RegisterVecino />} />
        <Route path="/trazabilidad/:token" element={<TrazabilidadPublica />} />
        <Route path="/trazabilidad/lote/:token" element={<TrazabilidadPublica tipo="lote" />} />
        <Route path="/entregar/:codigo" element={<EntregarPunto />} />
        <Route path="/calculadora-carbono" element={<CalculadoraCarbono />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/primera-vez" element={<PrimerIngreso />} />
        <Route path="/vecino" element={<GateVecino><Vecino /></GateVecino>} />
        <Route path="/plataforma" element={<GateAdmin><Plataforma /></GateAdmin>} />
        {/* Selector de prototipos: solo responde con la API en modo demostración */}
        <Route path="/demo" element={<main className="demo-main"><Demo /></main>} />
        {/* Página pública a la que apunta el QR del certificado */}
        <Route path="/verificar/:codigo" element={<VerificarCertificado />} />
        <Route path="/recibir/:codigo" element={<RecibirManifiesto />} />
        <Route path="/bienvenida" element={<Zona><Bienvenida /></Zona>} />
        <Route element={<Zona><Shell /></Zona>}>
          <Route path="/panel" element={<Panel />} />
          <Route path="/inicio/pasos" element={<Pasos />} />
          <Route path="/operacion" element={<Navigate to="/operacion/registros" replace />} />
          <Route path="/operacion/proceso" element={<Proceso />} />
          <Route path="/operacion/registros" element={<Registros />} />
          <Route path="/operacion/rutinas" element={<Rutinas />} />
          <Route path="/operacion/tratamientos" element={<Tratamientos />} />
          <Route path="/operacion/manifiestos" element={<Manifiestos />} />
          <Route path="/operacion/identificacion" element={<Identificacion />} />
          <Route path="/operacion/acopio" element={<Acopio />} />
          <Route path="/operacion/destruccion" element={<Destruccion />} />
          <Route path="/operacion/reacondicionamiento" element={<Reacondicionamiento />} />
          <Route path="/comercial/remitos" element={<Remitos />} />
          <Route path="/comercial/afip" element={<Afip />} />
          <Route path="/comercial/contabilidad" element={<Contabilidad />} />
          <Route path="/comercial/presupuestos" element={<Presupuestos />} />
          <Route path="/comercial/importar-odoo" element={<ImportarOdoo />} />
          <Route path="/comercial/compras" element={<Compras />} />
          <Route path="/comercial/stock" element={<Stock />} />
          <Route path="/comercial/contratos" element={<Contratos />} />
          <Route path="/comercial/convenio" element={<Convenio />} />
          <Route path="/operacion/agenda" element={<Agenda />} />
          <Route path="/operacion/retiros" element={<Retiros />} />
          <Route path="/operacion/planta" element={<Ingresos />} />
          <Route path="/operacion/recuperadores" element={<Recuperadores />} />
          <Route path="/operacion/productividad" element={<Productividad />} />
          <Route path="/operacion/seguridad" element={<Seguridad />} />
          <Route path="/comercial" element={<Navigate to="/comercial/ventas" replace />} />
          <Route path="/comercial/ventas" element={<Ventas />} />
          <Route path="/comercial/clientes" element={<ClientesYProveedores />} />
          <Route path="/comercial/materiales" element={<Materiales />} />
          <Route path="/comercial/facturacion" element={<Facturacion />} />
          <Route path="/comercial/balance" element={<BalanceYCaja />} />
          <Route path="/comercial/epr" element={<EPR />} />
          <Route path="/comercial/trazabilidad" element={<Trazabilidad />} />
          <Route path="/resultados" element={<Indicadores />} />
          <Route path="/resultados/sustentabilidad" element={<Sustentabilidad />} />
          <Route path="/cumplimiento" element={<Matriz />} />
          <Route path="/cumplimiento/autodiagnostico" element={<Autodiagnostico />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="/estado" element={<EstadoPag />} />
          <Route path="/cumplimiento/snigei" element={<Snigei />} />
          <Route path="/cumplimiento/obligaciones" element={<Obligaciones />} />
          <Route path="/cumplimiento/ddjj-reciclar" element={<DDJJReciclar />} />
          <Route path="/sustentabilidad/huella" element={<HuellaCarbono />} />
          <Route path="/sustentabilidad/consumos" element={<Consumos />} />
          <Route path="/sustentabilidad/flota" element={<Flota />} />
          <Route path="/cumplimiento/normativa" element={<Normativa />} />
          <Route path="/cumplimiento/certificados" element={<Certificados />} />
          <Route path="/cumplimiento/clasificar" element={<Clasificar />} />
          <Route path="/configuracion" element={<Configuracion />} />
          {Object.entries(ANTERIORES).map(([de, a]) => <Route key={de} path={de} element={<Redirigir a={a} />} />)}
        </Route>
        <Route path="/portal" element={<Zona portal />}>
          <Route index element={<PortalInicio />} />
          <Route path="pedidos" element={<PortalPedidos />} />
          <Route path="clasificar" element={<Clasificar base="/v1/portal/clasificador" />} />
          <Route path="retiros" element={<PortalRetiros />} />
          <Route path="certificados" element={<PortalCertificados />} />
          <Route path="facturas" element={<PortalFacturas />} />
          <Route path="informe" element={<PortalInforme />} />
          <Route path="usuarios" element={<PortalUsuarios />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
