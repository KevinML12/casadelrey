import { useMemo, useState } from 'react';
import { useApi } from './feed';

// Las fotos sueltas del sitio: las que acompañan al texto en los collages.
// Salen de «Fotos del sitio» (panel) y se barajan con la fecha, así que la
// mezcla de mañana no es la de hoy, pero hoy todos ven la misma.

// Fotos locales de respaldo, para cuando las del panel no alcanzan.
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
//
// `ocupadas` son las fotos que la página ya pinta en un lugar propio (la de
// la apertura, una escena…): se dan por su espacio de «Fotos del sitio» o
// por su dirección, y la baraja nunca las reparte de nuevo. Como dos
// espacios del panel pueden tener la misma foto, se compara la foto, no el
// nombre del espacio.
export function useVida(salto = 0, ocupadas = []) {
  const fotos = useApi('/site-photos');
  const [semilla] = useState(() => { const hoy = new Date(); return hoy.getFullYear() * 372 + hoy.getMonth() * 31 + hoy.getDate(); });
  const fuera = ocupadas.filter(Boolean).map(dato => fotos?.[dato] || dato).sort().join('\n');
  return useMemo(() => {
    const todas = Object.entries(fotos || {}).filter(([, url]) => url);
    const conLugar = new Set([...todas.filter(([key]) => CON_LUGAR.has(key)).map(([, url]) => url), ...fuera.split('\n')]);
    const propias = [...new Set(todas.map(([, url]) => url))].filter(url => !conLugar.has(url));
    // Primero todas las del panel; las locales solo cuando esas se acaban
    // (nunca mezcladas entre ellas: una foto del proyecto no le gana el
    // lugar a una que subió el equipo).
    const delPanel = barajar(propias, semilla);
    const locales = barajar(LOCALES.filter(url => !conLugar.has(url)), semilla);
    return n => n < delPanel.length ? delPanel[(n + salto) % delPanel.length] : locales[(n - delPanel.length + salto) % (locales.length || 1)];
  }, [fotos, semilla, salto, fuera]);
}

// Reparto de una página entera, para las que pintan muchos espacios del
// panel a la vez (Nosotros, Voluntariado). Se pide en orden de importancia:
// quien pide primero una foto se la queda, y quien llega después pidiendo
// la misma recibe su siguiente candidata. Si no le queda ninguna libre,
// recibe una de la baraja. Así una foto sale una sola vez por página aunque
// el equipo la haya puesto en varios espacios.
//
// Es una función pura: se arma de nuevo en cada pintada y, con las mismas
// fotos, reparte igual.
export function repartir(vida) {
  const usadas = new Set();
  let n = 0;
  const otra = () => {
    for (let intento = 0; intento < 48; intento++) {
      const url = vida(n++);
      if (url && !usadas.has(url)) { usadas.add(url); return url; }
    }
    return undefined;
  };
  return {
    // Fotos que la página pinta por fuera del reparto (la apertura, un retrato).
    aparta: (...urls) => urls.forEach(url => url && usadas.add(url)),
    // ¿Esta foto todavía no salió en la página?
    libre: url => Boolean(url) && !usadas.has(url),
    otra,
    toma: (...candidatas) => {
      const libre = candidatas.find(url => url && !usadas.has(url));
      if (libre) { usadas.add(libre); return libre; }
      return otra() || candidatas.find(Boolean);
    },
    // Como `toma`, pero nunca sale de las candidatas: para fotos que no se
    // pueden cambiar por otra cualquiera (la portada de un álbum).
    propia: (...candidatas) => {
      const url = candidatas.find(candidata => candidata && !usadas.has(candidata)) || candidatas.find(Boolean);
      if (url) usadas.add(url);
      return url;
    },
  };
}
