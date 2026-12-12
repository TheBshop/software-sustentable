// "¿Dónde va esto?": guía pública por material y buscador de objetos.
import { Link } from 'react-router-dom';
import Marco from './Marco.jsx';
import GuiaReciclaje from './GuiaReciclaje.jsx';

export default function DondeVa() {
  return (
    <Marco titulo="¿Dónde va esto?" descripcion="Guía de reciclaje de Paraná: dónde va cada residuo, por qué separarlo, cómo prepararlo y cómo se recicla.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(30px, 5vw, 44px)' }}>¿Dónde va esto?</h1>
      <p className="muted" style={{ margin: '0 0 24px', maxWidth: 660 }}>Dónde va cada residuo, por qué separarlo, cómo prepararlo y qué pasa después. Los reciclables se entregan en los <Link to="/parana">lugares de entrega de Paraná</Link> y suman puntos.</p>
      <GuiaReciclaje />
    </Marco>
  );
}
