const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const CLAVE_HOST =
  process.env.PANEL_HOST_PASSWORD ||
  process.env.PANEL_ADMIN_PASSWORD ||
  'admin123';

async function asegurarTablaUsuarios() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios_panel (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(120) NOT NULL,
        pin VARCHAR(50) NOT NULL UNIQUE,
        rol VARCHAR(30) DEFAULT 'tatuador',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await pool.query(`
      ALTER TABLE usuarios_panel
      ADD COLUMN IF NOT EXISTS rol VARCHAR(30) DEFAULT 'tatuador'
    `);
    await pool.query(`
      UPDATE usuarios_panel
      SET rol = 'host'
      WHERE pin = '2623' AND (rol IS NULL OR rol = 'tatuador')
    `);
  } catch (err) {
    console.error('Aviso tabla usuarios_panel:', err.message);
  }
}

asegurarTablaUsuarios();

function armarNotas({ nombre, contacto, notas }) {
  return [
    nombre ? `Cliente: ${nombre}` : null,
    contacto ? `Contacto: ${contacto}` : null,
    notas || null
  ]
    .filter(Boolean)
    .join(' · ');
}

async function obtenerMensajes(cliente) {
  if (cliente) {
    try {
      const filtrados = await pool.query(
        `SELECT * FROM mensajes
         WHERE cliente = $1
         ORDER BY id ASC`,
        [cliente]
      );
      return filtrados.rows;
    } catch {
      // Si la tabla no tiene columna "cliente", devuelve todos
    }
  }
  const result = await pool.query('SELECT * FROM mensajes ORDER BY id ASC');
  return result.rows;
}

async function guardarMensaje({ cliente, de, texto }) {
  try {
    const result = await pool.query(
      'INSERT INTO mensajes (cliente, de, texto) VALUES ($1, $2, $3) RETURNING *',
      [cliente || 'general', de || 'cliente', texto]
    );
    return result.rows[0];
  } catch {
    const fallback = await pool.query(
      'INSERT INTO mensajes (de, texto) VALUES ($1, $2) RETURNING *',
      [de || 'cliente', texto]
    );
    return fallback.rows[0];
  }
}

// --- RUTAS DE USUARIOS DEL PANEL ---

async function listarUsuariosPanel(req, res) {
  try {
    await asegurarTablaUsuarios();
    const result = await pool.query(
      'SELECT id, nombre, rol, created_at FROM usuarios_panel ORDER BY id ASC'
    );
    res.json({ usuarios: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function loginUsuarioPanel(req, res) {
  try {
    const pinIngresado = String(req.body?.pin || '').trim();
    if (!pinIngresado) {
      return res.status(400).json({ error: 'Ingresa tu PIN.' });
    }

    await asegurarTablaUsuarios();
    const result = await pool.query(
      'SELECT id, nombre, rol FROM usuarios_panel WHERE pin = $1 LIMIT 1',
      [pinIngresado]
    );

    if (result.rows.length > 0) {
      const fila = result.rows[0];
      return res.json({
        ok: true,
        usuario: {
          id: fila.id,
          nombre: fila.nombre,
          esHost: fila.rol === 'host' || pinIngresado === '2623'
        }
      });
    }

    return res.status(401).json({ error: 'PIN incorrecto.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function crearUsuarioPanel(req, res) {
  try {
    const nombre = String(req.body?.nombre || '').trim();
    const pinNuevo = String(req.body?.pin || '').trim();
    const claveHost = String(
      req.body?.claveHost || req.body?.claveMaestra || req.body?.password || ''
    ).trim();
    const rolSolicitado = req.body?.rol === 'host' ? 'host' : 'tatuador';

    if (!claveHost || claveHost !== CLAVE_HOST) {
      return res
        .status(403)
        .json({ error: 'Permiso denegado: contraseña de host incorrecta.' });
    }

    if (!nombre || !pinNuevo) {
      return res.status(400).json({ error: 'Nombre y PIN son obligatorios.' });
    }

    if (pinNuevo.length < 4) {
      return res
        .status(400)
        .json({ error: 'El PIN debe tener al menos 4 caracteres.' });
    }

    await asegurarTablaUsuarios();
    const existente = await pool.query(
      'SELECT id FROM usuarios_panel WHERE pin = $1 LIMIT 1',
      [pinNuevo]
    );

    if (existente.rows.length > 0) {
      return res.status(409).json({ error: 'Ese PIN ya está en uso.' });
    }

    const creado = await pool.query(
      'INSERT INTO usuarios_panel (nombre, pin, rol) VALUES ($1, $2, $3) RETURNING id, nombre, rol, created_at',
      [nombre, pinNuevo, rolSolicitado]
    );

    res.status(201).json({
      ok: true,
      usuario: {
        ...creado.rows[0],
        esHost: creado.rows[0].rol === 'host'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function eliminarUsuarioPanel(req, res) {
  try {
    const { id } = req.params;
    const claveHost = String(
      req.body?.claveHost ||
        req.body?.claveMaestra ||
        req.query?.claveHost ||
        req.query?.claveMaestra ||
        ''
    ).trim();

    if (!claveHost || claveHost !== CLAVE_HOST) {
      return res
        .status(403)
        .json({ error: 'Permiso denegado: contraseña de host incorrecta.' });
    }

    const objetivo = await pool.query(
      'SELECT id, nombre, pin FROM usuarios_panel WHERE id = $1 LIMIT 1',
      [id]
    );

    if (objetivo.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    if (objetivo.rows[0].pin === '2623') {
      return res
        .status(400)
        .json({ error: 'No puedes eliminar el usuario host principal.' });
    }

    await pool.query('DELETE FROM usuarios_panel WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

app.get('/api/usuarios-panel', listarUsuariosPanel);
app.get('/usuarios-panel', listarUsuariosPanel);
app.post('/api/usuarios-panel/login', loginUsuarioPanel);
app.post('/usuarios-panel/login', loginUsuarioPanel);
app.post('/api/usuarios-panel', crearUsuarioPanel);
app.post('/usuarios-panel', crearUsuarioPanel);
app.delete('/api/usuarios-panel/:id', eliminarUsuarioPanel);
app.delete('/usuarios-panel/:id', eliminarUsuarioPanel);

// 1. Obtener portafolio
app.get('/api/portafolio', async (req, res) => {
  try {
    const { categoria } = req.query;
    const query = categoria
      ? 'SELECT * FROM portafolio WHERE categoria = $1 ORDER BY creado_en DESC'
      : 'SELECT * FROM portafolio ORDER BY creado_en DESC';
    const values = categoria ? [categoria] : [];
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Cotizador automático
app.post('/api/cotizar', (req, res) => {
  const { estilo, tamano_cm, zona_cuerpo, a_color } = req.body;
  const tarifas = { anime: 120, realista: 180, lettering: 90 };
  let base = (tarifas[estilo] || 100) * tamano_cm;

  if (a_color) base *= 1.25;
  if (zona_cuerpo === 'costillas' || zona_cuerpo === 'cuello') base *= 1.15;

  res.json({
    minimo: Math.round(base * 0.9),
    maximo: Math.round(base * 1.15),
    moneda: 'MXN'
  });
});

// 3. Consultar fechas/horarios ocupados para el calendario
app.get('/api/citas/ocupadas', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT fecha, hora_inicio, estado FROM citas WHERE estado IN ('confirmada', 'agendada', 'bloqueada')"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3b. Obtener todas las citas / solicitudes
app.get('/api/citas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM citas ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Agendar una cita nueva o bloquear fecha
app.post('/api/citas', async (req, res) => {
  try {
    const {
      cliente_id,
      nombre,
      contacto,
      fecha,
      hora_inicio,
      estilo,
      tamano_cm,
      cotizacion_estimada,
      notas,
      estado
    } = req.body;

    const notasFinales = armarNotas({ nombre, contacto, notas });

    const result = await pool.query(
      `INSERT INTO citas (cliente_id, fecha, hora_inicio, estilo, tamano_cm, cotizacion_estimada, notas, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        cliente_id || null,
        fecha,
        hora_inicio,
        estilo || null,
        tamano_cm || null,
        cotizacion_estimada || null,
        notasFinales || null,
        estado || 'pendiente'
      ]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4b. Actualizar estado de una cita
app.patch('/api/citas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const result = await pool.query(
      'UPDATE citas SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id]
    );
    res.json(result.rows[0] || { ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4c. Eliminar una cita / solicitud
app.delete('/api/citas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM citas WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }
    res.json({ ok: true, eliminada: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Obtener mensajes
app.get('/api/mensajes', async (req, res) => {
  try {
    const rows = await obtenerMensajes(req.query.cliente);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Enviar mensaje en el chat
app.post('/api/mensajes', async (req, res) => {
  try {
    const creado = await guardarMensaje(req.body);
    res.json(creado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Borrar un mensaje por ID
app.delete('/api/mensajes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM mensajes WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Mensaje no encontrado' });
    }
    res.json({ ok: true, eliminado: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Borrar todo el chat de un cliente
app.delete('/api/mensajes/cliente/:cliente', async (req, res) => {
  try {
    const cliente = decodeURIComponent(req.params.cliente || '').trim();
    if (!cliente) {
      return res.status(400).json({ error: 'Cliente requerido' });
    }
    const result = await pool.query(
      'DELETE FROM mensajes WHERE cliente = $1 RETURNING *',
      [cliente]
    );
    res.json({ ok: true, borrados: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Rutas sin /api por compatibilidad
app.get('/portafolio', async (req, res) => {
  try {
    const { categoria } = req.query;
    const query = categoria
      ? 'SELECT * FROM portafolio WHERE categoria = $1 ORDER BY creado_en DESC'
      : 'SELECT * FROM portafolio ORDER BY creado_en DESC';
    const values = categoria ? [categoria] : [];
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/cotizar', (req, res) => {
  const { estilo, tamano_cm, zona_cuerpo, a_color } = req.body;
  const tarifas = { anime: 120, realista: 180, lettering: 90 };
  let base = (tarifas[estilo] || 100) * tamano_cm;

  if (a_color) base *= 1.25;
  if (zona_cuerpo === 'costillas' || zona_cuerpo === 'cuello') base *= 1.15;

  res.json({
    minimo: Math.round(base * 0.9),
    maximo: Math.round(base * 1.15),
    moneda: 'MXN'
  });
});

app.get('/citas/ocupadas', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT fecha, hora_inicio, estado FROM citas WHERE estado IN ('confirmada', 'agendada', 'bloqueada')"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/citas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM citas ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/citas', async (req, res) => {
  try {
    const {
      cliente_id,
      nombre,
      contacto,
      fecha,
      hora_inicio,
      estilo,
      tamano_cm,
      cotizacion_estimada,
      notas,
      estado
    } = req.body;

    const notasFinales = armarNotas({ nombre, contacto, notas });

    const result = await pool.query(
      `INSERT INTO citas (cliente_id, fecha, hora_inicio, estilo, tamano_cm, cotizacion_estimada, notas, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        cliente_id || null,
        fecha,
        hora_inicio,
        estilo || null,
        tamano_cm || null,
        cotizacion_estimada || null,
        notasFinales || null,
        estado || 'pendiente'
      ]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/citas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const result = await pool.query(
      'UPDATE citas SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id]
    );
    res.json(result.rows[0] || { ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/citas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM citas WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }
    res.json({ ok: true, eliminada: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/mensajes', async (req, res) => {
  try {
    const rows = await obtenerMensajes(req.query.cliente);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/mensajes', async (req, res) => {
  try {
    const creado = await guardarMensaje(req.body);
    res.json(creado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/mensajes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM mensajes WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Mensaje no encontrado' });
    }
    res.json({ ok: true, eliminado: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/mensajes/cliente/:cliente', async (req, res) => {
  try {
    const cliente = decodeURIComponent(req.params.cliente || '').trim();
    if (!cliente) {
      return res.status(400).json({ error: 'Cliente requerido' });
    }
    const result = await pool.query(
      'DELETE FROM mensajes WHERE cliente = $1 RETURNING *',
      [cliente]
    );
    res.json({ ok: true, borrados: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 4000, () => {
  console.log('Servidor corriendo en puerto', process.env.PORT || 4000);
});