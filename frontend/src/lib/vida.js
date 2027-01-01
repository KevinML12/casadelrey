import { useMemo, useState } from 'react';
import { useApi } from './feed';

// Las fotos sueltas del sitio: las que acompañan al texto en los collages.
// Salen de «Fotos del sitio» (panel) y se barajan con la fecha, así que la
// mezcla de mañana no es la de hoy, pero hoy todos ven la misma.

// Fotos locales de respaldo, por si el equipo aún no ha subido suficientes.
export const LOCALES = ['comunidad-templo', 'vol-alabanza', 'congregacion', 'vol-servidores', 'vol-danza', 'vol-oracion', 'vol-ninos', 'vol-protocolo', 'vol-multimedia', 'vol-pancartas', 'vol-logistica', 'vol-audiovisuales']
  .map(name => `/images/backgrounds/${name}.webp`);

// Fotos que ya tienen su lugar propio en alguna página (o que no son de la
// vida de la iglesia): no entran a la baraja.
const CON_LUGAR = new Set(['about_pastores', 'about_visitanos', 'home_ubicacion', 'hero_oracion', 'home_agenda', 'home_celulas', 'home_mensajes', 'email_fondo']);

// Baraja con semilla: el mismo día da la misma mezcla para todos.
export function barajar(list, seed) {
  const out = [...list];
  let state = seed >>> 0;
  const azar = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Devuelve una función: vida(n) es la enésima foto de la mezcla de hoy.
// `salto` corre la baraja para que cada página empiece en fotos distintas.
export function useVida(salto = 0) {
  const fotos = useApi('/site-photos');
  const [semilla] = useState(() => { const hoy = new Date(); return hoy.getFullYear() * 372 + hoy.getMonth() * 31 + hoy.getDate(); });
  return useMemo(() => {
    const propias = [...new Set(Object.entries(fotos || {}).filter(([key, url]) => url && !CON_LUGAR.has(key)).map(([, url]) => url))];
    const mezcla = barajar(propias.length >= 11 ? propias : [...propias, ...LOCALES], semilla);
    return n => mezcla[(n + salto) % mezcla.length];
  }, [fotos, semilla, salto]);
}
