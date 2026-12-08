import { useState, useEffect } from 'react';
import { api } from './api';

export function Burbujas({ msgs = [], yo = 'cliente', vacio = 'Sin mensajes aún.' }) {
  if (!msgs.length) {
    return <p className="price-note">{vacio}</p>;
  }

  return (
    <div className="chat-mensajes">
      {msgs.map((m, i) => {
        const esMio = m.de === yo;
        return (
          <div key={m.id || i} className={`burbuja ${esMio ? 'mia' : 'otra'}`}>
            <span>{m.texto}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function Admin({ salir }) {
  const [citas, setCitas] = useState([]);

  useEffect(() => {
    api.get('/citas/ocupadas').then((r) => setCitas(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  return (
    <section className="section">
      <p className="eyebrow">PANEL DEL TATUADOR</p>
      <h2 className="section-heading">
        AGENDA Y<span>CONTROL</span>
      </h2>
      <div className="panel-box" style={{ marginTop: 24 }}>
        <p className="price-note">
          Fechas y horarios registrados como ocupados/bloqueados: <strong>{citas.length}</strong>
        </p>
        <button type="button" className="btn-outline" onClick={salir}>
          VOLVER A LA PÁGINA
        </button>
      </div>
    </section>
  );
}