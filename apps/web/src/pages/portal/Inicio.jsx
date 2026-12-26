import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtKg, getUser } from '../../api.js';
import { useLoad, ErrorMsg } from '../../ui.jsx';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const ANIOS = Array.from({ length: 4 }, (_, i) => new Date().getFullYear() - i);

function Barras({ filas, label, extra }) {
  const max = Math.max(1, ...filas.map((f) => f.kg));
  return (
    <div className="bars">
      {filas.map((f) => (
        <div className="bar-row" key={f[label]}>
          <span className="bar-label" title={f[label]}>
            {f.hex && <span className="dot" style={{ background: f.hex }} aria-hidden="true" />} {f[label]}
          </span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(f.kg / max) * 100}%` }} /></span>
          <span className="bar-value">{fmtKg(f.kg)}{extra?.(f)}</span>
        </div>
      ))}
      {!filas.length && <p className="muted">Sin datos en el año.</p>}
    </div>
  );
}

/** Municipio sin ninguna cooperativa vinculada: qué hacer para que el tablero tenga datos. */
function SinDatos({ codigo }) {
  const [copiado, setCopiado] = useState(false);
  const visible = codigo?.replace(/(.{5})(?=.)/g, '$1-');
  return (
    <section className="card stack">
      <h3>Conectá tu tablero</h3>
      <p>Los datos salen de los retiros y pesajes que registra la cooperativa o planta que gestiona tus residuos. Para verlos acá:</p>
      <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
        <li>Pasale este código a tu cooperativa.</li>
        <li>La cooperativa lo carga en Clientes, en la ficha de tu municipio, con la opción de acceso al portal.</li>
        <li>El tablero se completa con los datos que ya tenga registrados.</li>
      </ol>
      {codigo ? (
        <div className="row">
          <strong className="secreto" aria-label="Código de vinculación">{visible}</strong>
          <button type="button" onClick={() => navigator.clipboard?.writeText(visible).then(() => setCopiado(true)).catch(() => {})}>
            {copiado ? 'Código copiado' : 'Copiar código'}
          </button>
        </div>
      ) : (
        <p className="muted small">Pedile el código a quien administra la cuenta de tu municipio.</p>
      )}
      <p className="muted small">Compartilo solo con la cooperativa que te presta el servicio.</p>
    </section>
  );
}

export default function PortalInicio() {
  const [anio, setAnio] = useState(ANIOS[0]);
  const { data, error } = useLoad(`/v1/portal/resumen?anio=${anio}`);
  const org = useLoad('/v1/portal/organizacion');
  const esMunicipio = getUser()?.organizacion?.tipo === 'municipio';
  const sinServicio = esMunicipio && org.data?.servicios?.length === 0;
  const t = org.data && !sinServicio ? data?.totales : null;
  const maxMes = Math.max(1, ...(data?.porMes ?? []).map((m) => m.kg));

  return (
    <>
      <div className="view-head">
        <div>
          <h2>{esMunicipio ? 'Tablero de sustentabilidad' : 'Impacto de la gestión de residuos'}</h2>
          <p className="muted">
            {org.data?.cooperativas?.length ? `Servicio prestado por ${org.data.cooperativas.join(' y ')}` : ''}
          </p>
        </div>
        <select aria-label="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
          {ANIOS.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      <ErrorMsg error={error || org.error} />
      {sinServicio && <SinDatos codigo={org.data.codigoVinculacion} />}
      {t && (
        <>
          <div className="kpis">
            <div className="kpi"><span>Material retirado</span><strong>{fmtKg(t.kg)}</strong></div>
            <div className="kpi"><span>Retiros</span><strong>{t.retiros}</strong></div>
            <div className="kpi green"><span>Valorizable</span><strong>{t.tasaValorizacion == null ? '—' : `${t.tasaValorizacion.toLocaleString('es-AR')} %`}</strong></div>
            <div className="kpi green"><span>CO₂ evitado (estimado)</span><strong>{fmtKg(t.co2EvitadoKg)}</strong></div>
            <div className="kpi"><span>Certificados emitidos</span><strong>{t.certificados}</strong></div>
            {data.separacion?.ingresadoKg > 0 && (
              <div className={`kpi ${data.separacion.tasaCorrecta < 90 ? 'alert' : 'green'}`} title="Parte de lo entregado que se pudo aprovechar, sin ir a disposición final">
                <span>Separación correcta</span>
                <strong>{data.separacion.tasaCorrecta.toLocaleString('es-AR')} %</strong>
                {data.separacion.rechazadoKg > 0 && <span className="small">{fmtKg(data.separacion.rechazadoKg)} descartados{data.separacion.causas.humedad ? ' (humedad)' : ''}</span>}
              </div>
            )}
          </div>

          {data.recomendaciones?.length > 0 && (
            <section className="card stack">
              <h3>Recomendaciones</h3>
              <p className="muted small">Surgen de tus propios datos del año: qué se observó y qué conviene hacer.</p>
              <div className="recos">
                {data.recomendaciones.map((r) => (
                  <div key={r.titulo} className={`reco ${r.prioridad}`}>
                    <strong>{r.titulo}</strong>
                    <p className="small">{r.detalle}</p>
                    {r.norma && <p className="muted small">{r.norma}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {esMunicipio && data.inclusion && (
            <section className="card">
              <h3>Ingresos a las plantas de las cooperativas</h3>
              <p className="muted small">Lo que llegó por recolección municipal y por recuperadores urbanos (inclusión de recuperadores, Ordenanza 9233, arts. 34 y 35).</p>
              <div className="kpis">
                <div className="kpi"><span>Recolección municipal</span><strong>{fmtKg(data.inclusion.recoleccionMunicipalKg)}</strong></div>
                <div className="kpi green"><span>Recuperadores urbanos</span><strong>{fmtKg(data.inclusion.recuperadoresKg)}</strong></div>
                <div className="kpi"><span>Entrega voluntaria</span><strong>{fmtKg(data.inclusion.entregaVoluntariaKg)}</strong></div>
              </div>
            </section>
          )}

          <section className="card">
            <h3>Kilos retirados por mes</h3>
            <div className="columnas" role="img" aria-label="Gráfico de kilos por mes">
              {data.porMes.map((m) => (
                <div key={m.mes} className="columna">
                  <span className="columna-valor">{m.kg ? Math.round(m.kg).toLocaleString('es-AR') : ''}</span>
                  <span className="columna-barra" style={{ height: `calc((100% - 44px) * ${m.kg / maxMes})` }} />
                  <span className="columna-label">{MESES[m.mes - 1]}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid2">
            <section className="card">
              <h3>Por fracción</h3>
              <p className="muted small">Código de colores del Decreto 779/2022.</p>
              <Barras filas={data.porFraccion} label="nombre" />
            </section>
            <section className="card">
              <h3>Por material</h3>
              <Barras filas={data.porMaterial} label="material" />
            </section>
          </div>
          {esMunicipio && data.porSede.length > 0 && (
            <section className="card">
              <h3>Por sede</h3>
              <Barras filas={data.porSede} label="sede" extra={(s) => <span className="muted small"> · {s.retiros} ret.</span>} />
            </section>
          )}
          <p className="muted small">
            Para presentar en reportes de sustentabilidad, descargá el <Link to="/portal/informe">informe anual en PDF</Link>.
          </p>
        </>
      )}
    </>
  );
}
