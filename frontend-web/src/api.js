import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
});

// Convierte una fecha Date a formato YYYY-MM-DD en hora local
export function iso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Devuelve horarios según el día de la semana (0 = domingo)
export function horasDe(date) {
  const dia = date.getDay();
  if (dia === 0) return [];
  if (dia === 6) return ['11:00', '13:00', '15:00', '17:00'];
  return ['11:00', '13:00', '15:00', '17:00', '19:00'];
}