import React, { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const API_URL =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) ||
  "http://localhost:4000";

const CLAVE_HOST_DEFAULT =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    (import.meta.env.VITE_PANEL_HOST_PASSWORD || import.meta.env.VITE_PANEL_ADMIN_PASSWORD)) ||
  "admin123";

const HORAS = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
const DIAS_CORTO = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function inicioDeSemana(fechaBase) {
  const d = new Date(fechaBase);
  d.setHours(0, 0, 0, 0);
  const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + diff);
  return d;
}

function formatoISO(fecha) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const day = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function extraerLista(data, claves = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const k of [...claves, "data", "rows", "items"]) {
    if (Array.isArray(data[k])) return data[k];
  }
  return [];
}

function obtenerContactoCita(cita) {
  if (!cita) return "";
  const directo = String(cita.contacto || cita.correo || cita.email || "").trim();
  if (directo) return directo.toLowerCase();

  const textoNotas = String(cita.notas || cita.nota || "");
  const match = textoNotas.match(/Contacto:\s*([^·]+)/i);
  if (match && match[1]) {
    return match[1].trim().toLowerCase();
  }
  return cita.id ? `cita-${cita.id}` : "";
}

async function fetchConRespaldo(rutas, opciones) {
  for (const ruta of rutas) {
    try {
      const res = await fetch(`${API_URL}${ruta}`, opciones);
      if (res.ok) return res;
    } catch {
      // Intenta la siguiente ruta candidata
    }
  }
  return null;
}

function leerUsuariosLocales() {
  try {
    const guardados = JSON.parse(localStorage.getItem("panelTatuadorUsuarios") || "[]");
    if (Array.isArray(guardados) && guardados.length > 0) {
      return guardados;
    }
  } catch {
    // Ignora errores de almacenamiento
  }
  return [{ id: 1, nombre: "Jesús Silva", pin: "2623", rol: "host" }];
}

function guardarUsuariosLocales(lista) {
  try {
    localStorage.setItem("panelTatuadorUsuarios", JSON.stringify(lista));
  } catch {
    // Ignora errores de almacenamiento
  }
}

export default function PanelTatuador({ onVolverPagina }) {
  const [autenticado, setAutenticado] = useState(false);
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [pin, setPin] = useState("");
  const [errorPin, setErrorPin] = useState("");

  const [usuariosLocales, setUsuariosLocales] = useState(() => leerUsuariosLocales());
  const [usuariosServidor, setUsuariosServidor] = useState([]);
  const [nuevoUsuarioNombre, setNuevoUsuarioNombre] = useState("");
  const [nuevoUsuarioPin, setNuevoUsuarioPin] = useState("");
  const [nuevoUsuarioRol, setNuevoUsuarioRol] = useState("tatuador");
  const [claveHostInput, setClaveHostInput] = useState("");
  const [mensajeUsuario, setMensajeUsuario] = useState("");
  const [errorUsuario, setErrorUsuario] = useState("");

  const [seccion, setSeccion] = useState("resumen");
  const [semanaBase, setSemanaBase] = useState(() => inicioDeSemana(new Date()));

  const [citas, setCitas] = useState([]);
  const [mensajes, setMensajes] = useState([]);
  const [contactoSeleccionado, setContactoSeleccionado] = useState("");
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");

  const [vistosPorContacto, setVistosPorContacto] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("panelTatuadorVistos") || "{}");
    } catch {
      return {};
    }
  });

  const marcarContactoComoVisto = (contacto, mensajesLista = mensajes) => {
    if (!contacto) return;
    let maxId = 0;
    for (const m of mensajesLista) {
      if (String(m.cliente || "").trim() === contacto) {
        const numId = Number(m.id) || 0;
        if (numId > maxId) maxId = numId;
      }
    }
    setVistosPorContacto((prev) => {
      const actual = Number(prev[contacto]) || 0;
      if (maxId <= actual) return prev;
      const siguiente = { ...prev, [contacto]: maxId };
      try {
        localStorage.setItem("panelTatuadorVistos", JSON.stringify(siguiente));
      } catch {
        // Ignora errores de almacenamiento
      }
      return siguiente;
    });
  };

  const cargarUsuariosPanel = async () => {
    try {
      const r = await api.get("/usuarios-panel");
      const lista = extraerLista(r.data, ["usuarios"]);
      if (lista.length > 0) {
        setUsuariosServidor(lista);
        return;
      }
    } catch {
      // Intenta respaldo fetch
    }

    const res = await fetchConRespaldo(["/usuarios-panel", "/api/usuarios-panel"]);
    if (!res) return;
    try {
      const data = await res.json();
      const lista = extraerLista(data, ["usuarios"]);
      if (lista.length > 0) {
        setUsuariosServidor(lista);
      }
    } catch {
      // Mantiene lista local
    }
  };

  const cargarCitas = async () => {
    try {
      const r = await api.get("/citas");
      setCitas(extraerLista(r.data, ["citas", "solicitudes"]));
      return;
    } catch {
      // Si ./api falla, intenta con fetchConRespaldo
    }

    const res = await fetchConRespaldo(["/citas", "/api/citas"]);
    if (!res) return;
    try {
      const data = await res.json();
      setCitas(extraerLista(data, ["citas", "solicitudes"]));
    } catch {
      // Mantiene lo cargado
    }
  };

  const cargarMensajes = async () => {
    try {
      const r = await api.get("/mensajes");
      const lista = extraerLista(r.data, ["mensajes"]);
      setMensajes(lista);
      return lista;
    } catch {
      // Intenta con fetchConRespaldo
    }

    const res = await fetchConRespaldo(["/mensajes", "/api/mensajes"]);
    if (!res) return null;
    try {
      const data = await res.json();
      const lista = extraerLista(data, ["mensajes"]);
      setMensajes(lista);
      return lista;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!autenticado) return;
    setCargando(true);
    Promise.all([cargarCitas(), cargarMensajes(), cargarUsuariosPanel()]).finally(() =>
      setCargando(false)
    );
  }, [autenticado, seccion]);

  useEffect(() => {
    if (!autenticado) return;
    const t = setInterval(() => {
      cargarMensajes();
    }, 3000);
    return () => clearInterval(t);
  }, [autenticado]);

  const contactos = useMemo(() => {
    const mapa = new Map();

    for (const m of mensajes) {
      const correo = String(m.cliente || "").trim();
      if (!correo || correo === "general" || correo === "tatuador") continue;

      const idNum = Number(m.id) || 0;
      const remitente = m.de || m.remitente;
      const esCliente = remitente !== "tatuador";
      const vistoId = Number(vistosPorContacto[correo]) || 0;

      const previo = mapa.get(correo) || { tieneNuevo: false };
      mapa.delete(correo);

      const tieneNuevo =
        correo !== contactoSeleccionado &&
        ((esCliente && idNum > vistoId) || previo.tieneNuevo);

      mapa.set(correo, {
        correo,
        ultimoTexto: m.texto || m.mensaje || "",
        ultimoId: idNum,
        tieneNuevo,
      });
    }

    return Array.from(mapa.values()).reverse();
  }, [mensajes, vistosPorContacto, contactoSeleccionado]);

  useEffect(() => {
    if (autenticado && seccion === "mensajes" && contactoSeleccionado) {
      marcarContactoComoVisto(contactoSeleccionado, mensajes);
    }
  }, [autenticado, seccion, contactoSeleccionado, mensajes]);

  useEffect(() => {
    if (contactos.length === 0) {
      setContactoSeleccionado("");
      return;
    }
    const existe = contactos.some((c) => c.correo === contactoSeleccionado);
    if (!existe) {
      setContactoSeleccionado(contactos[0].correo);
    }
  }, [contactos, contactoSeleccionado]);

  const mensajesDelContacto = useMemo(() => {
    if (!contactoSeleccionado) return [];
    return mensajes.filter((m) => String(m.cliente || "").trim() === contactoSeleccionado);
  }, [mensajes, contactoSeleccionado]);

  const usuariosVisibles = useMemo(() => {
    if (usuariosServidor.length > 0) return usuariosServidor;
    return usuariosLocales.map((u) => ({
      id: u.id,
      nombre: u.nombre,
      pin: u.pin,
      rol: u.rol || "tatuador",
    }));
  }, [usuariosServidor, usuariosLocales]);

  const manejarLogin = async (e) => {
    e.preventDefault();
    const pinLimpio = pin.trim();
    if (!pinLimpio) {
      setErrorPin("Ingresa tu PIN.");
      return;
    }

    try {
      const r = await api.post("/usuarios-panel/login", { pin: pinLimpio });
      if (r.data?.ok && r.data?.usuario) {
        setAutenticado(true);
        setUsuarioActual(r.data.usuario);
        setErrorPin("");
        return;
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setErrorPin(err.response?.data?.error || "PIN incorrecto.");
        return;
      }
    }

    const res = await fetchConRespaldo(["/usuarios-panel/login", "/api/usuarios-panel/login"], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pinLimpio }),
    });

    if (res) {
      const data = await res.json();
      if (data?.ok && data?.usuario) {
        setAutenticado(true);
        setUsuarioActual(data.usuario);
        setErrorPin("");
        return;
      }
    }

    const localMatch = usuariosLocales.find((u) => String(u.pin) === pinLimpio);
    if (localMatch) {
      setAutenticado(true);
      setUsuarioActual({
        ...localMatch,
        esHost: localMatch.rol === "host" || pinLimpio === "2623",
      });
      setErrorPin("");
    } else {
      setErrorPin("PIN incorrecto.");
    }
  };

  const manejarSalir = () => {
    setAutenticado(false);
    setUsuarioActual(null);
    setPin("");
    setSeccion("resumen");
    setAviso("");
    setErrorUsuario("");
    setMensajeUsuario("");
    setClaveHostInput("");
  };

  const manejarAgregarUsuario = async (e) => {
    e.preventDefault();
    setErrorUsuario("");
    setMensajeUsuario("");

    const nombreLimpio = nuevoUsuarioNombre.trim();
    const pinNuevoLimpio = nuevoUsuarioPin.trim();
    const claveIngresada = claveHostInput.trim();

    if (!nombreLimpio || !pinNuevoLimpio || !claveIngresada) {
      setErrorUsuario("Completa el nombre, el PIN y la contraseña de host.");
      return;
    }

    if (pinNuevoLimpio.length < 4) {
      setErrorUsuario("El PIN debe tener al menos 4 caracteres.");
      return;
    }

    try {
      const r = await api.post("/usuarios-panel", {
        nombre: nombreLimpio,
        pin: pinNuevoLimpio,
        rol: nuevoUsuarioRol,
        claveHost: claveIngresada,
        claveMaestra: claveIngresada,
      });
      if (r.data?.ok) {
        setNuevoUsuarioNombre("");
        setNuevoUsuarioPin("");
        setNuevoUsuarioRol("tatuador");
        setClaveHostInput("");
        setMensajeUsuario(`Usuario "${nombreLimpio}" agregado con permiso de ${nuevoUsuarioRol}.`);
        await cargarUsuariosPanel();
        return;
      }
    } catch (err) {
      if (err.response?.data?.error) {
        setErrorUsuario(err.response.data.error);
        return;
      }
    }

    const res = await fetchConRespaldo(["/usuarios-panel", "/api/usuarios-panel"], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: nombreLimpio,
        pin: pinNuevoLimpio,
        rol: nuevoUsuarioRol,
        claveHost: claveIngresada,
        claveMaestra: claveIngresada,
      }),
    });

    if (res) {
      const data = await res.json();
      if (data?.ok) {
        setNuevoUsuarioNombre("");
        setNuevoUsuarioPin("");
        setNuevoUsuarioRol("tatuador");
        setClaveHostInput("");
        setMensajeUsuario(`Usuario "${nombreLimpio}" agregado con permiso de ${nuevoUsuarioRol}.`);
        await cargarUsuariosPanel();
      } else {
        setErrorUsuario(data?.error || "No se pudo agregar el usuario.");
      }
      return;
    }

    if (claveIngresada !== CLAVE_HOST_DEFAULT) {
      setErrorUsuario("Permiso denegado: contraseña de host incorrecta.");
      return;
    }

    if (usuariosLocales.some((u) => String(u.pin) === pinNuevoLimpio)) {
      setErrorUsuario("Ese PIN ya existe.");
      return;
    }

    const actualizada = [
      ...usuariosLocales,
      {
        id: Date.now(),
        nombre: nombreLimpio,
        pin: pinNuevoLimpio,
        rol: nuevoUsuarioRol,
      },
    ];
    setUsuariosLocales(actualizada);
    guardarUsuariosLocales(actualizada);
    setNuevoUsuarioNombre("");
    setNuevoUsuarioPin("");
    setNuevoUsuarioRol("tatuador");
    setClaveHostInput("");
    setMensajeUsuario(`Usuario "${nombreLimpio}" agregado.`);
  };

  const manejarEliminarUsuario = async (usuario) => {
    setErrorUsuario("");
    setMensajeUsuario("");

    const claveIngresada = window.prompt(
      `Permiso de host requerido. Escribe la contraseña de host para eliminar a "${usuario.nombre}":`
    );
    if (!claveIngresada || !claveIngresada.trim()) return;

    const claveLimpia = claveIngresada.trim();

    try {
      const r = await api.delete(`/usuarios-panel/${usuario.id}`, {
        data: { claveHost: claveLimpia, claveMaestra: claveLimpia },
      });
      if (r.data?.ok) {
        setUsuariosServidor((prev) => prev.filter((u) => u.id !== usuario.id));
        const filtradaLocal = usuariosLocales.filter((u) => u.id !== usuario.id);
        setUsuariosLocales(filtradaLocal);
        guardarUsuariosLocales(filtradaLocal);
        setMensajeUsuario(`Usuario "${usuario.nombre}" eliminado.`);
        await cargarUsuariosPanel();
        return;
      }
    } catch (err) {
      if (err.response?.data?.error) {
        setErrorUsuario(err.response.data.error);
        return;
      }
    }

    const res = await fetchConRespaldo(
      [`/usuarios-panel/${usuario.id}`, `/api/usuarios-panel/${usuario.id}`],
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claveHost: claveLimpia, claveMaestra: claveLimpia }),
      }
    );

    if (res) {
      const data = await res.json();
      if (data?.ok) {
        setUsuariosServidor((prev) => prev.filter((u) => u.id !== usuario.id));
        const filtradaLocal = usuariosLocales.filter((u) => u.id !== usuario.id);
        setUsuariosLocales(filtradaLocal);
        guardarUsuariosLocales(filtradaLocal);
        setMensajeUsuario(`Usuario "${usuario.nombre}" eliminado.`);
        await cargarUsuariosPanel();
      } else {
        setErrorUsuario(data?.error || "No se pudo eliminar el usuario.");
      }
      return;
    }

    if (claveLimpia !== CLAVE_HOST_DEFAULT) {
      setErrorUsuario("Permiso denegado: contraseña de host incorrecta.");
      return;
    }

    const filtrada = usuariosLocales.filter((u) => u.id !== usuario.id);
    setUsuariosLocales(filtrada);
    guardarUsuariosLocales(filtrada);
    setUsuariosServidor((prev) => prev.filter((u) => u.id !== usuario.id));
    setMensajeUsuario(`Usuario "${usuario.nombre}" eliminado.`);
  };

  const diasSemana = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const fecha = new Date(semanaBase);
      fecha.setDate(semanaBase.getDate() + i);
      return {
        fecha,
        iso: formatoISO(fecha),
        nombre: DIAS_CORTO[fecha.getDay()],
        numero: fecha.getDate(),
        esDomingo: fecha.getDay() === 0,
      };
    });
  }, [semanaBase]);

  const etiquetaSemana = useMemo(() => {
    const inicio = diasSemana[0].fecha;
    const fin = diasSemana[6].fecha;
    return `${inicio.getDate()} de ${MESES_CORTO[inicio.getMonth()]} – ${fin.getDate()} de ${MESES_CORTO[fin.getMonth()]}`;
  }, [diasSemana]);

  const resumen = useMemo(() => {
    let pendientes = 0;
    let agendadas = 0;
    let bloqueados = 0;

    for (const c of citas) {
      const estado = String(c.estado || "").toLowerCase();
      if (estado === "cancelada") continue;
      if (estado.includes("bloq")) bloqueados += 1;
      else if (estado.includes("agend") || estado.includes("confirm")) agendadas += 1;
      else pendientes += 1;
    }

    return {
      pendientes,
      agendadas,
      bloqueados,
      totalMensajes: contactos.length,
    };
  }, [citas, contactos]);

  const buscarEspacio = (isoFecha, hora) => {
    return citas.find((c) => {
      const fechaCita = String(c.fecha || "").slice(0, 10);
      const horaCita = String(c.hora_inicio || c.hora || "").slice(0, 5);
      const estado = String(c.estado || "").toLowerCase();
      return fechaCita === isoFecha && horaCita === hora && estado !== "cancelada";
    });
  };

  const manejarClickCelda = async (dia, hora, ocupado) => {
    if (dia.esDomingo) return;

    if (ocupado) {
      const estado = String(ocupado.estado || "").toLowerCase();
      const confirmar = window.confirm(
        estado.includes("bloq")
          ? `¿Liberar espacio bloqueado del ${dia.iso} a las ${hora}?`
          : `¿Cancelar/liberar el espacio de "${ocupado.nombre || ocupado.cliente || "Cliente"}" (${dia.iso} ${hora})?`
      );
      if (!confirmar) return;

      if (ocupado.id) {
        try {
          await api.patch(`/citas/${ocupado.id}`, { estado: "cancelada" });
        } catch {
          await fetchConRespaldo([`/citas/${ocupado.id}`, `/api/citas/${ocupado.id}`], {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: "cancelada" }),
          });
        }
      }
      setCitas((prev) => prev.filter((item) => item !== ocupado));
      setAviso("Espacio liberado.");
      return;
    }

    const accion = window.prompt(
      `Espacio libre (${dia.iso} - ${hora}).\nEscribe el nombre del cliente para agendar, o escribe BLOQUEADO para bloquear el horario:`,
      ""
    );
    if (!accion || !accion.trim()) return;

    const esBloqueo = accion.trim().toUpperCase() === "BLOQUEADO";
    const nuevaCita = {
      nombre: esBloqueo ? "Bloqueado" : accion.trim(),
      fecha: dia.iso,
      hora,
      hora_inicio: hora,
      estilo: esBloqueo ? "Bloqueo" : "Consulta",
      estado: esBloqueo ? "bloqueado" : "agendada",
    };

    try {
      const r = await api.post("/citas", nuevaCita);
      const creada = r.data?.cita || r.data || nuevaCita;
      setCitas((prev) => [...prev, creada]);
      setAviso(esBloqueo ? "Horario bloqueado." : "Cita agendada.");
      return;
    } catch {
      // Intenta con fetchConRespaldo
    }

    const res = await fetchConRespaldo(["/citas", "/api/citas"], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevaCita),
    });

    if (res) {
      try {
        const creada = await res.json();
        setCitas((prev) => [...prev, creada.cita || creada || nuevaCita]);
        setAviso(esBloqueo ? "Horario bloqueado." : "Cita agendada.");
        return;
      } catch {
        // Continúa con guardado local
      }
    }

    setCitas((prev) => [...prev, nuevaCita]);
    setAviso("Guardado localmente.");
  };

  const cambiarEstadoCita = async (cita, nuevoEstado) => {
    if (cita.id) {
      try {
        await api.patch(`/citas/${cita.id}`, { estado: nuevoEstado });
      } catch {
        await fetchConRespaldo([`/citas/${cita.id}`, `/api/citas/${cita.id}`], {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estado: nuevoEstado }),
        });
      }
    }
    setCitas((prev) =>
      prev.map((item) => (item === cita ? { ...item, estado: nuevoEstado } : item))
    );
    setAviso(`Cita marcada como ${nuevoEstado}.`);
  };

  const eliminarSolicitud = async (cita) => {
    if (!cita) return;
    const confirmar = window.confirm("¿Eliminar esta solicitud definitivamente?");
    if (!confirmar) return;

    setCitas((prev) =>
      prev.filter((item) => {
        if (cita.id && item.id) return item.id !== cita.id;
        return item !== cita;
      })
    );

    if (cita.id) {
      try {
        await api.delete(`/citas/${cita.id}`);
        await cargarCitas();
      } catch {
        await fetchConRespaldo([`/citas/${cita.id}`, `/api/citas/${cita.id}`], {
          method: "DELETE",
        });
        await cargarCitas();
      }
    }

    setAviso("Solicitud eliminada.");
  };

  const iniciarChatDesdeCita = async (cita) => {
    const contacto = obtenerContactoCita(cita);
    if (!contacto) {
      setAviso("Esta solicitud no tiene contacto ni ID para abrir chat.");
      return;
    }

    const nombreCliente = cita.nombre || cita.cliente || "cliente";
    const textoInicial = `Hola ${nombreCliente}, vimos tu solicitud de cita${
      cita.fecha ? ` para el ${String(cita.fecha).slice(0, 10)}` : ""
    }. ¿Platicamos los detalles?`;

    const yaTieneMensajes = mensajes.some(
      (m) => String(m.cliente || "").trim().toLowerCase() === contacto
    );

    setContactoSeleccionado(contacto);
    setSeccion("mensajes");

    if (!yaTieneMensajes) {
      const payload = {
        cliente: contacto,
        de: "tatuador",
        remitente: "tatuador",
        texto: textoInicial,
      };
      setMensajes((prev) => [...prev, { id: Date.now(), ...payload }]);

      try {
        await api.post("/mensajes", payload);
        await cargarMensajes();
      } catch {
        await fetchConRespaldo(["/mensajes", "/api/mensajes"], {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        await cargarMensajes();
      }
    }
  };

  const enviarMensaje = async (e) => {
    e.preventDefault();
    const textoLimpio = nuevoMensaje.trim();
    if (!textoLimpio || !contactoSeleccionado) return;

    const payload = {
      cliente: contactoSeleccionado,
      de: "tatuador",
      remitente: "tatuador",
      texto: textoLimpio,
    };

    setNuevoMensaje("");
    setMensajes((prev) => [...prev, { id: Date.now(), ...payload }]);

    try {
      await api.post("/mensajes", payload);
      await cargarMensajes();
    } catch {
      await fetchConRespaldo(["/mensajes", "/api/mensajes"], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await cargarMensajes();
    }
  };

  const borrarChatCliente = async () => {
    if (!contactoSeleccionado) return;
    const confirmar = window.confirm(
      `¿Borrar todo el chat con "${contactoSeleccionado}"? Se eliminarán todos los mensajes de esta conversación.`
    );
    if (!confirmar) return;

    const clienteABorrar = contactoSeleccionado;
    const codificado = encodeURIComponent(clienteABorrar);

    setMensajes((prev) =>
      prev.filter((m) => String(m.cliente || "").trim() !== clienteABorrar)
    );
    setContactoSeleccionado("");

    try {
      await api.delete(`/mensajes/cliente/${codificado}`);
      await cargarMensajes();
    } catch {
      await fetchConRespaldo(
        [`/mensajes/cliente/${codificado}`, `/api/mensajes/cliente/${codificado}`],
        { method: "DELETE" }
      );
      await cargarMensajes();
    }

    setAviso(`Chat con ${clienteABorrar} eliminado.`);
  };

  return (
    <div style={styles.page}>
      <style>{`
        button.panel-nav-btn,
        button.panel-nav-btn:hover,
        button.panel-nav-btn:focus,
        button.panel-nav-btn:focus-visible,
        button.panel-nav-btn:active {
          background-color: transparent !important;
          background: transparent !important;
          color: #d4cec0 !important;
          box-shadow: none !important;
          outline: none !important;
        }
        button.panel-nav-btn.panel-nav-active,
        button.panel-nav-btn.panel-nav-active:hover,
        button.panel-nav-btn.panel-nav-active:focus,
        button.panel-nav-btn.panel-nav-active:focus-visible,
        button.panel-nav-btn.panel-nav-active:active {
          background-color: #17130a !important;
          background: #17130a !important;
          border-color: #6d582b !important;
          color: #f5f1e6 !important;
          box-shadow: none !important;
          outline: none !important;
        }
      `}</style>

      <header style={styles.topbar}>
        <div style={styles.brandBox}>
          <div style={styles.brandTitle}>BLACK DR. TATTOOS</div>
          <div style={styles.brandSub}>
            {usuarioActual?.nombre ? usuarioActual.nombre.toUpperCase() : "JESÚS SILVA"}
          </div>
        </div>
        <button type="button" onClick={onVolverPagina} style={styles.verPaginaBtn}>
          VER PÁGINA
        </button>
      </header>

      <div style={styles.layout}>
        <aside style={styles.sidebar}>
          <div style={styles.panelTitleBox}>
            <div style={styles.panelBrand}>BLACK DR.</div>
            <div style={styles.panelLabel}>PANEL</div>
          </div>

          {autenticado && (
            <nav style={styles.navList}>
              {[
                { id: "resumen", label: "Resumen" },
                { id: "agenda", label: "Agenda" },
                { id: "solicitudes", label: "Solicitudes" },
                { id: "mensajes", label: "Mensajes" },
                { id: "usuarios", label: "Usuarios" },
              ].map((item) => {
                const activo = seccion === item.id;
                const hayMensajesNuevos =
                  item.id === "mensajes" && contactos.some((c) => c.tieneNuevo);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`panel-nav-btn ${activo ? "panel-nav-active" : ""}`}
                    onClick={() => {
                      setSeccion(item.id);
                      setAviso("");
                      setErrorUsuario("");
                      setMensajeUsuario("");
                    }}
                    style={{
                      ...styles.navBtn,
                      ...(activo ? styles.navBtnActive : {}),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>{item.label}</span>
                    {hayMensajesNuevos && <span style={styles.newDot} title="Mensaje nuevo" />}
                  </button>
                );
              })}

              <button
                type="button"
                className="panel-nav-btn"
                onClick={manejarSalir}
                style={styles.navBtn}
              >
                Salir
              </button>
            </nav>
          )}
        </aside>

        <main style={styles.main}>
          {!autenticado ? (
            <form onSubmit={manejarLogin} style={styles.loginCard}>
              <h2 style={styles.loginHeading}>ACCESO DEL TATUADOR</h2>
              <label style={styles.pinLabel} htmlFor="pin-tatuador">
                PIN
              </label>
              <input
                id="pin-tatuador"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Ingresa tu PIN"
                style={styles.pinInput}
              />
              {errorPin && <p style={styles.errorText}>{errorPin}</p>}
              <button type="submit" style={styles.goldBtn}>
                ENTRAR
              </button>
            </form>
          ) : (
            <>
              {aviso && <div style={styles.notice}>{aviso}</div>}
              {cargando && <p style={styles.muted}>Cargando datos...</p>}

              {seccion === "resumen" && (
                <section>
                  <h1 style={styles.sectionTitle}>RESUMEN</h1>
                  <div style={styles.statsGrid}>
                    <div style={styles.statCard}>
                      <div style={styles.statNumber}>{resumen.pendientes}</div>
                      <div style={styles.statLabel}>Pendientes</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={styles.statNumber}>{resumen.agendadas}</div>
                      <div style={styles.statLabel}>Agendadas</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={styles.statNumber}>{resumen.bloqueados}</div>
                      <div style={styles.statLabel}>Espacios bloqueados</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={styles.statNumber}>{resumen.totalMensajes}</div>
                      <div style={styles.statLabel}>Contactos con chat</div>
                    </div>
                  </div>
                </section>
              )}

              {seccion === "agenda" && (
                <section>
                  <h1 style={styles.sectionTitle}>AGENDA</h1>
                  <p style={styles.muted}>
                    Toca un espacio libre para agendar una cita manual o bloquearlo; toca uno bloqueado para liberarlo.
                  </p>

                  <div style={styles.weekBar}>
                    <button
                      type="button"
                      style={styles.weekBtn}
                      onClick={() => {
                        const prev = new Date(semanaBase);
                        prev.setDate(prev.getDate() - 7);
                        setSemanaBase(prev);
                      }}
                    >
                      &lt;
                    </button>
                    <button
                      type="button"
                      style={styles.weekBtn}
                      onClick={() => {
                        const next = new Date(semanaBase);
                        next.setDate(next.getDate() + 7);
                        setSemanaBase(next);
                      }}
                    >
                      &gt;
                    </button>
                    <button
                      type="button"
                      style={styles.weekBtn}
                      onClick={() => setSemanaBase(inicioDeSemana(new Date()))}
                    >
                      Hoy
                    </button>
                    <span style={styles.weekRange}>{etiquetaSemana}</span>
                  </div>

                  <div style={styles.tableWrap}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.thEmpty} />
                          {diasSemana.map((d) => (
                            <th key={d.iso} style={styles.th}>
                              <div>{d.nombre}</div>
                              <div style={styles.dayNum}>{d.numero}</div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {HORAS.map((hora) => (
                          <tr key={hora}>
                            <td style={styles.tdHour}>{hora}</td>
                            {diasSemana.map((dia) => {
                              const ocupado = buscarEspacio(dia.iso, hora);
                              if (dia.esDomingo) {
                                return (
                                  <td key={dia.iso} style={styles.tdClosed}>
                                    Cerrado
                                  </td>
                                );
                              }
                              if (ocupado) {
                                const nombreCliente =
                                  ocupado.nombre || ocupado.cliente || "Ocupado";
                                return (
                                  <td
                                    key={dia.iso}
                                    style={styles.tdBooked}
                                    onClick={() => manejarClickCelda(dia, hora, ocupado)}
                                  >
                                    {nombreCliente}
                                  </td>
                                );
                              }
                              return (
                                <td
                                  key={dia.iso}
                                  style={styles.tdFree}
                                  onClick={() => manejarClickCelda(dia, hora, null)}
                                >
                                  + Libre
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {seccion === "solicitudes" && (
                <section>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "18px",
                    }}
                  >
                    <h1 style={{ ...styles.sectionTitle, margin: 0 }}>SOLICITUDES</h1>
                    <button
                      type="button"
                      style={styles.smallBtnOutline}
                      onClick={() => {
                        setCargando(true);
                        cargarCitas().finally(() => setCargando(false));
                      }}
                    >
                      Actualizar
                    </button>
                  </div>
                  {citas.length === 0 ? (
                    <p style={styles.muted}>No hay solicitudes registradas por ahora.</p>
                  ) : (
                    <div style={styles.listStack}>
                      {citas.map((cita, idx) => {
                        const estadoActual = cita.estado || "pendiente";
                        const horaTexto = String(cita.hora_inicio || cita.hora || "").slice(0, 5);
                        const contactoTexto = cita.contacto || cita.correo || cita.email;
                        const notaTexto = cita.notas || cita.nota || cita.descripcion || cita.idea;
                        return (
                          <div key={cita.id || idx} style={styles.requestCard}>
                            <div style={styles.reqTitle}>
                              {cita.nombre || cita.cliente || "Cliente"}
                              {contactoTexto ? ` · ${contactoTexto}` : ""}
                            </div>
                            <div style={styles.reqMeta}>
                              {[
                                cita.estilo,
                                cita.fecha && horaTexto
                                  ? `${String(cita.fecha).slice(0, 10)} a las ${horaTexto}`
                                  : cita.fecha
                                  ? String(cita.fecha).slice(0, 10)
                                  : null,
                                cita.cotizacion_estimada
                                  ? `$${Number(cita.cotizacion_estimada).toLocaleString("es-MX")} MXN`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                            {notaTexto ? <div style={styles.reqNote}>{notaTexto}</div> : null}
                            <div style={styles.reqActions}>
                              <span style={styles.statusBadge}>{estadoActual}</span>
                              {String(estadoActual).toLowerCase() !== "agendada" && (
                                <button
                                  type="button"
                                  style={styles.smallBtn}
                                  onClick={() => cambiarEstadoCita(cita, "agendada")}
                                >
                                  Agendar cita
                                </button>
                              )}
                              {String(estadoActual).toLowerCase() !== "cancelada" && (
                                <button
                                  type="button"
                                  style={styles.smallBtnOutline}
                                  onClick={() => cambiarEstadoCita(cita, "cancelada")}
                                >
                                  Cancelar cita
                                </button>
                              )}
                              <button
                                type="button"
                                style={styles.smallBtn}
                                onClick={() => iniciarChatDesdeCita(cita)}
                              >
                                Enviar mensaje
                              </button>
                              <button
                                type="button"
                                style={styles.deleteChatBtn}
                                onClick={() => eliminarSolicitud(cita)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {seccion === "mensajes" && (
                <section>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "18px",
                      maxWidth: "1020px",
                    }}
                  >
                    <h1 style={{ ...styles.sectionTitle, margin: 0 }}>MENSAJES</h1>
                    <button
                      type="button"
                      style={styles.smallBtnOutline}
                      onClick={() => cargarMensajes()}
                    >
                      Actualizar chats
                    </button>
                  </div>

                  {contactos.length === 0 ? (
                    <div style={styles.chatBox}>
                      <p style={{ ...styles.muted, margin: 0 }}>
                        Aún no hay clientes registrados con correo en el chat. Cuando un cliente ingrese su correo y envíe un mensaje, aparecerá aquí.
                      </p>
                    </div>
                  ) : (
                    <div style={styles.whatsappGrid}>
                      <div style={styles.contactsSidebar}>
                        <div style={styles.contactsHeader}>
                          CONTACTOS ({contactos.length})
                        </div>
                        <div style={styles.contactsList}>
                          {contactos.map((c) => {
                            const activo = c.correo === contactoSeleccionado;
                            return (
                              <button
                                key={c.correo}
                                type="button"
                                onClick={() => {
                                  setContactoSeleccionado(c.correo);
                                  marcarContactoComoVisto(c.correo, mensajes);
                                }}
                                style={{
                                  ...styles.contactItem,
                                  ...(activo ? styles.contactItemActive : {}),
                                  ...(c.tieneNuevo ? styles.contactItemUnread : {}),
                                }}
                              >
                                <div style={styles.contactTopRow}>
                                  <div style={styles.contactEmail}>{c.correo}</div>
                                  {c.tieneNuevo && (
                                    <span style={styles.newBadge}>NUEVO</span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    ...styles.contactPreview,
                                    ...(c.tieneNuevo ? styles.contactPreviewUnread : {}),
                                  }}
                                >
                                  {c.ultimoTexto || "Sin mensajes"}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div style={styles.chatPanelRight}>
                        <div style={styles.chatHeader}>
                          <div>
                            <div style={styles.chatHeaderTitle}>{contactoSeleccionado}</div>
                            <div style={styles.chatHeaderSub}>Conversación privada</div>
                          </div>
                          <button
                            type="button"
                            onClick={borrarChatCliente}
                            style={styles.deleteChatBtn}
                          >
                            Borrar chat
                          </button>
                        </div>

                        <div style={styles.messagesArea}>
                          {mensajesDelContacto.map((m, i) => {
                            const remitente = m.de || m.remitente;
                            const esTatuador = remitente === "tatuador";
                            return (
                              <div
                                key={m.id || i}
                                style={{
                                  ...styles.bubble,
                                  ...(esTatuador ? styles.bubbleGold : styles.bubbleDark),
                                }}
                              >
                                {m.texto || m.mensaje}
                              </div>
                            );
                          })}
                        </div>

                        <form onSubmit={enviarMensaje} style={styles.chatForm}>
                          <input
                            type="text"
                            value={nuevoMensaje}
                            onChange={(e) => setNuevoMensaje(e.target.value)}
                            placeholder={`Responder a ${contactoSeleccionado}...`}
                            style={styles.chatInput}
                          />
                          <button type="submit" style={styles.goldBtn}>
                            ENVIAR
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {seccion === "usuarios" && (
                <section style={{ maxWidth: "720px" }}>
                  <h1 style={styles.sectionTitle}>USUARIOS</h1>
                  <p style={styles.muted}>
                    Solo con permiso de host puedes agregar o eliminar usuarios.
                  </p>

                  <form onSubmit={manejarAgregarUsuario} style={styles.userFormCard}>
                    <div style={styles.userFieldGroup}>
                      <label style={styles.pinLabel} htmlFor="nuevo-usuario-nombre">
                        NOMBRE DEL USUARIO
                      </label>
                      <input
                        id="nuevo-usuario-nombre"
                        type="text"
                        value={nuevoUsuarioNombre}
                        onChange={(e) => setNuevoUsuarioNombre(e.target.value)}
                        placeholder="Ej. Carlos Tatuador"
                        style={styles.pinInput}
                      />
                    </div>

                    <div style={styles.userFieldGroup}>
                      <label style={styles.pinLabel} htmlFor="nuevo-usuario-pin">
                        PIN DE ACCESO
                      </label>
                      <input
                        id="nuevo-usuario-pin"
                        type="password"
                        value={nuevoUsuarioPin}
                        onChange={(e) => setNuevoUsuarioPin(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        style={styles.pinInput}
                      />
                    </div>

                    <div style={styles.userFieldGroup}>
                      <label style={styles.pinLabel} htmlFor="nuevo-usuario-rol">
                        TIPO DE PERMISO
                      </label>
                      <select
                        id="nuevo-usuario-rol"
                        value={nuevoUsuarioRol}
                        onChange={(e) => setNuevoUsuarioRol(e.target.value)}
                        style={styles.pinInput}
                      >
                        <option value="tatuador">Tatuador</option>
                        <option value="host">Host</option>
                      </select>
                    </div>

                    <div style={styles.userFieldGroup}>
                      <label style={styles.pinLabel} htmlFor="clave-host-usuarios">
                        CONTRASEÑA DE HOST
                      </label>
                      <input
                        id="clave-host-usuarios"
                        type="password"
                        value={claveHostInput}
                        onChange={(e) => setClaveHostInput(e.target.value)}
                        placeholder="Contraseña de permiso de host"
                        style={styles.pinInput}
                      />
                    </div>

                    {errorUsuario && <p style={styles.errorText}>{errorUsuario}</p>}
                    {mensajeUsuario && <p style={styles.successText}>{mensajeUsuario}</p>}

                    <button type="submit" style={styles.goldBtn}>
                      AGREGAR USUARIO
                    </button>
                  </form>

                  <div style={styles.userListBox}>
                    <div style={styles.contactsHeader}>
                      USUARIOS REGISTRADOS ({usuariosVisibles.length})
                    </div>
                    <div style={styles.listStack}>
                      {usuariosVisibles.map((u) => {
                        const esHostPrincipal =
                          String(u.pin) === "2623" ||
                          (Number(u.id) === 1 &&
                            String(u.nombre || "").toLowerCase().includes("jesús"));
                        return (
                          <div key={u.id} style={styles.userRowCard}>
                            <div>
                              <div style={styles.reqTitle}>{u.nombre}</div>
                              <div style={styles.reqMeta}>
                                Permiso: {u.rol === "host" ? "Host" : "Tatuador"}
                              </div>
                            </div>
                            {!esHostPrincipal && (
                              <button
                                type="button"
                                style={styles.deleteChatBtn}
                                onClick={() => manejarEliminarUsuario(u)}
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#090909",
    color: "#f3efe6",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  topbar: {
    height: "68px",
    padding: "0 28px",
    borderBottom: "1px solid #242016",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0b0b0b",
  },
  brandBox: {
    display: "flex",
    flexDirection: "column",
  },
  brandTitle: {
    fontSize: "14px",
    letterSpacing: "2px",
    fontWeight: 700,
    color: "#f5f1e6",
  },
  brandSub: {
    fontSize: "10px",
    letterSpacing: "2.5px",
    color: "#c8a45d",
  },
  verPaginaBtn: {
    background: "transparent",
    border: "none",
    color: "#e6e0d2",
    fontSize: "12px",
    letterSpacing: "2px",
    cursor: "pointer",
  },
  layout: {
    display: "flex",
    minHeight: "calc(100vh - 68px)",
  },
  sidebar: {
    width: "210px",
    borderRight: "1px solid #221e14",
    padding: "28px 18px",
    backgroundColor: "#080808",
    flexShrink: 0,
  },
  panelTitleBox: {
    marginBottom: "28px",
    paddingLeft: "8px",
  },
  panelBrand: {
    fontSize: "14px",
    fontWeight: 700,
    letterSpacing: "2px",
    color: "#f5f1e6",
  },
  panelLabel: {
    fontSize: "10px",
    letterSpacing: "3px",
    color: "#8e8778",
    marginTop: "2px",
  },
  navList: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  navBtn: {
    textAlign: "left",
    backgroundColor: "transparent",
    background: "transparent",
    border: "1px solid transparent",
    color: "#d4cec0",
    padding: "10px 12px",
    fontSize: "14px",
    cursor: "pointer",
    borderRadius: "2px",
    outline: "none",
  },
  navBtnActive: {
    border: "1px solid #6d582b",
    backgroundColor: "#17130a",
    color: "#f5f1e6",
  },
  newDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    backgroundColor: "#c8a45d",
    flexShrink: 0,
  },
  main: {
    flex: 1,
    padding: "36px 40px",
  },
  loginCard: {
    maxWidth: "380px",
    border: "1px solid #2b2416",
    backgroundColor: "#0e0d0a",
    padding: "28px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  loginHeading: {
    margin: 0,
    fontSize: "15px",
    letterSpacing: "1.5px",
    color: "#f5f1e6",
  },
  pinLabel: {
    fontSize: "11px",
    letterSpacing: "2px",
    color: "#c8a45d",
  },
  pinInput: {
    backgroundColor: "#090909",
    border: "1px solid #2d2920",
    color: "#f5f1e6",
    padding: "12px 14px",
    fontSize: "14px",
    outline: "none",
  },
  errorText: {
    margin: 0,
    color: "#e06c6c",
    fontSize: "13px",
  },
  successText: {
    margin: 0,
    color: "#43b581",
    fontSize: "13px",
  },
  goldBtn: {
    backgroundColor: "#c8a45d",
    color: "#11100c",
    border: "none",
    padding: "11px 20px",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "2px",
    cursor: "pointer",
    flexShrink: 0,
  },
  sectionTitle: {
    margin: "0 0 18px 0",
    fontSize: "34px",
    fontFamily: "Georgia, 'Times New Roman', serif",
    letterSpacing: "2px",
    fontWeight: 500,
    color: "#f7f3ea",
  },
  muted: {
    color: "#9a9384",
    fontSize: "14px",
    marginTop: 0,
    marginBottom: "18px",
  },
  notice: {
    backgroundColor: "#19150b",
    border: "1px solid #6d582b",
    color: "#e6c682",
    padding: "10px 14px",
    marginBottom: "18px",
    fontSize: "13px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "18px",
  },
  statCard: {
    border: "1px solid #262218",
    backgroundColor: "#0e0d0a",
    padding: "24px 22px",
  },
  statNumber: {
    fontSize: "28px",
    fontFamily: "Georgia, serif",
    color: "#c8a45d",
    marginBottom: "8px",
  },
  statLabel: {
    fontSize: "14px",
    color: "#d8d2c5",
  },
  weekBar: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "18px",
    flexWrap: "wrap",
  },
  weekBtn: {
    backgroundColor: "#0e0d0a",
    border: "1px solid #2b271d",
    color: "#e6e0d2",
    padding: "6px 12px",
    cursor: "pointer",
    fontSize: "13px",
  },
  weekRange: {
    marginLeft: "8px",
    fontWeight: 600,
    fontSize: "15px",
    color: "#f5f1e6",
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    backgroundColor: "#0c0b09",
  },
  thEmpty: {
    border: "1px solid #221f17",
    width: "70px",
  },
  th: {
    border: "1px solid #221f17",
    padding: "10px 8px",
    fontSize: "13px",
    color: "#e6e0d2",
    backgroundColor: "#12100c",
  },
  dayNum: {
    fontSize: "12px",
    color: "#9a9384",
    marginTop: "2px",
  },
  tdHour: {
    border: "1px solid #221f17",
    padding: "12px 10px",
    fontSize: "12px",
    color: "#c8a45d",
    textAlign: "center",
  },
  tdFree: {
    border: "1px solid #221f17",
    padding: "12px 8px",
    fontSize: "12px",
    color: "#43b581",
    textAlign: "center",
    cursor: "pointer",
  },
  tdBooked: {
    border: "1px solid #221f17",
    padding: "12px 8px",
    fontSize: "12px",
    color: "#9be7c4",
    backgroundColor: "#13291f",
    textAlign: "center",
    cursor: "pointer",
    fontWeight: 600,
  },
  tdClosed: {
    border: "1px solid #221f17",
    padding: "12px 8px",
    fontSize: "12px",
    color: "#6d675b",
    textAlign: "center",
  },
  listStack: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  requestCard: {
    border: "1px solid #262218",
    backgroundColor: "#0e0d0a",
    padding: "20px",
  },
  reqTitle: {
    fontWeight: 700,
    fontSize: "15px",
    color: "#f5f1e6",
    marginBottom: "4px",
  },
  reqMeta: {
    fontSize: "14px",
    color: "#d4cec0",
    marginBottom: "6px",
  },
  reqNote: {
    fontSize: "13px",
    color: "#8e8778",
    marginBottom: "14px",
  },
  reqActions: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  statusBadge: {
    fontSize: "13px",
    color: "#43b581",
    fontWeight: 600,
    textTransform: "capitalize",
  },
  smallBtn: {
    backgroundColor: "#1b170e",
    border: "1px solid #6d582b",
    color: "#e6c682",
    padding: "6px 12px",
    fontSize: "12px",
    cursor: "pointer",
  },
  smallBtnOutline: {
    backgroundColor: "#12110e",
    border: "1px solid #353026",
    color: "#dcd6c8",
    padding: "6px 12px",
    fontSize: "12px",
    cursor: "pointer",
  },
  chatBox: {
    border: "1px solid #262218",
    backgroundColor: "#0d0c09",
    padding: "22px",
    maxWidth: "820px",
  },
  whatsappGrid: {
    display: "grid",
    gridTemplateColumns: "290px 1fr",
    border: "1px solid #262218",
    backgroundColor: "#0d0c09",
    maxWidth: "1020px",
    minHeight: "440px",
  },
  contactsSidebar: {
    borderRight: "1px solid #262218",
    backgroundColor: "#0a0907",
    display: "flex",
    flexDirection: "column",
  },
  contactsHeader: {
    padding: "14px 16px",
    borderBottom: "1px solid #221e14",
    fontSize: "11px",
    letterSpacing: "2px",
    color: "#c8a45d",
    fontWeight: 700,
  },
  contactsList: {
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
  },
  contactItem: {
    textAlign: "left",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "1px solid #191610",
    padding: "14px 16px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  contactItemActive: {
    backgroundColor: "#17130a",
    borderLeft: "3px solid #c8a45d",
  },
  contactItemUnread: {
    backgroundColor: "#141008",
  },
  contactTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
  },
  contactEmail: {
    fontSize: "13px",
    fontWeight: 700,
    color: "#f5f1e6",
    wordBreak: "break-word",
  },
  newBadge: {
    backgroundColor: "#c8a45d",
    color: "#11100c",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1px",
    padding: "2px 6px",
    borderRadius: "2px",
    flexShrink: 0,
  },
  contactPreview: {
    fontSize: "12px",
    color: "#9a9384",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  contactPreviewUnread: {
    color: "#e6c682",
    fontWeight: 600,
  },
  chatPanelRight: {
    padding: "18px 22px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  chatHeader: {
    paddingBottom: "12px",
    marginBottom: "14px",
    borderBottom: "1px solid #221e14",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
  },
  chatHeaderTitle: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#f5f1e6",
  },
  chatHeaderSub: {
    fontSize: "12px",
    color: "#c8a45d",
    marginTop: "2px",
  },
  deleteChatBtn: {
    backgroundColor: "#241111",
    border: "1px solid #6b2b2b",
    color: "#f29b9b",
    padding: "7px 12px",
    fontSize: "12px",
    cursor: "pointer",
    borderRadius: "2px",
    flexShrink: 0,
  },
  messagesArea: {
    minHeight: "230px",
    maxHeight: "340px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginBottom: "18px",
  },
  bubble: {
    padding: "12px 16px",
    borderRadius: "2px",
    maxWidth: "70%",
    fontSize: "14px",
  },
  bubbleGold: {
    alignSelf: "flex-end",
    backgroundColor: "#c8a45d",
    color: "#11100c",
    fontWeight: 500,
  },
  bubbleDark: {
    alignSelf: "flex-start",
    backgroundColor: "#181611",
    color: "#f3efe6",
    border: "1px solid #2b261c",
  },
  chatForm: {
    display: "flex",
    gap: "12px",
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#090909",
    border: "1px solid #2b271d",
    color: "#f5f1e6",
    padding: "12px 14px",
    fontSize: "14px",
    outline: "none",
  },
  userFormCard: {
    border: "1px solid #262218",
    backgroundColor: "#0e0d0a",
    padding: "22px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    marginBottom: "22px",
  },
  userFieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  userListBox: {
    border: "1px solid #262218",
    backgroundColor: "#0d0c09",
    padding: "18px",
  },
  userRowCard: {
    border: "1px solid #221e14",
    backgroundColor: "#110f0b",
    padding: "14px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
  },
};