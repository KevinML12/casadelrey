import { useEffect, useState } from 'react';
import Brote, { Flota, Telon } from './Brote';

function useAngosto() {
  const [angosto, setAngosto] = useState(() => window.matchMedia('(max-width: 720px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)');
    const onChange = () => setAngosto(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return angosto;
}

// ── Mosaico ─────────────────────────────────────────────────────────
// Columnas que empiezan a distinta altura y flotan cada una a su ritmo. El
// título es una pieza más, y va en la columna con menos fotos. Cada foto
// toma una forma distinta (alta, cuadrada, apaisada) y luego se ajusta un
// poco para que las columnas terminen cerca unas de otras: con tres
// categorías o con ocho, el mosaico queda parejo sin quedar alineado.
const FORMAS = [4 / 5, 3 / 4, 1, 4 / 3, 3 / 4, 5 / 4];
// Cada foto del mosaico se descubre desde un lado distinto.
const LADOS = ['abajo', 'izquierda', 'arriba', 'derecha'];
const entre = (value, min, max) => Math.min(max, Math.max(min, value));
export default function Mosaico({ titulo, piezas, children }) {
  const angosto = useAngosto();
  const cuantas = angosto ? 2 : piezas.length % 3 === 1 ? 4 : 3;
  const arriba = angosto ? [0, 0.3] : [0, 0.3, 0.12, 0.42];
  const fuerza = angosto ? [8, 20] : [10, 30, 18, 38];
  const altoTitulo = angosto ? 1.1 : cuantas === 4 ? 0.7 : 0.5;
  const pilas = Array.from({ length: cuantas }, (_, index) => ({ index, items: [] }));
  // La primera foto va a la segunda columna: la del título se queda con menos.
  piezas.forEach((pieza, index) => pilas[(index + 1) % cuantas].items.push({ pieza, forma: FORMAS[index % FORMAS.length] }));
  const fijo = pila => arriba[pila.index] + (pila.index === 0 ? altoTitulo : 0) + 0.05 * pila.items.length;
  const natural = pila => pila.items.reduce((sum, item) => sum + 1 / item.forma, 0);
  const meta = pilas.reduce((sum, pila) => sum + fijo(pila) + natural(pila), 0) / cuantas;
  pilas.forEach(pila => {
    if (!pila.items.length) return;
    const factor = entre((meta - fijo(pila)) / natural(pila), 0.72, 1.4);
    pila.items.forEach(item => { item.forma = entre(item.forma / factor, 0.62, 1.6); });
  });
  return <div className="s-mosaico">
    {pilas.map(pila => <Flota key={pila.index} fuerza={fuerza[pila.index]} className="s-mosaico__col" style={{ paddingTop: `${(arriba[pila.index] * 100 / cuantas).toFixed(2)}%` }}>
      <div className="s-mosaico__pila">
        {pila.index === 0 && <Brote className="s-mosaico__titulo">{titulo}</Brote>}
        {pila.items.map((item, orden) => <Telon key={item.pieza.key} desde={LADOS[(orden * 2 + pila.index) % LADOS.length]} delay={0.09 * (orden + pila.index)}>{children(item.pieza, item.forma)}</Telon>)}
      </div>
    </Flota>)}
  </div>;
}
