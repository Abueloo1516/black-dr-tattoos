import { useState, useEffect, useMemo, useRef } from 'react';
import { api, horasDe, iso } from './api';
import Admin, { Burbujas } from './admin';
import PanelTatuador from './PanelTatuador';
import './styles.css';

const ESTILOS = [
  ['anime', 'Anime'],
  ['realista', 'Realismo'],
  ['lettering', 'Lettering']
];

const CONTACTO_TATUADOR = {
  telefonoVisible: '618 261 3104',
  whatsappUrl: 'https://wa.me/5216182613104?text=Hola%2C%20quiero%20cotizar%20un%20tatuaje',
  instagramUrl: 'https://www.instagram.com/blackdr._tattoos/'
};

const TRABAJOS_LOCALES = [
  {
    id: 1,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime1.jpg'
  },
  {
    id: 2,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime2.jpg'
  },
  {
    id: 3,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime3.png'
  },
  {
    id: 4,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime4.png'
  },
  {
    id: 5,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime5.png'
  },
  {
    id: 6,
    categoria: 'anime',
    titulo: 'Tatuaje anime a colores',
    imagen_url: '/tatuajes/anime6.png'
  },
  {
    id: 7,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista1.jpg'
  },
  {
    id: 8,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista2.jpg'
  },
  {
    id: 9,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista3.jpg'
  },
  {
    id: 10,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista4.jpg'
  },
  {
    id: 11,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista5.jpg'
  },
  {
    id: 12,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista6.jpg'
  },
  {
    id: 13,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista7.jpg'
  },
  {
    id: 14,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista8.jpg'
  },
  {
    id: 15,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista9.jpg'
  },
  {
    id: 16,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista10.jpg'
  },
  {
    id: 17,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista11.jpg'
  },
  {
    id: 18,
    categoria: 'realista',
    titulo: 'Sombras en negro y gris',
    imagen_url: '/tatuajes/Realista12.jpg'
  },
  {
    id: 19,
    categoria: 'realista',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/Realista13.jpg'
  },
  {
    id: 20,
    categoria: 'realista',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/Realista14.png'
  },
  {
    id: 21,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/leterring1.jpg'
  },
  {
    id: 22,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/lettering2.jpg'
  },
  {
    id: 24,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/lettering3.jpg'
  },
  {
    id: 25,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/lettering4.png'
  },
  {
    id: 26,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/lettering5.png'
  },
  {
    id: 27,
    categoria: 'lettering',
    titulo: 'sombras en negro y gris',
    imagen_url: '/tatuajes/lettering6.png'
  }
];

function Galeria() {
  const [cat, setCat] = useState('todos');
  const [items, setItems] = useState([]);
  const fila = useRef(null);

  useEffect(() => {
    const catLimpia = cat.toLowerCase();
    const localesFiltrados =
      catLimpia === 'todos'
        ? TRABAJOS_LOCALES
        : TRABAJOS_LOCALES.filter(
            (it) => String(it.categoria || '').toLowerCase() === catLimpia
          );

    setItems(localesFiltrados);

    api
      .get('/portafolio', { params: catLimpia === 'todos' ? {} : { categoria: catLimpia } })
      .then((r) => {
        if (Array.isArray(r.data) && r.data.length > 0) {
          const normalizados = r.data.map((d) => ({
            ...d,
            categoria: d.categoria || d.Categoría || '',
            titulo: d.titulo || d.título || ''
          }));
          setItems(normalizados);
        }
      })
      .catch(() => {});

    if (fila.current) fila.current.scrollLeft = 0;
  }, [cat]);

  const mover = (dir) =>
    fila.current.scrollBy({ left: dir * fila.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section id="galeria" className="section">
      <h2 className="section-heading">NUESTRO<span>TRABAJO</span></h2>
      <div className="filter-row">
        {[['todos', 'Todos'], ...ESTILOS].map(([id, label]) => (
          <button
            key={id}
            className={`chip-btn ${cat === id ? 'active' : ''}`}
            onClick={() => setCat(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="section-sub">Aún no hay trabajos en esta categoría.</p>
      ) : (
        <div className="carousel-wrap">
          <button className="arrow left" aria-label="Anterior" onClick={() => mover(-1)}>‹</button>
          <div className="carousel" ref={fila}>
            {items.map((it) => (
              <article key={it.id} className="tattoo-card">
                <img src={it.imagen_url} alt={it.titulo || it.categoria} loading="lazy" />
                <div className="tattoo-meta">
                  <div className="tattoo-cat">{it.categoria}</div>
                  <div className="tattoo-title">{it.titulo || 'Diseño personalizado'}</div>
                </div>
              </article>
            ))}
          </div>
          <button className="arrow right" aria-label="Siguiente" onClick={() => mover(1)}>›</button>
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [admin, setAdmin] = useState(false);
  return (
    <>
      <header className="topbar">
        <img src="/logo.png" alt="Logo Black Dr. Tattoos" width="52" height="52" className="logo" />
        <div>
          <div className="brand-title">BLACK DR.TATTOOS</div>
          <div className="brand-sub">JESÚS SILVA</div>
        </div>
        {!admin && (
          <nav className="nav-links">
            <a href="#galeria">Galería</a>
            <a href="#cotizador">Cotizador</a>
            <a href="#citas">Citas</a>
            <a href="#chat">Chat</a>
            <a href="#horarios">Horarios</a>
          </nav>
        )}
        <button
          className="link-btn"
          style={{ marginLeft: admin ? 'auto' : 0 }}
          onClick={() => setAdmin(!admin)}
        >
          {admin ? 'Ver página' : 'Panel tatuador'}
        </button>
      </header>
      {admin ? <PanelTatuador onVolverPagina={() => setAdmin(false)} /> : <Publica />}
    </>
  );
}

function Publica() {
  const [cot, setCot] = useState({ estilo: 'anime', tamano: 10, minimo: 1000 });
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow">JESÚS SILVA · TATUADOR</p>
          <h1 className="hero-title">
            Tinta con intención.<span>Arte para siempre.</span>
          </h1>
          <p className="hero-desc">
            Tatuajes personalizados en un estudio privado y esterilizado. Elige tu estilo, calcula tu
            presupuesto y acuerda tu fecha directo con el tatuador.
          </p>
          <div className="hero-actions">
            <a href="#citas" className="btn-gold">SOLICITAR CITA</a>
            <a href="#galeria" className="btn-outline">VER TRABAJOS</a>
          </div>
        </div>
      </section>

      <Galeria />
      <Cotizador onEstimado={setCot} />
      <Citas cot={cot} />
      <Chat />

      <section id="horarios" className="section">
        <div className="two-col" style={{ marginTop: 0 }}>
          <div>
            <p className="eyebrow">04 / VISÍTANOS</p>
            <h2 className="section-heading">
              TIEMPO PARA<span>CREAR ALGO</span>
              <span>ÚNICO.</span>
            </h2>
          </div>
          <div className="panel-box horarios">
            <div className="eyebrow" style={{ marginBottom: 4 }}>HORARIOS DE ATENCIÓN</div>
            <div><span>Lunes – Viernes</span><b>11:00 a. m. – 8:00 p. m.</b></div>
            <div><span>Sábado</span><b>11:00 a. m. – 6:00 p. m.</b></div>
            <div><span>Domingo</span><b className="gold">Cerrado</b></div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <strong className="brand-title" style={{ fontSize: 12 }}>BD BLACK DR.</strong>
            <div className="brand-sub">TATTOOS · STUDIO</div>
          </div>
          <div className="footer-center">ARTE · PRECISIÓN · IDENTIDAD</div>
          <div className="footer-links">
            <a
              href={CONTACTO_TATUADOR.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Contacto ({CONTACTO_TATUADOR.telefonoVisible})
            </a>
            <a
              href={CONTACTO_TATUADOR.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

/* ---------- COTIZADOR ---------- */
/* ---------- COTIZADOR ---------- */
function calcularCotizacionDurango({ estilo, tamano, zona, color, detalle }) {
  const cm = Math.max(1, Math.min(100, Number(tamano) || 1));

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
  const factorZona = multZona[zona] || 1.0;
  const factorColor = color === 'color' ? 1.2 : 1.0;
  const factorDetalle = multDetalle[detalle] || 1.0;

  const subtotal = (tarifa.base + cm * tarifa.porCm) * factorZona * factorColor * factorDetalle;

  const minimo = Math.max(450, Math.round((subtotal * 0.92) / 50) * 50);
  const maximo = Math.max(minimo + 150, Math.round((subtotal * 1.12) / 50) * 50);

  return { minimo, maximo };
}

function Cotizador({ onEstimado }) {
  const [f, setF] = useState({ estilo: 'anime', tamano: 10, zona: 'brazo', color: 'byn', detalle: 'medio' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const precio = useMemo(() => calcularCotizacionDurango(f), [f]);

  useEffect(() => {
    onEstimado({ estilo: f.estilo, tamano: Number(f.tamano) || 10, minimo: precio.minimo });
  }, [f.estilo, f.tamano, precio.minimo]);

  const Sel = ({ k, label, opts }) => (
    <div className="field-group">
      <label>{label}</label>
      <select value={f[k]} onChange={set(k)}>
        {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </div>
  );

  return (
    <section id="cotizador" className="section">
      <h2 className="section-heading">¿CUÁNTO<span>CUESTA?</span></h2>
      <div className="two-col">
        <div className="panel-box">
          <Sel k="estilo" label="ESTILO" opts={ESTILOS} />
          <div className="field-group">
            <label>TAMAÑO (CM, LADO MÁS LARGO)</label>
            <input type="number" min="1" max="100" value={f.tamano} onChange={set('tamano')} />
          </div>
          <Sel
            k="zona"
            label="ZONA DEL CUERPO"
            opts={[
              ['brazo', 'Brazo / antebrazo'],
              ['pierna', 'Pierna'],
              ['costillas', 'Costillas'],
              ['cuello', 'Cuello']
            ]}
          />
          <Sel k="color" label="COLOR" opts={[['byn', 'Negro y gris'], ['color', 'A color']]} />
          <Sel k="detalle" label="DETALLE" opts={[['bajo', 'Bajo'], ['medio', 'Medio'], ['alto', 'Alto']]} />
        </div>
        <div className="panel-box" aria-live="polite">
          <div className="price-label">PRECIO ESTIMADO</div>
          <div className="price-range">
            ${precio.minimo.toLocaleString('es-MX')} – ${precio.maximo.toLocaleString('es-MX')} MXN
          </div>
          <p className="price-note">Estimación sin compromiso. Tatuaje mínimo: $450 MXN.</p>
          <a href="#citas" className="btn-gold">PEDIR CITA</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- CITAS ---------- */
function Citas({ cot }) {
  const [ocupadas, setOcupadas] = useState([]);
  const [dia, setDia] = useState('');
  const [hora, setHora] = useState('');
  const [f, setF] = useState({ nombre: '', contacto: '', estilo: 'anime', notas: '' });
  const [msg, setMsg] = useState('');

  const cargar = () =>
    api.get('/citas/ocupadas').then((r) => setOcupadas(r.data)).catch(() => {});
  useEffect(() => { cargar(); }, []);
  useEffect(() => { setF((p) => ({ ...p, estilo: cot.estilo })); }, [cot.estilo]);

  const dias = useMemo(() => {
    const a = [];
    for (let i = 1; a.length < 21; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (d.getDay()) a.push(d);
    }
    return a;
  }, []);

  const libre = (fecha, h) =>
    !ocupadas.some((o) => String(o.fecha).startsWith(fecha) && String(o.hora_inicio).slice(0, 5) === h);
  const horas = dia ? horasDe(new Date(`${dia}T12:00:00`)) : [];

  const enviar = async (e) => {
    e.preventDefault();
    if (!dia || !hora) return setMsg('Elige un día y una hora.');
    if (!f.nombre.trim() || !f.contacto.trim()) return setMsg('Escribe tu nombre y un correo o teléfono.');
    try {
      const contactoLimpio = f.contacto.trim().toLowerCase();
      await api.post('/citas', {
        fecha: dia,
        hora_inicio: hora,
        estilo: f.estilo,
        tamano_cm: cot.tamano,
        cotizacion_estimada: cot.minimo,
        nombre: f.nombre,
        contacto: f.contacto,
        notas: f.notas,
        estado: 'pendiente'
      });
      localStorage.setItem('clienteChatContacto', contactoLimpio);
      window.dispatchEvent(new Event('contacto-chat-actualizado'));
      setMsg('Solicitud enviada. Se abrió el chat para que el tatuador pueda escribirte.');
      setDia('');
      setHora('');
      setF({ ...f, nombre: '', contacto: '', notas: '' });
      cargar();
      document.getElementById('chat')?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      setMsg('No se pudo enviar la solicitud. Verifica que el servidor esté encendido.');
    }
  };

  return (
    <section id="citas" className="section">
      <p className="eyebrow">03 / EMPIEZA TU PROYECTO</p>
      <h2 className="section-heading">HABLEMOS DE<span>TU PRÓXIMO TATUAJE.</span></h2>
      <div className="two-col">
        <div>
          <div className="field-group">
            <label>DÍA</label>
            <div className="days-grid">
              {dias.map((d) => {
                const k = iso(d);
                const lleno = horasDe(d).every((h) => !libre(k, h));
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={lleno}
                    className={`day-btn ${dia === k ? 'selected' : ''}`}
                    onClick={() => { setDia(k); setHora(''); }}
                  >
                    {d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="field-group">
            <label>HORA</label>
            {!dia ? <p className="price-note">Primero elige un día.</p> : (
              <div className="days-grid">
                {horas.map((h) => (
                  <button
                    key={h}
                    type="button"
                    disabled={!libre(dia, h)}
                    className={`day-btn ${hora === h ? 'selected' : ''}`}
                    onClick={() => setHora(h)}
                  >
                    {h}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={enviar} className="panel-box">
          <h3 className="brand-title">SOLICITUD DE INFORMACIÓN</h3>
          <div className="field-group">
            <label>NOMBRE</label>
            <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Tu nombre" />
          </div>
          <div className="field-group">
            <label>CORREO O TELÉFONO</label>
            <input value={f.contacto} onChange={(e) => setF({ ...f, contacto: e.target.value })} placeholder="tu@correo.com" />
          </div>
          <div className="field-group">
            <label>ESTILO DE TATUAJE</label>
            <select value={f.estilo} onChange={(e) => setF({ ...f, estilo: e.target.value })}>
              {ESTILOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label>CUÉNTANOS TU IDEA</label>
            <textarea
              rows={4}
              value={f.notas}
              onChange={(e) => setF({ ...f, notas: e.target.value })}
              placeholder="Tamaño aproximado, zona del cuerpo, referencias, etc."
            />
          </div>
          <button type="submit" className="btn-gold full">ENVIAR SOLICITUD</button>
          {msg && <p className="status-msg" role="status">{msg}</p>}
        </form>
      </div>
    </section>
  );
}

/* ---------- CHAT CON EL TATUADOR ---------- */
function Chat() {
  const [identificador, setIdentificador] = useState(
    () => localStorage.getItem('clienteChatContacto') || ''
  );
  const [inputCorreo, setInputCorreo] = useState('');
  const [inputTelefono, setInputTelefono] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [txt, setTxt] = useState('');
  const [estadoEnvio, setEstadoEnvio] = useState('');

  useEffect(() => {
    const sincronizarContacto = () => {
      const actual = localStorage.getItem('clienteChatContacto') || '';
      setIdentificador(actual);
    };
    window.addEventListener('contacto-chat-actualizado', sincronizarContacto);
    window.addEventListener('storage', sincronizarContacto);
    return () => {
      window.removeEventListener('contacto-chat-actualizado', sincronizarContacto);
      window.removeEventListener('storage', sincronizarContacto);
    };
  }, []);

  const cargar = () => {
    if (!identificador) return;
    api
      .get('/mensajes', { params: { cliente: identificador } })
      .then((r) => {
        if (Array.isArray(r.data)) setMsgs(r.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!identificador) return;
    cargar();
    const t = setInterval(cargar, 4000);
    return () => clearInterval(t);
  }, [identificador]);

  const registrarContacto = (e) => {
    e.preventDefault();
    const correoLimpio = inputCorreo.trim().toLowerCase();
    const telefonoLimpio = inputTelefono.trim();

    if (!correoLimpio || !correoLimpio.includes('@')) {
      setEstadoEnvio('Escribe un correo electrónico válido.');
      return;
    }

    const contactoFinal = telefonoLimpio
      ? `${correoLimpio} · Tel: ${telefonoLimpio}`
      : correoLimpio;

    localStorage.setItem('clienteChatContacto', contactoFinal);
    setIdentificador(contactoFinal);
    setEstadoEnvio('');
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!txt.trim() || !identificador) return;
    setEstadoEnvio('');
    try {
      await api.post('/mensajes', {
        cliente: identificador,
        de: 'cliente',
        texto: txt.trim()
      });
      setTxt('');
      setEstadoEnvio('Mensaje enviado.');
      cargar();
    } catch {
      setEstadoEnvio('No se pudo enviar el mensaje. Revisa el servidor o la tabla mensajes.');
    }
  };

  return (
    <section id="chat" className="section">
      <h2 className="section-heading">HABLA CON EL<span>TATUADOR</span></h2>

      {!identificador ? (
        <form className="panel-box" onSubmit={registrarContacto}>
          <h3 className="brand-title">REGÍSTRATE PARA CHATEAR</h3>
          <p className="price-note">
            Tu correo es obligatorio; tu número de teléfono es opcional.
          </p>

          <div className="field-group" style={{ marginTop: 12 }}>
            <label>CORREO ELECTRÓNICO (OBLIGATORIO)</label>
            <input
              type="email"
              value={inputCorreo}
              onChange={(e) => setInputCorreo(e.target.value)}
              placeholder="tu@correo.com"
              aria-label="Correo electrónico"
            />
          </div>

          <div className="field-group">
            <label>TELÉFONO (OPCIONAL)</label>
            <input
              type="tel"
              value={inputTelefono}
              onChange={(e) => setInputTelefono(e.target.value)}
              placeholder="Ej. 618 123 4567 (opcional)"
              aria-label="Teléfono opcional"
            />
          </div>

          <button type="submit" className="btn-gold">CONTINUAR</button>
          {estadoEnvio && <p className="status-msg" role="status">{estadoEnvio}</p>}
        </form>
      ) : (
        <form className="panel-box chat" onSubmit={enviar}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
            <span className="price-note">Chateando como: <b>{identificador}</b></span>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                localStorage.removeItem('clienteChatContacto');
                setIdentificador('');
                setInputCorreo('');
                setInputTelefono('');
                setMsgs([]);
              }}
            >
              Cambiar datos
            </button>
          </div>

          <Burbujas msgs={msgs} yo="cliente" vacio="Escribe tu primer mensaje: precio, disponibilidad o tu idea." />

          <div className="row">
            <input
              value={txt}
              onChange={(e) => setTxt(e.target.value)}
              placeholder="Escribe tu mensaje"
              aria-label="Mensaje"
            />
            <button className="btn-gold">ENVIAR</button>
          </div>
          {estadoEnvio && <p className="status-msg" role="status">{estadoEnvio}</p>}
        </form>
      )}
    </section>
  );
}