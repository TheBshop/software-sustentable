// Preguntas frecuentes para vecinos, comercios y clubes.
import { Link } from 'react-router-dom';
import Marco from './Marco.jsx';

const WPP = 'https://wa.me/5493435254141';

const SECCIONES = [
  ['Vecinos', [
    ['¿Cuesta algo?', 'No. Crear la cuenta, entregar y canjear es gratis.'],
    ['¿Qué puedo llevar?', <>Todo menos los orgánicos: cartón y papel, plástico, vidrio, latas y residuos especiales como pilas o aceite, siempre separados, secos, limpios y cerrados. Los electrónicos también van al Centro Municipal RAEE (Fragata Sarmiento 2482). Si tenés dudas con un objeto, buscalo en <Link to="/donde-va">¿Dónde va esto?</Link>.</>],
    ['¿Dónde lo llevo?', <>A un club, escuela o comercio que sea lugar de entrega. Los ves en la sección Mapa de la app, con sus días y horarios.</>],
    ['¿Cómo registro mi entrega?', 'En tu cuenta tocá «Entregar reciclables» y escaneá el QR del lugar, marcá qué materiales dejás y cuánto, y confirmá. La entrega queda pendiente hasta que la cooperativa pesa el lote.'],
    ['¿Cuántos puntos sumo?', 'Depende de los kilos reales que pesa la cooperativa y del material: vidrio 4 puntos por kg, cartón, papel y metal 10, plástico 25 y latas de aluminio 150. Orgánicos y residuos especiales no suman. Lo que más vale para reciclar, más suma.'],
    ['¿Por qué mis puntos están pendientes?', 'Porque todavía no se pesó el lote del lugar donde entregaste. Cuando la cooperativa lo retira y lo pesa, ves los kilos reales y los puntos se acreditan.'],
    ['¿Por qué me rechazaron una entrega?', 'Porque llegó con basura, restos de comida o materiales que no se reciclan. Mezclado, el material se arruina para todo el lote.'],
    ['¿Cómo canjeo mis puntos?', 'Cuando estés en el comercio, entrá a Beneficios y tocá «Canjear ahora». Te aparece un código de 4 números que vence a los 10 minutos: mostralo en caja y te aplican el beneficio.'],
    ['¿Qué hacen con mis datos?', 'Usamos tu nombre y email para tu cuenta y tus entregas. En las páginas públicas solo mostramos totales, nunca datos personales.'],
  ]],
  ['Comercios', [
    ['¿Qué gana mi comercio?', 'Clientes del barrio que entran a canjear, aparecer en la app y en el mapa con tu beneficio y la imagen de comercio que acompaña el reciclaje.'],
    ['¿Cuánto cuesta sumarse?', 'Durante el piloto de 3 meses no tiene costo ni comisión por canje. Vos definís el beneficio y un tope de canjes por mes.'],
    ['¿Cómo valido los canjes?', 'Te damos un link de caja para guardar en el celular del local. El vecino te muestra un código de 4 números; lo escribís (o escaneás su QR) y la app te dice qué beneficio aplicar.'],
    ['¿Cómo me sumo?', <>Completá el formulario de <Link to="/sumar-comercio">Sumá tu comercio</Link>. Lo revisamos y te escribimos para confirmar.</>],
  ]],
  ['Clubes y escuelas', [
    ['¿Cómo funciona un lugar de entrega?', 'Los socios y familias dejan sus reciclables en un día y horario fijo. La cooperativa retira y pesa, y los kilos suman para las metas del club.'],
    ['¿Qué necesita el club?', 'Un espacio techado para el bolsón, un día y horario de entrega, y una persona de referencia que avise cuando está lleno.'],
    ['¿Cómo nos sumamos?', <>Escribinos por <a href={`${WPP}?text=${encodeURIComponent('Hola! Quiero que mi club / escuela sea lugar de entrega de Gestión RSU.')}`} target="_blank" rel="noreferrer">WhatsApp</a>.</>],
  ]],
];

export default function Preguntas() {
  return (
    <Marco titulo="Preguntas frecuentes" descripcion="Cómo funciona Gestión RSU para vecinos, comercios y clubes: qué llevar, cómo sumar puntos y cómo canjearlos.">
      <h1 style={{ margin: '0 0 24px', fontSize: 'clamp(30px, 5vw, 44px)' }}>Preguntas frecuentes</h1>
      {SECCIONES.map(([titulo, preguntas]) => (
        <section key={titulo} style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 22, margin: '0 0 12px' }}>{titulo}</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {preguntas.map(([p, r]) => (
              <details key={p} className="card" style={{ padding: '14px 18px' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 16 }}>{p}</summary>
                <p style={{ margin: '10px 0 0', lineHeight: 1.55 }}>{r}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <p className="muted">¿Otra pregunta? Escribinos por <a href={WPP} target="_blank" rel="noreferrer">WhatsApp</a>.</p>
    </Marco>
  );
}
