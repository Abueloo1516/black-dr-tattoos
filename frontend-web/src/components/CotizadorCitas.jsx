import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const HORARIOS = ['10:00', '12:00', '15:00', '17:00'];

// Cálculo local con tarifas ajustadas a Durango, Dgo. (MXN)
function calcularCotizacionDurango({ estilo, tamano_cm, zona_cuerpo, a_color, detalle }) {
  const cm = Math.max(1, Math.min(100, Number(tamano_cm) || 1));

  // Tarifa base y costo por cm según estilo (precios accesibles en Durango)
  const tarifasEstilo = {
    lettering: { base: 300, porCm: 45 },
    anime: { base: 400, porCm: 65 },
    realista: { base: 500, porCm: 85 }
  };

  const multZona = {
    brazo: 1.0,
    pierna: 1.05,
    costillas: 1.15,
    cuello: 1.2
  };

  const multDetalle = {
    bajo: 0.9,
    medio: 1.0,
    alto: 1.18
  };

  const tarifa = tarifasEstilo[estilo] || tarifasEstilo.anime;
  const factorZona = multZona[zona_cuerpo] || 1.0;
  const factorColor = a_color ? 1.2 : 1.0;
  const factorDetalle = multDetalle[detalle] || 1.0;

  const subtotal = (tarifa.base + cm * tarifa.porCm) * factorZona * factorColor * factorDetalle;

  // Redondear a múltiplos de $50 MXN con mínimo de $450 MXN
  const minimo = Math.max(450, Math.round((subtotal * 0.92) / 50) * 50);
  const maximo = Math.max(minimo + 150, Math.round((subtotal * 1.12) / 50) * 50);

  return { minimo, maximo, moneda: 'MXN' };
}

export default function CotizadorCitas() {
  // Portafolio
  const [categoria, setCategoria] = useState('todos');
  const [tatuajes, setTatuajes] = useState([]);

  // Cotizador
  const [estilo, setEstilo] = useState('anime');
  const [tamano, setTamano] = useState(10);
  const [zonaCuerpo, setZonaCuerpo] = useState('brazo');
  const [colorModo, setColorModo] = useState('byn'); // 'byn' | 'color'
  const [detalle, setDetalle] = useState('medio'); // 'bajo' | 'medio' | 'alto'

  // Cotización calculada al instante (sin depender de localhost)
  const cotizacion = useMemo(
    () =>
      calcularCotizacionDurango({
        estilo,
        tamano_cm: tamano,
        zona_cuerpo: zonaCuerpo,
        a_color: colorModo === 'color',
        detalle
      }),
    [estilo, tamano, zonaCuerpo, colorModo, detalle]
  );

  // Citas y disponibilidad
  const [fechasOcupadas, setFechasOcupadas] = useState([]);
  const [fechaSeleccionada, setFechaSeleccionada] = useState('');
  const [horaInicio, setHoraInicio] = useState('12:00');
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [notas, setNotas] = useState('');
  const [mensajeCita, setMensajeCita] = useState('');

  // Próximos 24 días para selección rápida tipo rejilla
  const proximosDias = useMemo(() => {
    const dias = [];
    const base = new Date();
    for (let i = 1; i <= 24; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const etiqueta = d
        .toLocaleDateString('es-MX', {
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        })
        .replace('.', '');
      dias.push({ iso, etiqueta });
    }
    return dias;
  }, []);

  useEffect(() => {
    const params = categoria === 'todos' ? {} : { categoria };
    axios
      .get(`${API_URL}/portafolio`, { params })
      .then((res) => setTatuajes(Array.isArray(res.data) ? res.data : []))
      .catch(() => setTatuajes([]));
  }, [categoria]);

  useEffect(() => {
    axios
      .get(`${API_URL}/citas/ocupadas`)
      .then((res) => setFechasOcupadas(Array.isArray(res.data) ? res.data : []))
      .catch(() => setFechasOcupadas([]));
  }, []);

  const diaEstaOcupado = (isoDate) =>
    fechasOcupadas.some((c) => c.fecha && String(c.fecha).startsWith(isoDate));

  const enviarSolicitudCita = async (e) => {
    e.preventDefault();
    if (!fechaSeleccionada) {
      setMensajeCita('Selecciona primero un día disponible.');
      return;
    }

    const notasCompletas = [
      nombre ? `Cliente: ${nombre}` : '',
      contacto ? `Contacto: ${contacto}` : '',
      notas
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      await axios.post(`${API_URL}/citas`, {
        cliente_id: null,
        fecha: fechaSeleccionada,
        hora_inicio: horaInicio,
        estilo,
        tamano_cm: Number(tamano) || 10,
        cotizacion_estimada: cotizacion.minimo,
        notas: notasCompletas,
        estado: 'pendiente'
      });
      setMensajeCita('Solicitud enviada. Queda pendiente hasta que el tatuador la confirme.');
      setNombre('');
      setContacto('');
      setNotas('');
    } catch {
      setMensajeCita('No se pudo enviar la solicitud. Verifica que el backend esté encendido.');
    }
  };

  return (
    <div>
      {/* BARRA SUPERIOR */}
      <header className="topbar">
        <div>
          <div className="brand-title">BLACK DR. TATTOOS</div>
          <div className="brand-sub">JESÚS SILVA · DURANGO, DGO.</div>
        </div>
        <nav className="nav-links">
          <a href="#galeria">GALERÍA</a>
          <a href="#cotizador">COTIZADOR</a>
          <a href="#citas">CITAS</a>
          <a href="#citas">HORARIOS</a>
        </nav>
      </header>

      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">JESÚS SILVA · TATUADOR EN DURANGO</p>
          <h1 className="hero-title">
            Tinta con intención.
            <br />
            <span>Arte para siempre.</span>
          </h1>
          <p className="hero-desc">
            Tatuajes personalizados en un estudio privado y esterilizado. Elige tu estilo, calcula
            tu presupuesto y acuerda tu fecha directo con el tatuador.
          </p>
          <div className="hero-actions">
            <a href="#citas" className="btn-gold">
              SOLICITAR CITA
            </a>
            <a href="#galeria" className="btn-outline">
              VER TRABAJOS
            </a>
          </div>
        </div>

        <div className="perks-bar">
          <div className="perk-item">
            <strong>DISEÑOS A MEDIDA</strong>
            <small>Hechos para ti</small>
          </div>
          <div className="perk-item">
            <strong>HIGIENE PRIMERO</strong>
            <small>Material estéril</small>
          </div>
          <div className="perk-item">
            <strong>TODOS LOS ESTILOS</strong>
            <small>Anime, realismo y lettering</small>
          </div>
          <div className="perk-item">
            <strong>ESTUDIO PRIVADO</strong>
            <small>Solo con cita</small>
          </div>
        </div>
      </section>

      {/* PORTAFOLIO */}
      <section id="galeria" className="section">
        <h2 className="section-heading">
          NUESTRO
          <br />
          <span>TRABAJO</span>
        </h2>
        <p className="section-sub">
          Filtra por estilo. Los precios son orientativos; el precio final depende del diseño y el
          tiempo.
        </p>

        <div className="filter-row">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'anime', label: 'Anime' },
            { id: 'realista', label: 'Realismo' },
            { id: 'lettering', label: 'Lettering' }
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`chip-btn ${categoria === cat.id ? 'active' : ''}`}
              onClick={() => setCategoria(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {tatuajes.length === 0 ? (
          <p className="section-sub">
            Aún no hay trabajos en esta categoría. Agrega registros en la tabla{' '}
            <code>portafolio</code> de Supabase para mostrarlos aquí.
          </p>
        ) : (
          <div className="portfolio-grid">
            {tatuajes.map((item) => (
              <article key={item.id} className="tattoo-card">
                <img src={item.imagen_url} alt={item.titulo || item.categoria} />
                <div className="tattoo-meta">
                  <div className="tattoo-cat">{item.categoria}</div>
                  <div className="tattoo-title">{item.titulo || 'Diseño personalizado'}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* COTIZADOR */}
      <section id="cotizador" className="section">
        <h2 className="section-heading">
          ¿CUÁNTO
          <br />
          <span>CUESTA?</span>
        </h2>
        <p className="section-sub">
          Un rango aproximado en pesos mexicanos (tarifas Durango, Dgo.). El tatuador confirma el
          precio final al ver tu idea.
        </p>

        <div className="two-col">
          <div className="panel-box">
            <div className="field-group">
              <label>ESTILO</label>
              <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
                <option value="anime">Anime</option>
                <option value="realista">Realismo</option>
                <option value="lettering">Lettering</option>
              </select>
            </div>

            <div className="field-group">
              <label>TAMAÑO (CM, LADO MÁS LARGO)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={tamano}
                onChange={(e) => setTamano(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label>ZONA DEL CUERPO</label>
              <select value={zonaCuerpo} onChange={(e) => setZonaCuerpo(e.target.value)}>
                <option value="brazo">Brazo / antebrazo</option>
                <option value="pierna">Pierna</option>
                <option value="costillas">Costillas</option>
                <option value="cuello">Cuello</option>
              </select>
            </div>

            <div className="field-group">
              <label>COLOR</label>
              <select value={colorModo} onChange={(e) => setColorModo(e.target.value)}>
                <option value="byn">Negro y gris</option>
                <option value="color">A color</option>
              </select>
            </div>

            <div className="field-group">
              <label>DETALLE</label>
              <select value={detalle} onChange={(e) => setDetalle(e.target.value)}>
                <option value="bajo">Bajo</option>
                <option value="medio">Medio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
          </div>

          <div className="price-box">
            <div className="price-label">PRECIO ESTIMADO</div>
            <div className="price-range">
              ${cotizacion.minimo.toLocaleString('es-MX')} – $
              {cotizacion.maximo.toLocaleString('es-MX')} {cotizacion.moneda}
            </div>
            <p className="price-note">
              Estimación sin compromiso. Tatuaje mínimo: $450 MXN.
            </p>
            <a href="#citas" className="btn-gold">
              PEDIR CITA
            </a>
          </div>
        </div>
      </section>

      {/* CITAS Y DISPONIBILIDAD */}
      <section id="citas" className="section">
        <p className="eyebrow">03 / EMPIEZA TU PROYECTO</p>
        <h2 className="section-heading">
          HABLEMOS DE
          <br />
          <span>TU PRÓXIMO</span>
          <br />
          TATUAJE.
        </h2>
        <p className="section-sub">
          Elige un día y una hora libres y cuéntanos tu idea. La cita queda pendiente hasta que el
          tatuador la acepte; luego acuerdan detalles.
        </p>

        <div className="two-col">
          <div>
            <div className="field-group">
              <label>DÍA</label>
              <div className="days-grid">
                {proximosDias.map((dia) => {
                  const ocupado = diaEstaOcupado(dia.iso);
                  const seleccionada = fechaSeleccionada === dia.iso;
                  return (
                    <button
                      key={dia.iso}
                      type="button"
                      disabled={ocupado}
                      onClick={() => setFechaSeleccionada(dia.iso)}
                      className={`day-btn ${seleccionada ? 'selected' : ''}`}
                    >
                      {dia.etiqueta}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-group">
              <label>HORA</label>
              {!fechaSeleccionada ? (
                <p className="price-note">Primero elige un día</p>
              ) : (
                <select value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)}>
                  {HORARIOS.map((h) => (
                    <option key={h} value={h}>
                      {h} hrs
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <form onSubmit={enviarSolicitudCita} className="panel-box">
            <h3 className="brand-title" style={{ marginBottom: 18 }}>
              SOLICITUD DE INFORMACIÓN
            </h3>

            <div className="field-group">
              <label>NOMBRE</label>
              <input
                type="text"
                placeholder="Tu nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label>CORREO O TELÉFONO</label>
              <input
                type="text"
                placeholder="tu@correo.com"
                value={contacto}
                onChange={(e) => setContacto(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label>ESTILO DE TATUAJE</label>
              <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
                <option value="anime">Anime</option>
                <option value="realista">Realismo</option>
                <option value="lettering">Lettering</option>
              </select>
            </div>

            <div className="field-group">
              <label>CUÉNTANOS TU IDEA</label>
              <textarea
                rows={4}
                placeholder="Tamaño aproximado, zona del cuerpo, referencias, etc."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-gold" style={{ width: '100%' }}>
              ENVIAR SOLICITUD
            </button>

            {mensajeCita && <p className="status-msg">{mensajeCita}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}