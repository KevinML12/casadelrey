import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

// La forma de cada foto: ancha, alta o pareja (casi cuadrada).
//
// Casi todo lo que sube el equipo es horizontal, y un marco alto le corta
// los lados: en una foto de grupo se pierde la mitad de la gente. Por eso
// los marcos siguen a la foto (ver `--ancha` y `--alta` en sitio.css). La
// API no dice cuánto mide cada foto, así que la forma se anota cuando la
// foto carga y se recuerda en el navegador: en la siguiente visita el marco
// ya nace con su forma. Mientras no se sabe, se supone ancha, que es lo que
// es nueve de cada diez veces.
const LLAVE = 'cdr:formas';
const LIMITE = 400;
const formas = new Map();
try {
  for (const [url, forma] of Object.entries(JSON.parse(localStorage.getItem(LLAVE) || '{}'))) formas.set(url, forma);
} catch { /* sin almacenamiento o dato roto: se mide de nuevo al cargar */ }

const oyentes = new Set();
let version = 0;
let pendiente = 0;
const guardar = () => {
  pendiente = 0;
  try { localStorage.setItem(LLAVE, JSON.stringify(Object.fromEntries([...formas].slice(-LIMITE)))); }
  catch { /* modo privado o almacenamiento lleno: no es grave */ }
};

export function anotarForma(url, ancho, alto) {
  if (!url || !ancho || !alto) return;
  const forma = ancho >= alto * 1.15 ? 'ancha' : alto >= ancho * 1.15 ? 'alta' : 'pareja';
  if (formas.get(url) === forma) return;
  formas.set(url, forma);
  version += 1;
  if (!pendiente) pendiente = window.setTimeout(guardar, 600);
  oyentes.forEach(oyente => oyente());
}

// La proporción (ancho / alto) que toma un marco pensado como `forma`
// cuando le toca una foto de cierto tipo: un marco alto se acuesta si la
// foto es ancha (o aún no se sabe); los demás se quedan como están.
export function razon(forma) {
  if (typeof forma === 'number') return forma;
  const [ancho, alto] = String(forma).split('/').map(Number);
  return alto ? ancho / alto : ancho;
}
export function seguir(forma, tipo) {
  const r = razon(forma);
  return r < 1 && tipo !== 'alta' && tipo !== 'pareja' ? 1 / r : r;
}

const suscribir = oyente => { oyentes.add(oyente); return () => oyentes.delete(oyente); };

// La forma de una foto, o undefined mientras no ha cargado nunca.
export function useForma(url) {
  return useSyncExternalStore(suscribir, () => formas.get(url));
}

// Para quien reparte formas entre muchas fotos (el mosaico): vuelve a
// pintar cuando se conoce una forma nueva.
export function useFormas() {
  useSyncExternalStore(suscribir, () => version);
  return url => formas.get(url);
}

// El marco de una foto: cuándo llegó (para fundirla) y qué forma tiene
// (para que el marco la siga). Lo usan ui/Foto.jsx y los marcos hermanos.
export function useMarco(src) {
  const marco = useRef(null);
  const [lista, setLista] = useState(false);
  const forma = useForma(src);
  useEffect(() => {
    const img = marco.current?.querySelector('img.s-foto__img');
    if (!img) return undefined;
    const listo = () => {
      setLista(true);
      // Si la que cargó es la de respaldo, su forma no es la de esta foto.
      if (img.naturalWidth && !img.hasAttribute('data-respaldo')) anotarForma(src, img.naturalWidth, img.naturalHeight);
    };
    if (img.complete && img.naturalWidth) Promise.resolve().then(listo);
    img.addEventListener('load', listo);
    img.addEventListener('error', listo);
    return () => { img.removeEventListener('load', listo); img.removeEventListener('error', listo); };
  }, [src]);
  return { marco, lista, forma };
}
