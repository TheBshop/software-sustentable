// Términos y condiciones y Política de privacidad (Ley 25.326 y Ley 24.240).
import { Link } from 'react-router-dom';
import Marco from './Marco.jsx';

export const ACTUALIZADO = '15 de diciembre de 2026';
const RESPONSABLE = 'Valentino Ruberto';
const WHATSAPP = '+54 9 343 525-4141';
const WA_LINK = 'https://wa.me/5493435254141';

const h2 = { fontSize: 22, margin: '28px 0 8px' };
const p = { lineHeight: 1.6, margin: '0 0 10px' };
const ul = { lineHeight: 1.6, margin: '0 0 10px', paddingLeft: 20 };

function Pagina({ titulo, children }) {
  return (
    <Marco titulo={titulo}>
      <article style={{ maxWidth: 760 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(28px, 5vw, 40px)' }}>{titulo}</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>Última actualización: {ACTUALIZADO}</p>
        {children}
      </article>
    </Marco>
  );
}

const Contacto = () => <>por WhatsApp al <a href={WA_LINK} target="_blank" rel="noreferrer">{WHATSAPP}</a></>;

export function Terminos() {
  return (
    <Pagina titulo="Términos y condiciones">
      <h2 style={h2}>1. Quiénes somos</h2>
      <p style={p}>Gestión RSU (gestionrsu.com) es un servicio de {RESPONSABLE}, con domicilio en Paraná, Entre Ríos. Contacto: <Contacto />. Al crear una cuenta o usar el servicio aceptás estos términos y la <Link to="/privacidad">Política de privacidad</Link>.</p>

      <h2 style={h2}>2. Qué es el servicio</h2>
      <p style={p}>Gestión RSU es una plataforma gratuita para vecinos que informa cómo separar residuos, registra las entregas de reciclables en lugares de entrega adheridos, otorga puntos por los kilos que la cooperativa o el recolector valida al pesar, y permite canjear esos puntos por beneficios de comercios adheridos. Gestión RSU no compra ni vende el material: queda a cargo de quien lo retira. Los beneficios los otorga cada comercio.</p>

      <h2 style={h2}>3. Cuenta</h2>
      <ul style={ul}>
        <li>Registrate con datos verdaderos. La cuenta es personal e intransferible.</li>
        <li>Tenés que tener al menos 16 años. Si tenés 16 o 17, necesitás la autorización de tu madre, padre o tutor. En actividades con escuelas, la cuenta la crea una persona adulta o la institución.</li>
        <li>Cuidá tu contraseña: sos responsable de lo que se haga con tu cuenta.</li>
        <li>Podés darte de baja cuando quieras desde Cuenta en la app. Al darte de baja perdés los puntos no canjeados.</li>
      </ul>

      <h2 style={h2}>4. Entregas</h2>
      <ul style={ul}>
        <li>Llevá materiales separados, secos, limpios y cerrados, según la guía <Link to="/donde-va">¿Dónde va?</Link>. Los orgánicos no se reciben.</li>
        <li>Al entregar escaneás el QR del lugar y declarás qué dejaste y cuánto. La entrega queda pendiente hasta que se pesa.</li>
        <li>El material se pesa por lote. Los kilos de cada lote se reparten entre quienes entregaron en él, en proporción a lo que declaró cada uno.</li>
        <li>Una entrega puede rechazarse si llega con basura, orgánicos o material que no se recicla, y entonces no suma puntos. Podemos fijar topes de kilos por entrega o por semana.</li>
      </ul>

      <h2 style={h2}>5. Puntos</h2>
      <ul style={ul}>
        <li>Los puntos se calculan por kilo y por material, según la tabla publicada en la app. Si la tabla cambia, rige desde su publicación y no afecta los puntos ya validados.</li>
        <li>Los puntos no son dinero: no se venden, no se transfieren a otra cuenta y no se cambian por efectivo.</li>
        <li>Si detectamos declaraciones falsas, cuentas duplicadas u otras maniobras para obtener puntos, podemos anular esos puntos y suspender la cuenta, avisándote los motivos.</li>
      </ul>

      <h2 style={h2}>6. Beneficios y canjes</h2>
      <ul style={ul}>
        <li>Cada comercio define su beneficio, cuántos puntos cuesta, sus condiciones y cuántos canjes acepta por mes, y es responsable de entregarlo.</li>
        <li>Para canjear generás un código de 4 números que vence a los 10 minutos y lo mostrás en la caja. Al generarlo los puntos quedan reservados; si vence sin usarse, vuelven a tu saldo.</li>
        <li>Un comercio puede dejar de participar o cambiar su beneficio; los canjes ya validados no cambian.</li>
        <li>Si un comercio no te da el beneficio de un código validado, escribinos <Contacto /> y te devolvemos los puntos.</li>
      </ul>

      <h2 style={h2}>7. Comercios adheridos</h2>
      <p style={p}>Los comercios se suman sin costo y aceptan que la información que publican es verdadera y tienen derecho a usarla; que entregarán el beneficio a quien presente un código válido, dentro del tope que eligieron; que Gestión RSU revisa cada solicitud y puede dar de baja a un comercio que no cumpla; y que Gestión RSU no garantiza una cantidad de clientes, ventas ni canjes. Los datos que les mostramos son los canjes registrados en la app.</p>

      <h2 style={h2}>8. Uso correcto</h2>
      <p style={p}>No está permitido declarar entregas que no hiciste, dejar residuos peligrosos, orgánicos o basura en los lugares de entrega, intentar acceder a cuentas ajenas o al sistema por medios no autorizados, ni usar la app con fines comerciales no autorizados.</p>

      <h2 style={h2}>9. Información ambiental</h2>
      <p style={p}>La guía de reciclaje y los datos de impacto son orientativos y siguen criterios generales para Argentina. Cada receptor puede aceptar más o menos materiales. Los kilos que mostramos son los registrados por quien pesó cada lote.</p>

      <h2 style={h2}>10. Disponibilidad y responsabilidad</h2>
      <p style={p}>Hacemos lo posible para que el servicio funcione sin interrupciones, pero puede tener fallas o pausas por mantenimiento. No respondemos por el estado de los lugares de entrega, que dependen de cada institución, ni por los productos o servicios de los comercios. Nada de estos términos limita tus derechos según la Ley 24.240 de Defensa del Consumidor.</p>

      <h2 style={h2}>11. Cambios</h2>
      <p style={p}>Si modificamos estos términos te avisamos en la app o por email con al menos 10 días de anticipación. Si seguís usando el servicio después de esa fecha se entiende que los aceptás; si no, podés darte de baja.</p>

      <h2 style={h2}>12. Ley aplicable</h2>
      <p style={p}>Rige la ley argentina. Son competentes los tribunales ordinarios de Paraná, Entre Ríos, sin perjuicio de tu derecho, como consumidor, a reclamar ante los tribunales de tu domicilio o ante la autoridad de Defensa del Consumidor.</p>
    </Pagina>
  );
}

const DATOS = [
  ['Vecinos', 'Nombre, email y contraseña (guardada cifrada)', 'Crear y proteger tu cuenta'],
  ['Vecinos (opcional)', 'Teléfono, dirección, ciudad, DNI y fecha de nacimiento', 'Completar tu perfil; ninguno es obligatorio'],
  ['Vecinos', 'Entregas: lugar, fecha, materiales declarados, kilos y puntos, lote y cooperativa', 'Calcular tus puntos y mostrarte a dónde fue tu material'],
  ['Vecinos', 'Canjes: comercio, beneficio, código, fecha y estado', 'Reservar y descontar puntos y evitar usos repetidos'],
  ['Comercios', 'Nombre, rubro, dirección, ubicación, horario, logo, beneficio, Instagram, web y WhatsApp para clientes', 'Mostrarlos en la app (datos públicos del comercio)'],
  ['Comercios', 'Nombre y WhatsApp del responsable, email y notas internas', 'Revisar la solicitud y coordinar; no se publican'],
  ['Todos', 'Dirección IP y registros de acceso', 'Seguridad y prevención de abusos'],
];

export function Privacidad() {
  const celda = { padding: '8px 10px', borderTop: '1px solid #e2e8ea', verticalAlign: 'top', fontSize: 14 };
  return (
    <Pagina titulo="Política de privacidad">
      <p style={p}>Tratamos tus datos personales solo para que funcione el servicio de reciclaje y canje, y no los vendemos. Esta política cumple con la Ley 25.326 de Protección de Datos Personales y su Decreto reglamentario 1558/2001.</p>

      <h2 style={h2}>1. Responsable</h2>
      <p style={p}>{RESPONSABLE}, Paraná, Entre Ríos. Contacto para privacidad: <Contacto />. La inscripción de la base de datos en el Registro Nacional de Bases de Datos de la Agencia de Acceso a la Información Pública está en trámite.</p>

      <h2 style={h2}>2. Qué datos tratamos</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 520 }}>
          <thead><tr>{['Quién', 'Datos', 'Para qué'].map((t) => <th key={t} style={{ ...celda, textAlign: 'left', borderTop: 0 }}>{t}</th>)}</tr></thead>
          <tbody>{DATOS.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={celda}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p style={p}>No pedimos datos sensibles en los términos del artículo 2 de la Ley 25.326.</p>

      <h2 style={h2}>3. Cámara y ubicación</h2>
      <ul style={ul}>
        <li><strong>Cámara:</strong> solo para leer el QR del lugar de entrega o el código de un canje. La imagen se procesa en tu celular y no se guarda ni se envía.</li>
        <li><strong>Ubicación:</strong> solo si tocás «Ver cerca mío» y das permiso. Se usa en tu celular para ordenar los comercios por distancia y no se guarda en nuestros servidores. Podés quitar el permiso desde la configuración del navegador.</li>
      </ul>

      <h2 style={h2}>4. Consentimiento</h2>
      <p style={p}>Tratamos tus datos con tu consentimiento libre, expreso e informado, que das al marcar la casilla de aceptación al registrarte (artículo 5 de la Ley 25.326), y porque son necesarios para darte el servicio. Los emails informativos requieren un consentimiento aparte, opcional. Podés retirar tu consentimiento en cualquier momento dándote de baja.</p>

      <h2 style={h2}>5. Con quién compartimos datos</h2>
      <ul style={ul}>
        <li><strong>Comercio donde canjeás:</strong> al validar tu código, el cajero ve tu nombre de pila y el beneficio. No ve tu email, teléfono ni historial.</li>
        <li><strong>Cooperativa o recolector:</strong> ve las entregas pendientes de su lugar de entrega para pesar el lote.</li>
        <li><strong>Proveedores técnicos:</strong> Render (alojamiento de la web y la API, Estados Unidos), MongoDB Atlas (base de datos), Resend (envío de emails) y Cloudflare R2 (archivos y copias de seguridad). Procesan datos por cuenta nuestra, con medidas de seguridad, y pueden hacerlo fuera de Argentina.</li>
        <li><strong>Mapas:</strong> la búsqueda de direcciones usa OpenStreetMap. «Cómo llegar» abre Google Maps solo si lo tocás.</li>
        <li><strong>Informes:</strong> podemos compartir con municipios, cooperativas, comercios o empresas datos agregados y anónimos, como kilos por material o por lugar de entrega. Nunca datos que te identifiquen.</li>
        <li><strong>Autoridades:</strong> cuando una ley o una orden judicial lo exija.</li>
      </ul>
      <p style={p}>No vendemos ni alquilamos tus datos.</p>

      <h2 style={h2}>6. Conservación</h2>
      <p style={p}>Mientras tengas la cuenta activa. Si te das de baja borramos tus datos personales, salvo lo que la ley obligue a conservar. Las entregas y los kilos pueden quedar en las estadísticas de forma anónima.</p>

      <h2 style={h2}>7. Seguridad</h2>
      <p style={p}>Usamos conexión cifrada (HTTPS), contraseñas cifradas, accesos restringidos por rol y copias de seguridad. Si ocurriera un incidente que afecte tus datos, te avisaremos.</p>

      <h2 style={h2}>8. Tus derechos</h2>
      <ul style={ul}>
        <li><strong>Acceso:</strong> saber qué datos tenemos sobre vos. Respondemos dentro de los 10 días corridos (artículo 14).</li>
        <li><strong>Rectificación, actualización o supresión:</strong> corregir o borrar tus datos, dentro de los 5 días hábiles (artículo 16).</li>
        <li><strong>Oposición:</strong> que dejemos de usar tus datos para una finalidad que no sea necesaria para el servicio, como los emails informativos.</li>
        <li><strong>Baja:</strong> desde Cuenta en la app, en cualquier momento.</li>
      </ul>
      <p style={p}>Pedilo <Contacto /> desde el teléfono o el email de tu cuenta, indicando «Privacidad – Acceso», «Rectificación», «Supresión» u «Oposición». Es gratis.</p>
      <p style={{ ...p, fontSize: 14 }}>El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326. La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.</p>

      <h2 style={h2}>9. Menores de edad</h2>
      <p style={p}>La app es para personas de 16 años o más. Entre los 16 y los 18 hace falta la autorización de la madre, el padre o el tutor. No recolectamos a sabiendas datos de menores de 16; si nos enteramos, los borramos.</p>

      <h2 style={h2}>10. Cookies y almacenamiento</h2>
      <p style={p}>Usamos el almacenamiento del navegador solo para mantener tu sesión iniciada. No usamos cookies de publicidad ni de seguimiento.</p>

      <h2 style={h2}>11. Cambios</h2>
      <p style={p}>Si cambiamos esta política te avisamos en la app o por email antes de que rija. Si el cambio implica usar tus datos para otra finalidad, te pedimos un nuevo consentimiento.</p>
    </Pagina>
  );
}
